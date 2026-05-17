import { useEffect, useState, useRef } from "react"
import { db } from "../firebase"
import { collection, getDocs, doc, getDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis
} from "recharts"

import xenaParty from "../assets/party.png"
import xenaFocused from "../assets/focused.png"

// ─── Circular Progress Ring ───────────────────────────────────────────────────
function ProgressRing({ percent }) {
  const radius = 54
  const stroke = 6
  const norm = radius - stroke / 2
  const circ = 2 * Math.PI * norm
  const offset = circ - (percent / 100) * circ

  const color =
    percent >= 100 ? "#4ade80" :
    percent >= 60  ? "#6366f1" :
    percent >= 30  ? "#818cf8" : "#4b5563"

  return (
    <svg width={radius * 2} height={radius * 2} style={{ transform: "rotate(-90deg)" }}>
      {/* track */}
      <circle
        cx={radius} cy={radius} r={norm}
        fill="none" stroke="rgba(99,102,241,0.08)" strokeWidth={stroke}
      />
      {/* progress */}
      <motion.circle
        cx={radius} cy={radius} r={norm}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.4, ease: "easeOut" }}
        style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
      />
    </svg>
  )
}

// ─── Member Mini Card ─────────────────────────────────────────────────────────
function MemberCard({ name, allMembers, onOpenProfile }) {
  const member = allMembers.find(
    (m) => m.name?.toLowerCase() === name?.toLowerCase()
  )

  return (
    <motion.button
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
      onClick={() => member && onOpenProfile(member)}
      className="flex flex-col items-center gap-2 p-3 rounded-2xl transition group"
      style={{
        background: "rgba(99,102,241,0.06)",
        border: "1px solid rgba(99,102,241,0.15)",
        minWidth: "80px",
        cursor: member ? "pointer" : "default",
      }}
    >
      {/* PFP */}
      <div
        className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-lg font-bold flex-shrink-0"
        style={{
          background: member?.pfp ? "transparent" : "rgba(99,102,241,0.25)",
          border: "2px solid rgba(99,102,241,0.3)",
          boxShadow: "0 0 12px rgba(99,102,241,0.15)",
        }}
      >
        {member?.pfp
          ? <img src={member.pfp} alt={name} className="w-full h-full object-cover" />
          : name?.[0]?.toUpperCase()
        }
      </div>
      <p className="font-lab text-white text-xs tracking-wide text-center leading-tight">{name}</p>
      {member && (
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest opacity-0 group-hover:opacity-100 transition">
          VIEW →
        </p>
      )}
    </motion.button>
  )
}

// ─── Member Profile Popup (reused from TeamMembers logic) ─────────────────────
function MemberProfilePopup({ member, allProjects, onClose }) {
  const [fresh, setFresh] = useState(member)
  const [memberProjects, setMemberProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showStats, setShowStats] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, "team", member.id))
        if (snap.exists()) setFresh({ id: snap.id, ...snap.data(), score: member.score ?? 0 })
        const assigned = (allProjects || []).filter(
          (p) => Array.isArray(p.assignedTo) && p.assignedTo.includes(member.name)
        )
        setMemberProjects(assigned)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [member.id])

  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape") { showStats ? setShowStats(false) : onClose() } }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [showStats])

  const completed  = memberProjects.filter(p => p.status === "Completed").length
  const inProgress = memberProjects.filter(p => p.status === "In Progress").length
  const queued     = memberProjects.filter(p => p.status === "Queued").length
  const score      = fresh?.score ?? 0
  const isOnline   = fresh?.lastSeen && new Date() - new Date(fresh.lastSeen) < 10 * 60 * 1000

  const statsData = [
    { name: "Done",    value: completed },
    { name: "Active",  value: inProgress },
    { name: "Queued",  value: queued },
    { name: "Total",   value: memberProjects.length },
  ]
  const radarData = [
    { subject: "Output",   value: Math.min(completed * 20, 100) },
    { subject: "Activity", value: Math.min(memberProjects.length * 15, 100) },
    { subject: "Progress", value: Math.min(inProgress * 25, 100) },
    { subject: "Score",    value: Math.min(score * 2, 100) },
    { subject: "Rate",     value: memberProjects.length > 0 ? Math.round((completed / memberProjects.length) * 100) : 0 },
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 20 }}
        transition={{ type: "spring", damping: 22, stiffness: 280 }}
        className="w-full max-w-lg rounded-3xl overflow-hidden"
        style={{
          background: "rgba(10,10,20,0.99)",
          border: "1px solid rgba(99,102,241,0.3)",
          boxShadow: "0 0 60px rgba(99,102,241,0.18)",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {loading ? (
          <div className="flex items-center justify-center h-60">
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING PROFILE...</p>
          </div>
        ) : (
          <>
            {/* Cover */}
            <div
              className="h-32 w-full relative flex-shrink-0"
              style={{
                background: fresh?.cover
                  ? `url(${fresh.cover}) center/cover no-repeat`
                  : "linear-gradient(135deg, rgba(99,102,241,0.35), rgba(99,102,241,0.08))",
              }}
            >
              <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.45)" }} />
              <button
                onClick={onClose}
                className="absolute top-3 right-3 z-10 font-mono-lab text-gray-300 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                ✕ CLOSE
              </button>
              <div
                className="absolute top-3 left-3 z-10 text-center px-3 py-1.5 rounded-xl"
                style={{
                  background: "rgba(99,102,241,0.3)",
                  border: "1px solid rgba(99,102,241,0.5)",
                  backdropFilter: "blur(10px)",
                }}
              >
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">SCORE</p>
                <p className="font-lab text-white text-xl font-bold">{score}</p>
              </div>
            </div>

            <div className="px-6 pb-6">
              {/* PFP */}
              <div className="relative z-10 -mt-9 mb-3">
                <div
                  className="rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
                  style={{
                    width: "72px", height: "72px",
                    background: fresh?.pfp ? "transparent" : "rgba(99,102,241,0.3)",
                    border: "4px solid rgba(10,10,20,1)",
                    boxShadow: "0 0 20px rgba(99,102,241,0.3)",
                  }}
                >
                  {fresh?.pfp
                    ? <img src={fresh.pfp} alt={fresh.name} className="w-full h-full object-cover" />
                    : fresh?.name?.[0]
                  }
                </div>
              </div>

              {/* Name + role */}
              <div className="mb-5">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h2 className="font-lab text-2xl font-bold text-white tracking-wide">{fresh?.name}</h2>
                  <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-600"}`} />
                </div>
                <p className="text-gray-500 text-sm">{fresh?.role}</p>
                <span
                  className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1] mt-1 inline-block"
                  style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}
                >
                  {fresh?.field}
                </span>
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: "COMPLETED", value: completed, color: "text-green-400" },
                  { label: "IN PROGRESS", value: inProgress, color: "text-[#6366f1]" },
                  { label: "TOTAL", value: memberProjects.length, color: "text-white" },
                ].map((s, i) => (
                  <div key={i} className="rounded-2xl p-3 text-center glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
                    <p className={`font-lab text-xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Stats button */}
              <button
                onClick={() => setShowStats(true)}
                className="w-full font-lab tracking-widest text-sm font-semibold py-3 rounded-xl transition text-white mb-4"
                style={{
                  background: "rgba(99,102,241,0.15)",
                  border: "1px solid rgba(99,102,241,0.3)",
                  boxShadow: "0 0 20px rgba(99,102,241,0.1)",
                }}
              >
                ⟡ VIEW PERFORMANCE STATS
              </button>

              {/* Bio */}
              {fresh?.bio && (
                <div className="rounded-2xl p-5 mb-4 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
                  <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// ABOUT</p>
                  <p className="text-gray-300 leading-relaxed text-sm">{fresh.bio}</p>
                </div>
              )}

              {/* Status */}
              <div className="rounded-2xl p-5 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// STATUS</p>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-600"}`} />
                  <p className="font-lab text-white tracking-wide">{isOnline ? "Currently Active" : "Away"}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </motion.div>

      {/* Stats popup */}
      <AnimatePresence>
        {showStats && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(10px)" }}
            onClick={() => setShowStats(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg rounded-3xl p-6"
              style={{
                background: "rgba(10,10,20,0.98)",
                border: "1px solid rgba(99,102,241,0.3)",
                boxShadow: "0 0 60px rgba(99,102,241,0.2)",
                maxHeight: "90vh",
                overflowY: "auto",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src={xenaParty} alt="XENA" className="w-10 h-10 rounded-full"
                    style={{ border: "1px solid rgba(99,102,241,0.4)" }} />
                  <div>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// PERFORMANCE</p>
                    <p className="font-lab text-white font-bold tracking-wide">{fresh?.name}</p>
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-mono-lab text-gray-500 text-xs tracking-widest">TOTAL SCORE</p>
                  <p className="font-lab text-3xl font-bold text-white">{score}</p>
                </div>
              </div>

              <div className="mb-6">
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROJECT BREAKDOWN</p>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={statsData} barSize={36}>
                    <XAxis dataKey="name" stroke="#1f2937"
                      tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
                    <YAxis stroke="#1f2937"
                      tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }}
                      allowDecimals={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}
                      fill="#6366f1"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mb-6">
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// SKILL RADAR</p>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(99,102,241,0.2)" />
                    <PolarAngleAxis dataKey="subject"
                      tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
                    <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2}
                      dot={{ fill: "#6366f1", r: 3 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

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

              <button
                onClick={() => setShowStats(false)}
                className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-400 hover:text-white"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                CLOSE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Main ProjectDetailModal ──────────────────────────────────────────────────
export default function ProjectDetailModal({ project, onClose }) {
  const [allMembers, setAllMembers] = useState([])
  const [allProjects, setAllProjects] = useState([])
  const [selectedMember, setSelectedMember] = useState(null)
  const [membersLoading, setMembersLoading] = useState(true)

  useEffect(() => {
    async function loadMembers() {
      try {
        const mSnap = await getDocs(collection(db, "team"))
        const pSnap = await getDocs(collection(db, "projects"))

        const projects = pSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.approved)
        setAllProjects(projects)

        const membersData = mSnap.docs.map(d => {
          const m = { id: d.id, ...d.data() }
          const assigned = projects.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(m.name))
          const completed  = assigned.filter(p => p.status === "Completed").length
          const inProgress = assigned.filter(p => p.status === "In Progress").length
          const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
          m.score = completed * 10 + inProgress * 3 + Math.round(rate)
          return m
        })
        setAllMembers(membersData)
      } catch (e) { console.error(e) }
      finally { setMembersLoading(false) }
    }
    loadMembers()
  }, [])

  // Close on ESC
  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape" && !selectedMember) onClose() }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [selectedMember])

  const assignedNames = Array.isArray(project.assignedTo) ? project.assignedTo : []

  const progress = project.progress ?? 0
  const progressColor =
    progress >= 100 ? "#4ade80" :
    progress >= 60  ? "#6366f1" :
    progress >= 30  ? "#818cf8" : "#4b5563"

  const statusConfig = {
    "Completed":   { color: "text-green-400",  bg: "rgba(74,222,128,0.08)",   border: "rgba(74,222,128,0.25)" },
    "In Progress": { color: "text-[#6366f1]",  bg: "rgba(99,102,241,0.1)",    border: "rgba(99,102,241,0.3)"  },
    "Queued":      { color: "text-gray-400",    bg: "rgba(255,255,255,0.04)",  border: "rgba(255,255,255,0.1)" },
  }
  const sc = statusConfig[project.status] || statusConfig["Queued"]

  return (
    <>
      <AnimatePresence>
        {!selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(14px)" }}
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 28 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: "1px solid rgba(99,102,241,0.25)",
                boxShadow: "0 0 80px rgba(99,102,241,0.12)",
                maxHeight: "92vh",
                overflowY: "auto",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* ── TOP BANNER ── */}
              <div
                className="relative px-6 pt-6 pb-4"
                style={{
                  background: "linear-gradient(160deg, rgba(99,102,241,0.12) 0%, rgba(10,10,20,0) 60%)",
                  borderBottom: "1px solid rgba(99,102,241,0.1)",
                }}
              >
                {/* Close */}
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 font-mono-lab text-gray-500 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                  style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.08)" }}
                >
                  ✕
                </button>

                {/* Tag + type */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-mono-lab text-[#6366f1] text-xs tracking-widest opacity-60">
                    // #{String(project.tag).padStart(3, "0")}
                  </span>
                  <span
                    className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-gray-400"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                  >
                    {project.type}
                  </span>
                  {/* Status badge */}
                  <span
                    className={`font-mono-lab text-xs px-2 py-0.5 rounded-lg ml-auto ${sc.color}`}
                    style={{ background: sc.bg, border: `1px solid ${sc.border}` }}
                  >
                    {project.status?.toUpperCase()}
                  </span>
                </div>

                {/* Icon + Title */}
                <div className="flex items-center gap-3 mb-1 pr-10">
                  <span className="text-2xl" style={{ textShadow: "0 0 12px rgba(99,102,241,0.5)" }}>
                    {getProjectIcon(project.type)}
                  </span>
                  <h2 className="font-lab text-2xl font-bold text-white tracking-wide leading-tight">
                    {project.title}
                  </h2>
                </div>
              </div>

              <div className="px-6 py-5 flex flex-col gap-5">

                {/* ── PROGRESS SECTION ── */}
                <div
                  className="rounded-2xl p-5"
                  style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}
                >
                  <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROGRESS</p>
                  <div className="flex items-center gap-6">
                    {/* Ring */}
                    <div className="relative flex-shrink-0">
                      <ProgressRing percent={progress} />
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-lab text-white text-xl font-bold">{progress}%</span>
                      </div>
                    </div>

                    {/* Bar + label */}
                    <div className="flex-1">
                      <div className="flex justify-between mb-2">
                        <span className="font-mono-lab text-gray-500 text-xs tracking-widest">COMPLETION</span>
                        <span className="font-mono-lab text-xs" style={{ color: progressColor }}>{progress}%</span>
                      </div>
                      <div className="w-full rounded-full h-2" style={{ background: "rgba(99,102,241,0.08)" }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                          className="h-2 rounded-full"
                          style={{
                            background: progress >= 100
                              ? "linear-gradient(90deg, #4ade80, #86efac)"
                              : "linear-gradient(90deg, #6366f1, #818cf8)",
                            boxShadow: `0 0 10px ${progressColor}55`,
                          }}
                        />
                      </div>
                      <p className="font-mono-lab text-gray-600 text-xs mt-3 tracking-widest leading-relaxed">
                        {progress === 0
                          ? "// Starting soon..."
                          : progress < 30
                          ? "// Getting started~"
                          : progress < 60
                          ? "// Work in motion."
                          : progress < 100
                          ? "// Almost there!"
                          : "// All done! 🐾"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ── PROJECT DETAILS ── */}
                {(project.description || project.deliverables || project.price || project.timeline) && (
                  <div
                    className="rounded-2xl p-5"
                    style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}
                  >
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROJECT DETAILS</p>
                    <div className="flex flex-col gap-3">
                      {project.description && (
                        <div>
                          <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">DESCRIPTION</p>
                          <p className="text-gray-300 text-sm leading-relaxed">{project.description}</p>
                        </div>
                      )}
                      {project.deliverables && (
                        <div>
                          <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">DELIVERABLES</p>
                          <p className="text-gray-300 text-sm leading-relaxed">{project.deliverables}</p>
                        </div>
                      )}
                      <div className="flex gap-3 flex-wrap">
                        {project.price && (
                          <div
                            className="flex-1 min-w-0 rounded-xl p-3"
                            style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.15)" }}
                          >
                            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">PRICE</p>
                            <p className="font-lab text-green-400 font-bold">{project.price}</p>
                          </div>
                        )}
                        {project.timeline && (
                          <div
                            className="flex-1 min-w-0 rounded-xl p-3"
                            style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.15)" }}
                          >
                            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">TIMELINE</p>
                            <p className="font-lab text-[#6366f1] font-bold">{project.timeline}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── ASSIGNED TEAM ── */}
                <div
                  className="rounded-2xl p-5"
                  style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}
                >
                  <div className="flex items-center gap-2 mb-4">
                    <img src={xenaFocused} alt="XENA" className="w-6 h-6 rounded-full"
                      style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// WORKING ON THIS</p>
                  </div>

                  {membersLoading ? (
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// LOADING TEAM...</p>
                  ) : assignedNames.length === 0 ? (
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// No members assigned yet~</p>
                  ) : (
                    <div className="flex gap-3 flex-wrap">
                      {assignedNames.map((name, i) => (
                        <MemberCard
                          key={i}
                          name={name}
                          allMembers={allMembers}
                          onOpenProfile={(m) => setSelectedMember(m)}
                        />
                      ))}
                    </div>
                  )}

                  {assignedNames.length > 0 && (
                    <p className="font-mono-lab text-gray-700 text-xs tracking-widest mt-3">
                      // Tap a member to see their profile 🐾
                    </p>
                  )}
                </div>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Member Profile Popup */}
      <AnimatePresence>
        {selectedMember && (
          <MemberProfilePopup
            member={selectedMember}
            allProjects={allProjects}
            onClose={() => setSelectedMember(null)}
          />
        )}
      </AnimatePresence>
    </>
  )
}