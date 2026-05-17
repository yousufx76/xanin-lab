import { useEffect, useState } from "react"
import { db } from "../firebase"
import { collection, getDocs, orderBy, query, doc, getDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis
} from "recharts"
import xenaFocused from "../assets/focused.png"
import xenaParty from "../assets/party.png"
import XenaGuide from "../components/XenaGuide"
import { getProjectIcon } from "../utils/projectIcon"

// ─── Countdown ────────────────────────────────────────────────────────────────
function useCountdown(deadline) {
  const [timeLeft, setTimeLeft] = useState(null)
  useEffect(() => {
    if (!deadline) return
    function calc() {
      const diff = new Date(deadline) - new Date()
      if (diff <= 0) { setTimeLeft({ expired: true }); return }
      setTimeLeft({
        days:    Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours:   Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
        expired: false,
      })
    }
    calc()
    const id = setInterval(calc, 1000)
    return () => clearInterval(id)
  }, [deadline])
  return timeLeft
}

function CountdownDisplay({ deadline }) {
  const timeLeft = useCountdown(deadline)
  const [show, setShow] = useState(false)
  if (!deadline) return null
  return (
    <div>
      <button
        onClick={(e) => { e.stopPropagation(); setShow(p => !p) }}
        className="font-mono-lab text-xs tracking-widest px-3 py-1.5 rounded-lg transition flex items-center gap-2"
        style={{
          background: timeLeft?.expired ? "rgba(248,113,113,0.08)" : "rgba(99,102,241,0.08)",
          border: `1px solid ${timeLeft?.expired ? "rgba(248,113,113,0.2)" : "rgba(99,102,241,0.2)"}`,
          color: timeLeft?.expired ? "#f87171" : "#6366f1",
        }}
      >
        ⏱ {timeLeft?.expired ? "DEADLINE PASSED" : "DEADLINE"}
      </button>
      <AnimatePresence>
        {show && timeLeft && !timeLeft.expired && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mt-3"
          >
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "DAYS", value: timeLeft.days    },
                { label: "HRS",  value: timeLeft.hours   },
                { label: "MIN",  value: timeLeft.minutes },
                { label: "SEC",  value: timeLeft.seconds },
              ].map((t, i) => (
                <div key={i} className="rounded-xl p-2 text-center"
                  style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
                  <p className="font-lab text-white text-lg font-bold">{String(t.value).padStart(2, "0")}</p>
                  <p className="font-mono-lab text-gray-600 text-xs tracking-widest">{t.label}</p>
                </div>
              ))}
            </div>
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-2 text-center">
              // {new Date(deadline).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
          </motion.div>
        )}
        {show && timeLeft?.expired && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="mt-3 rounded-xl p-3 text-center"
            style={{ background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.15)" }}>
            <p className="font-mono-lab text-red-400 text-xs tracking-widest">
              // Deadline passed. Get it done! 🔥
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = {
    "Completed":   { color: "text-green-400", bg: "rgba(74,222,128,0.08)",  border: "rgba(74,222,128,0.2)"  },
    "In Progress": { color: "text-[#6366f1]", bg: "rgba(99,102,241,0.1)",   border: "rgba(99,102,241,0.2)"  },
    "Queued":      { color: "text-gray-500",  bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.08)" },
  }
  const s = cfg[status] || cfg["Queued"]
  return (
    <span className={`font-mono-lab text-xs tracking-widest px-2.5 py-1.5 rounded-lg whitespace-nowrap flex-shrink-0 ${s.color}`}
      style={{ background: s.bg, border: `1px solid ${s.border}` }}>
      {status.toUpperCase()}
    </span>
  )
}

// ─── Progress Ring ────────────────────────────────────────────────────────────
function ProgressRing({ percent }) {
  const radius = 54, stroke = 6
  const norm = radius - stroke / 2
  const circ = 2 * Math.PI * norm
  const offset = circ - (percent / 100) * circ
  const color = percent >= 100 ? "#4ade80" : percent >= 60 ? "#6366f1" : percent >= 30 ? "#818cf8" : "#4b5563"
  return (
    <svg width={radius * 2} height={radius * 2} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={radius} cy={radius} r={norm} fill="none" stroke="rgba(99,102,241,0.08)" strokeWidth={stroke} />
      <motion.circle cx={radius} cy={radius} r={norm} fill="none" stroke={color}
        strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.4, ease: "easeOut" }}
        style={{ filter: `drop-shadow(0 0 6px ${color}88)` }} />
    </svg>
  )
}

// ─── Member Card ──────────────────────────────────────────────────────────────
function MemberCard({ name, allMembers, onOpenProfile }) {
  const member = allMembers.find(m => m.name?.toLowerCase() === name?.toLowerCase())
  return (
    <motion.button
      whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
      onClick={() => member && onOpenProfile(member)}
      className="flex flex-col items-center gap-2 p-3 rounded-2xl transition group"
      style={{
        background: "rgba(99,102,241,0.06)",
        border: "1px solid rgba(99,102,241,0.15)",
        minWidth: "80px",
        cursor: member ? "pointer" : "default",
      }}
    >
      <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-lg font-bold"
        style={{
          background: member?.pfp ? "transparent" : "rgba(99,102,241,0.25)",
          border: "2px solid rgba(99,102,241,0.3)",
          boxShadow: "0 0 10px rgba(99,102,241,0.12)",
        }}>
        {member?.pfp
          ? <img src={member.pfp} alt={name} className="w-full h-full object-cover" />
          : name?.[0]?.toUpperCase()}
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

// ─── Member Profile Popup ─────────────────────────────────────────────────────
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
        setMemberProjects((allProjects || []).filter(
          p => Array.isArray(p.assignedTo) && p.assignedTo.includes(member.name)
        ))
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
    { name: "Done",   value: completed },
    { name: "Active", value: inProgress },
    { name: "Queued", value: queued },
    { name: "Total",  value: memberProjects.length },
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
      backgroundColor: "#0a0a14", border: "1px solid rgba(99,102,241,0.3)",
      borderRadius: "12px", color: "#fff", fontFamily: "Share Tech Mono",
    },
    cursor: { fill: "rgba(99,102,241,0.05)" },
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 20 }}
        transition={{ type: "spring", damping: 22, stiffness: 280 }}
        className="w-full max-w-lg rounded-3xl overflow-hidden"
        style={{
          background: "rgba(10,10,20,0.99)",
          border: "1px solid rgba(99,102,241,0.2)",
          boxShadow: "0 0 60px rgba(99,102,241,0.15)",
          maxHeight: "90vh", overflowY: "auto",
        }}
        onClick={e => e.stopPropagation()}>
        {loading ? (
          <div className="flex items-center justify-center h-60">
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING PROFILE...</p>
          </div>
        ) : (
          <>
            {/* Cover */}
            <div className="h-32 w-full relative flex-shrink-0"
              style={{
                background: fresh?.cover
                  ? `url(${fresh.cover}) center/cover no-repeat`
                  : "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(10,10,20,0.8))",
              }}>
              <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.4)" }} />
              <button onClick={onClose}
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
              {/* PFP */}
              <div className="relative z-10 -mt-9 mb-3">
                <div className="rounded-full overflow-hidden flex items-center justify-center font-lab text-white text-2xl font-bold"
                  style={{
                    width: "72px", height: "72px",
                    background: fresh?.pfp ? "transparent" : "rgba(99,102,241,0.3)",
                    border: "4px solid rgba(10,10,20,1)",
                    boxShadow: "0 0 20px rgba(99,102,241,0.25)",
                  }}>
                  {fresh?.pfp
                    ? <img src={fresh.pfp} alt={fresh.name} className="w-full h-full object-cover" />
                    : fresh?.name?.[0]}
                </div>
              </div>

              {/* Name + role */}
              <div className="mb-5">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h2 className="font-lab text-2xl font-bold text-white tracking-wide">{fresh?.name}</h2>
                  <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-700"}`} />
                </div>
                <p className="text-gray-500 text-sm">{fresh?.role}</p>
                <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1] mt-1 inline-block"
                  style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                  {fresh?.field}
                </span>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: "COMPLETED", value: completed, color: "text-green-400" },
                  { label: "IN PROGRESS", value: inProgress, color: "text-[#6366f1]" },
                  { label: "TOTAL", value: memberProjects.length, color: "text-white" },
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

              {fresh?.bio && (
                <div className="rounded-2xl p-5 mb-4"
                  style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}>
                  <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// ABOUT</p>
                  <p className="text-gray-300 leading-relaxed text-sm">{fresh.bio}</p>
                </div>
              )}

              <div className="rounded-2xl p-5"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}>
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// STATUS</p>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isOnline ? "bg-green-400 pulse-dot" : "bg-gray-700"}`} />
                  <p className="font-lab text-white tracking-wide text-sm">{isOnline ? "Currently Active" : "Away"}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </motion.div>

      {/* Stats popup */}
      <AnimatePresence>
        {showStats && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center px-4"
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
                    <p className="font-lab text-white font-bold tracking-wide">{fresh?.name}</p>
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
    </motion.div>
  )
}

// ─── Project Detail Modal ─────────────────────────────────────────────────────
function ProjectDetailModal({ project, allMembers, allProjects, onClose }) {
  const [selectedMember, setSelectedMember] = useState(null)

  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape" && !selectedMember) onClose() }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [selectedMember])

  const assignedNames = Array.isArray(project.assignedTo) ? project.assignedTo : []
  const progress = project.progress ?? 0
  const progressColor = progress >= 100 ? "#4ade80" : progress >= 60 ? "#6366f1" : progress >= 30 ? "#818cf8" : "#4b5563"

  const statusCfg = {
    "Completed":   { color: "text-green-400", bg: "rgba(74,222,128,0.08)",  border: "rgba(74,222,128,0.2)"  },
    "In Progress": { color: "text-[#6366f1]", bg: "rgba(99,102,241,0.1)",   border: "rgba(99,102,241,0.25)" },
    "Queued":      { color: "text-gray-500",  bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.08)" },
  }
  const sc = statusCfg[project.status] || statusCfg["Queued"]

  return (
    <>
      <AnimatePresence>
        {!selectedMember && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(16px)" }}
            onClick={onClose}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 28 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: "1px solid rgba(99,102,241,0.2)",
                boxShadow: "0 0 60px rgba(99,102,241,0.1)",
                maxHeight: "92vh", overflowY: "auto",
              }}
              onClick={e => e.stopPropagation()}>

              {/* Header */}
              <div className="relative px-6 pt-6 pb-4"
                style={{
                  background: "linear-gradient(160deg, rgba(99,102,241,0.1) 0%, transparent 60%)",
                  borderBottom: "1px solid rgba(99,102,241,0.1)",
                }}>
                <button onClick={onClose}
                  className="absolute top-4 right-4 font-mono-lab text-gray-500 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                  style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  ✕
                </button>
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-mono-lab text-[#6366f1] text-xs tracking-widest opacity-60">
                    // #{String(project.tag).padStart(3, "0")}
                  </span>
                  <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-gray-500"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                    {project.type}
                  </span>
                  <span className={`font-mono-lab text-xs px-2 py-0.5 rounded-lg ml-auto ${sc.color}`}
                    style={{ background: sc.bg, border: `1px solid ${sc.border}` }}>
                    {project.status?.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-3 pr-10">
                  <span className="text-2xl">{getProjectIcon(project.type)}</span>
                  <h2 className="font-lab text-2xl font-bold text-white tracking-wide leading-tight">
                    {project.title}
                  </h2>
                </div>
              </div>

              <div className="px-6 py-5 flex flex-col gap-4">

                {/* Progress */}
                <div className="rounded-2xl p-5"
                  style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
                  <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROGRESS</p>
                  <div className="flex items-center gap-6">
                    <div className="relative flex-shrink-0">
                      <ProgressRing percent={progress} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="font-lab text-white text-xl font-bold">{progress}%</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between mb-2">
                        <span className="font-mono-lab text-gray-600 text-xs tracking-widest">COMPLETION</span>
                        <span className="font-mono-lab text-xs" style={{ color: progressColor }}>{progress}%</span>
                      </div>
                      <div className="w-full rounded-full h-1.5" style={{ background: "rgba(99,102,241,0.08)" }}>
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${progress}%` }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                          className="h-1.5 rounded-full"
                          style={{
                            background: progress >= 100
                              ? "linear-gradient(90deg, #4ade80, #86efac)"
                              : "linear-gradient(90deg, #6366f1, #818cf8)",
                            boxShadow: `0 0 8px ${progressColor}55`,
                          }} />
                      </div>
                      <p className="font-mono-lab text-gray-700 text-xs mt-2 tracking-widest">
                        {progress === 0 ? "// Starting soon..." :
                         progress < 30  ? "// Getting started~" :
                         progress < 60  ? "// Work in motion." :
                         progress < 100 ? "// Almost there!" : "// All done! 🐾"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Details */}
                {(project.description || project.deliverables || project.price || project.timeline || project.deadline) && (
                  <div className="rounded-2xl p-5"
                    style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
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
                          <div className="flex-1 min-w-0 rounded-xl p-3"
                            style={{ background: "rgba(74,222,128,0.05)", border: "1px solid rgba(74,222,128,0.12)" }}>
                            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">PRICE</p>
                            <p className="font-lab text-green-400 font-bold">{project.price}</p>
                          </div>
                        )}
                        {project.timeline && (
                          <div className="flex-1 min-w-0 rounded-xl p-3"
                            style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.12)" }}>
                            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">TIMELINE</p>
                            <p className="font-lab text-[#6366f1] font-bold">{project.timeline}</p>
                          </div>
                        )}
                      </div>
                      {project.deadline && <CountdownDisplay deadline={project.deadline} />}
                    </div>
                  </div>
                )}

                {/* Team */}
                <div className="rounded-2xl p-5"
                  style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
                  <div className="flex items-center gap-2 mb-4">
                    <img src={xenaFocused} alt="XENA" className="w-5 h-5 rounded-full"
                      style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// WORKING ON THIS</p>
                  </div>
                  {assignedNames.length === 0 ? (
                    <p className="font-mono-lab text-gray-700 text-xs tracking-widest">// No members assigned yet~</p>
                  ) : (
                    <>
                      <div className="flex gap-3 flex-wrap">
                        {assignedNames.map((name, i) => (
                          <MemberCard key={i} name={name} allMembers={allMembers}
                            onOpenProfile={m => setSelectedMember(m)} />
                        ))}
                      </div>
                      <p className="font-mono-lab text-gray-700 text-xs tracking-widest mt-3">
                        // Tap a member to view their profile 🐾
                      </p>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedMember && (
          <MemberProfilePopup member={selectedMember} allProjects={allProjects}
            onClose={() => setSelectedMember(null)} />
        )}
      </AnimatePresence>
    </>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AllProjects() {
  const [projects, setProjects]   = useState([])
  const [allMembers, setAllMembers] = useState([])
  const [loading, setLoading]     = useState(true)
  const [selectedProject, setSelectedProject] = useState(null)

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    try {
      const q = query(collection(db, "projects"), orderBy("tag"))
      const snap = await getDocs(q)
      const projectsData = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setProjects(projectsData)

      const mSnap = await getDocs(collection(db, "team"))
      const approvedProjects = projectsData.filter(p => p.approved)
      const membersData = mSnap.docs.map(d => {
        const m = { id: d.id, ...d.data() }
        const assigned = approvedProjects.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(m.name))
        const completed  = assigned.filter(p => p.status === "Completed").length
        const inProgress = assigned.filter(p => p.status === "In Progress").length
        const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
        m.score = completed * 10 + inProgress * 3 + Math.round(rate)
        return m
      })
      setAllMembers(membersData)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const completed  = projects.filter(p => p.status === "Completed").length
  const inProgress = projects.filter(p => p.status === "In Progress").length
  const queued     = projects.filter(p => p.status === "Queued").length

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
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// PROJECT REGISTRY</p>
        <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">All Projects</h1>
        <p className="text-gray-600 text-sm mt-1">Every project running inside XANIN LAB.</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { label: "TOTAL",       value: projects.length, color: "text-white"      },
          { label: "QUEUED",      value: queued,          color: "text-gray-400"   },
          { label: "IN PROGRESS", value: inProgress,      color: "text-[#6366f1]" },
          { label: "COMPLETED",   value: completed,       color: "text-green-400"  },
        ].map((s, i) => (
          <motion.div key={s.label}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="rounded-2xl p-4 text-center"
            style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
            <p className={`font-lab text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* List */}
      {projects.length === 0 ? (
        <div className="rounded-2xl p-10 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO PROJECTS IN REGISTRY</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {projects.map((project, i) => (
            <motion.div key={project.id}
              initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              onClick={() => setSelectedProject(project)}
              className="rounded-2xl p-4 sm:p-5 cursor-pointer group relative overflow-hidden"
              style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.1)" }}
              whileHover={{ borderColor: "rgba(99,102,241,0.25)" }}>

              {/* Desktop */}
              <div className="hidden sm:flex items-center gap-5">
                <p className="font-mono-lab text-[#6366f1] font-bold text-base min-w-[52px]">
                  #{String(project.tag).padStart(3, "0")}
                </p>
                <div className="w-px h-8 flex-shrink-0" style={{ background: "rgba(99,102,241,0.15)" }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-lg text-[#6366f1]">{getProjectIcon(project.type)}</span>
                    <h3 className="font-lab text-white font-bold tracking-wide truncate">{project.title}</h3>
                  </div>
                  <p className="text-gray-600 text-xs ml-7">{project.type}</p>
                </div>

                {/* Member avatars */}
                {Array.isArray(project.assignedTo) && project.assignedTo.length > 0 && (
                  <div className="flex items-center">
                    {project.assignedTo.slice(0, 3).map((name, idx) => {
                      const m = allMembers.find(x => x.name?.toLowerCase() === name?.toLowerCase())
                      return (
                        <div key={idx}
                          className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center text-xs text-white font-bold font-lab flex-shrink-0"
                          style={{
                            background: m?.pfp ? "transparent" : "rgba(99,102,241,0.3)",
                            border: "2px solid rgba(10,10,20,1)",
                            marginLeft: idx > 0 ? "-8px" : "0",
                          }}
                          title={name}>
                          {m?.pfp ? <img src={m.pfp} alt={name} className="w-full h-full object-cover" /> : name?.[0]}
                        </div>
                      )
                    })}
                    {project.assignedTo.length > 3 && (
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs text-gray-400 font-lab"
                        style={{ background: "rgba(99,102,241,0.15)", border: "2px solid rgba(10,10,20,1)", marginLeft: "-8px" }}>
                        +{project.assignedTo.length - 3}
                      </div>
                    )}
                  </div>
                )}

                {/* Progress */}
                <div className="w-24">
                  <div className="flex justify-between mb-1">
                    <span className="font-mono-lab text-gray-600 text-xs">PROG</span>
                    <span className="font-mono-lab text-[#6366f1] text-xs">{project.progress ?? 0}%</span>
                  </div>
                  <div className="w-full rounded-full h-1" style={{ background: "rgba(99,102,241,0.08)" }}>
                    <div className="h-1 rounded-full"
                      style={{
                        width: `${project.progress ?? 0}%`,
                        background: "linear-gradient(90deg, #6366f1, #818cf8)",
                        boxShadow: "0 0 6px rgba(99,102,241,0.4)",
                      }} />
                  </div>
                </div>

                <StatusBadge status={project.status} />
              </div>

              {/* Mobile */}
              <div className="flex flex-col gap-3 sm:hidden">
                <div className="flex items-start gap-3">
                  <p className="font-mono-lab text-[#6366f1] font-bold text-sm flex-shrink-0 pt-0.5">
                    #{String(project.tag).padStart(3, "0")}
                  </p>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-base text-[#6366f1]">{getProjectIcon(project.type)}</span>
                      <h3 className="font-lab text-white font-bold text-sm tracking-wide truncate">{project.title}</h3>
                    </div>
                    <p className="text-gray-600 text-xs ml-6">{project.type}</p>
                  </div>
                  <StatusBadge status={project.status} />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-mono-lab text-gray-600 text-xs">PROGRESS</span>
                    <span className="font-mono-lab text-[#6366f1] text-xs">{project.progress ?? 0}%</span>
                  </div>
                  <div className="w-full rounded-full h-1" style={{ background: "rgba(99,102,241,0.08)" }}>
                    <div className="h-1 rounded-full"
                      style={{
                        width: `${project.progress ?? 0}%`,
                        background: "linear-gradient(90deg, #6366f1, #818cf8)",
                      }} />
                  </div>
                </div>
              </div>

              <p className="font-mono-lab text-gray-700 text-xs tracking-widest mt-3 group-hover:text-[#6366f1] transition">
                // TAP TO VIEW DETAILS →
              </p>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedProject && (
          <ProjectDetailModal
            project={selectedProject}
            allMembers={allMembers}
            allProjects={projects}
            onClose={() => setSelectedProject(null)}
          />
        )}
      </AnimatePresence>

      <XenaGuide
        mood="focused"
        message="These are all active projects in the lab~ 🐾"
        detail="Every project running inside XANIN LAB is listed here. Tap any card to see full details, progress, and the team working on it!"
      />
    </div>
  )
}