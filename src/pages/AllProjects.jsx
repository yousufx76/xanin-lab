import { useEffect, useState } from "react"
import { db, auth } from "../firebase"
import { collection, getDocs, orderBy, query, doc, getDoc, where } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { motion, AnimatePresence } from "framer-motion"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis
} from "recharts"
import xenaFocused from "../assets/focused.png"
import xenaParty from "../assets/party.png"
import xenaLoading from "../assets/loading.png"
import { getProjectIcon } from "../utils/projectIcon"
import { Layers, Clock, CheckCircle, Activity, ChevronRight, X } from "lucide-react"

// ─── Countdown ────────────────────────────────────────────────────────────────
function useCountdown(deadline) {
  const [timeLeft, setTimeLeft] = useState(null)
  useEffect(() => {
    if (!deadline) return
    function calc() {
      const diff = new Date(deadline) - new Date()
      if (diff <= 0) { setTimeLeft({ expired: true }); return }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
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
        onClick={e => { e.stopPropagation(); setShow(p => !p) }}
        className={`text-xs font-medium px-3 py-1.5 rounded-lg transition flex items-center gap-2 ${timeLeft?.expired
            ? 'text-red-500 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20'
            : 'text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20'
          }`}>
        ⏱ {timeLeft?.expired ? 'Deadline Passed' : 'View Deadline'}
      </button>
      <AnimatePresence>
        {show && timeLeft && !timeLeft.expired && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="overflow-hidden mt-3">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Days', value: timeLeft.days },
                { label: 'Hrs', value: timeLeft.hours },
                { label: 'Min', value: timeLeft.minutes },
                { label: 'Sec', value: timeLeft.seconds },
              ].map((t, i) => (
                <div key={i} className="rounded-xl p-2 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <p className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{String(t.value).padStart(2, '0')}</p>
                  <p className="text-[10px] text-lab-muted">{t.label}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-lab-muted mt-2 text-center">
              {new Date(deadline).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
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
    'Completed': 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20',
    'In Progress': 'text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border-[#6366f1]/20',
    'Queued': 'text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border-lab-border dark:border-lab-dark-border',
  }
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border whitespace-nowrap flex-shrink-0 ${cfg[status] || cfg['Queued']}`}>
      {status}
    </span>
  )
}

// ─── Progress Ring ────────────────────────────────────────────────────────────
function ProgressRing({ percent }) {
  const radius = 54, stroke = 6
  const norm = radius - stroke / 2
  const circ = 2 * Math.PI * norm
  const offset = circ - (percent / 100) * circ
  const color = percent >= 100 ? '#4ade80' : percent >= 60 ? '#6366f1' : percent >= 30 ? '#818cf8' : '#9ca3af'
  return (
    <svg width={radius * 2} height={radius * 2} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={radius} cy={radius} r={norm} fill="none" stroke="rgba(99,102,241,0.1)" strokeWidth={stroke} />
      <motion.circle cx={radius} cy={radius} r={norm} fill="none" stroke={color}
        strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.4, ease: 'easeOut' }} />
    </svg>
  )
}

// ─── Member Card ──────────────────────────────────────────────────────────────
function MemberCard({ name, allMembers, onOpenProfile }) {
  const member = allMembers.find(m => m.name?.toLowerCase() === name?.toLowerCase())
  return (
    <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
      onClick={() => member && onOpenProfile(member)}
      className="flex flex-col items-center gap-2 p-3 rounded-xl border border-lab-border dark:border-lab-dark-border bg-lab-bg dark:bg-lab-dark-bg hover:border-[#6366f1]/30 transition-all"
      style={{ minWidth: '80px', cursor: member ? 'pointer' : 'default' }}>
      <div className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
        style={{ background: member?.pfp ? 'transparent' : 'rgba(99,102,241,0.4)', border: '2px solid rgba(99,102,241,0.2)' }}>
        {member?.pfp
          ? <img src={member.pfp} alt={name} className="w-full h-full object-cover" />
          : name?.[0]?.toUpperCase()}
      </div>
      <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text text-center leading-tight">{name}</p>
      {member && <p className="text-[10px] text-[#6366f1] opacity-0 group-hover:opacity-100 transition">View →</p>}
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
        const snap = await getDoc(doc(db, 'team', member.id))
        if (snap.exists()) setFresh({ id: snap.id, ...snap.data(), score: member.score ?? 0 })
        setMemberProjects((allProjects || []).filter(
          p => Array.isArray(p.assignedTo) && p.assignedTo.includes(member.name)
        ))
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    load()
  }, [member.id])

  const completed = memberProjects.filter(p => p.status === 'Completed').length
  const inProgress = memberProjects.filter(p => p.status === 'In Progress').length
  const score = fresh?.score ?? 0
  const isOnline = fresh?.lastSeen && new Date() - new Date(fresh.lastSeen) < 10 * 60 * 1000

  const statsData = [
    { name: 'Done', value: completed },
    { name: 'Active', value: inProgress },
    { name: 'Total', value: memberProjects.length },
  ]
  const radarData = [
    { subject: 'Output', value: Math.min(completed * 20, 100) },
    { subject: 'Activity', value: Math.min(memberProjects.length * 15, 100) },
    { subject: 'Progress', value: Math.min(inProgress * 25, 100) },
    { subject: 'Score', value: Math.min(score * 2, 100) },
    { subject: 'Rate', value: memberProjects.length > 0 ? Math.round((completed / memberProjects.length) * 100) : 0 },
  ]

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
        style={{ maxHeight: '90vh', overflowY: 'auto' }}>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <img src={xenaLoading} className="w-10 h-10 rounded-full animate-pulse" />
          </div>
        ) : (
          <>
            {/* Cover */}
            <div className="h-28 w-full relative flex-shrink-0"
              style={{
                background: fresh?.cover
                  ? `url(${fresh.cover}) center/cover no-repeat`
                  : 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(99,102,241,0.03))',
              }}>
              <button onClick={onClose}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 transition">
                <X size={14} />
              </button>
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                <p className="text-[10px] text-white/60 uppercase tracking-wider">Score</p>
                <p className="text-lg font-bold text-white">{score}</p>
              </div>
            </div>

            <div className="px-5 pb-5">
              <div className="relative -mt-8 mb-4">
                <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center text-xl font-bold text-white"
                  style={{
                    background: fresh?.pfp ? 'transparent' : 'rgba(99,102,241,0.5)',
                    border: '3px solid white',
                  }}>
                  {fresh?.pfp
                    ? <img src={fresh.pfp} alt={fresh.name} className="w-full h-full object-cover" />
                    : fresh?.name?.[0]}
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">{fresh?.name}</h2>
                  <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                </div>
                <p className="text-sm text-lab-muted">{fresh?.role}</p>
                <span className="text-xs text-[#6366f1] bg-[#6366f1]/10 px-2 py-0.5 rounded-full border border-[#6366f1]/20 mt-1 inline-block">
                  {fresh?.field}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: 'Completed', value: completed, color: 'text-green-600 dark:text-green-400' },
                  { label: 'Active', value: inProgress, color: 'text-[#6366f1]' },
                  { label: 'Total', value: memberProjects.length, color: 'text-lab-text dark:text-lab-dark-text' },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl p-3 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-[10px] text-lab-muted mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>

              <button onClick={() => setShowStats(true)}
                className="w-full py-2.5 rounded-xl text-sm font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition mb-4">
                View Performance Stats →
              </button>

              {fresh?.bio && (
                <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border mb-3">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">About</p>
                  <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{fresh.bio}</p>
                </div>
              )}

              <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Status</p>
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-300 dark:bg-gray-600'}`} />
                  <p className="text-sm text-lab-text dark:text-lab-dark-text">{isOnline ? 'Currently Active' : 'Away'}</p>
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
            className="fixed inset-0 z-[80] flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowStats(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: '90vh', overflowY: 'auto' }}>

              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src={xenaParty} className="w-9 h-9 rounded-full" style={{ border: '2px solid rgba(99,102,241,0.3)' }} />
                  <div>
                    <p className="text-xs text-lab-muted uppercase tracking-wider">Performance</p>
                    <p className="font-bold text-lab-text dark:text-lab-dark-text">{fresh?.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-lab-muted">Total Score</p>
                  <p className="text-2xl font-bold text-lab-text dark:text-lab-dark-text">{score}</p>
                </div>
              </div>

              <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Project Breakdown</p>
              <ResponsiveContainer width="100%" height={150} className="mb-6">
                <BarChart data={statsData} barSize={32}>
                  <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e8e8f0', fontSize: 12 }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>

              <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Skill Radar</p>
              <ResponsiveContainer width="100%" height={190} className="mb-6">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(99,102,241,0.15)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#6b7280', fontSize: 11 }} />
                  <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} dot={{ fill: '#6366f1', r: 3 }} />
                </RadarChart>
              </ResponsiveContainer>

              <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                  { label: 'Completed ×10', value: completed * 10, color: 'text-green-600 dark:text-green-400' },
                  { label: 'Active ×3', value: inProgress * 3, color: 'text-[#6366f1]' },
                  { label: 'Rate Bonus', value: score - completed * 10 - inProgress * 3, color: 'text-lab-muted' },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl p-3 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <p className={`text-lg font-bold ${s.color}`}>+{s.value}</p>
                    <p className="text-[10px] text-lab-muted mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>

              <button onClick={() => setShowStats(false)}
                className="w-full py-2.5 rounded-xl text-sm text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 transition">
                Close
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
    const fn = e => { if (e.key === 'Escape' && !selectedMember) onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [selectedMember])

  const assignedNames = Array.isArray(project.assignedTo) ? project.assignedTo : []
  const progress = project.progress ?? 0

  return (
    <>
      <AnimatePresence>
        {!selectedMember && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
            onClick={onClose}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: '92vh', overflowY: 'auto' }}>

              {/* Header */}
              <div className="p-5 border-b border-lab-border dark:border-lab-dark-border">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl flex-shrink-0">{getProjectIcon(project.type)}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs text-lab-muted">#{String(project.tag).padStart(3, '0')}</span>
                        <span className="text-xs text-lab-muted">·</span>
                        <span className="text-xs text-lab-muted">{project.type}</span>
                      </div>
                      <h2 className="text-lg font-bold text-lab-text dark:text-lab-dark-text leading-tight">{project.title}</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <StatusBadge status={project.status} />
                    <button onClick={onClose}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:bg-lab-border dark:hover:bg-lab-dark-border transition">
                      <X size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* Progress */}
                <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Progress</p>
                  <div className="flex items-center gap-5">
                    <div className="relative flex-shrink-0">
                      <ProgressRing percent={progress} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{progress}%</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-lab-muted">Completion</span>
                        <span className="font-medium text-[#6366f1]">{progress}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }}
                          transition={{ duration: 1.2, ease: 'easeOut' }}
                          className="h-full rounded-full bg-[#6366f1]" />
                      </div>
                      <p className="text-xs text-lab-muted mt-2">
                        {progress === 0 ? 'Starting soon...' :
                          progress < 30 ? 'Getting started' :
                            progress < 60 ? 'Work in motion' :
                              progress < 100 ? 'Almost there!' : 'All done! 🐾'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Details */}
                {(project.description || project.deliverables || project.timeline || project.deadline) && (
                  <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border space-y-3">
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Project Details</p>
                    {project.description && (
                      <div>
                        <p className="text-xs text-lab-muted mb-1">Description</p>
                        <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{project.description}</p>
                      </div>
                    )}
                    {project.deliverables && (
                      <div>
                        <p className="text-xs text-lab-muted mb-1">Deliverables</p>
                        <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{project.deliverables}</p>
                      </div>
                    )}
                    <div className="flex gap-3 flex-wrap">
                      {project.timeline && (
                        <div className="flex-1 min-w-0 rounded-xl p-3 bg-[#6366f1]/5 border border-[#6366f1]/15">
                          <p className="text-xs text-lab-muted mb-1">Timeline</p>
                          <p className="font-bold text-[#6366f1]">{project.timeline}</p>
                        </div>
                      )}
                    </div>
                    {project.deadline && <CountdownDisplay deadline={project.deadline} />}
                  </div>
                )}

                {/* Team */}
                <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <div className="flex items-center gap-2 mb-3">
                    <img src={xenaFocused} className="w-5 h-5 rounded-full" style={{ border: '1px solid rgba(99,102,241,0.3)' }} />
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Working On This</p>
                  </div>
                  {assignedNames.length === 0 ? (
                    <p className="text-sm text-lab-muted">No members assigned yet</p>
                  ) : (
                    <div className="flex gap-2 flex-wrap">
                      {assignedNames.map((name, i) => (
                        <MemberCard key={i} name={name} allMembers={allMembers}
                          onOpenProfile={m => setSelectedMember(m)} />
                      ))}
                    </div>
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
  const [projects, setProjects] = useState([])
  const [allMembers, setAllMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedProject, setSelectedProject] = useState(null)
  const [filter, setFilter] = useState('all')
  const [currentUser, setCurrentUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCurrentUser(u)
      setIsAdmin(u?.email === "xaninstudio@gmail.com")
    })
    return () => unsub()
  }, [])

  async function fetchAll() {
    try {
      const user = auth.currentUser
      const isAdminUser = user?.email === "xaninstudio@gmail.com"
      const q = isAdminUser
        ? query(collection(db, 'projects'), orderBy('tag'))
        : query(collection(db, 'projects'), where('clientEmail', '==', user?.email))
      const snap = await getDocs(q)
      const projectsData = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setProjects(projectsData)
      const mSnap = await getDocs(collection(db, 'team'))
      const approvedProjects = projectsData.filter(p => p.approved)
      const membersData = mSnap.docs.map(d => {
        const m = { id: d.id, ...d.data() }
        const assigned = approvedProjects.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(m.name))
        const completed = assigned.filter(p => p.status === 'Completed').length
        const inProgress = assigned.filter(p => p.status === 'In Progress').length
        const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
        m.score = completed * 10 + inProgress * 3 + Math.round(rate)
        return m
      })
      setAllMembers(membersData)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    if (currentUser !== undefined) fetchAll()
  }, [currentUser])

  const completed = projects.filter(p => p.status === 'Completed').length
  const inProgress = projects.filter(p => p.status === 'In Progress').length
  const queued = projects.filter(p => p.status === 'Queued').length

  const filtered = filter === 'all' ? projects
    : filter === 'active' ? projects.filter(p => p.status === 'In Progress')
      : filter === 'completed' ? projects.filter(p => p.status === 'Completed')
        : projects.filter(p => p.status === 'Queued')

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: '2px solid rgba(99,102,241,0.4)' }} />
        <p className="text-sm text-lab-muted">Loading projects...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-1">{isAdmin ? "All Projects" : "Your Projects"}</h1>
          <p className="text-sm text-lab-muted">{isAdmin ? "Every project running inside XANIN LAB." : "Track your project progress in real time."}</p>
        </motion.div>

        {/* Stats */}
        {isAdmin && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total', value: projects.length, color: 'text-lab-text dark:text-lab-dark-text', icon: Layers },
              { label: 'Queued', value: queued, color: 'text-lab-muted', icon: Clock },
              { label: 'In Progress', value: inProgress, color: 'text-[#6366f1]', icon: Activity },
              { label: 'Completed', value: completed, color: 'text-green-600 dark:text-green-400', icon: CheckCircle },
            ].map((s, i) => (
              <motion.div key={s.label}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-lab-muted">{s.label}</p>
                  <s.icon size={14} className="text-lab-muted" />
                </div>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </motion.div>
            ))}
          </div>
        )}

        {/* Filter */}
        {isAdmin && (
          <div className="flex gap-2 mb-6">
            {[
              { key: 'all', label: 'All', count: projects.length },
              { key: 'active', label: 'In Progress', count: inProgress },
              { key: 'queued', label: 'Queued', count: queued },
              { key: 'completed', label: 'Completed', count: completed },
            ].map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${filter === f.key
                    ? 'bg-[#6366f1] text-white'
                    : 'bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
                  }`}>
                {f.label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${filter === f.key ? 'bg-white/20' : 'bg-lab-border dark:bg-lab-dark-border'
                  }`}>{f.count}</span>
              </button>
            ))}
          </div>
        )}

        {/* List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className="text-lab-muted text-sm">No projects found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((project, i) => (
              <motion.div key={project.id}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedProject(project)}
                className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 cursor-pointer transition-all duration-200 group">

                <div className="flex items-center gap-4">
                  {/* Tag */}
                  <p className="text-xs font-mono font-bold text-[#6366f1] flex-shrink-0 hidden sm:block">
                    #{String(project.tag).padStart(3, '0')}
                  </p>

                  {/* Icon + title */}
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-lg flex-shrink-0">{getProjectIcon(project.type)}</span>
                    <div className="min-w-0">
                      <p className="font-semibold text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                      <p className="text-xs text-lab-muted">{project.type}</p>
                    </div>
                  </div>

                  {/* Member avatars */}
                  {Array.isArray(project.assignedTo) && project.assignedTo.length > 0 && (
                    <div className="hidden sm:flex items-center flex-shrink-0">
                      {project.assignedTo.slice(0, 3).map((name, idx) => {
                        const m = allMembers.find(x => x.name?.toLowerCase() === name?.toLowerCase())
                        return (
                          <div key={idx}
                            className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center text-xs text-white font-bold"
                            style={{
                              background: m?.pfp ? 'transparent' : 'rgba(99,102,241,0.5)',
                              border: '2px solid white',
                              marginLeft: idx > 0 ? '-8px' : '0',
                            }} title={name}>
                            {m?.pfp ? <img src={m.pfp} alt={name} className="w-full h-full object-cover" /> : name?.[0]}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Progress */}
                  <div className="w-20 hidden sm:block flex-shrink-0">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-lab-muted">Progress</span>
                      <span className="text-[#6366f1] font-medium">{project.progress ?? 0}%</span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                      <div className="h-full rounded-full bg-[#6366f1]"
                        style={{ width: `${project.progress ?? 0}%` }} />
                    </div>
                  </div>

                  <StatusBadge status={project.status} />
                  <ChevronRight size={14} className="text-lab-muted group-hover:text-[#6366f1] transition-colors flex-shrink-0" />
                </div>

                {/* Mobile progress */}
                <div className="sm:hidden mt-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-lab-muted">Progress</span>
                    <span className="text-[#6366f1] font-medium">{project.progress ?? 0}%</span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                    <div className="h-full rounded-full bg-[#6366f1]" style={{ width: `${project.progress ?? 0}%` }} />
                  </div>
                </div>

                {/* Client extra details */}
                {!isAdmin && (
                  <div className="mt-4 pt-4 border-t border-lab-border dark:border-lab-dark-border space-y-3">
                    {project.description && (
                      <p className="text-sm text-lab-muted leading-relaxed">{project.description}</p>
                    )}
                    <div className="flex gap-3 flex-wrap">
                      {project.timeline && (
                        <div className="rounded-xl px-3 py-2 bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20">
                          <p className="text-[10px] text-lab-muted mb-0.5">Timeline</p>
                          <p className="text-xs font-semibold text-[#6366f1]">{project.timeline}</p>
                        </div>
                      )}
                      {project.deadline && (
                        <div className="rounded-xl px-3 py-2 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                          <p className="text-[10px] text-lab-muted mb-0.5">Deadline</p>
                          <p className="text-xs font-semibold text-lab-text dark:text-lab-dark-text">
                            {new Date(project.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </p>
                        </div>
                      )}
                      {project.price && (
                        <div className="rounded-xl px-3 py-2 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
                          <p className="text-[10px] text-lab-muted mb-0.5">Value</p>
                          <p className="text-xs font-semibold text-green-600 dark:text-green-400">{project.price}</p>
                        </div>
                      )}
                    </div>
                    {Array.isArray(project.assignedTo) && project.assignedTo.length > 0 && (
                      <div>
                        <p className="text-xs text-lab-muted mb-2">Your project is being handled by</p>
                        <div className="flex gap-2 flex-wrap">
                          {project.assignedTo.map((name, idx) => {
                            const m = allMembers.find(x => x.name?.toLowerCase() === name?.toLowerCase())
                            return (
                              <div key={idx} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                                <div className="w-5 h-5 rounded-full overflow-hidden flex items-center justify-center text-[10px] text-white font-bold flex-shrink-0"
                                  style={{ background: m?.pfp ? 'transparent' : 'rgba(99,102,241,0.5)' }}>
                                  {m?.pfp ? <img src={m.pfp} alt={name} className="w-full h-full object-cover" /> : name?.[0]}
                                </div>
                                <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text">{name}</p>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedProject && (
          <ProjectDetailModal project={selectedProject} allMembers={allMembers}
            allProjects={projects} onClose={() => setSelectedProject(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}