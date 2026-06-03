import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from "firebase/firestore"
import { signOut, onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import ApproveModal from "../components/studio/ApproveModal"
import DeliveredModal from "../components/DeliveredModal"
import { Clock, CheckCircle, Layers, Users, AlertCircle, ChevronRight, Copy, Check } from "lucide-react"

import xenaWelcome from "../assets/welcome.png"
import xenaSleepy from "../assets/sleepy.png"
import xenaCelebrate from "../assets/celebrate.png"
import xenaWorried from "../assets/worried.png"
import xenaLoading from "../assets/loading.png"
import xenaStrict from "../assets/strict.png"

const ADMIN_EMAIL = "xaninstudio@gmail.com"

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-lab-bg dark:bg-lab-dark-bg">
      <div className="text-center">
        <img src={xenaLoading} className="w-12 h-12 rounded-full mx-auto mb-4 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-gray-400">Loading...</p>
      </div>
    </div>
  )
}

function StatCard({ label, value, color, icon: Icon }) {
  return (
    <div className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-lab-muted uppercase tracking-wider">{label}</p>
        {Icon && <Icon size={15} className="text-lab-muted" />}
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

// ─── Client View ──────────────────────────────────────────────────────────────
function ClientView({ user, projects, clientProfile }) {
  const navigate = useNavigate()
  const [selectedProject, setSelectedProject] = useState(null)

  const approvedProjects = projects.filter(p => p.approved)
  const pendingProjects = projects.filter(p => !p.approved)
  const completedProjects = approvedProjects.filter(p => p.status === "Completed")
  const activeProjects = approvedProjects.filter(p => p.status !== "Completed")

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-4">
            <img src={xenaWelcome} className="w-10 h-10 rounded-full flex-shrink-0"
              style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
            <div className="flex-1">
              <h1 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">
                Welcome back{clientProfile?.clientName ? `, ${clientProfile.clientName}` : ''}
              </h1>
              <p className="text-sm text-lab-muted">{user?.email}</p>
            </div>
          </div>
        </motion.div>

        {/* Stats or Status Banner */}
        {projects.length > 1 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-3 gap-4 mb-8">
            <StatCard label="Total" value={projects.length} color="text-lab-text dark:text-lab-dark-text" icon={Layers} />
            <StatCard label="Active" value={activeProjects.length} color="text-[#6366f1]" icon={CheckCircle} />
            <StatCard label="Pending" value={pendingProjects.length} color="text-amber-500" icon={Clock} />
          </motion.div>
        )}

        {projects.length <= 1 && projects.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl p-4 mb-8 bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 flex items-center gap-3"
          >
            <div className="w-2 h-2 rounded-full bg-[#6366f1] animate-pulse flex-shrink-0" />
            <p className="text-sm text-[#6366f1] font-medium">
              Your project is currently <strong>{projects[0]?.status}</strong> — {projects[0]?.progress ?? 0}% complete
            </p>
          </motion.div>
        )}

        {/* Empty state */}
        {projects.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <img src={xenaWelcome} className="w-14 h-14 rounded-full mx-auto mb-4" style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
            <p className="font-semibold text-lab-text dark:text-lab-dark-text mb-1">You're all set!</p>
            <p className="text-sm text-lab-muted mb-6">Master Kaizo will add your project soon. Here's what happens next:</p>
            <div className="flex flex-col gap-2 text-left max-w-xs mx-auto">
              {["Project gets added & assigned to the team", "You'll see live progress updates here", "Delivered & ready for your review"].map((step, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#6366f1]/10 border border-[#6366f1]/20 text-[#6366f1] text-xs flex items-center justify-center font-bold flex-shrink-0">{i + 1}</div>
                  <p className="text-xs text-lab-muted">{step}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Pending */}
        {pendingProjects.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }} className="mb-6">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock size={12} /> Pending Review
            </p>
            <div className="flex flex-col gap-3">
              {pendingProjects.map((project, i) => (
                <div key={project.id}
                  className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-amber-200 dark:border-amber-500/20 flex items-center gap-4">
                  <img src={xenaSleepy} className="w-9 h-9 rounded-full flex-shrink-0"
                    style={{ border: "1px solid rgba(245,158,11,0.3)" }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                    <p className="text-xs text-lab-muted">{project.type}</p>
                  </div>
                  <span className="text-xs font-medium text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-500/20 flex-shrink-0">
                    Pending
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Active */}
        {activeProjects.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }} className="mb-6">
            <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-3 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] animate-pulse" />
              Active Projects
            </p>
            <div className="flex flex-col gap-3">
              {activeProjects.map((project, i) => (
                <motion.div key={project.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => navigate("/projects")}
                  className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/40 dark:hover:border-[#6366f1]/40 cursor-pointer transition-all duration-200 group">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{getProjectIcon(project.type)}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                        <p className="text-xs text-lab-muted">{project.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 px-2.5 py-1 rounded-full">
                        {project.status}
                      </span>
                      <ChevronRight size={14} className="text-lab-muted group-hover:text-[#6366f1] transition-colors" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-lab-muted">Progress</span>
                      <span className="font-medium text-[#6366f1]">{project.progress ?? 0}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${project.progress ?? 0}%` }}
                        transition={{ duration: 1, delay: i * 0.06 + 0.2 }}
                        className="h-full rounded-full bg-[#6366f1]" />
                    </div>
                  </div>

                  {/* Deadline */}
                  {project.deadline && (
                    <p className="text-xs text-lab-muted mt-2">
                      📅 Deadline: {new Date(project.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  )}

                  {Array.isArray(project.assignedTo) && project.assignedTo.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-3">
                      <Users size={11} className="text-lab-muted" />
                      <p className="text-xs text-lab-muted">{project.assignedTo.join(', ')}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Completed */}
        {completedProjects.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}>
            <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <CheckCircle size={12} /> Completed
            </p>
            <div className="flex flex-col gap-3">
              {completedProjects.map((project, i) => (
                <motion.div key={project.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => setSelectedProject(project)}
                  className="rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-green-300 dark:hover:border-green-500/30 cursor-pointer transition-all duration-200 group flex h-32">

                  {/* Thumbnail - left */}
                  <div className="w-40 flex-shrink-0 overflow-hidden bg-lab-border dark:bg-lab-dark-border">
                    {project.thumbnail
                      ? <img src={project.thumbnail} alt={project.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      : <div className="w-full h-full flex items-center justify-center text-3xl">
                          {getProjectIcon(project.type)}
                        </div>
                    }
                  </div>

                  {/* Details - right */}
                  <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
                    <div>
                      <p className="text-xs text-lab-muted mb-1">{project.type}</p>
                      <p className="font-semibold text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                      {project.tools?.length > 0 && (
                        <div className="flex gap-1.5 flex-wrap mt-2">
                          {project.tools.slice(0, 3).map(t => (
                            <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border text-lab-muted">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      {project.price
                        ? <span className="text-xs font-medium text-green-600 dark:text-green-400">{project.price}</span>
                        : <span />
                      }
                      <span className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-2.5 py-1 rounded-full border border-green-200 dark:border-green-500/20">
                        Done ✓
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Completed Project Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedProject(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: '90vh', overflowY: 'auto' }}>

              {selectedProject.thumbnail && (
                <div className="h-48 w-full relative">
                  <img src={selectedProject.thumbnail} alt={selectedProject.title}
                    className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <button onClick={() => setSelectedProject(null)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition">
                    ✕
                  </button>
                </div>
              )}

              <div className="p-6 space-y-4">
                {!selectedProject.thumbnail && (
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-green-600 dark:text-green-400">Completed ✓</span>
                    <button onClick={() => setSelectedProject(null)}
                      className="text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">✕</button>
                  </div>
                )}

                <div>
                  <p className="text-xs text-lab-muted mb-1">#{String(selectedProject.tag).padStart(3, "0")} · {selectedProject.type}</p>
                  <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">{selectedProject.title}</h2>
                </div>

                {selectedProject.process && (
                  <div className="rounded-xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">How It Was Done</p>
                    <p className="text-sm text-lab-text dark:text-lab-dark-text leading-relaxed">{selectedProject.process}</p>
                  </div>
                )}

                {selectedProject.tools?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Tools Used</p>
                    <div className="flex gap-2 flex-wrap">
                      {selectedProject.tools.map(t => (
                        <span key={t} className="text-xs px-3 py-1 rounded-full bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/20">{t}</span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProject.price && (
                  <div className="flex items-center justify-between py-2 border-t border-lab-border dark:border-lab-dark-border">
                    <p className="text-sm text-lab-muted">Project Value</p>
                    <p className="font-bold text-green-600 dark:text-green-400">{selectedProject.price}</p>
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1">
                  <button onClick={() => navigate(`/project/${selectedProject.id}`)}
                    className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-[#6366f1] hover:bg-[#5254cc] transition">
                    View Full Presentation →
                  </button>
                  {selectedProject.linkUrl && (
                    <a href={selectedProject.linkUrl} target="_blank" rel="noopener noreferrer"
                      className="w-full py-3 rounded-xl text-sm text-center text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 transition">
                      {selectedProject.linkType === "web" ? "🌐 Visit Live Site" :
                       selectedProject.linkType === "video" ? "🎬 Watch Video" :
                       selectedProject.linkType === "design" ? "🎨 View Design" : "Open Link"}
                    </a>
                  )}
                  
                  {/* Review Nudge */}
                  {selectedProject.reviewToken && (
                    <p className="text-xs text-center text-lab-muted mt-2">
                      Happy with the result? <a href={`/review/${selectedProject.id}/${selectedProject.reviewToken}`} className="text-[#6366f1] hover:underline">Leave a review →</a>
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Admin View ───────────────────────────────────────────────────────────────
function AdminView({ user }) {
  const [allProjects, setAllProjects] = useState([])
  const [members, setMembers] = useState([])
  const [clientMap, setClientMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [approvingProject, setApprovingProject] = useState(null)
  const [deliveringProject, setDeliveringProject] = useState(null)
  const [copiedReview, setCopiedReview] = useState(null)
  const [filter, setFilter] = useState("all")
  const navigate = useNavigate()

  useEffect(() => { fetchAll() }, [])

  async function fetchAll() {
    try {
      const [pSnap, mSnap, cSnap] = await Promise.all([
        getDocs(collection(db, "projects")),
        getDocs(collection(db, "team")),
        getDocs(collection(db, "clients")),
      ])
      const projects = pSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => !p.portfolioOnly)
      projects.sort((a, b) => {
        if (!a.approved && b.approved) return -1
        if (a.approved && !b.approved) return 1
        return (a.tag || "").toString().localeCompare((b.tag || "").toString())
      })
      const map = {}
      cSnap.docs.forEach(d => { map[d.id] = d.data().clientName || d.id })
      setAllProjects(projects)
      setMembers(mSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setClientMap(map)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function handleApprove(id, assignedMembers) {
    await updateDoc(doc(db, "projects", id), { approved: true, assignedTo: assignedMembers })
    setApprovingProject(null)
    fetchAll()
  }

  async function copyReviewLink(project) {
    let token = project.reviewToken
    if (!token) {
      token = Math.random().toString(36).substring(2, 18)
      await updateDoc(doc(db, "projects", project.id), { reviewToken: token })
    }
    const link = `${window.location.origin}/review/${project.id}/${token}`
    navigator.clipboard.writeText(link)
    setCopiedReview(project.id)
    setTimeout(() => setCopiedReview(null), 2000)
  }

  const pending = allProjects.filter(p => !p.approved)
  const active = allProjects.filter(p => p.approved)
  const grouped = {}
  active.forEach(p => {
    const key = p.clientEmail || "Unknown"
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(p)
  })
  const totalClients = Object.keys(grouped).length

  if (loading) return <LoadingScreen />

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-4">
            <img src={xenaStrict} className="w-10 h-10 rounded-full flex-shrink-0"
              style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
            <div>
              <h1 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">Admin Overview</h1>
              <p className="text-sm text-lab-muted">{user?.email}</p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatCard label="Clients" value={totalClients} color="text-lab-text dark:text-lab-dark-text" icon={Users} />
          <StatCard label="Projects" value={allProjects.length} color="text-lab-text dark:text-lab-dark-text" icon={Layers} />
          <StatCard label="Pending" value={pending.length} color="text-amber-500" icon={Clock} />
          <StatCard label="Active" value={active.length} color="text-green-600 dark:text-green-400" icon={CheckCircle} />
        </motion.div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { key: "all", label: "All", count: allProjects.length },
            { key: "pending", label: "Pending", count: pending.length },
            { key: "active", label: "Active", count: active.length },
          ].map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`text-xs font-medium px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                filter === f.key
                  ? 'bg-[#6366f1] text-white'
                  : 'bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
              }`}>
              {f.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                filter === f.key ? 'bg-white/20' : 'bg-lab-border dark:bg-lab-dark-border'
              }`}>{f.count}</span>
            </button>
          ))}
        </div>

        {/* Pending */}
        {(filter === "all" || filter === "pending") && pending.length > 0 && (
          <div className="mb-8">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <AlertCircle size={12} /> Awaiting Approval
            </p>
            <div className="flex flex-col gap-3">
              {pending.map((project, i) => (
                <motion.div key={project.id}
                  initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-amber-200 dark:border-amber-500/20">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl flex-shrink-0">{getProjectIcon(project.type)}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                        <p className="text-xs text-lab-muted">{project.clientName || project.clientEmail} · {project.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {project.price && (
                        <span className="text-xs text-green-600 dark:text-green-400 font-medium">{project.price}</span>
                      )}
                      <button onClick={() => setApprovingProject(project)}
                        className="text-xs font-semibold px-4 py-2 rounded-xl bg-[#6366f1] text-white hover:bg-[#5254cc] transition">
                        Approve ✓
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Active grouped by client */}
        {(filter === "all" || filter === "active") && active.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Active by Client · {totalClients} client{totalClients !== 1 ? 's' : ''}
            </p>

            <div className="flex flex-col gap-6">
              {Object.entries(grouped).map(([email, clientProjects], gi) => (
                <motion.div key={email}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: gi * 0.08 }}>

                  {/* Client header */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                      style={{ background: "rgba(99,102,241,0.7)" }}>
                      {(clientMap[email] || email)?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-lab-text dark:text-lab-dark-text">{clientMap[email] || "Client"}</p>
                      <p className="text-xs text-lab-muted">{email}</p>
                    </div>
                    <span className="text-xs text-lab-muted flex-shrink-0">
                      {clientProjects.length} project{clientProjects.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:pl-11">
                    {clientProjects.map((project, i) => (
                      <motion.div key={project.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: gi * 0.08 + i * 0.05 }}
                        onClick={() => navigate("/projects")}
                        className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 cursor-pointer transition-all duration-200 group">

                        <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-base flex-shrink-0">{getProjectIcon(project.type)}</span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                              </div>
                              <p className="text-xs text-lab-muted">#{String(project.tag).padStart(3, "0")} · {project.type}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {Array.isArray(project.assignedTo) && project.assignedTo.length > 0 && (
                              <div className="flex items-center">
                                {project.assignedTo.slice(0, 3).map((name, idx) => (
                                  <div key={idx}
                                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] text-white font-bold bg-[#6366f1]/60"
                                    style={{ marginLeft: idx > 0 ? '-6px' : '0', border: '2px solid white' }}
                                    title={name}>{name[0]}</div>
                                ))}
                              </div>
                            )}
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                              project.status === "Completed" ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20" :
                              project.status === "In Progress" ? "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20" :
                              "text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border"
                            }`}>
                              {project.status}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-3">
                          <div className="flex justify-between text-xs">
                            <span className="text-lab-muted">Progress</span>
                            <span className="font-medium text-[#6366f1]">{project.progress ?? 0}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${project.progress ?? 0}%` }}
                              transition={{ duration: 1, delay: gi * 0.08 + i * 0.05 + 0.2 }}
                              className="h-full rounded-full bg-[#6366f1]" />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap" onClick={e => e.stopPropagation()}>
                          {project.status === "Completed" && !project.delivered && (
                            <button onClick={() => setDeliveringProject(project)}
                              className="text-xs font-medium px-3 py-1.5 rounded-lg text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:bg-green-100 dark:hover:bg-green-500/20 transition">
                              ★ Mark Delivered
                            </button>
                          )}
                          {project.delivered && (
                            <button onClick={() => copyReviewLink(project)}
                              className={`text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                                copiedReview === project.id
                                  ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20'
                                  : 'text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20 hover:bg-[#6366f1]/15'
                              }`}>
                              {copiedReview === project.id
                                ? <><Check size={11} /> Copied</>
                                : <><Copy size={11} /> Copy Review Link</>
                              }
                            </button>
                          )}
                          {project.price && (
                            <span className="text-xs text-lab-muted ml-auto">{project.price}</span>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {allProjects.length === 0 && (
          <div className="rounded-2xl p-12 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <img src={xenaSleepy} className="w-12 h-12 rounded-full mx-auto mb-4"
              style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
            <p className="font-medium text-lab-text dark:text-lab-dark-text mb-1">No projects yet</p>
            <p className="text-sm text-lab-muted">Create invites from Studio to get started 🐾</p>
          </div>
        )}

        {approvingProject && (
          <ApproveModal 
            project={approvingProject} 
            members={members}
            onApprove={handleApprove} 
            onClose={() => setApprovingProject(null)}
            currentUserName={user?.displayName || user?.email} 
          />
        )}
        {deliveringProject && (
          <DeliveredModal project={deliveringProject}
            onClose={() => setDeliveringProject(null)}
            onDone={() => { setDeliveringProject(null); fetchAll() }} />
        )}
      </div>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function ClientDashboard() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [user, setUser] = useState(null)
  const [clientProfile, setClientProfile] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate("/login"); return }
      setUser(u)
      if (u.email === ADMIN_EMAIL) {
        setIsAdmin(true); setAuthorized(true); setLoading(false); return
      }
      try {
        const clientSnap = await getDoc(doc(db, "clients", u.email))
        if (clientSnap.exists()) {
          setAuthorized(true)
          setClientProfile(clientSnap.data())
          const q = query(collection(db, "projects"), where("clientEmail", "==", u.email))
          const snap = await getDocs(q)
          setProjects(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        } else {
          setAuthorized(false)
        }
      } catch (err) { console.error(err) }
      finally { setLoading(false) }
    })
    return () => unsub()
  }, [])

  async function handleLogout() {
    await signOut(auth)
    navigate("/login")
  }

  if (loading) return <LoadingScreen />

  if (!authorized) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center text-center px-6">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-sm">
        <img src={xenaWorried} className="w-16 h-16 rounded-full mx-auto mb-6"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Access Denied</h2>
        <p className="text-lab-muted text-sm mb-8 leading-relaxed">
          You don't have an invite yet. Ask Master Kaizo for one or check out the portfolio. 🐾
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={handleLogout}
            className="px-5 py-2.5 text-sm font-medium rounded-xl border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
            Sign Out
          </button>
          <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
            className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[#6366f1] text-white hover:bg-[#5254cc] transition">
            View Portfolio →
          </a>
        </div>
      </motion.div>
    </div>
  )

  if (isAdmin) return <AdminView user={user} />
  return <ClientView user={user} projects={projects} clientProfile={clientProfile} />
}