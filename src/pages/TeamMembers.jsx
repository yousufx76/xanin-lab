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
import xenaLoading from "../assets/loading.png"
import { X, BarChart2, Crown, Wifi, WifiOff, Mail, Instagram, Youtube } from "lucide-react"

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
          const completed = assigned.filter(p => p.status === "Completed").length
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

  const filtered = activeFilter === "All" ? members : members.filter(m => m.field === activeFilter)

  const m = selectedMember
  const completed = modalProjects.filter(p => p.status === "Completed").length
  const inProgress = modalProjects.filter(p => p.status === "In Progress").length
  const queued = modalProjects.filter(p => p.status === "Queued").length
  const score = m?.score ?? 0
  const isOnline = m?.lastSeen && new Date() - new Date(m.lastSeen) < 10 * 60 * 1000

  const statsData = [
    { name: "Done", value: completed },
    { name: "Active", value: inProgress },
    { name: "Queued", value: queued },
    { name: "Total", value: modalProjects.length },
  ]
  const radarData = [
    { subject: "Output", value: Math.min(completed * 20, 100) },
    { subject: "Activity", value: Math.min(modalProjects.length * 15, 100) },
    { subject: "Progress", value: Math.min(inProgress * 25, 100) },
    { subject: "Score", value: Math.min(score * 2, 100) },
    { subject: "Rate", value: modalProjects.length > 0 ? Math.round((completed / modalProjects.length) * 100) : 0 },
  ]

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading team...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-1">The Team</h1>
          <p className="text-sm text-lab-muted">The people behind the work inside XANIN LAB.</p>
        </motion.div>

        {/* Founder Card */}
        {founder && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            onClick={() => setFounderModal(true)}
            className="rounded-2xl overflow-hidden mb-6 cursor-pointer group border border-amber-200 dark:border-amber-500/25 bg-white dark:bg-lab-dark-card hover:border-amber-300 dark:hover:border-amber-500/40 transition-all duration-200">
            <div className="h-24 w-full relative"
              style={{
                background: founder.cover
                  ? `url(${founder.cover}) center/cover`
                  : 'linear-gradient(135deg, rgba(234,179,8,0.12) 0%, rgba(99,102,241,0.06) 100%)',
              }}>
              <div className="absolute top-3 right-3">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center gap-1.5">
                  <Crown size={11} /> Founder
                </span>
              </div>
            </div>
            <div className="px-5 pb-4 flex items-center gap-4 -mt-7">
              <div className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center text-xl font-bold text-white flex-shrink-0"
                style={{
                  background: founder.pfp ? 'transparent' : 'rgba(234,179,8,0.4)',
                  border: '3px solid white',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
                }}>
                {founder.pfp
                  ? <img src={founder.pfp} alt="Master Kaizo" className="w-full h-full object-cover" />
                  : "K"}
              </div>
              <div className="flex-1 pt-6 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <h3 className="font-bold text-lab-text dark:text-lab-dark-text">{founder.name || "Yousuf Hasan"}</h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30">
                    MASTER KAIZO
                  </span>
                </div>
                <p className="text-xs text-lab-muted">{founder.bio || "Creative Director · XANIN XZ"}</p>
              </div>
              <span className="text-xs text-lab-muted group-hover:text-[#6366f1] transition pt-6 flex-shrink-0">
                View →
              </span>
            </div>
          </motion.div>
        )}

        {/* Filters */}
        <div className="flex gap-2 flex-wrap mb-5">
          {["All", ...fields.map(f => f.name)].map(filter => (
            <button key={filter} onClick={() => setActiveFilter(filter)}
              className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                activeFilter === filter
                  ? 'bg-[#6366f1] text-white'
                  : 'bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
              }`}>
              {filter}
            </button>
          ))}
        </div>

        {/* XENA card */}
        {activeFilter === "All" && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            onClick={() => navigate("/team/xena")}
            className="rounded-2xl overflow-hidden mb-4 cursor-pointer group bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200">
            <div className="h-16 w-full"
              style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(99,102,241,0.03) 100%)' }} />
            <div className="px-4 pb-4 flex items-center gap-3 -mt-6">
              <img src={xenaWelcome} className="w-12 h-12 rounded-full flex-shrink-0"
                style={{ border: '3px solid white', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} />
              <div className="flex-1 pt-5 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className="font-bold text-sm text-lab-text dark:text-lab-dark-text">XENA</h3>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/20">
                    AI Unit
                  </span>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/20 flex items-center gap-1">
                    <Wifi size={9} /> Always Active
                  </span>
                </div>
                <p className="text-xs text-lab-muted">Lab Guide & Client Onboarding</p>
              </div>
              <span className="text-xs text-lab-muted group-hover:text-[#6366f1] transition pt-5 flex-shrink-0">
                View →
              </span>
            </div>
          </motion.div>
        )}

        {/* Members grid */}
        <AnimatePresence mode="wait">
          {filtered.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <p className="text-sm text-lab-muted">No members in this field yet</p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filtered.map((member, i) => {
                const online = member.lastSeen && new Date() - new Date(member.lastSeen) < 10 * 60 * 1000
                const isTop = members.indexOf(member) === 0
                return (
                  <motion.div key={member.id}
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ delay: i * 0.06 }}
                    onClick={() => openMemberModal(member)}
                    className="rounded-2xl overflow-hidden cursor-pointer group bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200 relative">

                    {isTop && (
                      <div className="absolute top-3 left-3 z-10">
                        <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 flex items-center gap-1">
                          <Crown size={9} /> Top
                        </span>
                      </div>
                    )}

                    <div className="h-16 w-full"
                      style={{
                        background: member.cover
                          ? `url(${member.cover}) center/cover`
                          : 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(99,102,241,0.02) 100%)',
                      }} />

                    <div className="px-4 pb-4 flex items-start gap-3 -mt-6">
                      <div className="w-12 h-12 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center text-sm font-bold text-white"
                        style={{
                          background: member.pfp ? 'transparent' : 'rgba(99,102,241,0.5)',
                          border: '3px solid white',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        }}>
                        {member.pfp
                          ? <img src={member.pfp} alt={member.name} className="w-full h-full object-cover" />
                          : member.name?.[0]}
                      </div>
                      <div className="flex-1 pt-5 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                          <h3 className="font-bold text-sm text-lab-text dark:text-lab-dark-text">{member.name}</h3>
                          {online
                            ? <Wifi size={11} className="text-green-500 flex-shrink-0" />
                            : <WifiOff size={11} className="text-lab-muted flex-shrink-0" />
                          }
                        </div>
                        <p className="text-xs text-lab-muted truncate">{member.role}</p>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 mt-1 inline-block">
                          {member.field}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 pb-3 flex items-center justify-between border-t border-lab-border dark:border-lab-dark-border pt-3">
                      <span className="text-xs text-lab-muted">#{members.indexOf(member) + 1} ranked</span>
                      <span className="text-xs font-semibold text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 px-2.5 py-1 rounded-full">
                        {member.score} pts
                      </span>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Founder Modal */}
      <AnimatePresence>
        {founderModal && founder && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
            onClick={() => setFounderModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-amber-200 dark:border-amber-500/25"
              style={{ maxHeight: '90vh', overflowY: 'auto' }}>

              <div className="h-28 w-full relative"
                style={{
                  background: founder.cover
                    ? `url(${founder.cover}) center/cover no-repeat`
                    : 'linear-gradient(135deg, rgba(234,179,8,0.12) 0%, rgba(99,102,241,0.06) 100%)',
                }}>
                <button onClick={() => setFounderModal(false)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 transition">
                  <X size={14} />
                </button>
                <div className="absolute top-3 left-3">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 backdrop-blur-sm text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
                    <Crown size={11} /> Founder
                  </span>
                </div>
              </div>

              <div className="px-5 pb-5">
                <div className="flex items-end justify-between -mt-8 mb-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center text-xl font-bold text-white"
                    style={{
                      background: founder.pfp ? 'transparent' : 'rgba(234,179,8,0.4)',
                      border: '3px solid white',
                    }}>
                    {founder.pfp
                      ? <img src={founder.pfp} alt="Master Kaizo" className="w-full h-full object-cover" />
                      : "K"}
                  </div>
                  <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30">
                    MASTER KAIZO
                  </span>
                </div>

                <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-0.5">
                  {founder.name || "Yousuf Hasan"}
                </h2>
                <p className="text-xs text-lab-muted mb-4">The mind behind XANIN LAB</p>

                {founder.bio && (
                  <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border mb-3">
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">About</p>
                    <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{founder.bio}</p>
                  </div>
                )}

                <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border mb-3">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Contact & Socials</p>
                  <div className="flex flex-wrap gap-2">
                    <a href="mailto:xaninstudio@gmail.com" onClick={e => e.stopPropagation()}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition">
                      <Mail size={11} /> xaninstudio@gmail.com
                    </a>
                    <a href="https://instagram.com/yousufhasanxz" target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition">
                      <Instagram size={11} /> @yousufhasanxz
                    </a>
                    <a href="https://youtube.com/@xaninxz" target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition">
                      <Youtube size={11} /> @xaninxz
                    </a>
                  </div>
                </div>

                <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Brand</p>
                  <p className="font-bold text-lab-text dark:text-lab-dark-text">XANIN XZ</p>
                  <p className="text-xs text-lab-muted mt-0.5">Video Editing · Graphic Design · Web Development</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Member Modal */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
            onClick={() => { setSelectedMember(null); setShowStats(false) }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: '90vh', overflowY: 'auto' }}>

              {modalLoading ? (
                <div className="flex items-center justify-center h-48">
                  <img src={xenaLoading} className="w-10 h-10 rounded-full animate-pulse" />
                </div>
              ) : (
                <>
                  <div className="h-24 w-full relative"
                    style={{
                      background: m?.cover
                        ? `url(${m.cover}) center/cover no-repeat`
                        : 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(99,102,241,0.02) 100%)',
                    }}>
                    <button onClick={() => { setSelectedMember(null); setShowStats(false) }}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 transition">
                      <X size={14} />
                    </button>
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#6366f1]/20 backdrop-blur-sm border border-[#6366f1]/30">
                      <p className="text-xs font-semibold text-white">{score} pts</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <div className="flex items-end justify-between -mt-8 mb-4">
                      <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center text-xl font-bold text-white"
                        style={{
                          background: m?.pfp ? 'transparent' : 'rgba(99,102,241,0.5)',
                          border: '3px solid white',
                        }}>
                        {m?.pfp
                          ? <img src={m.pfp} alt={m.name} className="w-full h-full object-cover" />
                          : m?.name?.[0]}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isOnline
                          ? <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/20 flex items-center gap-1">
                              <Wifi size={9} /> Active
                            </span>
                          : <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-lab-bg dark:bg-lab-dark-bg text-lab-muted border border-lab-border dark:border-lab-dark-border flex items-center gap-1">
                              <WifiOff size={9} /> Away
                            </span>
                        }
                      </div>
                    </div>

                    <div className="mb-4">
                      <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-0.5">{m?.name}</h2>
                      <p className="text-sm text-lab-muted">{m?.role}</p>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1] border border-[#6366f1]/20 mt-1 inline-block">
                        {m?.field}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-4">
                      {[
                        { label: 'Completed', value: completed, color: 'text-green-600 dark:text-green-400' },
                        { label: 'Active', value: inProgress, color: 'text-[#6366f1]' },
                        { label: 'Total', value: modalProjects.length, color: 'text-lab-text dark:text-lab-dark-text' },
                      ].map((s, i) => (
                        <div key={i} className="rounded-xl p-3 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                          <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                          <p className="text-[10px] text-lab-muted mt-0.5">{s.label}</p>
                        </div>
                      ))}
                    </div>

                    <button onClick={() => setShowStats(true)}
                      className="w-full py-2.5 rounded-xl text-sm font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition mb-4 flex items-center justify-center gap-2">
                      <BarChart2 size={14} /> View Performance Stats
                    </button>

                    {m?.bio && (
                      <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border mb-3">
                        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">About</p>
                        <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{m.bio}</p>
                      </div>
                    )}

                    {modalProjects.length > 0 && (
                      <div className="rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border overflow-hidden">
                        <div className="px-4 py-3 border-b border-lab-border dark:border-lab-dark-border">
                          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Projects</p>
                        </div>
                        <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
                          {modalProjects.map(p => (
                            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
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
            className="fixed inset-0 z-[60] flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm"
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
                  <img src={xenaParty} className="w-9 h-9 rounded-full flex-shrink-0"
                    style={{ border: '2px solid rgba(99,102,241,0.3)' }} />
                  <div>
                    <p className="text-xs text-lab-muted uppercase tracking-wider">Performance</p>
                    <p className="font-bold text-lab-text dark:text-lab-dark-text">{m?.name}</p>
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