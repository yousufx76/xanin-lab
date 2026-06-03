import { useEffect, useState } from "react"
import { db, auth } from "../firebase"
import { collection, getDocs, query, where } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import { Layers, LayoutGrid, CheckCircle } from "lucide-react"
import xenaCelebrate from "../assets/celebrate.png"
import xenaSleepy from "../assets/sleepy.png"
import xenaLoading from "../assets/loading.png"

export default function Showcase() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("All")
  const [types, setTypes] = useState([])
  const [isAllowed, setIsAllowed] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { setAuthChecked(true); return }
      const isAdmin = u.email === "xaninstudio@gmail.com"
      const teamSnap = await getDocs(query(collection(db, "team"), where("email", "==", u.email)))
      setIsAllowed(isAdmin || !teamSnap.empty)
      setAuthChecked(true)
    })
    return () => unsub()
  }, [])

  useEffect(() => { fetchCompleted() }, [])

  async function fetchCompleted() {
    try {
      const snap = await getDocs(collection(db, "projects"))
      const completed = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(p => p.status === "Completed" && p.thumbnail && !p.portfolioOnly)
        .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      setProjects(completed)
      setTypes([...new Set(completed.map(p => p.type).filter(Boolean))])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const filtered = filter === "All" ? projects : projects.filter(p => p.type === filter)

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading showcase...</p>
      </div>
    </div>
  )

  if (authChecked && !isAllowed) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaSleepy} className="w-12 h-12 rounded-full mx-auto mb-4"
          style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
        <p className="font-medium text-lab-text dark:text-lab-dark-text mb-1">Coming Soon</p>
        <p className="text-sm text-lab-muted">Our showcase is being prepared 🐾</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-1">Showcase</h1>
              <p className="text-sm text-lab-muted max-w-sm">
                Every project that left this lab — finished, delivered, and proven.
              </p>
            </div>
            <img src={xenaCelebrate} className="w-11 h-11 rounded-full flex-shrink-0"
              style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total Works", value: projects.length, color: "text-lab-text dark:text-lab-dark-text", icon: Layers },
              { label: "Categories", value: types.length, color: "text-[#6366f1]", icon: LayoutGrid },
              { label: "Latest", value: projects[0]?.title ?? "—", color: "text-green-600 dark:text-green-400", icon: CheckCircle, truncate: true },
            ].map((s, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-lab-muted">{s.label}</p>
                  <s.icon size={13} className="text-lab-muted" />
                </div>
                <p className={`text-xl font-bold ${s.color} ${s.truncate ? "truncate text-sm" : ""}`}>
                  {s.value}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Filters */}
        {types.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-6">
            {["All", ...types].map(t => (
              <button key={t} onClick={() => setFilter(t)}
                className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                  filter === t
                    ? 'bg-[#6366f1] text-white'
                    : 'bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
                }`}>
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Empty state */}
        {filtered.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="rounded-2xl p-12 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <img src={xenaSleepy} className="w-12 h-12 rounded-full mx-auto mb-4"
              style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
            <p className="font-medium text-lab-text dark:text-lab-dark-text mb-1">Nothing here yet</p>
            <p className="text-sm text-lab-muted">Completed projects will appear here once they're done 🐾</p>
          </motion.div>
        )}

        {/* Grid */}
        <AnimatePresence mode="wait">
          {filtered.length > 0 && (
            <motion.div key={filter} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {filtered.map((project, i) => (
                <motion.div key={project.id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => navigate(`/project/${project.id}`)}
                  className="rounded-2xl overflow-hidden cursor-pointer group bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200">

                  {/* Thumbnail */}
                  <div className="relative h-48 overflow-hidden bg-lab-border dark:bg-lab-dark-border">
                    <img src={project.thumbnail} alt={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                    {/* Hover overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 bg-black/30">
                      <span className="text-xs font-semibold text-white bg-[#6366f1] px-4 py-2 rounded-xl">
                        View Presentation →
                      </span>
                    </div>

                    {/* Badges */}
                    <div className="absolute top-3 left-3">
                      <span className="text-xs font-medium text-white px-2.5 py-1 rounded-lg bg-black/50 backdrop-blur-sm border border-white/10">
                        #{String(project.tag).padStart(3, "0")}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="text-xs font-medium text-green-400 px-2.5 py-1 rounded-lg bg-black/50 backdrop-blur-sm border border-green-500/20">
                        Done ✓
                      </span>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <span className="text-lg flex-shrink-0 mt-0.5">{getProjectIcon(project.type)}</span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lab-text dark:text-lab-dark-text truncate">{project.title}</h3>
                        <p className="text-xs text-lab-muted mt-0.5">{project.type}</p>
                      </div>
                    </div>

                    {project.tools?.length > 0 && (
                      <div className="flex gap-1.5 flex-wrap mb-3">
                        {project.tools.slice(0, 4).map(t => (
                          <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border text-lab-muted">
                            {t}
                          </span>
                        ))}
                        {project.tools.length > 4 && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border text-lab-muted">
                            +{project.tools.length - 4}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <p className="text-xs text-lab-muted">
                        {project.completedAt
                          ? new Date(project.completedAt).toLocaleDateString("en-US", {
                              month: "short", day: "numeric", year: "numeric"
                            })
                          : ""}
                      </p>
                      {project.linkUrl && (
                        <span className="text-xs font-medium text-[#6366f1]">
                          {project.linkType === "web" ? "Live Site" :
                           project.linkType === "video" ? "Video" : "Design"}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}