import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, getDocs, query, where, doc, updateDoc } from "firebase/firestore"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { Camera, ImagePlus, LogOut, Trophy, Star, Users, CheckCircle, ChevronRight } from "lucide-react"
import xenaCelebrate from "../assets/celebrate.png"
import xenaParty from "../assets/party.png"
import xenaFocused from "../assets/focused.png"
import xenaShocked from "../assets/shocked.png"
import xenaSleepy from "../assets/sleepy.png"
import xenaLoading from "../assets/loading.png"

const CLOUD_NAME = "dw0oqo2eu"
const UPLOAD_PRESET = "xaninxz_uploads"

export default function MemberEdit() {
  const [member, setMember] = useState(null)
  const [rank, setRank] = useState(null)
  const [totalMembers, setTotalMembers] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pfpFile, setPfpFile] = useState(null)
  const [pfpPreview, setPfpPreview] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [xenaMsg, setXenaMsg] = useState({ mood: xenaCelebrate, text: "" })
  const navigate = useNavigate()

  useEffect(() => {
    let intervalId
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate("/member-login"); return }
      const memberData = await fetchMember(u.email)
      if (memberData) {
        await updateDoc(doc(db, "team", memberData.id), {
          active: true, lastSeen: new Date().toISOString()
        })
        intervalId = setInterval(async () => {
          await updateDoc(doc(db, "team", memberData.id), {
            lastSeen: new Date().toISOString(), active: true
          })
        }, 5 * 60 * 1000)
        window.addEventListener("beforeunload", () => {
          updateDoc(doc(db, "team", memberData.id), { active: false })
        })
      }
    })
    return () => { if (intervalId) clearInterval(intervalId); unsub() }
  }, [])

  function calcScore(memberName, projects) {
    const assigned = projects.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(memberName))
    const completed = assigned.filter(p => p.status === "Completed").length
    const inProgress = assigned.filter(p => p.status === "In Progress").length
    const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
    return (completed * 10) + (inProgress * 3) + Math.round(rate)
  }

  async function fetchMember(email) {
    try {
      const mSnap = await getDocs(query(collection(db, "team"), where("email", "==", email)))
      if (mSnap.empty) { navigate("/member-login"); return null }
      const memberData = { id: mSnap.docs[0].id, ...mSnap.docs[0].data() }
      const [allMSnap, pSnap] = await Promise.all([
        getDocs(collection(db, "team")),
        getDocs(collection(db, "projects")),
      ])
      const allProjects = pSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.approved)
      const allMembers = allMSnap.docs.map(d => {
        const m = { id: d.id, ...d.data() }
        m.score = calcScore(m.name, allProjects)
        return m
      }).sort((a, b) => b.score - a.score)
      const memberRank = allMembers.findIndex(m => m.id === memberData.id) + 1
      memberData.score = calcScore(memberData.name, allProjects)
      setMember(memberData)
      setRank(memberRank)
      setTotalMembers(allMembers.length)
      if (memberRank === 1) {
        setXenaMsg({ mood: xenaParty, text: `You're the top performer, ${memberData.name}! Don't get too comfortable~ 👀` })
      } else if (memberRank === 2) {
        setXenaMsg({ mood: xenaFocused, text: `So close to the top, ${memberData.name}! Just one more push! 💪` })
      } else if (memberRank <= Math.ceil(allMembers.length / 2)) {
        setXenaMsg({ mood: xenaCelebrate, text: `You're in the top half, ${memberData.name}! Keep going~ 🐾` })
      } else if (memberRank === allMembers.length) {
        setXenaMsg({ mood: xenaSleepy, text: `Last place for now, ${memberData.name}. Every legend starts somewhere! 🔥` })
      } else {
        setXenaMsg({ mood: xenaShocked, text: `Rank #${memberRank} of ${allMembers.length}~ Someone above you is getting comfortable. 😤` })
      }
      return memberData
    } catch (err) { console.error(err); return null }
    finally { setLoading(false) }
  }

  async function uploadImage(file) {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("upload_preset", UPLOAD_PRESET)
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body: formData })
    const data = await res.json()
    return data.secure_url || ""
  }

  async function handleSave() {
    if (!pfpFile && !coverFile) return
    setUploading(true)
    try {
      const updates = {}
      if (pfpFile) updates.pfp = await uploadImage(pfpFile)
      if (coverFile) updates.cover = await uploadImage(coverFile)
      await updateDoc(doc(db, "team", member.id), updates)
      setSuccess(true)
      setPfpFile(null); setCoverFile(null)
      setPfpPreview(null); setCoverPreview(null)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) { console.error(err) }
    finally { setUploading(false) }
  }

  async function handleLogout() {
    if (member) await updateDoc(doc(db, "team", member.id), { active: false })
    await signOut(auth)
    navigate("/member-login")
  }

  const isOnline = member?.lastSeen && new Date() - new Date(member.lastSeen) < 10 * 60 * 1000

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg">

      {/* Cover banner */}
      <div className="relative w-full h-36 sm:h-48 overflow-hidden"
        style={{
          background: coverPreview
            ? `url(${coverPreview}) center/cover`
            : member?.cover
            ? `url(${member.cover}) center/cover`
            : 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(99,102,241,0.03) 100%)',
        }}>
        <div className="absolute inset-0 bg-black/20" />

        {/* Top bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <p className="text-xs font-medium text-white/60">Member Portal</p>
          <button onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-black/30 text-white/70 hover:text-white backdrop-blur-sm border border-white/10 transition">
            <LogOut size={12} /> Sign Out
          </button>
        </div>

        {/* Cover change */}
        <label className="absolute bottom-3 right-4 cursor-pointer">
          <input type="file" accept="image/*" className="hidden" onChange={e => {
            const file = e.target.files[0]
            if (!file) return
            setCoverFile(file)
            setCoverPreview(URL.createObjectURL(file))
          }} />
          <span className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-black/40 text-white/70 hover:text-white backdrop-blur-sm border border-white/10 transition">
            <ImagePlus size={12} />
            {coverFile ? "Cover selected" : "Change Cover"}
          </span>
        </label>
      </div>

      <div className="max-w-2xl mx-auto px-6 pb-16">

        {/* PFP + info row */}
        <div className="flex items-end gap-4 -mt-10 mb-6 relative z-10">
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-2xl font-bold text-white"
              style={{
                background: pfpPreview || member?.pfp ? 'transparent' : 'rgba(99,102,241,0.5)',
                border: '3px solid white',
                boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
              }}>
              {pfpPreview
                ? <img src={pfpPreview} alt="preview" className="w-full h-full object-cover" />
                : member?.pfp
                ? <img src={member.pfp} alt={member.name} className="w-full h-full object-cover" />
                : member?.name?.[0]}
            </div>
            <label className="absolute -bottom-1 -right-1 cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={e => {
                const file = e.target.files[0]
                if (!file) return
                setPfpFile(file)
                setPfpPreview(URL.createObjectURL(file))
              }} />
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white transition border-2 border-white ${
                pfpFile ? 'bg-green-500' : 'bg-[#6366f1]'
              }`}>
                {pfpFile ? <CheckCircle size={13} /> : <Camera size={13} />}
              </div>
            </label>
          </div>

          <div className="flex-1 min-w-0 pb-1">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <h1 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">{member?.name}</h1>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
            </div>
            <p className="text-sm text-lab-muted">{member?.role}</p>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 mt-1 inline-block">
              {member?.field}
            </span>
          </div>
        </div>

        {/* Stats */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-4 mb-5">
          {[
            { label: "Rank", value: `#${rank}`, color: "text-amber-500", icon: Trophy },
            { label: "Score", value: member?.score, color: "text-[#6366f1]", icon: Star },
            { label: "Members", value: totalMembers, color: "text-lab-muted", icon: Users },
          ].map((s, i) => (
            <div key={i} className="rounded-2xl p-4 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <div className="flex justify-center mb-1">
                <s.icon size={13} className="text-lab-muted" />
              </div>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-lab-muted mt-0.5">{s.label}</p>
            </div>
          ))}
        </motion.div>

        {/* XENA message */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="rounded-2xl p-4 mb-5 flex items-start gap-3 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <img src={xenaMsg.mood} className="w-11 h-11 rounded-full flex-shrink-0"
            style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
          <div>
            <p className="text-xs font-semibold text-[#6366f1] mb-1">XENA says</p>
            <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{xenaMsg.text}</p>
          </div>
        </motion.div>

        {/* Save banner */}
        <AnimatePresence>
          {(pfpFile || coverFile) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="rounded-2xl p-4 mb-5 flex items-center justify-between gap-4 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
              <div>
                <p className="text-sm font-semibold text-green-600 dark:text-green-400 mb-0.5">Ready to save</p>
                <p className="text-xs text-lab-muted">
                  {[pfpFile && "Profile picture", coverFile && "Cover image"].filter(Boolean).join(" + ")} selected
                </p>
              </div>
              <button onClick={handleSave} disabled={uploading}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-green-500 hover:bg-green-600 transition disabled:opacity-40 flex-shrink-0">
                {uploading ? "Uploading..." : "Save"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {success && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="rounded-2xl p-4 mb-5 text-center bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
              <p className="text-sm font-medium text-green-600 dark:text-green-400">Updated successfully 🐾</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Image upload section */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden mb-4">
          <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
            <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">Update Images</p>
            <p className="text-xs text-lab-muted mt-0.5">Click to select a new profile picture or cover image.</p>
          </div>

          <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
            {/* PFP row */}
            <label className="flex items-center gap-4 p-4 cursor-pointer hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition group">
              <input type="file" accept="image/*" className="hidden" onChange={e => {
                const file = e.target.files[0]
                if (!file) return
                setPfpFile(file)
                setPfpPreview(URL.createObjectURL(file))
              }} />
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition ${
                pfpFile
                  ? 'bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20'
                  : 'bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border'
              }`}>
                {pfpFile
                  ? <CheckCircle size={16} className="text-green-500" />
                  : <Camera size={16} className="text-lab-muted" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text">Profile Picture</p>
                <p className={`text-xs mt-0.5 truncate ${pfpFile ? 'text-green-600 dark:text-green-400' : 'text-lab-muted'}`}>
                  {pfpFile ? pfpFile.name : "Tap to select"}
                </p>
              </div>
              {pfpPreview && (
                <img src={pfpPreview} className="w-10 h-10 rounded-full object-cover flex-shrink-0 border-2 border-green-200 dark:border-green-500/30" />
              )}
              <ChevronRight size={14} className="text-lab-muted group-hover:text-lab-text dark:group-hover:text-lab-dark-text transition flex-shrink-0" />
            </label>

            {/* Cover row */}
            <label className="flex items-center gap-4 p-4 cursor-pointer hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition group">
              <input type="file" accept="image/*" className="hidden" onChange={e => {
                const file = e.target.files[0]
                if (!file) return
                setCoverFile(file)
                setCoverPreview(URL.createObjectURL(file))
              }} />
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition ${
                coverFile
                  ? 'bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20'
                  : 'bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border'
              }`}>
                {coverFile
                  ? <CheckCircle size={16} className="text-green-500" />
                  : <ImagePlus size={16} className="text-lab-muted" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text">Cover Image</p>
                <p className={`text-xs mt-0.5 truncate ${coverFile ? 'text-green-600 dark:text-green-400' : 'text-lab-muted'}`}>
                  {coverFile ? coverFile.name : "Tap to select"}
                </p>
              </div>
              {coverPreview && (
                <img src={coverPreview} className="w-16 h-10 rounded-lg object-cover flex-shrink-0 border-2 border-green-200 dark:border-green-500/30" />
              )}
              <ChevronRight size={14} className="text-lab-muted group-hover:text-lab-text dark:group-hover:text-lab-dark-text transition flex-shrink-0" />
            </label>
          </div>
        </motion.div>

        {/* Quick links */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 gap-3">
          <button onClick={() => navigate(`/team/${member?.id}`)}
            className="py-2.5 rounded-xl text-sm font-medium text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition">
            Public Profile
          </button>
          <button onClick={() => navigate("/member/projects")}
            className="py-2.5 rounded-xl text-sm font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition">
            My Projects
          </button>
        </motion.div>
      </div>
    </div>
  )
}