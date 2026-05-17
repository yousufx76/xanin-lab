import { useEffect, useState } from "react"
import { db } from "../firebase"
import { doc, getDoc, collection, getDocs } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis
} from "recharts"
import xenaWelcome from "../assets/welcome.png"
import xenaParty from "../assets/party.png"
import XenaGuide from "../components/XenaGuide"

export default function TeamMembers() {
  const [members, setMembers] = useState([])
  const [fields, setFields] = useState([])
  const [allProjects, setAllProjects] = useState([])
  const [activeFilter, setActiveFilter] = useState("All")
  const [loading, setLoading] = useState(true)
  const [selectedMember, setSelectedMember] = useState(null)
  const [modalProjects, setModalProjects] = useState([])
  const [modalLoading, setModalLoading] = useState(false)
  const [showStats, setShowStats] = useState(false)
  const [founder, setFounder] = useState(null)
  const [founderModal, setFounderModal] = useState(false)
  const navigate = useNavigate()

  useEffect(() => { fetchAll() }, [])

  useEffect(() => {
    const fn = (e) => {
      if (e.key === "Escape") {
        if (showStats) setShowStats(false)
        else if (founderModal) setFounderModal(false)
        else setSelectedMember(null)
      }
    }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [showStats, founderModal])

  async function fetchAll() {
    try {
      const [mSnap, fSnap, pSnap, founderSnap] = await Promise.all([
        getDocs(collection(db, "team")),
        getDocs(collection(db, "fields")),
        getDocs(collection(db, "projects")),
        getDoc(doc(db, "team", "kaizo")),
      ])

      if (founderSnap.exists()) setFounder({ id: "kaizo", ...founderSnap.data() })

      const projects = pSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.approved)
      setAllProjects(projects)

      const membersData = mSnap.docs
        .filter(d => d.id !== "kaizo")
        .map(d => {
          const member = { id: d.id, ...d.data() }
          const assigned = projects.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(member.name))
          const completed  = assigned.filter(p => p.status === "Completed").length
          const inProgress = assigned.filter(p => p.status === "In Progress").length
          const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
          member.score = completed * 10 + inProgress * 3 + Math.round(rate)
          return member
        }).sort((a, b) => b.score - a.score)

      setMembers(membersData)
      setFields(fSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function openMemberModal(member) {
    setSelectedMember(member)
    setShowStats(false)
    setModalLoading(true)
    try {
      const snap = await getDoc(doc(db, "team", member.id))
      if (snap.exists()) setSelectedMember({ id: snap.id, ...snap.data(), score: member.score })
      setModalProjects(allProjects.filter(
        p => Array.isArray(p.assignedTo) && p.assignedTo.includes(member.name)
      ))
    } catch (err) { console.error(err) }
    finally { setModalLoading(false) }
  }

  const filtered = activeFilter === "All"
    ? members
    : members.filter(m => m.field === activeFilter)

  const m          = selectedMember
  const completed  = modalProjects.filter(p => p.status === "Completed").length
  const inProgress = modalProjects.filter(p => p.status === "In Progress").length
  const queued     = modalProjects.filter(p => p.status === "Queued").length
  const score      = m?.score ?? 0
  const isOnline   = m?.lastSeen && new Date() - new Date(m.lastSeen) < 10 * 60 * 1000

  const statsData = [
    { name: "Done",   value: completed },
    { name: "Active", value: inProgress },
    { name: "Queued", value: queued },
    { name: "Total",  value: modalProjects.length },
  ]
  const radarData = [
    { subject: "Output",   value: Math.min(completed * 20, 100) },
    { subject: "Activity", value: Math.min(modalProjects.length * 15, 100) },
    { subject: "Progress", value: Math.min(inProgress * 25, 100) },
    { subject: "Score",    value: Math.min(score * 2, 100) },
    { subject: "Rate",     value: modalProjects.length > 0 ? Math.round((completed / modalProjects.length) * 100) : 0 },
  ]
  const tooltipStyle = {
    contentStyle: {
      backgroundColor: "#0a0a14",
      border: "1px solid rgba(99,102,241,0.3)",
      borderRadius: "12px",
      color: "#fff",
      fontFamily: "Share Tech Mono",
    },
    cursor: { fill: "rgba(99,102,241,0.05)" },
  }

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <p className="font-mono-lab text-[#6366f1] text-sm tracking-widest">// LOADING...</p>
    </div>
  )

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 max-w-5xl mx-auto relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// PERSONNEL FILE</p>
        <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">The Team</h1>
        <p className="text-gray-600 text-sm mt-1">The people behind the work inside XANIN LAB.</p>
      </motion.div>

      {/* Founder Card */}
      {founder && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setFounderModal(true)}
          className="rounded-2xl overflow-hidden mb-6 cursor-pointer group"
          style={{
            background: "rgba(10,10,20,0.9)",
            border: "1px solid rgba(234,179,8,0.25)",
            boxShadow: "0 0 30px rgba(234,179,8,0.06)",
          }}
          whileHover={{ borderColor: "rgba(234,179,8,0.45)" }}
        >
          {/* Cover */}
          <div className="h-28 w-full relative"
            style={{
              background: founder.cover
                ? `url(${founder.cover}) center/cover`
                : "linear-gradient(135deg, rgba(234,179,8,0.15), rgba(99,102,241,0.08))",
            }}>
            <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.35)" }} />
            {/* FOUNDER label top-right */}
            <div className="absolute top-3 right-3 z-10">
              <span className="font-mono-lab text-xs tracking-widest px-3 py-1.5 rounded-xl"
                style={{
                  background: "rgba(234,179,8,0.15)",
                  border: "1px solid rgba(234,179,8,0.4)",
                  color: "#eab308",
                }}>
                ★ FOUNDER
              </span>
            </div>
            {/* Top-left label */}
            <div className="absolute top-3 left-3 z-10">
              <span className="font-mono-lab text-xs tracking-widest text-gray-400">// XANIN LAB DIRECTOR</span>
            </div>
          </div>

          <div className="px-5 pb-5 flex items-start gap-4 -mt-8 relative">
            {/* PFP */}
            <div className="flex-shrink-0 rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
              style={{
                width: "72px", height: "72px",
                background: founder.pfp ? "transparent" : "rgba(234,179,8,0.2)",
                border: "4px solid rgba(10,10,20,1)",
                boxShadow: "0 0 20px rgba(234,179,8,0.2)",
              }}>
              {founder.pfp
                ? <img src={founder.pfp} alt="Master Kaizo" className="w-full h-full object-cover" />
                : "K"}
            </div>

            <div className="flex-1 pt-8">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <h3 className="font-lab text-white font-bold tracking-wide text-lg">
                  {founder.name || "Yousuf Hasan"}
                </h3>
                <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg"
                  style={{
                    background: "rgba(234,179,8,0.1)",
                    border: "1px solid rgba(234,179,8,0.25)",
                    color: "#eab308",
                  }}>
                  MASTER KAIZO
                </span>
              </div>
              <p className="text-gray-500 text-xs mb-2">{founder.bio || "Creative Director · XANIN XZ"}</p>
            </div>

            <div className="pt-8 flex-shrink-0">
              <span className="font-mono-lab text-xs text-gray-600 group-hover:text-yellow-500 transition tracking-widest">
                VIEW PROFILE →
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-6">
        {["All", ...fields.map(f => f.name)].map(filter => (
          <button key={filter} onClick={() => setActiveFilter(filter)}
            className="font-lab tracking-widest text-xs px-4 py-2 rounded-xl transition"
            style={{
              background: activeFilter === filter ? "rgba(99,102,241,0.85)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${activeFilter === filter ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
              color: activeFilter === filter ? "#fff" : "#6b7280",
              boxShadow: activeFilter === filter ? "0 0 14px rgba(99,102,241,0.2)" : "none",
            }}>
            {filter.toUpperCase()}
          </button>
        ))}
      </div>

      {/* XENA card */}
      {activeFilter === "All" && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => navigate("/team/xena")}
          className="rounded-2xl overflow-hidden mb-5 cursor-pointer group"
          style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.15)" }}
          whileHover={{ borderColor: "rgba(99,102,241,0.3)" }}
        >
          <div className="h-20 w-full relative"
            style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(99,102,241,0.05))" }}>
            <div className="absolute inset-0 grid-bg opacity-20" />
          </div>
          <div className="px-5 pb-5 flex items-start gap-4 -mt-7 relative">
            <div className="relative flex-shrink-0">
              <img src={xenaWelcome} alt="XENA"
                className="w-14 h-14 rounded-full float"
                style={{ border: "3px solid rgba(10,10,20,1)", boxShadow: "0 0 16px rgba(99,102,241,0.3)" }} />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 pulse-dot" />
            </div>
            <div className="flex-1 pt-7">
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="font-lab text-white font-bold tracking-wide">XENA</h3>
                <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1]"
                  style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                  AI UNIT
                </span>
              </div>
              <p className="text-gray-600 text-xs">Lab Guide & Client Onboarding</p>
            </div>
            <div className="pt-7 flex-shrink-0">
              <span className="font-mono-lab text-xs px-3 py-1.5 rounded-lg text-green-400"
                style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                ALWAYS ACTIVE
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Members grid */}
      <AnimatePresence mode="wait">
        {filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="rounded-2xl p-10 text-center"
            style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO MEMBERS IN THIS FIELD YET</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((member, i) => (
              <motion.div key={member.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ delay: i * 0.07 }}
                onClick={() => openMemberModal(member)}
                className="rounded-2xl overflow-hidden cursor-pointer group relative"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}
                whileHover={{ borderColor: "rgba(99,102,241,0.28)" }}
              >
                {members.indexOf(member) === 0 && (
                  <div className="absolute top-2 left-2 z-20 text-lg">👑</div>
                )}
                <div className="h-20 w-full relative"
                  style={{
                    background: member.cover
                      ? `url(${member.cover}) center/cover`
                      : "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(99,102,241,0.04))",
                  }}>
                  <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.25)" }} />
                </div>
                <div className="px-4 pb-4 flex items-start gap-3 -mt-6 relative">
                  <div className="w-12 h-12 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center font-lab text-white text-lg font-bold"
                    style={{
                      background: member.pfp ? "transparent" : "rgba(99,102,241,0.3)",
                      border: "3px solid rgba(10,10,20,1)",
                      boxShadow: "0 0 10px rgba(99,102,241,0.15)",
                    }}>
                    {member.pfp
                      ? <img src={member.pfp} alt={member.name} className="w-full h-full object-cover" />
                      : member.name?.[0]}
                  </div>
                  <div className="flex-1 pt-6 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <h3 className="font-lab text-white font-bold tracking-wide text-sm">{member.name}</h3>
                      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        member.lastSeen && new Date() - new Date(member.lastSeen) < 10 * 60 * 1000
                          ? "bg-green-400 pulse-dot" : "bg-gray-700"
                      }`} />
                    </div>
                    <p className="text-gray-600 text-xs">{member.role}</p>
                    <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1] mt-1 inline-block"
                      style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.18)" }}>
                      {member.field}
                    </span>
                  </div>
                </div>
                <div className="px-4 pb-4 flex items-center justify-between">
                  <span className="font-mono-lab text-xs text-gray-700 tracking-widest group-hover:text-[#6366f1] transition">
                    // #{members.indexOf(member) + 1} RANKED
                  </span>
                  <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-[#6366f1]"
                    style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
                    {member.score} PTS
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Founder Modal */}
      <AnimatePresence>
        {founderModal && founder && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
            onClick={() => setFounderModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 24 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: "1px solid rgba(234,179,8,0.25)",
                boxShadow: "0 0 60px rgba(234,179,8,0.08)",
                maxHeight: "90vh", overflowY: "auto",
              }}
              onClick={e => e.stopPropagation()}>

              {/* Cover */}
              <div className="h-32 w-full relative flex-shrink-0"
                style={{
                  background: founder.cover
                    ? `url(${founder.cover}) center/cover no-repeat`
                    : "linear-gradient(135deg, rgba(234,179,8,0.2), rgba(99,102,241,0.1))",
                }}>
                <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.4)" }} />
                <button onClick={() => setFounderModal(false)}
                  className="absolute top-3 right-3 z-10 font-mono-lab text-gray-300 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                  style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  ✕ CLOSE
                </button>
                <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl"
                  style={{
                    background: "rgba(234,179,8,0.15)",
                    border: "1px solid rgba(234,179,8,0.4)",
                  }}>
                  <p className="font-mono-lab text-xs tracking-widest" style={{ color: "#eab308" }}>★ FOUNDER</p>
                </div>
              </div>

              <div className="px-6 pb-6">
                {/* PFP */}
                <div className="relative z-10 -mt-9 mb-3">
                  <div className="rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
                    style={{
                      width: "72px", height: "72px",
                      background: founder.pfp ? "transparent" : "rgba(234,179,8,0.2)",
                      border: "4px solid rgba(10,10,20,1)",
                      boxShadow: "0 0 24px rgba(234,179,8,0.2)",
                    }}>
                    {founder.pfp
                      ? <img src={founder.pfp} alt="Master Kaizo" className="w-full h-full object-cover" />
                      : "K"}
                  </div>
                </div>

                {/* Name */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h2 className="font-lab text-2xl font-bold text-white tracking-wide">
                      {founder.name || "Yousuf Hasan"}
                    </h2>
                    <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg"
                      style={{
                        background: "rgba(234,179,8,0.1)",
                        border: "1px solid rgba(234,179,8,0.25)",
                        color: "#eab308",
                      }}>
                      MASTER KAIZO
                    </span>
                  </div>
                  <p className="font-mono-lab text-gray-500 text-xs tracking-widest">// THE MIND BEHIND XANIN LAB</p>
                </div>

                {/* Bio */}
                {founder.bio && (
                  <div className="rounded-2xl p-5 mb-4"
                    style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(234,179,8,0.1)" }}>
                    <p className="font-mono-lab text-xs tracking-widest mb-2" style={{ color: "#eab308" }}>// ABOUT</p>
                    <p className="text-gray-300 leading-relaxed text-sm">{founder.bio}</p>
                  </div>
                )}

                {/* Contact */}
                <div className="rounded-2xl p-5 mb-4"
                  style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(234,179,8,0.1)" }}>
                  <p className="font-mono-lab text-xs tracking-widest mb-3" style={{ color: "#eab308" }}>// CONTACT & SOCIALS</p>
                  <div className="flex flex-wrap gap-2">
                    <a href="mailto:xaninstudio@gmail.com"
                      className="font-mono-lab text-xs px-3 py-1.5 rounded-xl transition hover:opacity-80"
                      style={{
                        background: "rgba(234,179,8,0.08)",
                        border: "1px solid rgba(234,179,8,0.2)",
                        color: "#eab308",
                      }}
                      onClick={e => e.stopPropagation()}>
                      ✉ xaninstudio@gmail.com
                    </a>
                    <a href="https://instagram.com/yousufhasanxz" target="_blank" rel="noreferrer"
                      className="font-mono-lab text-xs px-3 py-1.5 rounded-xl transition hover:opacity-80"
                      style={{
                        background: "rgba(99,102,241,0.08)",
                        border: "1px solid rgba(99,102,241,0.2)",
                        color: "#6366f1",
                      }}
                      onClick={e => e.stopPropagation()}>
                      IG @yousufhasanxz
                    </a>
                    <a href="https://youtube.com/@xaninxz" target="_blank" rel="noreferrer"
                      className="font-mono-lab text-xs px-3 py-1.5 rounded-xl transition hover:opacity-80"
                      style={{
                        background: "rgba(99,102,241,0.08)",
                        border: "1px solid rgba(99,102,241,0.2)",
                        color: "#6366f1",
                      }}
                      onClick={e => e.stopPropagation()}>
                      YT @xaninxz
                    </a>
                  </div>
                </div>

                {/* Brand */}
                <div className="rounded-2xl p-5"
                  style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(234,179,8,0.1)" }}>
                  <p className="font-mono-lab text-xs tracking-widest mb-2" style={{ color: "#eab308" }}>// BRAND</p>
                  <p className="font-lab text-white tracking-widest text-lg font-bold">XANIN XZ</p>
                  <p className="text-gray-600 text-xs mt-1">Video Editing · Graphic Design · Web Development</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Member Profile Modal */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
            onClick={() => { setSelectedMember(null); setShowStats(false) }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 24 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: "1px solid rgba(99,102,241,0.2)",
                boxShadow: "0 0 60px rgba(99,102,241,0.12)",
                maxHeight: "90vh", overflowY: "auto",
              }}
              onClick={e => e.stopPropagation()}>
              {modalLoading ? (
                <div className="flex items-center justify-center h-60">
                  <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING PROFILE...</p>
                </div>
              ) : (
                <>
                  <div className="h-32 w-full relative flex-shrink-0"
                    style={{
                      background: m?.cover
                        ? `url(${m.cover}) center/cover no-repeat`
                        : "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(10,10,20,0.8))",
                    }}>
                    <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.4)" }} />
                    <button onClick={() => { setSelectedMember(null); setShowStats(false) }}
                      className="absolute top-3 right-3 z-10 font-mono-lab text-gray-300 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                      style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}>
                      ✕ CLOSE
                    </button>
                    <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl text-center"
                      style={{
                        background: "rgba(99,102,241,0.25)",
                        border: "1px solid rgba(99,102,241,0.4)",
                        backdropFilter: "blur(10px)",
                      }}>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">SCORE</p>
                      <p className="font-lab text-white text-xl font-bold">{score}</p>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <div className="relative z-10 -mt-9 mb-3">
                      <div className="rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
                        style={{
                          width: "72px", height: "72px",
                          background: m?.pfp ? "transparent" : "rgba(99,102,241,0.3)",
                          border: "4px solid rgba(10,10,20,1)",
                          boxShadow: "0 0 20px rgba(99,102,241,0.2)",
                        }}>
                        {m?.pfp
                          ? <img src={m.pfp} alt={m.name} className="w-full h-full object-cover" />
                          : m?.name?.[0]}
                      </div>
                    </div>

                    <div className="mb-5">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h2 className="font-lab text-2xl font-bold text-white tracking-wide">{m?.name}</h2>
                        <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-700"}`} />
                      </div>
                      <p className="text-gray-500 text-sm">{m?.role}</p>
                      <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1] mt-1 inline-block"
                        style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.18)" }}>
                        {m?.field}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-4">
                      {[
                        { label: "COMPLETED", value: completed, color: "text-green-400" },
                        { label: "IN PROGRESS", value: inProgress, color: "text-[#6366f1]" },
                        { label: "TOTAL", value: modalProjects.length, color: "text-white" },
                      ].map((s, i) => (
                        <div key={i} className="rounded-2xl p-3 text-center"
                          style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}>
                          <p className={`font-lab text-xl font-bold ${s.color}`}>{s.value}</p>
                          <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
                        </div>
                      ))}
                    </div>

                    <button onClick={() => setShowStats(true)}
                      className="w-full font-lab tracking-widest text-sm font-semibold py-3 rounded-xl transition text-white mb-4"
                      style={{
                        background: "rgba(99,102,241,0.12)",
                        border: "1px solid rgba(99,102,241,0.25)",
                        boxShadow: "0 0 16px rgba(99,102,241,0.08)",
                      }}>
                      ⟡ VIEW PERFORMANCE STATS
                    </button>

                    {m?.bio && (
                      <div className="rounded-2xl p-5 mb-4"
                        style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}>
                        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// ABOUT</p>
                        <p className="text-gray-300 leading-relaxed text-sm">{m.bio}</p>
                      </div>
                    )}

                    <div className="rounded-2xl p-5 mb-4"
                      style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// STATUS</p>
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-700"}`} />
                        <p className="font-lab text-white tracking-wide text-sm">{isOnline ? "Currently Active" : "Away"}</p>
                      </div>
                    </div>

                    {modalProjects.length > 0 && (
                      <div className="rounded-2xl p-5"
                        style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}>
                        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// PROJECTS</p>
                        <div className="flex flex-col gap-2">
                          {modalProjects.map(p => (
                            <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl"
                              style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.1)" }}>
                              <span className="font-mono-lab text-[#6366f1] text-xs flex-shrink-0">#{p.tag}</span>
                              <div className="flex-1 min-w-0">
                                <p className="font-lab text-white text-sm tracking-wide truncate">{p.title}</p>
                                <p className="text-gray-600 text-xs">{p.type}</p>
                              </div>
                              <span className={`font-mono-lab text-xs px-2 py-1 rounded-lg flex-shrink-0 ${
                                p.status === "Completed" ? "text-green-400" :
                                p.status === "In Progress" ? "text-[#6366f1]" : "text-gray-500"
                              }`} style={{
                                background: p.status === "Completed" ? "rgba(74,222,128,0.08)" :
                                  p.status === "In Progress" ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.04)",
                                border: `1px solid ${p.status === "Completed" ? "rgba(74,222,128,0.2)" :
                                  p.status === "In Progress" ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.08)"}`,
                              }}>
                                {p.status.toUpperCase()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Popup */}
      <AnimatePresence>
        {showStats && selectedMember && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(10px)" }}
            onClick={() => setShowStats(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg rounded-3xl p-6"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: "1px solid rgba(99,102,241,0.2)",
                boxShadow: "0 0 60px rgba(99,102,241,0.15)",
                maxHeight: "90vh", overflowY: "auto",
              }}
              onClick={e => e.stopPropagation()}>

              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src={xenaParty} alt="XENA" className="w-10 h-10 rounded-full"
                    style={{ border: "1px solid rgba(99,102,241,0.4)" }} />
                  <div>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// PERFORMANCE</p>
                    <p className="font-lab text-white font-bold tracking-wide">{m?.name}</p>
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-mono-lab text-gray-600 text-xs tracking-widest">TOTAL SCORE</p>
                  <p className="font-lab text-3xl font-bold text-white">{score}</p>
                </div>
              </div>

              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROJECT BREAKDOWN</p>
              <ResponsiveContainer width="100%" height={160} className="mb-6">
                <BarChart data={statsData} barSize={36}>
                  <XAxis dataKey="name" stroke="#1f2937"
                    tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
                  <YAxis stroke="#1f2937"
                    tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }}
                    allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>

              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// SKILL RADAR</p>
              <ResponsiveContainer width="100%" height={200} className="mb-6">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(99,102,241,0.15)" />
                  <PolarAngleAxis dataKey="subject"
                    tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
                  <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15}
                    dot={{ fill: "#6366f1", r: 3 }} />
                </RadarChart>
              </ResponsiveContainer>

              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { label: "COMPLETED ×10", value: completed * 10, color: "text-green-400" },
                  { label: "ACTIVE ×3",     value: inProgress * 3, color: "text-[#6366f1]" },
                  { label: "RATE BONUS",    value: score - completed * 10 - inProgress * 3, color: "text-indigo-300" },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl p-3 text-center"
                    style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.1)" }}>
                    <p className={`font-lab text-xl font-bold ${s.color}`}>+{s.value}</p>
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              <button onClick={() => setShowStats(false)}
                className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-500 hover:text-white"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                CLOSE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <XenaGuide
        mood="curious"
        message="Meet the team behind your project~ 🐾"
        detail="These are the people working inside XANIN LAB. Click any member card to see their full profile. Use the filters to find members by their field!"
      />
    </div>
  )
}