import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from "firebase/firestore"
import { signOut, onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import XenaGuide from "../components/XenaGuide"
import ApproveModal from "../components/studio/ApproveModal"
import DeliveredModal from "../components/DeliveredModal"

import xenaWelcome from "../assets/welcome.png"
import xenaSleepy from "../assets/sleepy.png"
import xenaCelebrate from "../assets/celebrate.png"
import xenaWorried from "../assets/worried.png"
import xenaLoading from "../assets/loading.png"
import xenaStrict from "../assets/strict.png"

const ADMIN_EMAIL = "xaninstudio@gmail.com"

// ─── Shared stat card ─────────────────────────────────────────────────────────
function StatCard({ label, value, color }) {
  return (
    <div className="rounded-2xl p-4 text-center"
      style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
      <p className={`font-lab text-2xl font-bold ${color}`}>{value}</p>
      <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{label}</p>
    </div>
  )
}

// ─── Page header ──────────────────────────────────────────────────────────────
function PageHeader({ label, title, subtitle, xenaImg, accentColor = "bg-green-400", children }) {
  return (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            <img src={xenaImg} alt="XENA" className="w-14 h-14 rounded-full float"
              style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 20px rgba(99,102,241,0.2)" }} />
            <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full ${accentColor} pulse-dot`} />
          </div>
          <div>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-0.5">{label}</p>
            <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">{title}</h1>
            {subtitle && <p className="font-mono-lab text-gray-600 text-xs mt-1 tracking-wide">{subtitle}</p>}
          </div>
        </div>
        {children}
      </div>
    </motion.div>
  )
}

// ─── Client View ──────────────────────────────────────────────────────────────
function ClientView({ user, projects, handleLogout, clientProfile }) {
  const navigate = useNavigate()
  const [selectedProject, setSelectedProject] = useState(null)

  const approvedProjects = projects.filter(p => p.approved)
  const pendingProjects  = projects.filter(p => !p.approved)
  const completedProjects = approvedProjects.filter(p => p.status === "Completed")
  const activeProjects = approvedProjects.filter(p => p.status !== "Completed")

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 max-w-5xl mx-auto relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      <PageHeader
        label="// CLIENT PORTAL"
        title="Your Projects"
        subtitle={user?.email}
        xenaImg={xenaWelcome}
        accentColor="bg-green-400"
      >
        <button onClick={() => navigate("/profile")}
          className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 transition-all hover:scale-105"
          style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.3)" }}>
          {clientProfile?.pfp
            ? <img src={clientProfile.pfp} alt="profile" className="w-full h-full object-cover" />
            : <span className="font-lab text-white text-sm">{user?.email?.[0]?.toUpperCase()}</span>}
        </button>
      </PageHeader>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-3 gap-3 mb-8"
      >
        <StatCard label="TOTAL"     value={projects.length}         color="text-white"      />
        <StatCard label="ACTIVE"    value={activeProjects.length}   color="text-[#6366f1]" />
        <StatCard label="PENDING"   value={pendingProjects.length}  color="text-yellow-400" />
      </motion.div>

      {/* Empty state */}
      {projects.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="rounded-2xl p-12 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <img src={xenaSleepy} alt="XENA" className="w-16 h-16 rounded-full mx-auto mb-4 float"
            style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
          <p className="font-lab text-gray-400 tracking-wide text-lg mb-1">No projects yet~</p>
          <p className="font-mono-lab text-gray-700 text-xs tracking-wide">
            // Master Kaizo will add your project soon 🐾
          </p>
        </motion.div>
      )}

      {/* Pending */}
      {pendingProjects.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
            <p className="font-mono-lab text-yellow-400 text-xs tracking-widest">// PENDING REVIEW</p>
          </div>
          <div className="flex flex-col gap-3">
            {pendingProjects.map((project, i) => (
              <motion.div key={project.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl p-5 flex items-center gap-4"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(234,179,8,0.15)" }}>
                <img src={xenaSleepy} alt="XENA" className="w-12 h-12 rounded-full flex-shrink-0 float"
                  style={{ border: "1px solid rgba(234,179,8,0.3)" }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-lg text-yellow-400">{getProjectIcon(project.type)}</span>
                    <h3 className="font-lab font-bold text-white tracking-wide truncate">{project.title}</h3>
                  </div>
                  <p className="text-gray-600 text-xs">Waiting for Master Kaizo's approval~ 🐾</p>
                </div>
                <span className="font-mono-lab text-xs px-3 py-1.5 rounded-lg text-yellow-400 flex-shrink-0"
                  style={{ background: "rgba(234,179,8,0.08)", border: "1px solid rgba(234,179,8,0.2)" }}>
                  PENDING
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Active Projects */}
      {activeProjects.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] pulse-dot" />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// ACTIVE PROJECTS</p>
          </div>
          <div className="flex flex-col gap-4">
            {activeProjects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => navigate("/projects")}
                className="rounded-2xl p-5 cursor-pointer relative overflow-hidden group"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.2)" }}
                whileHover={{ borderColor: "rgba(99,102,241,0.4)" }}
              >
                {/* Accent line */}
                <div className="absolute left-0 top-4 bottom-4 w-0.5 rounded-full"
                  style={{ background: "linear-gradient(180deg, #6366f1, transparent)" }} />

                <div className="pl-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono-lab text-[#6366f1] text-xs">
                      #{String(project.tag).padStart(3, "0")}
                    </span>
                    <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1]"
                      style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                      {project.status.toUpperCase()}
                    </span>
                    <span className="ml-auto flex items-center gap-1.5 text-xs text-[#6366f1] font-mono-lab">
                      {getProjectIcon(project.type)} {project.type}
                    </span>
                  </div>

                  <h3 className="font-lab text-white font-bold text-lg tracking-wide mb-4">{project.title}</h3>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between mb-1.5">
                      <span className="font-mono-lab text-gray-600 text-xs tracking-widest">PROGRESS</span>
                      <span className="font-mono-lab text-[#6366f1] text-xs">{project.progress ?? 0}%</span>
                    </div>
                    <div className="w-full rounded-full h-1.5" style={{ background: "rgba(99,102,241,0.08)" }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${project.progress ?? 0}%` }}
                        transition={{ duration: 1.2, delay: i * 0.08 + 0.2 }}
                        className="h-1.5 rounded-full"
                        style={{
                          background: "linear-gradient(90deg, #6366f1, #818cf8)",
                          boxShadow: "0 0 8px rgba(99,102,241,0.4)",
                        }}
                      />
                    </div>
                  </div>

                  {/* Members + hint */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {(Array.isArray(project.assignedTo) ? project.assignedTo : []).slice(0, 3).map((member, idx) => (
                        <div key={idx}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs text-white font-bold font-lab"
                          style={{
                            background: "rgba(99,102,241,0.3)",
                            border: "2px solid rgba(10,10,20,1)",
                            marginLeft: idx > 0 ? "-6px" : "0",
                          }}
                          title={member}>
                          {member[0]}
                        </div>
                      ))}
                    </div>
                    <p className="font-mono-lab text-gray-700 text-xs tracking-widest group-hover:text-[#6366f1] transition">
                      // TAP TO VIEW →
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Completed Projects */}
      {completedProjects.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <p className="font-mono-lab text-green-400 text-xs tracking-widest">// COMPLETED</p>
          </div>
          <div className="flex flex-col gap-4">
            {completedProjects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => setSelectedProject(project)}
                className="rounded-2xl overflow-hidden cursor-pointer group"
                style={{ border: "1px solid rgba(74,222,128,0.2)" }}
                whileHover={{ borderColor: "rgba(74,222,128,0.4)" }}
              >
                {project.thumbnail && (
                  <div className="h-36 w-full relative overflow-hidden">
                    <img src={project.thumbnail} alt={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0"
                      style={{ background: "linear-gradient(to bottom, transparent 30%, rgba(10,10,20,0.95))" }} />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                      <h3 className="font-lab text-white font-bold tracking-wide">{project.title}</h3>
                      <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-green-400 flex-shrink-0"
                        style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(74,222,128,0.3)" }}>
                        DONE ✓
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-4" style={{ background: "rgba(10,10,20,0.85)" }}>
                  {!project.thumbnail && (
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-lab text-white font-bold tracking-wide">{project.title}</h3>
                      <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-green-400"
                        style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                        DONE ✓
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1.5 flex-wrap">
                      {project.tools?.slice(0, 3).map(t => (
                        <span key={t} className="font-mono-lab text-xs px-2 py-0.5 rounded-md text-gray-600"
                          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="font-mono-lab text-gray-700 text-xs tracking-widest group-hover:text-green-400 transition">
                      // VIEW →
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Completed Project Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(16px)" }}
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 24 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: "1px solid rgba(74,222,128,0.2)",
                boxShadow: "0 0 60px rgba(74,222,128,0.08)",
                maxHeight: "92vh",
                overflowY: "auto",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {selectedProject.thumbnail && (
                <div className="relative h-52 w-full">
                  <img src={selectedProject.thumbnail} alt={selectedProject.title}
                    className="w-full h-full object-cover" />
                  <div className="absolute inset-0"
                    style={{ background: "linear-gradient(to bottom, rgba(10,10,20,0.2) 0%, rgba(10,10,20,0.95) 100%)" }} />
                  <button onClick={() => setSelectedProject(null)}
                    className="absolute top-3 right-3 font-mono-lab text-gray-300 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                    style={{ background: "rgba(10,10,20,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}>
                    ✕
                  </button>
                  <div className="absolute bottom-3 left-4">
                    <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-green-400"
                      style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(74,222,128,0.25)" }}>
                      COMPLETED ✓
                    </span>
                  </div>
                </div>
              )}

              <div className="px-6 py-5 flex flex-col gap-4">
                {!selectedProject.thumbnail && (
                  <div className="flex items-center justify-between">
                    <span className="font-mono-lab text-green-400 text-xs tracking-widest">// COMPLETED ✓</span>
                    <button onClick={() => setSelectedProject(null)}
                      className="font-mono-lab text-gray-600 hover:text-white text-xs transition">✕</button>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <span className="text-2xl text-green-400">{getProjectIcon(selectedProject.type)}</span>
                  <div>
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest">
                      #{String(selectedProject.tag).padStart(3, "0")} · {selectedProject.type}
                    </p>
                    <h2 className="font-lab text-xl font-bold text-white tracking-wide">{selectedProject.title}</h2>
                  </div>
                </div>

                {selectedProject.process && (
                  <div className="rounded-2xl p-4"
                    style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// HOW IT WAS DONE</p>
                    <p className="text-gray-300 text-sm leading-relaxed">{selectedProject.process}</p>
                  </div>
                )}

                {selectedProject.tools?.length > 0 && (
                  <div className="rounded-2xl p-4"
                    style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// TOOLS USED</p>
                    <div className="flex gap-2 flex-wrap">
                      {selectedProject.tools.map(t => (
                        <span key={t} className="font-mono-lab text-xs px-3 py-1.5 rounded-xl text-white"
                          style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.2)" }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProject.assignedTo?.length > 0 && (
                  <div className="rounded-2xl p-4"
                    style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// WORKED BY</p>
                    <div className="flex gap-2 flex-wrap">
                      {selectedProject.assignedTo.map((name, i) => (
                        <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                          style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
                          <div className="w-6 h-6 rounded-full flex items-center justify-center font-lab text-white text-xs font-bold"
                            style={{ background: "rgba(99,102,241,0.3)" }}>{name[0]}</div>
                          <span className="font-lab text-white text-sm tracking-wide">{name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProject.price && (
                  <div className="flex items-center justify-between px-1">
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// PROJECT VALUE</p>
                    <p className="font-lab text-green-400 font-bold">{selectedProject.price}</p>
                  </div>
                )}

                <div className="flex flex-col gap-2 mt-1">
                  <button
                    onClick={() => navigate(`/project/${selectedProject.id}`)}
                    className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-2xl transition text-white"
                    style={{
                      background: "rgba(99,102,241,0.85)",
                      border: "1px solid rgba(99,102,241,0.5)",
                      boxShadow: "0 0 20px rgba(99,102,241,0.2)",
                    }}>
                    VIEW FULL PRESENTATION →
                  </button>
                  {selectedProject.linkUrl && (
                    <a href={selectedProject.linkUrl} target="_blank" rel="noopener noreferrer"
                      className="w-full font-lab tracking-widest text-sm py-3 rounded-2xl transition text-center text-gray-400 hover:text-white"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                      {selectedProject.linkType === "web"    ? "🌐 VISIT LIVE SITE" :
                       selectedProject.linkType === "video"  ? "🎬 WATCH VIDEO" :
                       selectedProject.linkType === "design" ? "🎨 VIEW DESIGN" : "OPEN LINK"}
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <XenaGuide
        mood="curious"
        message="Hi~ Welcome to your dashboard! 🐾"
        detail="Track all your projects here in real time. Click any active project to see details. Master Kaizo updates your progress personally!"
      />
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
  const active  = allProjects.filter(p => p.approved)
  const grouped = {}
  active.forEach(p => {
    const key = p.clientEmail || "Unknown"
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(p)
  })
  const totalClients = Object.keys(grouped).length

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING CONTROL ROOM...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 max-w-5xl mx-auto relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      <PageHeader
        label="// MASTER KAIZO · CONTROL ROOM"
        title="Admin Overview"
        subtitle={user?.email}
        xenaImg={xenaStrict}
        accentColor="bg-yellow-400"
      >
        <button onClick={() => navigate("/profile")}
          className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 transition-all hover:scale-105"
          style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.3)" }}>
          <span className="font-lab text-white text-sm">K</span>
        </button>
      </PageHeader>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8"
      >
        <StatCard label="CLIENTS"  value={totalClients}       color="text-white"      />
        <StatCard label="PROJECTS" value={allProjects.length} color="text-white"      />
        <StatCard label="PENDING"  value={pending.length}     color="text-yellow-400" />
        <StatCard label="ACTIVE"   value={active.length}      color="text-green-400"  />
      </motion.div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-8">
        {[
          { key: "all",     label: "ALL",     count: allProjects.length },
          { key: "pending", label: "PENDING", count: pending.length     },
          { key: "active",  label: "ACTIVE",  count: active.length      },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className="font-lab tracking-widest text-xs px-4 py-2 rounded-xl transition flex items-center gap-2"
            style={{
              background: filter === f.key ? "rgba(99,102,241,0.85)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${filter === f.key ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
              color: filter === f.key ? "#fff" : "#6b7280",
              boxShadow: filter === f.key ? "0 0 14px rgba(99,102,241,0.25)" : "none",
            }}>
            {f.label}
            <span className="font-mono-lab text-xs opacity-60">{f.count}</span>
          </button>
        ))}
      </div>

      {/* Pending */}
      {(filter === "all" || filter === "pending") && pending.length > 0 && (
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" style={{ boxShadow: "0 0 6px rgba(234,179,8,0.6)" }} />
            <p className="font-mono-lab text-yellow-400 text-xs tracking-widest">// AWAITING APPROVAL</p>
            <div className="flex-1 h-px" style={{ background: "rgba(234,179,8,0.12)" }} />
            <span className="font-mono-lab text-yellow-400 text-xs">{pending.length} PROJECT{pending.length > 1 ? "S" : ""}</span>
          </div>
          <div className="flex flex-col gap-3">
            {pending.map((project, i) => (
              <motion.div key={project.id}
                initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl p-5"
                style={{ background: "rgba(10,10,20,0.85)", border: "1px solid rgba(234,179,8,0.15)" }}>
                <div className="flex items-start gap-4 flex-wrap">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-xl text-yellow-400 flex-shrink-0">{getProjectIcon(project.type)}</span>
                    <div className="min-w-0">
                      <h3 className="font-lab text-white font-bold tracking-wide truncate">{project.title}</h3>
                      <p className="text-gray-600 text-xs">{project.type}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-lab text-white text-sm">{project.clientName || project.clientEmail}</p>
                    {project.price && <p className="font-mono-lab text-green-400 text-xs mt-0.5">{project.price}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-4">
                  <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-gray-500"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                    {project.clientEmail}
                  </span>
                  <div className="flex-1" />
                  <button onClick={() => setApprovingProject(project)}
                    className="font-lab tracking-widest text-xs px-5 py-2 rounded-xl transition text-white"
                    style={{
                      background: "rgba(99,102,241,0.85)",
                      border: "1px solid rgba(99,102,241,0.5)",
                      boxShadow: "0 0 14px rgba(99,102,241,0.2)",
                    }}>
                    APPROVE ✓
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Active grouped by client */}
      {(filter === "all" || filter === "active") && active.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 pulse-dot" />
            <p className="font-mono-lab text-green-400 text-xs tracking-widest">// ACTIVE BY CLIENT</p>
            <div className="flex-1 h-px" style={{ background: "rgba(74,222,128,0.12)" }} />
            <span className="font-mono-lab text-green-400 text-xs">{totalClients} CLIENT{totalClients > 1 ? "S" : ""}</span>
          </div>

          <div className="flex flex-col gap-8">
            {Object.entries(grouped).map(([email, clientProjects], gi) => (
              <motion.div key={email}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: gi * 0.08 }}>
                {/* Client header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-lab text-white font-bold text-sm flex-shrink-0"
                    style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.35)" }}>
                    {(clientMap[email] || email)?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-lab text-white text-sm font-bold tracking-wide">{clientMap[email] || "Client"}</p>
                    <p className="font-mono-lab text-gray-600 text-xs">{email}</p>
                  </div>
                  <div className="flex-1 h-px ml-2" style={{ background: "rgba(99,102,241,0.1)" }} />
                  <span className="font-mono-lab text-gray-600 text-xs">
                    {clientProjects.length} PROJECT{clientProjects.length > 1 ? "S" : ""}
                  </span>
                </div>

                <div className="flex flex-col gap-3 sm:pl-11">
                  {clientProjects.map((project, i) => (
                    <motion.div key={project.id}
                      initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: gi * 0.08 + i * 0.05 }}
                      onClick={() => navigate("/projects")}
                      className="rounded-2xl p-5 cursor-pointer relative overflow-hidden group"
                      style={{ background: "rgba(10,10,20,0.85)", border: "1px solid rgba(99,102,241,0.12)" }}
                      whileHover={{ borderColor: "rgba(99,102,241,0.3)" }}>
                      <div className="absolute left-0 top-4 bottom-4 w-0.5 rounded-full"
                        style={{ background: "linear-gradient(180deg, #6366f1, transparent)" }} />

                      <div className="pl-4">
                        <div className="flex items-start gap-3 flex-wrap mb-3">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <p className="font-mono-lab text-[#6366f1] text-xs font-bold flex-shrink-0">
                              #{String(project.tag).padStart(3, "0")}
                            </p>
                            <span className="text-lg text-[#6366f1] flex-shrink-0">{getProjectIcon(project.type)}</span>
                            <div className="min-w-0">
                              <h3 className="font-lab text-white font-bold tracking-wide truncate">{project.title}</h3>
                              <p className="text-gray-600 text-xs">{project.type}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {Array.isArray(project.assignedTo) && project.assignedTo.length > 0 && (
                              <div className="flex items-center">
                                {project.assignedTo.slice(0, 3).map((name, idx) => (
                                  <div key={idx}
                                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs text-white font-bold font-lab"
                                    style={{
                                      background: "rgba(99,102,241,0.3)",
                                      border: "2px solid rgba(10,10,20,1)",
                                      marginLeft: idx > 0 ? "-6px" : "0",
                                    }}
                                    title={name}>{name[0]}</div>
                                ))}
                              </div>
                            )}
                            <span className={`font-mono-lab text-xs px-2.5 py-1 rounded-lg whitespace-nowrap ${
                              project.status === "Completed"   ? "text-green-400" :
                              project.status === "In Progress" ? "text-[#6366f1]" : "text-gray-500"
                            }`} style={{
                              background: project.status === "Completed"   ? "rgba(74,222,128,0.08)"  :
                                          project.status === "In Progress" ? "rgba(99,102,241,0.1)"   : "rgba(255,255,255,0.04)",
                              border: `1px solid ${
                                project.status === "Completed"   ? "rgba(74,222,128,0.2)"  :
                                project.status === "In Progress" ? "rgba(99,102,241,0.2)"  : "rgba(255,255,255,0.08)"
                              }`,
                            }}>
                              {project.status.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-between mb-1">
                          <span className="font-mono-lab text-gray-700 text-xs tracking-widest">PROGRESS</span>
                          <span className="font-mono-lab text-[#6366f1] text-xs">{project.progress ?? 0}%</span>
                        </div>
                        <div className="w-full rounded-full h-1" style={{ background: "rgba(99,102,241,0.08)" }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${project.progress ?? 0}%` }}
                            transition={{ duration: 1, delay: gi * 0.08 + i * 0.05 + 0.2 }}
                            className="h-1 rounded-full"
                            style={{ background: "linear-gradient(90deg, #6366f1, #818cf8)", boxShadow: "0 0 6px rgba(99,102,241,0.4)" }}
                          />
                        </div>

                        {/* MARK DELIVERED & REVIEW LINK BUTTONS */}
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          {project.status === "Completed" && !project.delivered && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setDeliveringProject(project) }}
                              className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                              style={{
                                background: "rgba(74,222,128,0.08)",
                                border: "1px solid rgba(74,222,128,0.25)",
                                color: "#4ade80",
                              }}>
                              ★ MARK DELIVERED
                            </button>
                          )}
                          {project.delivered && (
                            <button
                              onClick={(e) => { e.stopPropagation(); copyReviewLink(project) }}
                              className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                              style={{
                                background: copiedReview === project.id ? "rgba(74,222,128,0.1)" : "rgba(99,102,241,0.08)",
                                border: `1px solid ${copiedReview === project.id ? "rgba(74,222,128,0.3)" : "rgba(99,102,241,0.2)"}`,
                                color: copiedReview === project.id ? "#4ade80" : "#6366f1",
                              }}>
                              {copiedReview === project.id ? "✓ LINK COPIED" : "⟡ COPY REVIEW LINK"}
                            </button>
                          )}
                        </div>

                        {project.price && (
                          <p className="font-mono-lab text-gray-700 text-xs tracking-widest mt-2">// {project.price}</p>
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
        <div className="rounded-2xl p-12 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <img src={xenaSleepy} alt="XENA" className="w-14 h-14 rounded-full mx-auto mb-4 float"
            style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
          <p className="font-lab text-gray-400 tracking-wide mb-1">No projects yet~</p>
          <p className="font-mono-lab text-gray-700 text-xs tracking-wide">// Create invites from Studio to get started 🐾</p>
        </div>
      )}

      {approvingProject && (
        <ApproveModal
          project={approvingProject}
          members={members}
          onApprove={handleApprove}
          onClose={() => setApprovingProject(null)}
        />
      )}

      {deliveringProject && (
        <DeliveredModal
          project={deliveringProject}
          onClose={() => setDeliveringProject(null)}
          onDone={() => { setDeliveringProject(null); fetchAll() }}
        />
      )}

      <XenaGuide
        mood="strict"
        message="Control room is active, Master Kaizo. 🐾"
        detail="All client projects are visible here. Pending projects need your approval — assign team members and activate them directly."
      />
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function ClientDashboard() {
  const [projects, setProjects]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [isAdmin, setIsAdmin]       = useState(false)
  const [user, setUser]             = useState(null)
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

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING...</p>
      </div>
    </div>
  )

  if (!authorized) return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center text-center px-6">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaWorried} alt="XENA" className="w-20 h-20 rounded-full mx-auto mb-6 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 30px rgba(99,102,241,0.2)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// ACCESS DENIED</p>
        <h2 className="font-lab text-3xl font-bold text-white mb-2 tracking-wide">Not on the list~</h2>
        <p className="text-gray-500 text-sm max-w-sm mx-auto mb-8 leading-relaxed">
          Looks like you don't have an invite yet! Ask Master Kaizo for one or check out the portfolio. 🐾
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={handleLogout}
            className="px-5 py-2.5 text-white text-sm font-lab tracking-wide rounded-xl transition"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
            EXIT
          </button>
          <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
            className="px-5 py-2.5 text-white text-sm font-lab tracking-wide rounded-xl transition"
            style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.4)" }}>
            VIEW PORTFOLIO →
          </a>
        </div>
      </motion.div>
    </div>
  )

  if (isAdmin) return <AdminView user={user} />
  return <ClientView user={user} projects={projects} handleLogout={handleLogout} clientProfile={clientProfile} />
}