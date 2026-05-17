import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, getDocs, query, where, doc, updateDoc } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import CompleteProjectModal from "../components/CompleteProjectModal"
import XenaGuide from "../components/XenaGuide"
import xenaFocused from "../assets/focused.png"
import xenaLoading from "../assets/loading.png"
import xenaSleepy from "../assets/sleepy.png"

export default function MemberProjects() {
  const [member, setMember] = useState(null)
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [completingProject, setCompletingProject] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate("/member-login"); return }
      await fetchMemberAndProjects(u.email)
    })
    return () => unsub()
  }, [])

  async function fetchMemberAndProjects(email) {
    try {
      const mSnap = await getDocs(query(collection(db, "team"), where("email", "==", email)))
      if (mSnap.empty) { navigate("/member-login"); return }
      const memberData = { id: mSnap.docs[0].id, ...mSnap.docs[0].data() }
      setMember(memberData)

      const pSnap = await getDocs(collection(db, "projects"))
      const assigned = pSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(p => p.approved && Array.isArray(p.assignedTo) && p.assignedTo.includes(memberData.name))
        .sort((a, b) => {
          const order = { "In Progress": 0, "Queued": 1, "Completed": 2 }
          return (order[a.status] ?? 3) - (order[b.status] ?? 3)
        })
      setProjects(assigned)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function updateProgress(projectId, value) {
    setUpdatingId(projectId)
    try {
      await updateDoc(doc(db, "projects", projectId), { progress: Number(value) })
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, progress: Number(value) } : p))
    } catch (err) { console.error(err) }
    finally { setUpdatingId(null) }
  }

  async function updateStatus(projectId, value, project) {
    if (value === "Completed") { setCompletingProject(project); return }
    try {
      await updateDoc(doc(db, "projects", projectId), { status: value })
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, status: value } : p))
    } catch (err) { console.error(err) }
  }

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING YOUR PROJECTS...</p>
      </div>
    </div>
  )

  const active    = projects.filter(p => p.status !== "Completed")
  const completed = projects.filter(p => p.status === "Completed")

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 max-w-5xl mx-auto relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-shrink-0">
            <img src={xenaFocused} alt="XENA" className="w-14 h-14 rounded-full float"
              style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 16px rgba(99,102,241,0.2)" }} />
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#6366f1] pulse-dot" />
          </div>
          <div>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-0.5">// MEMBER PORTAL</p>
            <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">My Projects</h1>
            <p className="text-gray-600 text-xs mt-1 font-mono-lab">{member?.name} · {member?.field}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "ASSIGNED",    value: projects.length,  color: "text-white"      },
            { label: "IN PROGRESS", value: active.length,    color: "text-[#6366f1]" },
            { label: "COMPLETED",   value: completed.length, color: "text-green-400"  },
          ].map((s, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl p-4 text-center"
              style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
              <p className={`font-lab text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Empty */}
      {projects.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="rounded-2xl p-12 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <img src={xenaSleepy} alt="XENA" className="w-14 h-14 rounded-full mx-auto mb-4 float"
            style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
          <p className="font-lab text-gray-400 tracking-wide text-lg mb-1">No projects assigned yet~</p>
          <p className="font-mono-lab text-gray-700 text-xs tracking-wide">
            // Master Kaizo will assign you to a project soon 🐾
          </p>
        </motion.div>
      )}

      {/* Active Projects */}
      {active.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] pulse-dot" />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// ACTIVE</p>
          </div>
          <div className="flex flex-col gap-4">
            {active.map((project, i) => (
              <motion.div key={project.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl p-5 relative overflow-hidden"
                style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.15)" }}
              >
                {/* Left accent */}
                <div className="absolute left-0 top-4 bottom-4 w-0.5 rounded-full"
                  style={{ background: "linear-gradient(180deg, #6366f1, transparent)" }} />

                <div className="pl-4">
                  {/* Title row */}
                  <div className="flex items-start gap-3 mb-4">
                    <span className="text-lg text-[#6366f1] flex-shrink-0 mt-0.5">
                      {getProjectIcon(project.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <p className="font-mono-lab text-[#6366f1] text-xs">
                          #{String(project.tag).padStart(3, "0")}
                        </p>
                        <span className={`font-mono-lab text-xs px-2 py-0.5 rounded-lg ${
                          project.status === "In Progress" ? "text-[#6366f1]" : "text-gray-500"
                        }`} style={{
                          background: project.status === "In Progress" ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.04)",
                          border: `1px solid ${project.status === "In Progress" ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.08)"}`,
                        }}>
                          {project.status.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="font-lab text-white font-bold tracking-wide">{project.title}</h3>
                      <p className="text-gray-600 text-xs mt-0.5">{project.type}</p>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between mb-2">
                      <span className="font-mono-lab text-gray-600 text-xs tracking-widest">PROGRESS</span>
                      <span className="font-mono-lab text-[#6366f1] text-xs">{project.progress ?? 0}%</span>
                    </div>
                    <input type="range" min={0} max={100}
                      value={project.progress ?? 0}
                      onChange={e => updateProgress(project.id, e.target.value)}
                      disabled={updatingId === project.id}
                      className="w-full accent-[#6366f1] mb-2" />
                    <div className="w-full rounded-full h-1" style={{ background: "rgba(99,102,241,0.08)" }}>
                      <motion.div
                        animate={{ width: `${project.progress ?? 0}%` }}
                        transition={{ duration: 0.4 }}
                        className="h-1 rounded-full"
                        style={{
                          background: "linear-gradient(90deg, #6366f1, #818cf8)",
                          boxShadow: "0 0 6px rgba(99,102,241,0.4)",
                        }} />
                    </div>
                  </div>

                  {/* Status buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest">STATUS</p>
                    <div className="flex gap-2 flex-wrap">
                      {["Queued", "In Progress"].map(s => (
                        <button key={s}
                          onClick={() => updateStatus(project.id, s, project)}
                          className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                          style={{
                            background: project.status === s ? "rgba(99,102,241,0.18)" : "rgba(255,255,255,0.04)",
                            border: `1px solid ${project.status === s ? "rgba(99,102,241,0.35)" : "rgba(255,255,255,0.08)"}`,
                            color: project.status === s ? "#fff" : "#6b7280",
                          }}>
                          {s.toUpperCase()}
                        </button>
                      ))}
                      <button
                        onClick={() => updateStatus(project.id, "Completed", project)}
                        className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition text-green-400"
                        style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                        COMPLETE ✓
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Completed Projects */}
      {completed.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
            <p className="font-mono-lab text-green-400 text-xs tracking-widest">// COMPLETED</p>
          </div>
          <div className="flex flex-col gap-3">
            {completed.map((project, i) => (
              <motion.div key={project.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="rounded-2xl overflow-hidden group cursor-pointer"
                style={{ border: "1px solid rgba(74,222,128,0.15)" }}
                whileHover={{ borderColor: "rgba(74,222,128,0.3)" }}
                onClick={() => navigate(`/project/${project.id}`)}
              >
                {project.thumbnail && (
                  <div className="h-32 w-full relative overflow-hidden">
                    <img src={project.thumbnail} alt={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0"
                      style={{ background: "linear-gradient(to bottom, transparent 30%, rgba(10,10,20,0.9))" }} />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                      <h3 className="font-lab text-white font-bold tracking-wide text-sm truncate pr-2">
                        {project.title}
                      </h3>
                      <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-green-400 flex-shrink-0"
                        style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(74,222,128,0.25)" }}>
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

      <AnimatePresence>
        {completingProject && (
          <CompleteProjectModal
            project={completingProject}
            onClose={() => setCompletingProject(null)}
            onDone={() => {
              setCompletingProject(null)
              fetchMemberAndProjects(auth.currentUser?.email)
            }}
          />
        )}
      </AnimatePresence>

      <XenaGuide
        mood="focused"
        message="These are your assigned projects~ 🐾"
        detail="Update your progress and status here. When a project is done, mark it complete and add all the details — it'll show up in the Showcase!"
      />
    </div>
  )
}