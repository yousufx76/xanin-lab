import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, getDocs, doc, updateDoc } from "firebase/firestore"
import { motion } from "framer-motion"

export default function ReviewsTab() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("all")

  useEffect(() => { fetchReviews() }, [])

  async function fetchReviews() {
    try {
      const snap = await getDocs(collection(db, "reviews"))
      const data = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      setReviews(data)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function toggleField(id, field, current) {
    await updateDoc(doc(db, "reviews", id), { [field]: !current })
    setReviews(prev => prev.map(r => r.id === id ? { ...r, [field]: !current } : r))
  }

  const filtered = filter === "all" ? reviews
    : filter === "pinned" ? reviews.filter(r => r.pinned)
    : filter === "hidden" ? reviews.filter(r => r.hidden)
    : reviews.filter(r => !r.hidden && !r.pinned)

  if (loading) return (
    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest text-center py-10">// LOADING...</p>
  )

  return (
    <div>
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "TOTAL REVIEWS", value: reviews.length, color: "text-white" },
          { label: "PINNED", value: reviews.filter(r => r.pinned).length, color: "text-[#6366f1]" },
          { label: "HIDDEN", value: reviews.filter(r => r.hidden).length, color: "text-red-400" },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl p-4 text-center"
            style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
            <p className={`font-lab text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-6">
        {[
          { key: "all", label: "ALL" },
          { key: "pinned", label: "PINNED" },
          { key: "hidden", label: "HIDDEN" },
          { key: "normal", label: "NORMAL" },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className="font-mono-lab text-xs tracking-widest px-4 py-2 rounded-xl transition"
            style={{
              background: filter === f.key ? "rgba(99,102,241,0.85)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${filter === f.key ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
              color: filter === f.key ? "#fff" : "#6b7280",
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Reviews list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl p-10 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO REVIEWS</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((r, i) => (
            <motion.div key={r.id}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-2xl p-5"
              style={{
                background: "rgba(10,10,20,0.8)",
                border: `1px solid ${r.hidden ? "rgba(248,113,113,0.2)" : r.pinned ? "rgba(99,102,241,0.3)" : "rgba(99,102,241,0.12)"}`,
                opacity: r.hidden ? 0.6 : 1,
              }}>

              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-lab text-white font-bold flex-shrink-0 overflow-hidden"
                    style={{ background: "rgba(99,102,241,0.3)" }}>
                    {r.clientPfp
                      ? <img src={r.clientPfp} alt="" className="w-full h-full object-cover" />
                      : r.clientName?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-lab text-white font-bold text-sm tracking-wide">{r.clientName}</p>
                    <p className="text-gray-600 text-xs">{r.projectTitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className="text-sm"
                      style={{ color: s <= r.rating ? "#eab308" : "#1f2937" }}>★</span>
                  ))}
                </div>
              </div>

              {/* Review text */}
              <p className="text-gray-300 text-sm leading-relaxed italic mb-4">"{r.review}"</p>

              {/* Tags if any */}
              {r.feedbackTags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {r.feedbackTags.map(tag => (
                    <span key={tag} className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-gray-500"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Date + badges */}
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                <p className="font-mono-lab text-gray-700 text-xs">
                  {r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric", month: "short", year: "numeric"
                  }) : ""}
                </p>
                {r.pinned && (
                  <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1]"
                    style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)" }}>
                    📌 PINNED
                  </span>
                )}
                {r.hidden && (
                  <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-red-400"
                    style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)" }}>
                    🚫 HIDDEN
                  </span>
                )}
                {r.isLegacy && (
                  <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-yellow-400"
                    style={{ background: "rgba(234,179,8,0.08)", border: "1px solid rgba(234,179,8,0.2)" }}>
                    ⭐ LEGACY
                  </span>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => toggleField(r.id, "pinned", r.pinned || false)}
                  className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                  style={{
                    background: r.pinned ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${r.pinned ? "rgba(99,102,241,0.4)" : "rgba(255,255,255,0.08)"}`,
                    color: r.pinned ? "#6366f1" : "#6b7280",
                  }}>
                  {r.pinned ? "📌 UNPIN" : "📌 PIN TO HOMEPAGE"}
                </button>
                <button onClick={() => toggleField(r.id, "hidden", r.hidden || false)}
                  className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                  style={{
                    background: r.hidden ? "rgba(248,113,113,0.1)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${r.hidden ? "rgba(248,113,113,0.3)" : "rgba(255,255,255,0.08)"}`,
                    color: r.hidden ? "#f87171" : "#6b7280",
                  }}>
                  {r.hidden ? "🚫 UNHIDE" : "🚫 HIDE"}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}