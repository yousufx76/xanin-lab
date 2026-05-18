import { useEffect, useState } from "react"
import { db } from "../firebase"
import { collection, getDocs } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import XenaGuide from "../components/XenaGuide"
import xenaCelebrate from "../assets/celebrate.png"
import xenaSleepy from "../assets/sleepy.png"
import xenaLoading from "../assets/loading.png"

export default function Showcase() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("All")
  const [types, setTypes] = useState([])
  const navigate = useNavigate()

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
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING SHOWCASE...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 max-w-5xl mx-auto relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// COMPLETED WORKS</p>
            <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">Showcase</h1>
            <p className="text-gray-600 text-sm mt-1 max-w-sm">
              Every project that left this lab — finished, delivered, and proven.
            </p>
          </div>
          <img src={xenaCelebrate} alt="XENA"
            className="w-14 h-14 rounded-full float flex-shrink-0"
            style={{ border: "2px solid rgba(99,102,241,0.35)", boxShadow: "0 0 16px rgba(99,102,241,0.15)" }} />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "TOTAL WORKS",  value: projects.length,  color: "text-white"      },
            { label: "CATEGORIES",   value: types.length,     color: "text-[#6366f1]" },
            { label: "LATEST",       value: projects[0]?.title ?? "—", color: "text-green-400", truncate: true },
          ].map((s, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl p-4 text-center"
              style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
              <p className={`font-lab text-xl font-bold ${s.color} ${s.truncate ? "truncate text-sm" : ""}`}>
                {s.value}
              </p>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Filters */}
      {types.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-8">
          {["All", ...types].map(t => (
            <button key={t} onClick={() => setFilter(t)}
              className="font-lab tracking-widest text-xs px-4 py-2 rounded-xl transition"
              style={{
                background: filter === t ? "rgba(99,102,241,0.85)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${filter === t ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
                color: filter === t ? "#fff" : "#6b7280",
                boxShadow: filter === t ? "0 0 14px rgba(99,102,241,0.2)" : "none",
              }}>
              {t.toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {/* Empty state */}
      {filtered.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="rounded-2xl p-12 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <img src={xenaSleepy} alt="XENA" className="w-14 h-14 rounded-full mx-auto mb-4 float"
            style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
          <p className="font-lab text-gray-400 tracking-wide text-lg mb-1">Nothing here yet~</p>
          <p className="font-mono-lab text-gray-700 text-xs tracking-wide">
            // Completed projects will appear here once they're done 🐾
          </p>
        </motion.div>
      )}

      {/* Grid */}
      <AnimatePresence mode="wait">
        {filtered.length > 0 && (
          <motion.div
            key={filter}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-5"
          >
            {filtered.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                onClick={() => navigate(`/project/${project.id}`)}
                className="rounded-2xl overflow-hidden cursor-pointer group"
                style={{
                  background: "rgba(10,10,20,0.85)",
                  border: "1px solid rgba(99,102,241,0.12)",
                }}
                whileHover={{ borderColor: "rgba(99,102,241,0.28)", scale: 1.01 }}
              >
                {/* Thumbnail */}
                <div className="relative h-48 overflow-hidden">
                  <img src={project.thumbnail} alt={project.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />

                  {/* Gradient overlay — always visible at bottom */}
                  <div className="absolute inset-0"
                    style={{ background: "linear-gradient(to bottom, transparent 40%, rgba(10,10,20,0.85))" }} />

                  {/* Hover overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: "rgba(10,10,20,0.55)" }}>
                    <span className="font-lab text-white tracking-widest text-xs px-4 py-2 rounded-xl"
                      style={{
                        background: "rgba(99,102,241,0.85)",
                        border: "1px solid rgba(99,102,241,0.5)",
                        boxShadow: "0 0 16px rgba(99,102,241,0.3)",
                      }}>
                      VIEW PRESENTATION →
                    </span>
                  </div>

                  {/* Badges */}
                  <div className="absolute top-3 left-3">
                    <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-white"
                      style={{
                        background: "rgba(10,10,20,0.75)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        backdropFilter: "blur(8px)",
                      }}>
                      #{String(project.tag).padStart(3, "0")}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-green-400"
                      style={{
                        background: "rgba(10,10,20,0.75)",
                        border: "1px solid rgba(74,222,128,0.2)",
                        backdropFilter: "blur(8px)",
                      }}>
                      DONE ✓
                    </span>
                  </div>
                </div>

                {/* Card body */}
                <div className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-lg text-[#6366f1] flex-shrink-0 mt-0.5">
                      {getProjectIcon(project.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-lab text-white font-bold tracking-wide truncate">{project.title}</h3>
                      <p className="text-gray-600 text-xs mt-0.5">{project.type}</p>
                    </div>
                  </div>

                  {/* Tools */}
                  {project.tools?.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap mb-3">
                      {project.tools.slice(0, 4).map(t => (
                        <span key={t} className="font-mono-lab text-xs px-2 py-0.5 rounded-md text-gray-600"
                          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                          {t}
                        </span>
                      ))}
                      {project.tools.length > 4 && (
                        <span className="font-mono-lab text-xs px-2 py-0.5 rounded-md text-gray-700"
                          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                          +{project.tools.length - 4}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Bottom row */}
                  <div className="flex items-center justify-between">
                    <p className="font-mono-lab text-gray-700 text-xs tracking-widest">
                      {project.completedAt
                        ? new Date(project.completedAt).toLocaleDateString("en-US", {
                            month: "short", day: "numeric", year: "numeric"
                          })
                        : ""}
                    </p>
                    {project.linkUrl && (
                      <span className="font-mono-lab text-xs text-[#6366f1] tracking-widest">
                        {project.linkType === "web"    ? "🌐 LIVE"   :
                         project.linkType === "video"  ? "🎬 VIDEO"  : "🎨 DESIGN"}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <XenaGuide
        mood="party"
        message="These are all the completed works~ 🐾"
        detail="Every project that left XANIN LAB lives here. Click any card to see the full presentation with details, tools, and links!"
      />
    </div>
  )
}