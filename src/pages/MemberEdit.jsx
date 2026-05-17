import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, getDocs, query, where, doc, updateDoc } from "firebase/firestore"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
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
    const completed  = assigned.filter(p => p.status === "Completed").length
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
        setXenaMsg({ mood: xenaParty,
          text: `Oh~ so YOU'RE the top performer, ${memberData.name}? Don't get too comfortable~ someone's always watching. 👀` })
      } else if (memberRank === 2) {
        setXenaMsg({ mood: xenaFocused,
          text: `So close to the top, ${memberData.name}~ Just one more push! You can take that #1 spot! 💪` })
      } else if (memberRank <= Math.ceil(allMembers.length / 2)) {
        setXenaMsg({ mood: xenaCelebrate,
          text: `You're in the top half, ${memberData.name}! Keep going~ the leaderboard is watching! 🐾` })
      } else if (memberRank === allMembers.length) {
        setXenaMsg({ mood: xenaSleepy,
          text: `Hmm~ last place for now, ${memberData.name}. But every legend starts somewhere! Time to get to work! 🔥` })
      } else {
        setXenaMsg({ mood: xenaShocked,
          text: `Rank #${memberRank} out of ${allMembers.length}~ Someone above you is getting comfortable. Don't let them! 😤` })
      }
      return memberData
    } catch (err) { console.error(err); return null }
    finally { setLoading(false) }
  }

  async function uploadImage(file) {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("upload_preset", UPLOAD_PRESET)
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: "POST", body: formData
    })
    const data = await res.json()
    return data.secure_url || ""
  }

  async function handleSave() {
    if (!pfpFile && !coverFile) return
    setUploading(true)
    try {
      const updates = {}
      if (pfpFile)   updates.pfp   = await uploadImage(pfpFile)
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

  function handlePfpChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setPfpFile(file)
    setPfpPreview(URL.createObjectURL(file))
  }

  function handleCoverChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setCoverFile(file)
    setCoverPreview(URL.createObjectURL(file))
  }

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING...</p>
      </div>
    </div>
  )

  const isOnline = member?.lastSeen && new Date() - new Date(member.lastSeen) < 10 * 60 * 1000

  return (
    <div className="min-h-screen grid-bg relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Cover banner */}
      <div className="relative w-full h-40 sm:h-52 overflow-hidden"
        style={{
          background: coverPreview
            ? `url(${coverPreview}) center/cover`
            : member?.cover
            ? `url(${member.cover}) center/cover`
            : "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(10,10,20,0.8))",
        }}>
        <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.45)" }} />

        {/* Top bar */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// MEMBER PORTAL</p>
          <button onClick={handleLogout}
            className="font-mono-lab text-gray-400 hover:text-red-400 text-xs tracking-widest transition px-3 py-1.5 rounded-xl"
            style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(255,255,255,0.08)" }}>
            EXIT
          </button>
        </div>

        {/* Cover change button */}
        <label className="absolute bottom-3 right-4 cursor-pointer">
          <input type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
          <span className="font-mono-lab text-xs px-3 py-1.5 rounded-xl text-gray-300 hover:text-white transition"
            style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}>
            {coverFile ? "✓ COVER SELECTED" : "⬆ CHANGE COVER"}
          </span>
        </label>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pb-16">

        {/* PFP + name row */}
        <div className="flex items-end gap-4 -mt-10 mb-6 relative z-10">
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
              style={{
                background: pfpPreview || member?.pfp ? "transparent" : "rgba(99,102,241,0.3)",
                border: "4px solid rgba(10,10,20,1)",
                boxShadow: "0 0 20px rgba(99,102,241,0.2)",
              }}>
              {pfpPreview
                ? <img src={pfpPreview} alt="preview" className="w-full h-full object-cover" />
                : member?.pfp
                ? <img src={member.pfp} alt={member.name} className="w-full h-full object-cover" />
                : member?.name?.[0]
              }
            </div>
            <label className="absolute -bottom-1 -right-1 cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={handlePfpChange} />
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs transition"
                style={{
                  background: pfpFile ? "rgba(74,222,128,0.8)" : "rgba(99,102,241,0.85)",
                  border: "2px solid rgba(10,10,20,1)",
                }}>
                {pfpFile ? "✓" : "⬆"}
              </div>
            </label>
          </div>

          <div className="flex-1 min-w-0 pb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-lab text-xl font-bold text-white tracking-wide">{member?.name}</h1>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-700"}`} />
            </div>
            <p className="text-gray-500 text-sm">{member?.role}</p>
            <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1] mt-1 inline-block"
              style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.18)" }}>
              {member?.field}
            </span>
          </div>
        </div>

        {/* Rank + score cards */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "RANK",  value: `#${rank}`,       color: "text-white"      },
            { label: "SCORE", value: member?.score,     color: "text-[#6366f1]" },
            { label: "TOTAL", value: totalMembers,      color: "text-gray-400"  },
          ].map((s, i) => (
            <div key={i} className="rounded-2xl p-4 text-center"
              style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
              <p className={`font-lab text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
            </div>
          ))}
        </motion.div>

        {/* XENA message */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl p-5 mb-6 flex items-start gap-4"
          style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.15)" }}>
          <img src={xenaMsg.mood} alt="XENA" className="w-12 h-12 rounded-full flex-shrink-0 float"
            style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
          <div>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// XENA SAYS</p>
            <p className="text-gray-300 text-sm leading-relaxed">{xenaMsg.text}</p>
          </div>
        </motion.div>

        {/* Save button — shows when files selected */}
        <AnimatePresence>
          {(pfpFile || coverFile) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-2xl p-4 mb-6 flex items-center justify-between gap-4"
              style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
              <div>
                <p className="font-mono-lab text-green-400 text-xs tracking-widest mb-0.5">// READY TO SAVE</p>
                <p className="text-gray-400 text-xs">
                  {[pfpFile && "Profile picture", coverFile && "Cover image"].filter(Boolean).join(" + ")} selected
                </p>
              </div>
              <button onClick={handleSave} disabled={uploading}
                className="font-lab tracking-widest text-sm font-semibold px-5 py-2.5 rounded-xl transition text-white disabled:opacity-40 flex-shrink-0"
                style={{
                  background: "rgba(74,222,128,0.2)",
                  border: "1px solid rgba(74,222,128,0.35)",
                  boxShadow: "0 0 16px rgba(74,222,128,0.1)",
                }}>
                {uploading ? "// UPLOADING..." : "SAVE →"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl p-4 mb-6 text-center"
              style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
              <p className="font-mono-lab text-green-400 text-xs tracking-widest">// UPDATED SUCCESSFULLY 🐾</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Image upload section */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-2xl p-5 mb-4"
          style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// UPDATE IMAGES</p>
          <p className="text-gray-600 text-xs mb-4 leading-relaxed">
            You can update your profile picture and cover image. Click the ⬆ button on the image or use the options below.
          </p>

          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-4 p-4 rounded-xl cursor-pointer group transition"
              style={{
                background: pfpFile ? "rgba(74,222,128,0.05)" : "rgba(99,102,241,0.04)",
                border: `1px solid ${pfpFile ? "rgba(74,222,128,0.2)" : "rgba(99,102,241,0.12)"}`,
              }}>
              <input type="file" accept="image/*" className="hidden" onChange={handlePfpChange} />
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm transition"
                style={{
                  background: pfpFile ? "rgba(74,222,128,0.15)" : "rgba(99,102,241,0.1)",
                  border: `1px solid ${pfpFile ? "rgba(74,222,128,0.3)" : "rgba(99,102,241,0.2)"}`,
                  color: pfpFile ? "#4ade80" : "#6366f1",
                }}>
                {pfpFile ? "✓" : "◈"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-lab text-white text-sm tracking-wide">Profile Picture</p>
                <p className="font-mono-lab text-xs mt-0.5"
                  style={{ color: pfpFile ? "#4ade80" : "#4b5563" }}>
                  {pfpFile ? pfpFile.name : "// tap to select"}
                </p>
              </div>
              {pfpPreview && (
                <img src={pfpPreview} alt="preview"
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                  style={{ border: "2px solid rgba(74,222,128,0.3)" }} />
              )}
            </label>

            <label className="flex items-center gap-4 p-4 rounded-xl cursor-pointer group transition"
              style={{
                background: coverFile ? "rgba(74,222,128,0.05)" : "rgba(99,102,241,0.04)",
                border: `1px solid ${coverFile ? "rgba(74,222,128,0.2)" : "rgba(99,102,241,0.12)"}`,
              }}>
              <input type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm transition"
                style={{
                  background: coverFile ? "rgba(74,222,128,0.15)" : "rgba(99,102,241,0.1)",
                  border: `1px solid ${coverFile ? "rgba(74,222,128,0.3)" : "rgba(99,102,241,0.2)"}`,
                  color: coverFile ? "#4ade80" : "#6366f1",
                }}>
                {coverFile ? "✓" : "▶︎"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-lab text-white text-sm tracking-wide">Cover Image</p>
                <p className="font-mono-lab text-xs mt-0.5"
                  style={{ color: coverFile ? "#4ade80" : "#4b5563" }}>
                  {coverFile ? coverFile.name : "// tap to select"}
                </p>
              </div>
              {coverPreview && (
                <img src={coverPreview} alt="preview"
                  className="w-16 h-10 rounded-lg object-cover flex-shrink-0"
                  style={{ border: "2px solid rgba(74,222,128,0.3)" }} />
              )}
            </label>
          </div>
        </motion.div>

        {/* Quick links */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 gap-3">
          <button onClick={() => navigate(`/team/${member?.id}`)}
            className="font-lab tracking-widest text-xs py-3 rounded-xl transition text-gray-500 hover:text-white"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            VIEW PUBLIC PROFILE →
          </button>
          <button onClick={() => navigate("/member/projects")}
            className="font-lab tracking-widest text-xs py-3 rounded-xl transition text-[#6366f1] hover:text-white"
            style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.18)" }}>
            MY PROJECTS →
          </button>
        </motion.div>
      </div>
    </div>
  )
}