import { useEffect, useState } from "react"
import { db } from "../firebase"
import { collection, getDocs, doc, getDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import { X, BarChart2 } from "lucide-react"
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
    percent >= 30  ? "#818cf8" : "#9ca3af"

  return (
    <svg width={radius * 2} height={radius * 2} style={{ transform: "rotate(-90deg)" }}>
      <circle
        cx={radius} cy={radius} r={norm}
        fill="none" stroke="currentColor"
        strokeWidth={stroke}
        className="text-lab-border dark:text-lab-dark-border"
      />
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
      className="flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-200 group bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30"
      style={{ minWidth: "80px", cursor: member ? "pointer" : "default" }}
    >
      <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center text-lg font-bold flex-shrink-0 border-2 border-[#6366f1]/20 bg-[#6366f1]/10 text-[#6366f1]">
        {member?.pfp
          ? <img src={member.pfp} alt={name} className="w-full h-full object-cover" />
          : name?.[0]?.toUpperCase()
        }
      </div>
      <p className="text-lab-text dark:text-lab-dark-text text-xs font-medium text-center leading-tight">{name}</p>
      {member && (
        <p className="text-[#6366f1] text-xs opacity-0 group-hover:opacity-100 transition-opacity">
          View →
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
      backgroundColor: "var(--color-lab-dark-card, #1c1c28)",
      border: "1px solid rgba(99,102,241,0.3)",
      borderRadius: "12px",
      color: "#f0f0f8",
      fontSize: "12px",
    },
    cursor: { fill: "rgba(99,102,241,0.05)" },
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 20 }}
        transition={{ type: "spring", damping: 22, stiffness: 280 }}
        className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
        style={{ maxHeight: "90vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        {loading ? (
          <div className="flex items-center justify-center h-60">
            <p className="text-sm text-lab-muted">Loading profile...</p>
          </div>
        ) : (
          <>
            {/* Cover */}
            <div
              className="h-32 w-full relative flex-shrink-0"
              style={{
                background: fresh?.cover
                  ? `url(${fresh.cover}) center/cover no-repeat`
                  : "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(99,102,241,0.05))",
              }}
            >
              <div className="absolute inset-0 bg-black/30" />
              <button
                onClick={onClose}
                className="absolute top-3 right-3 z-10 p-2 rounded-xl bg-black/50 border border-white/10 text-white/70 hover:text-white transition-all"
              >
                <X size={14} />
              </button>
              {/* Score badge */}
              <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-[#6366f1]/20 border border-[#6366f1]/30 backdrop-blur-sm">
                <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">Score</p>
                <p className="text-xl font-bold text-white">{score}</p>
              </div>
            </div>

            <div className="px-6 pb-6">
              {/* PFP */}
              <div className="relative z-10 -mt-9 mb-3">
                <div className="w-[72px] h-[72px] rounded-full overflow-hidden flex items-center justify-center text-2xl font-bold bg-[#6366f1]/20 text-[#6366f1] border-4 border-white dark:border-lab-dark-card">
                  {fresh?.pfp
                    ? <img src={fresh.pfp} alt={fresh.name} className="w-full h-full object-cover" />
                    : fresh?.name?.[0]
                  }
                </div>
              </div>

              {/* Name + role */}
              <div className="mb-5">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text">{fresh?.name}</h2>
                  <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-400" : "bg-gray-400"}`} />
                </div>
                <p className="text-lab-muted text-sm">{fresh?.role}</p>
                {fresh?.field && (
                  <span className="text-xs font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 px-2.5 py-1 rounded-full mt-2 inline-block">
                    {fresh.field}
                  </span>
                )}
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: "Completed",   value: completed,           color: "text-green-600 dark:text-green-400" },
                  { label: "In Progress", value: inProgress,          color: "text-[#6366f1]" },
                  { label: "Total",       value: memberProjects.length, color: "text-lab-text dark:text-lab-dark-text" },
                ].map((s, i) => (
                  <div key={i} className="rounded-2xl p-3 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-lab-muted text-xs mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Stats button */}
              <button
                onClick={() => setShowStats(true)}
                className="w-full flex items-center justify-center gap-2 text-sm font-semibold py-3 rounded-xl transition-all duration-200 mb-4 text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 dark:hover:bg-[#6366f1]/25"
              >
                <BarChart2 size={14} /> View Performance Stats
              </button>

              {/* Bio */}
              {fresh?.bio && (
                <div className="rounded-2xl p-4 mb-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">About</p>
                  <p className="text-lab-muted leading-relaxed text-sm">{fresh.bio}</p>
                </div>
              )}

              {/* Status */}
              <div className="rounded-2xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Status</p>
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-green-400" : "bg-gray-400"}`} />
                  <p className="text-lab-text dark:text-lab-dark-text text-sm font-medium">
                    {isOnline ? "Currently Active" : "Away"}
                  </p>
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
            className="fixed inset-0 z-[80] flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowStats(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: "90vh", overflowY: "auto" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src={xenaParty} alt="XENA"
                    className="w-10 h-10 rounded-full border border-[#6366f1]/20" />
                  <div>
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Performance</p>
                    <p className="text-lab-text dark:text-lab-dark-text font-bold">{fresh?.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Total Score</p>
                  <p className="text-3xl font-bold text-lab-text dark:text-lab-dark-text">{score}</p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Project Breakdown</p>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={statsData} barSize={36}>
                    <XAxis dataKey="name" stroke="transparent"
                      tick={{ fill: "#6b7280", fontSize: 10 }} />
                    <YAxis stroke="transparent"
                      tick={{ fill: "#6b7280", fontSize: 10 }}
                      allowDecimals={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mb-6">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Skill Radar</p>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(99,102,241,0.15)" />
                    <PolarAngleAxis dataKey="subject"
                      tick={{ fill: "#6b7280", fontSize: 10 }} />
                    <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15}
                      dot={{ fill: "#6366f1", r: 3 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { label: "Completed ×10", value: completed * 10,                            color: "text-green-600 dark:text-green-400" },
                  { label: "Active ×3",     value: inProgress * 3,                            color: "text-[#6366f1]" },
                  { label: "Rate Bonus",    value: score - completed * 10 - inProgress * 3,   color: "text-indigo-400" },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl p-3 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <p className={`text-xl font-bold ${s.color}`}>+{s.value}</p>
                    <p className="text-lab-muted text-xs mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setShowStats(false)}
                className="w-full text-sm font-medium py-3 rounded-xl transition-all duration-200 text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                Close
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
    progress >= 30  ? "#818cf8" : "#9ca3af"

  const statusBadge = {
    "Completed":   "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20",
    "In Progress": "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20",
    "Queued":      "text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border",
  }

  return (
    <>
      <AnimatePresence>
        {!selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 28 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: "92vh", overflowY: "auto" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* ── TOP BANNER ── */}
              <div className="relative px-6 pt-6 pb-4 border-b border-lab-border dark:border-lab-dark-border">
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-2 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all"
                >
                  <X size={14} />
                </button>

                {/* Tag + type + status */}
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <span className="text-xs text-lab-muted font-medium">
                    #{String(project.tag).padStart(3, "0")}
                  </span>
                  <span className="text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border px-2.5 py-0.5 rounded-full text-xs font-medium">
                    {project.type}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ml-auto ${statusBadge[project.status] || statusBadge["Queued"]}`}>
                    {project.status}
                  </span>
                </div>

                {/* Icon + Title */}
                <div className="flex items-center gap-3 pr-10">
                  <span className="text-2xl">{getProjectIcon(project.type)}</span>
                  <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text leading-tight">
                    {project.title}
                  </h2>
                </div>
              </div>

              <div className="px-6 py-5 flex flex-col gap-4">

                {/* ── PROGRESS ── */}
                <div className="rounded-2xl p-5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Progress</p>
                  <div className="flex items-center gap-6">
                    <div className="relative flex-shrink-0">
                      <ProgressRing percent={progress} />
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{progress}%</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between mb-2">
                        <span className="text-xs text-lab-muted">Completion</span>
                        <span className="text-xs font-semibold" style={{ color: progressColor }}>{progress}%</span>
                      </div>
                      <div className="w-full rounded-full h-2 bg-lab-border dark:bg-lab-dark-border">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                          className="h-2 rounded-full bg-[#6366f1]"
                          style={progress >= 100 ? { background: "#4ade80" } : {}}
                        />
                      </div>
                      <p className="text-lab-muted text-xs mt-2">
                        {progress === 0 ? "Starting soon..." :
                         progress < 30  ? "Getting started." :
                         progress < 60  ? "Work in motion." :
                         progress < 100 ? "Almost there!" : "All done!"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ── PROJECT DETAILS ── */}
                {(project.description || project.deliverables || project.price || project.timeline) && (
                  <div className="rounded-2xl p-5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Project Details</p>
                    <div className="flex flex-col gap-3">
                      {project.description && (
                        <div>
                          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Description</p>
                          <p className="text-lab-muted text-sm leading-relaxed">{project.description}</p>
                        </div>
                      )}
                      {project.deliverables && (
                        <div>
                          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Deliverables</p>
                          <p className="text-lab-muted text-sm leading-relaxed">{project.deliverables}</p>
                        </div>
                      )}
                      <div className="flex gap-3 flex-wrap">
                        {project.price && (
                          <div className="flex-1 min-w-0 rounded-xl p-3 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
                            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Price</p>
                            <p className="text-green-600 dark:text-green-400 font-bold text-sm">{project.price}</p>
                          </div>
                        )}
                        {project.timeline && (
                          <div className="flex-1 min-w-0 rounded-xl p-3 bg-[#6366f1]/5 dark:bg-[#6366f1]/10 border border-[#6366f1]/15">
                            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Timeline</p>
                            <p className="text-[#6366f1] font-bold text-sm">{project.timeline}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── ASSIGNED TEAM ── */}
                <div className="rounded-2xl p-5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <div className="flex items-center gap-2 mb-4">
                    <img src={xenaFocused} alt="XENA"
                      className="w-5 h-5 rounded-full border border-[#6366f1]/20" />
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Working on this</p>
                  </div>

                  {membersLoading ? (
                    <p className="text-sm text-lab-muted">Loading team...</p>
                  ) : assignedNames.length === 0 ? (
                    <p className="text-sm text-lab-muted">No members assigned yet.</p>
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
                    <p className="text-xs text-lab-muted mt-3">Tap a member to see their profile.</p>
                  )}
                </div>

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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