import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, query, where, getDocs, doc, getDoc, setDoc } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import XenaGuide from "../components/XenaGuide"
import xenaCelebrate from "../assets/celebrate.png"
import xenaLoading from "../assets/loading.png"

const CLOUD_NAME = "dw0oqo2eu"
const UPLOAD_PRESET = "xaninxz_uploads"

async function uploadImage(file) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("upload_preset", UPLOAD_PRESET)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: "POST", body: formData,
  })
  const data = await res.json()
  return data.secure_url || ""
}

function parsePrice(str) {
  if (!str) return 0
  const num = parseFloat(str.toString().replace(/[^0-9.]/g, ""))
  return isNaN(num) ? 0 : num
}

export default function ClientProfile() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pfpFile, setPfpFile] = useState(null)
  const [pfpPreview, setPfpPreview] = useState(null)

  // Editable fields
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [company, setCompany] = useState("")
  const [role, setRole] = useState("")

  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate("/login"); return }
      setUser(u)
      await fetchAll(u)
    })
    return () => unsub()
  }, [])

  async function fetchAll(u) {
    try {
      const [profileSnap, projectsSnap] = await Promise.all([
        getDoc(doc(db, "clients", u.email)),
        getDocs(query(collection(db, "projects"), where("clientEmail", "==", u.email))),
      ])
      const profileData = profileSnap.exists() ? profileSnap.data() : {}
      setProfile(profileData)
      setName(profileData.clientName || profileData.name || "")
      setPhone(profileData.phone || "")
      setCompany(profileData.company || "")
      setRole(profileData.role || "")
      setProjects(projectsSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function handleSave() {
    if (!user) return
    setSaving(true)
    try {
      let pfpUrl = profile?.pfp || ""
      if (pfpFile) pfpUrl = (await uploadImage(pfpFile)) || pfpUrl
      await setDoc(doc(db, "clients", user.email), {
        ...profile,
        clientName: name,
        phone,
        company,
        role,
        pfp: pfpUrl,
      }, { merge: true })
      setProfile(prev => ({ ...prev, clientName: name, phone, company, role, pfp: pfpUrl }))
      setPfpFile(null)
      setPfpPreview(null)
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }

  function handlePfpChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setPfpFile(file)
    setPfpPreview(URL.createObjectURL(file))
  }

  const deliveredProjects = projects.filter(p => p.delivered)
  const activeProjects    = projects.filter(p => p.approved && !p.delivered)
  const totalInvested     = deliveredProjects.reduce((sum, p) => sum + parsePrice(p.price), 0)
  const currency          = deliveredProjects[0]?.price?.replace(/[0-9.,\s]/g, "").trim() || "BDT"

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING PROFILE...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 max-w-5xl mx-auto relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// CLIENT PROFILE</p>
        <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">My Profile</h1>
        <p className="text-gray-600 text-sm mt-1">Manage your info and track your order history.</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl p-6 mb-6"
        style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.15)" }}>
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-5">// PERSONAL INFO</p>

        <div className="flex items-start gap-5 mb-6">
          {/* PFP */}
          <label className="flex-shrink-0 cursor-pointer group relative">
            <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
              style={{
                background: (pfpPreview || profile?.pfp) ? "transparent" : "rgba(99,102,241,0.3)",
                border: "3px solid rgba(99,102,241,0.3)",
                boxShadow: "0 0 20px rgba(99,102,241,0.15)",
              }}>
              {pfpPreview
                ? <img src={pfpPreview} alt="pfp" className="w-full h-full object-cover" />
                : profile?.pfp
                  ? <img src={profile.pfp} alt="pfp" className="w-full h-full object-cover" />
                  : user?.email?.[0]?.toUpperCase()}
            </div>
            <div className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
              style={{ background: "rgba(0,0,0,0.5)" }}>
              <p className="font-mono-lab text-white text-[9px] tracking-widest">CHANGE</p>
            </div>
            <input type="file" accept="image/*" className="hidden" onChange={handlePfpChange} />
          </label>

          {/* Name + Email */}
          <div className="flex-1 min-w-0">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-3 focus:outline-none focus:border-[#6366f1] transition font-lab tracking-wide"
            />
            <div className="w-full px-4 py-3 rounded-xl font-mono-lab text-gray-600 text-xs tracking-widest"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              {user?.email} — read only
            </div>
          </div>
        </div>

        {/* Phone */}
        <input
          value={phone}
          onChange={e => setPhone(e.target.value)}
          placeholder="Phone number (e.g. +880 1700 000000)"
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-3 focus:outline-none focus:border-[#6366f1] transition"
        />

        {/* Company */}
        <input
          value={company}
          onChange={e => setCompany(e.target.value)}
          placeholder="Company name (optional)"
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-3 focus:outline-none focus:border-[#6366f1] transition"
        />

        {/* Role */}
        <input
          value={role}
          onChange={e => setRole(e.target.value)}
          placeholder="Your role (e.g. CEO, Marketing Manager)"
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-5 focus:outline-none focus:border-[#6366f1] transition"
        />

        <button onClick={handleSave} disabled={saving}
          className="font-lab tracking-widest text-sm px-6 py-3 rounded-xl transition text-white disabled:opacity-40"
          style={{
            background: "rgba(99,102,241,0.85)",
            border: "1px solid rgba(99,102,241,0.5)",
            boxShadow: "0 0 16px rgba(99,102,241,0.2)",
          }}>
          {saving ? "// SAVING..." : "SAVE PROFILE"}
        </button>
      </motion.div>

      {/* Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: "TOTAL INVESTED", value: `${totalInvested} ${currency}`, color: "text-green-400" },
          { label: "ACTIVE ORDERS",  value: activeProjects.length,           color: "text-[#6366f1]" },
          { label: "DELIVERED",      value: deliveredProjects.length,         color: "text-white"     },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl p-4 text-center"
            style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
            <p className={`font-lab text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Active Orders */}
      {activeProjects.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] pulse-dot" />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// ACTIVE ORDERS</p>
          </div>
          <div className="flex flex-col gap-3">
            {activeProjects.map((p, i) => (
              <motion.div key={p.id}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => navigate(`/project/${p.id}`)}
                className="rounded-2xl p-5 cursor-pointer relative overflow-hidden group"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.15)" }}
                whileHover={{ borderColor: "rgba(99,102,241,0.35)" }}>
                <div className="absolute left-0 top-4 bottom-4 w-0.5 rounded-full"
                  style={{ background: "linear-gradient(180deg, #6366f1, transparent)" }} />
                <div className="pl-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono-lab text-[#6366f1] text-xs">#{String(p.tag).padStart(3, "0")}</span>
                    <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1]"
                      style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                      {p.status?.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="font-lab text-white font-bold tracking-wide mb-3">{p.title}</h3>
                  <div className="flex justify-between mb-1.5">
                    <span className="font-mono-lab text-gray-600 text-xs tracking-widest">PROGRESS</span>
                    <span className="font-mono-lab text-[#6366f1] text-xs">{p.progress ?? 0}%</span>
                  </div>
                  <div className="w-full rounded-full h-1.5" style={{ background: "rgba(99,102,241,0.08)" }}>
                    <div className="h-1.5 rounded-full"
                      style={{
                        width: `${p.progress ?? 0}%`,
                        background: "linear-gradient(90deg, #6366f1, #818cf8)",
                        boxShadow: "0 0 8px rgba(99,102,241,0.4)",
                      }} />
                  </div>
                  <p className="font-mono-lab text-gray-700 text-xs tracking-widest mt-3 group-hover:text-[#6366f1] transition">
                    // TAP TO VIEW →
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Order History */}
      {deliveredProjects.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <p className="font-mono-lab text-green-400 text-xs tracking-widest">// ORDER HISTORY</p>
          </div>
          <div className="flex flex-col gap-3">
            {deliveredProjects.map((p, i) => (
              <motion.div key={p.id}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl p-5 group"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(74,222,128,0.15)" }}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono-lab text-green-400 text-xs">#{String(p.tag).padStart(3, "0")}</span>
                      <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-green-400"
                        style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                        DELIVERED ✓
                      </span>
                    </div>
                    <h3 className="font-lab text-white font-bold tracking-wide">{p.title}</h3>
                    <p className="font-mono-lab text-gray-600 text-xs mt-1">
                      {p.deliveredAt ? new Date(p.deliveredAt).toLocaleDateString("en-GB", {
                        day: "numeric", month: "short", year: "numeric"
                      }) : ""}
                      {p.price ? ` · ${p.price}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/project/${p.id}`)}
                    className="font-mono-lab text-xs px-3 py-1.5 rounded-xl transition flex-shrink-0"
                    style={{
                      background: "rgba(74,222,128,0.08)",
                      border: "1px solid rgba(74,222,128,0.2)",
                      color: "#4ade80",
                    }}>
                    VIEW →
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* XANIN XZ Button */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}>
        <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-between w-full rounded-2xl p-5 group transition-all"
          style={{
            background: "rgba(10,10,20,0.8)",
            border: "1px solid rgba(99,102,241,0.15)",
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(99,102,241,0.35)"}
          onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(99,102,241,0.15)"}>
          <div className="flex items-center gap-4">
            <img src={xenaCelebrate} alt="XENA" className="w-10 h-10 rounded-full float"
              style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
            <div>
              <p className="font-lab text-white font-bold tracking-widest">XANIN XZ</p>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// VIEW PORTFOLIO</p>
            </div>
          </div>
          <span className="font-mono-lab text-[#6366f1] text-xs tracking-widest group-hover:translate-x-1 transition-transform">
            VISIT →
          </span>
        </a>
      </motion.div>

      <XenaGuide
        mood="welcome"
        message="This is your profile, manage it well~ 🐾"
        detail="Update your name, pfp and phone number here. Your order history shows all delivered projects with their value."
      />
    </div>
  )
}