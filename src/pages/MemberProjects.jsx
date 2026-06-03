import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, getDocs, query, where, doc, updateDoc } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import CompleteProjectModal from "../components/CompleteProjectModal"
import { Briefcase, Activity, CheckCircle, ChevronRight } from "lucide-react"
import xenaFocused from "../assets/focused.png"
import xenaLoading from "../assets/loading.png"
import xenaSleepy from "../assets/sleepy.png"
import { createPendingNotif } from "../utils/sendNotification"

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
      await createPendingNotif({
        clientId: project.clientEmail,
        clientName: project.clientName,
        projectId: project.id,
        projectTitle: project.title,
        type: "progress_updated",
        extraData: { progress: project.progress ?? 0 },
        createdBy: member?.name || "Team",
      })
    } catch (err) { console.error(err) }
  }

  const active = projects.filter(p => p.status !== "Completed")
  const completed = projects.filter(p => p.status === "Completed")

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading your projects...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <img src={xenaFocused} className="w-10 h-10 rounded-full flex-shrink-0"
              style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
            <div>
              <h1 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">My Projects</h1>
              <p className="text-sm text-lab-muted">{member?.name} · {member?.field}</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Assigned", value: projects.length, color: "text-lab-text dark:text-lab-dark-text", icon: Briefcase },
              { label: "Active", value: active.length, color: "text-[#6366f1]", icon: Activity },
              { label: "Completed", value: completed.length, color: "text-green-600 dark:text-green-400", icon: CheckCircle },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-lab-muted">{s.label}</p>
                  <s.icon size={13} className="text-lab-muted" />
                </div>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Empty */}
        {projects.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="rounded-2xl p-12 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <img src={xenaSleepy} className="w-12 h-12 rounded-full mx-auto mb-4"
              style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
            <p className="font-medium text-lab-text dark:text-lab-dark-text mb-1">No projects assigned yet</p>
            <p className="text-sm text-lab-muted">Master Kaizo will assign you to a project soon 🐾</p>
          </motion.div>
        )}

        {/* Active Projects */}
        {active.length > 0 && (
          <div className="mb-6">
            <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-3 flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] animate-pulse" />
              Active
            </p>
            <div className="space-y-4">
              {active.map((project, i) => (
                <motion.div key={project.id}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">

                  {/* Title row */}
                  <div className="flex items-start gap-3 mb-5">
                    <span className="text-xl flex-shrink-0 mt-0.5">{getProjectIcon(project.type)}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="text-xs text-lab-muted">#{String(project.tag).padStart(3, "0")}</span>
                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          project.status === "In Progress"
                            ? "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20"
                            : "text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border"
                        }`}>
                          {project.status}
                        </span>
                      </div>
                      <h3 className="font-semibold text-lab-text dark:text-lab-dark-text">{project.title}</h3>
                      <p className="text-xs text-lab-muted mt-0.5">{project.type}</p>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-5">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-lab-muted font-medium">Progress</span>
                      <span className="font-semibold text-[#6366f1]">{project.progress ?? 0}%</span>
                    </div>
                    <input
                      type="range" min={0} max={100}
                      value={project.progress ?? 0}
                      onChange={e => updateProgress(project.id, e.target.value)}
                      disabled={updatingId === project.id}
                      className="w-full accent-[#6366f1] mb-2 cursor-pointer" />
                    <div className="w-full h-1.5 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                      <motion.div
                        animate={{ width: `${project.progress ?? 0}%` }}
                        transition={{ duration: 0.4 }}
                        className="h-full rounded-full bg-[#6366f1]" />
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <p className="text-xs text-lab-muted mb-2 font-medium">Update Status</p>
                    <div className="flex gap-2 flex-wrap">
                      {["Queued", "In Progress"].map(s => (
                        <button key={s}
                          onClick={() => updateStatus(project.id, s, project)}
                          className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                            project.status === s
                              ? 'bg-[#6366f1] text-white'
                              : 'bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
                          }`}>
                          {s}
                        </button>
                      ))}
                      <button
                        onClick={() => updateStatus(project.id, "Completed", project)}
                        className="text-xs font-medium px-3 py-1.5 rounded-xl transition-all text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:bg-green-100 dark:hover:bg-green-500/20">
                        Mark Complete
                      </button>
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
            <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <CheckCircle size={12} /> Completed
            </p>
            <div className="space-y-3">
              {completed.map((project, i) => (
                <motion.div key={project.id}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => navigate(`/project/${project.id}`)}
                  className="rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-green-300 dark:hover:border-green-500/30 cursor-pointer transition-all group flex h-24">

                  {/* Thumbnail */}
                  <div className="w-32 flex-shrink-0 overflow-hidden bg-lab-border dark:bg-lab-dark-border">
                    {project.thumbnail
                      ? <img src={project.thumbnail} alt={project.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      : <div className="w-full h-full flex items-center justify-center text-2xl">
                          {getProjectIcon(project.type)}
                        </div>
                    }
                  </div>

                  {/* Details */}
                  <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
                    <div>
                      <p className="text-xs text-lab-muted mb-0.5">{project.type}</p>
                      <p className="font-semibold text-sm text-lab-text dark:text-lab-dark-text truncate">{project.title}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      {project.tools?.length > 0 && (
                        <div className="flex gap-1 flex-wrap">
                          {project.tools.slice(0, 2).map(t => (
                            <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border text-lab-muted">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      <span className="text-xs font-medium text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-2.5 py-1 rounded-full border border-green-200 dark:border-green-500/20 flex-shrink-0">
                        Done ✓
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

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
    </div>
  )
}