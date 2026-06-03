import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, getDocs, doc, updateDoc, getDoc, setDoc } from "firebase/firestore"
import { motion } from "framer-motion"
import { Star, Pin, EyeOff, Eye, Clock, Copy, Check, RefreshCw } from "lucide-react"

export default function ReviewsTab() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("all")
  const [reviewLink, setReviewLink] = useState(null)
  const [linkCopied, setLinkCopied] = useState(false)
  const [generatingLink, setGeneratingLink] = useState(false)

  useEffect(() => { fetchReviews() }, [])

  async function fetchReviews() {
    try {
      const snap = await getDocs(collection(db, "reviews"))
      const data = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      setReviews(data)
      
      const linkSnap = await getDoc(doc(db, "settings", "connectionlessReview"))
      if (linkSnap.exists()) setReviewLink(linkSnap.data().token)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function toggleField(id, field, current) {
    await updateDoc(doc(db, "reviews", id), { [field]: !current })
    setReviews(prev => prev.map(r => r.id === id ? { ...r, [field]: !current } : r))
  }

  async function generateConnectionlessLink() {
    setGeneratingLink(true)
    const token = Math.random().toString(36).substring(2, 18)
    await setDoc(doc(db, "settings", "connectionlessReview"), { token })
    setReviewLink(token)
    setGeneratingLink(false)
  }

  function copyConnectionlessLink() {
    navigator.clipboard.writeText(`${window.location.origin}/review/open/${reviewLink}`)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const filtered = filter === "all" ? reviews
    : filter === "pinned" ? reviews.filter(r => r.pinned)
    : filter === "hidden" ? reviews.filter(r => r.hidden)
    : reviews.filter(r => !r.hidden && !r.pinned)

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <p className="text-sm text-lab-muted animate-pulse">Loading reviews...</p>
    </div>
  )

  return (
    <div>
      {/* Connectionless Review Link */}
      <div className="rounded-2xl p-5 mb-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Connectionless Review Link</p>
        <p className="text-xs text-lab-muted mb-4">Anyone with this link can leave a review — not tied to any project.</p>
        {reviewLink ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs font-mono text-lab-muted bg-lab-bg dark:bg-lab-dark-bg px-3 py-2 rounded-xl border border-lab-border dark:border-lab-dark-border truncate">
              {window.location.origin}/review/open/{reviewLink}
            </p>
            <div className="flex gap-2">
              <button onClick={copyConnectionlessLink}
                className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition ${
                  linkCopied
                    ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                    : "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20"
                }`}>
                {linkCopied ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy Link</>}
              </button>
              <button onClick={generateConnectionlessLink} disabled={generatingLink}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition text-lab-muted bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:text-red-500 hover:border-red-200 disabled:opacity-40">
                <RefreshCw size={11} className={generatingLink ? "animate-spin" : ""} />
                Regenerate
              </button>
            </div>
          </div>
        ) : (
          <button onClick={generateConnectionlessLink} disabled={generatingLink}
            className="flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl bg-[#6366f1] text-white hover:bg-[#5254cc] transition disabled:opacity-40">
            <RefreshCw size={11} className={generatingLink ? "animate-spin" : ""} />
            Generate Link
          </button>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "Total Reviews", value: reviews.length, color: "text-lab-text dark:text-lab-dark-text" },
          { label: "Pinned", value: reviews.filter(r => r.pinned).length, color: "text-[#6366f1]" },
          { label: "Hidden", value: reviews.filter(r => r.hidden).length, color: "text-red-500 dark:text-red-400" },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl p-4 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-lab-muted mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-6">
        {[
          { key: "all",    label: "All" },
          { key: "pinned", label: "Pinned" },
          { key: "hidden", label: "Hidden" },
          { key: "normal", label: "Normal" },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
              filter === f.key
                ? "bg-[#6366f1] text-white"
                : "bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text"
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Reviews list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-sm text-lab-muted">No reviews found.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((r, i) => (
            <motion.div key={r.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`rounded-2xl p-5 bg-white dark:bg-lab-dark-card border transition-all duration-200 ${
                r.hidden
                  ? "border-red-200 dark:border-red-500/20 opacity-60"
                  : r.pinned
                  ? "border-[#6366f1]/30 dark:border-[#6366f1]/30"
                  : "border-lab-border dark:border-lab-dark-border"
              }`}>

              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0 overflow-hidden bg-[#6366f1]/20">
                    {r.clientPfp
                      ? <img src={r.clientPfp} alt="" className="w-full h-full object-cover" />
                      : <span className="text-[#6366f1] text-sm">{r.clientName?.[0]?.toUpperCase()}</span>
                    }
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-lab-text dark:text-lab-dark-text">{r.clientName}</p>
                    <p className="text-xs text-lab-muted">{r.projectTitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={14}
                      className={s <= r.rating ? "text-amber-400 fill-amber-400" : "text-lab-border dark:text-lab-dark-border"} />
                  ))}
                </div>
              </div>

              {/* Review text */}
              <p className="text-sm text-lab-muted leading-relaxed italic mb-4">"{r.review}"</p>

              {/* Tags */}
              {r.feedbackTags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {r.feedbackTags.map(tag => (
                    <span key={tag}
                      className="text-xs px-2.5 py-1 rounded-full text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Date + status badges */}
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                {r.createdAt && (
                  <div className="flex items-center gap-1 text-xs text-lab-muted">
                    <Clock size={11} />
                    {new Date(r.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric", month: "short", year: "numeric"
                    })}
                  </div>
                )}
                {r.pinned && (
                  <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20">
                    <Pin size={11} /> Pinned
                  </span>
                )}
                {r.hidden && (
                  <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                    <EyeOff size={11} /> Hidden
                  </span>
                )}
                {r.isLegacy && (
                  <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full text-amber-500 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                    <Star size={11} /> Legacy
                  </span>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 flex-wrap pt-4 border-t border-lab-border dark:border-lab-dark-border">
                <button onClick={() => toggleField(r.id, "pinned", r.pinned || false)}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                    r.pinned
                      ? "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20"
                      : "text-lab-muted bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text"
                  }`}>
                  <Pin size={12} />
                  {r.pinned ? "Unpin" : "Pin to Homepage"}
                </button>
                <button onClick={() => toggleField(r.id, "hidden", r.hidden || false)}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                    r.hidden
                      ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20"
                      : "text-lab-muted bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text"
                  }`}>
                  {r.hidden ? <><Eye size={12} /> Unhide</> : <><EyeOff size={12} /> Hide</>}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}