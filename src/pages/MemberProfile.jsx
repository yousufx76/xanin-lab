import { useEffect, useState } from "react"
import { db } from "../firebase"
import { doc, getDoc, collection, getDocs } from "firebase/firestore"
import { useParams, useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from "recharts"
import { ChevronLeft, BarChart2, Wifi, WifiOff } from "lucide-react"
import xenaHappy from "../assets/welcome.png"
import xenaParty from "../assets/party.png"
import xenaLoading from "../assets/loading.png"

export default function MemberProfile() {
  const { memberId } = useParams()
  const navigate = useNavigate()
  const [member, setMember] = useState(null)
  const [projects, setProjects] = useState([])
  const [allProjects, setAllProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showStats, setShowStats] = useState(false)
  const isXena = memberId === "xena"

  useEffect(() => {
    if (isXena) { setLoading(false); return }
    fetchMember()
  }, [memberId])

  async function fetchMember() {
    try {
      const snap = await getDoc(doc(db, "team", memberId))
      if (!snap.exists()) { setLoading(false); return }
      const data = { id: snap.id, ...snap.data() }
      setMember(data)
      const pSnap = await getDocs(collection(db, "projects"))
      const all = pSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.approved)
      setAllProjects(all)
      setProjects(all.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(data.name)))
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  function calcScore(memberName, projectList) {
    const assigned = projectList.filter(p => Array.isArray(p.assignedTo) && p.assignedTo.includes(memberName))
    const completed = assigned.filter(p => p.status === "Completed").length
    const inProgress = assigned.filter(p => p.status === "In Progress").length
    const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
    return (completed * 10) + (inProgress * 3) + Math.round(rate)
  }

  const score = member ? calcScore(member.name, allProjects) : 0
  const completed = projects.filter(p => p.status === "Completed").length
  const inProgress = projects.filter(p => p.status === "In Progress").length
  const queued = projects.filter(p => p.status === "Queued").length

  const statsData = [
    { name: "Done", value: completed },
    { name: "Active", value: inProgress },
    { name: "Queued", value: queued },
    { name: "Total", value: projects.length },
  ]
  const radarData = [
    { subject: "Output", value: Math.min(completed * 20, 100) },
    { subject: "Activity", value: Math.min(projects.length * 15, 100) },
    { subject: "Progress", value: Math.min(inProgress * 25, 100) },
    { subject: "Score", value: Math.min(score * 2, 100) },
    { subject: "Rate", value: projects.length > 0 ? Math.round((completed / projects.length) * 100) : 0 },
  ]

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading profile...</p>
      </div>
    </div>
  )

  // XENA special profile
  if (isXena) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg">
      {/* Cover */}
      <div className="h-36 w-full relative"
        style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(99,102,241,0.03) 100%)' }}>
        <button onClick={() => navigate("/team")}
          className="absolute top-4 left-4 flex items-center gap-1.5 text-xs font-medium text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition z-10">
          <ChevronLeft size={14} /> Back
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-6 pb-16">
        <div className="flex items-end justify-between -mt-10 mb-5">
          <img src={xenaHappy} className="w-20 h-20 rounded-full flex-shrink-0"
            style={{ border: '3px solid white', boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }} />
          <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/20 flex items-center gap-1.5">
            <Wifi size={9} /> Always Active
          </span>
        </div>

        <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-0.5">XENA</h1>
        <p className="text-sm text-lab-muted mb-1">Lab Guide & Client Onboarding</p>
        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 inline-block mb-6">
          AI Unit
        </span>

        <div className="space-y-3">
          <div className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">About</p>
            <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">
              Hi~ I'm XENA! 🐾 I'm the AI guide of XANIN LAB. My job is to help clients navigate the agreement flow, understand their projects, and feel at home inside the lab. I'm always active and always happy to help!
            </p>
          </div>

          <div className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Status</p>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
              <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text">Always Active · Never offline</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  if (!member) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <p className="text-sm text-lab-muted">Member not found</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg">

      {/* Cover */}
      <div className="h-36 sm:h-44 w-full relative overflow-hidden"
        style={{
          background: member.cover
            ? `url(${member.cover}) center/cover no-repeat`
            : 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(99,102,241,0.02) 100%)',
        }}>
        {member.cover && <div className="absolute inset-0 bg-black/30" />}
        <button onClick={() => navigate("/team")}
          className="absolute top-4 left-4 flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white transition z-10 bg-black/20 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-white/10">
          <ChevronLeft size={14} /> Back
        </button>
        <div className="absolute top-4 right-4 z-10 px-3 py-1.5 rounded-xl bg-[#6366f1]/20 backdrop-blur-sm border border-[#6366f1]/30">
          <p className="text-[10px] text-white/60 uppercase tracking-wider">Score</p>
          <p className="text-lg font-bold text-white">{score}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 pb-16">

        {/* PFP + info */}
        <div className="flex items-end justify-between -mt-10 mb-5">
          <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-2xl font-bold text-white flex-shrink-0"
            style={{
              background: member.pfp ? 'transparent' : 'rgba(99,102,241,0.5)',
              border: '3px solid white',
              boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
            }}>
            {member.pfp
              ? <img src={member.pfp} alt={member.name} className="w-full h-full object-cover" />
              : member.name?.[0]}
          </div>
          <div className="flex items-center gap-1.5">
            {member.active
              ? <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/20 flex items-center gap-1">
                  <Wifi size={9} /> Active
                </span>
              : <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-lab-bg dark:bg-lab-dark-bg text-lab-muted border border-lab-border dark:border-lab-dark-border flex items-center gap-1">
                  <WifiOff size={9} /> Away
                </span>
            }
          </div>
        </div>

        <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-0.5">{member.name}</h1>
        <p className="text-sm text-lab-muted mb-1">{member.role}</p>
        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 inline-block mb-6">
          {member.field}
        </span>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: 'Completed', value: completed, color: 'text-green-600 dark:text-green-400' },
            { label: 'Active', value: inProgress, color: 'text-[#6366f1]' },
            { label: 'Total', value: projects.length, color: 'text-lab-text dark:text-lab-dark-text' },
          ].map((s, i) => (
            <div key={i} className="rounded-2xl p-4 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-lab-muted mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Stats button */}
        <button onClick={() => setShowStats(true)}
          className="w-full py-2.5 rounded-xl text-sm font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition mb-4 flex items-center justify-center gap-2">
          <BarChart2 size={14} /> View Performance Stats
        </button>

        <div className="space-y-3">
          {/* Bio */}
          {member.bio && (
            <div className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">About</p>
              <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{member.bio}</p>
            </div>
          )}

          {/* Projects */}
          {projects.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
              <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Projects</p>
              </div>
              <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
                {projects.map(p => (
                  <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="text-xs text-lab-muted flex-shrink-0">#{p.tag}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text truncate">{p.title}</p>
                      <p className="text-xs text-lab-muted">{p.type}</p>
                    </div>
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${
                      p.status === "Completed" ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20" :
                      p.status === "In Progress" ? "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20" :
                      "text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border"
                    }`}>
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stats Popup */}
      <AnimatePresence>
        {showStats && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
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
                  <img src={xenaParty} className="w-9 h-9 rounded-full"
                    style={{ border: '2px solid rgba(99,102,241,0.3)' }} />
                  <div>
                    <p className="text-xs text-lab-muted uppercase tracking-wider">Performance</p>
                    <p className="font-bold text-lab-text dark:text-lab-dark-text">{member.name}</p>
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
    </div>
  )
}