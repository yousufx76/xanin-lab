import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { db } from "../firebase"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import xenaCelebrate from "../assets/celebrate.png"
import xenaWorried from "../assets/worried.png"
import xenaFocused from "../assets/focused.png"
import xenaLoading from "../assets/loading.png"
import xenaParty from "../assets/party.png"
import xenaSad from "../assets/sadcrying.png"
import xenaHappy from "../assets/welcome.png"
import xenaSurprised from "../assets/surprised.png"

// ─── CONTACT INFO — update here if needed ─────────────────────────────────────
const CONTACT = {
  phone: "01352192471",
  whatsapp: "01352192471",
  discord: "xaninkaizo",
  gmail: "yousufx76@gmail.com",
  portfolio: "https://xanin-xz.vercel.app",
}

// ─── DISCORD WEBHOOK — reviews channel ────────────────────────────────────────
const REVIEW_WEBHOOK = "https://discord.com/api/webhooks/1505075476073414706/R5ERl-LEEh64pioxzZ3vJyZDBmsCu2AtAZV2jConOaCV2hHVJq3t-D_uGUQrrdizPph9"

// ─── XENA MOODS ───────────────────────────────────────────────────────────────
const starMoods = {
  0: {
    img: xenaFocused,
    color: "#6366f1",
    message: "Hey there~ 🐾 I'm XENA! Please give Master Kaizo an honest rating. It means a lot to us!",
    showContact: false,
  },
  1: {
    img: xenaSad,
    color: "#ef4444",
    message: "O-oh no... 😢 I'm so sorry it wasn't great. Please let Master Kaizo know what went wrong — he really wants to fix it for you~",
    showContact: true,
    contactMsg: "Talk to Master Kaizo directly:",
  },
  2: {
    img: xenaWorried,
    color: "#f97316",
    message: "Hmm... that's not what we hoped for~ 😟 Master Kaizo takes this seriously! Please reach out so he can make it right for you~",
    showContact: true,
    contactMsg: "Contact Master Kaizo directly:",
  },
  3: {
    img: xenaFocused,
    color: "#eab308",
    message: "Not bad~ but can we do better? 🤔 If there's anything Master Kaizo can improve for you, please let him know! He'd love to make you fully happy~",
    showContact: true,
    contactMsg: "Want updates or changes? Reach out:",
  },
  4: {
    img: xenaHappy,
    color: "#6366f1",
    message: "Yay~ that makes me so happy! 😊 Master Kaizo worked really hard on this. Thank you for the kind rating~ 🐾",
    showContact: false,
  },
  5: {
    img: xenaParty,
    color: "#4ade80",
    message: "EEEEK~ 5 STARS?! 🎉 I'm literally jumping right now!! Master Kaizo is going to be SO happy!! Thank youuu~ 🥹🐾",
    showContact: false,
  },
}

// ─── POST-SUBMIT OPTIONS ──────────────────────────────────────────────────────
const feedbackOptions = {
  bad: [
    "Design didn't match expectations",
    "Took longer than expected",
    "Communication could be better",
    "Price wasn't worth it",
    "Revisions weren't handled well",
    "Final result had bugs/issues",
    "Didn't understand my requirements",
  ],
  okay: [
    "Design was good but not perfect",
    "Minor communication delays",
    "Wanted more revision options",
    "Could use more attention to detail",
    "Expected more creativity",
    "Delivery was slightly late",
  ],
  great: [
    "Amazing design quality",
    "Fast delivery",
    "Great communication",
    "Went above and beyond",
    "Understood my vision perfectly",
    "Will definitely work again",
    "Best freelancer I've worked with",
  ],
}

async function sendDiscordReview({ clientName, projectTitle, rating, review, feedbackTags }) {
  const stars = "★".repeat(rating) + "☆".repeat(5 - rating)
  const emoji = rating >= 4 ? "🎉" : rating === 3 ? "😐" : "😢"
  try {
    await fetch(REVIEW_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: "@everyone",
        embeds: [{
          title: `${emoji} NEW REVIEW — ${projectTitle}`,
          color: rating >= 4 ? 0x4ade80 : rating === 3 ? 0xeab308 : 0xef4444,
          fields: [
            { name: "👤 Client", value: clientName, inline: true },
            { name: "⭐ Rating", value: `${stars} (${rating}/5)`, inline: true },
            { name: "📝 Review", value: review, inline: false },
            ...(feedbackTags?.length ? [{ name: "🏷️ Tags", value: feedbackTags.join(", "), inline: false }] : []),
          ],
          footer: { text: "XANIN XZ • Review Notification" },
          timestamp: new Date().toISOString(),
        }]
      })
    })
  } catch (err) {
    console.warn("Discord review notification failed:", err)
  }
}

export default function ReviewPage() {
  const { projectId, token } = useParams()
  const [project, setProject] = useState(null)
  const [existingReview, setExistingReview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [invalid, setInvalid] = useState(false)
  const [alreadyReviewed, setAlreadyReviewed] = useState(false)
  const [rating, setRating] = useState(0)
  const [reviewText, setReviewText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false)
  const [selectedTags, setSelectedTags] = useState([])
  const [pendingSubmit, setPendingSubmit] = useState(false)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    try {
      const [projectSnap, reviewSnap] = await Promise.all([
        getDoc(doc(db, "projects", projectId)),
        getDoc(doc(db, "reviews", projectId)),
      ])
      if (!projectSnap.exists()) { setInvalid(true); setLoading(false); return }
      const projectData = { id: projectSnap.id, ...projectSnap.data() }
      if (projectData.reviewToken !== token) { setInvalid(true); setLoading(false); return }
      setProject(projectData)
      if (reviewSnap.exists()) {
        setExistingReview(reviewSnap.data())
        setAlreadyReviewed(true)
      }
    } catch (err) { console.error(err); setInvalid(true) }
    finally { setLoading(false) }
  }

  function handleRatingClick(star) {
    setRating(star)
    setSelectedTags([])
  }

  function toggleTag(tag) {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  async function doSubmit() {
    if (!rating || !reviewText.trim()) return
    setSubmitting(true)
    try {
      await setDoc(doc(db, "reviews", projectId), {
        projectId,
        projectTitle: project.title,
        clientEmail: project.clientEmail,
        clientName: project.clientName,
        rating,
        review: reviewText.trim(),
        feedbackTags: selectedTags,
        createdAt: new Date().toISOString(),
      })
      await sendDiscordReview({
        clientName: project.clientName,
        projectTitle: project.title,
        rating,
        review: reviewText.trim(),
        feedbackTags: selectedTags,
      })
      setSubmitted(true)
    } catch (err) { console.error(err) }
    finally { setSubmitting(false) }
  }

  function handleSubmitClick() {
    if (!rating || !reviewText.trim()) return
    // Show feedback popup first, then submit
    setPendingSubmit(true)
    setShowFeedbackPopup(true)
  }

  async function handleFeedbackDone() {
    setShowFeedbackPopup(false)
    await doSubmit()
  }

  const mood = starMoods[rating]
  const feedbackKey = rating <= 2 ? "bad" : rating === 3 ? "okay" : "great"
  const feedbackTitle =
    rating <= 2 ? "What went wrong? (select all that apply)" :
    rating === 3 ? "What could be improved?" :
    "What did you love most?"

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING...</p>
      </div>
    </div>
  )

  if (invalid) return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaWorried} className="w-24 h-24 rounded-full mx-auto mb-6 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// INVALID LINK</p>
        <h2 className="font-lab text-3xl font-bold text-white mb-3 tracking-wide">Hmm~</h2>
        <p className="text-gray-500 max-w-sm mx-auto">
          This review link doesn't look right. Ask Master Kaizo for a new one~ 🐾
        </p>
      </motion.div>
    </div>
  )

  if (submitted || alreadyReviewed) return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-6 text-center">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaCelebrate} className="w-24 h-24 rounded-full mx-auto mb-6 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 30px rgba(99,102,241,0.2)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">
          {alreadyReviewed && !submitted ? "// ALREADY REVIEWED" : "// THANK YOU"}
        </p>
        <h2 className="font-lab text-3xl font-bold text-white mb-3 tracking-wide">
          {alreadyReviewed && !submitted ? "You already left a review~" : "Review submitted~ 🐾"}
        </h2>
        {alreadyReviewed && existingReview && (
          <div className="rounded-2xl p-5 max-w-md mx-auto mt-4"
            style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
            <div className="flex justify-center gap-1 mb-3">
              {[1,2,3,4,5].map(s => (
                <span key={s} className="text-xl"
                  style={{ color: s <= existingReview.rating ? "#eab308" : "#374151" }}>★</span>
              ))}
            </div>
            <p className="text-gray-300 text-sm leading-relaxed italic">"{existingReview.review}"</p>
          </div>
        )}
        {!alreadyReviewed && (
          <p className="text-gray-500 max-w-sm mx-auto">
            Master Kaizo has been notified. Thank you for your feedback~ 🐾
          </p>
        )}
      </motion.div>
    </div>
  )

  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-4 py-10 relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Contact popup */}
      <AnimatePresence>
        {showContact && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
            onClick={() => setShowContact(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="w-full max-w-sm rounded-3xl p-6"
              style={{ background: "rgba(10,10,20,0.99)", border: "1px solid rgba(99,102,241,0.25)" }}
              onClick={e => e.stopPropagation()}>
              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// CONTACT</p>
              <h3 className="font-lab text-white text-lg font-bold tracking-wide mb-5">
                Reach Master Kaizo~
              </h3>
              <div className="flex flex-col gap-3">
                {[
                  { label: "📞 Phone", value: CONTACT.phone, href: `tel:${CONTACT.phone}` },
                  { label: "💬 WhatsApp", value: CONTACT.whatsapp, href: `https://wa.me/${CONTACT.whatsapp}` },
                  { label: "🎮 Discord", value: CONTACT.discord, href: `https://discord.com/users/${CONTACT.discord}` },
                  { label: "✉ Gmail", value: CONTACT.gmail, href: `mailto:${CONTACT.gmail}` },
                  { label: "🌐 Portfolio", value: "xanin-xz.vercel.app", href: CONTACT.portfolio },
                ].map((item, i) => (
                  <a key={i} href={item.href} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between px-4 py-3 rounded-xl transition"
                    style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}
                    onClick={e => e.stopPropagation()}>
                    <span className="text-gray-400 text-sm">{item.label}</span>
                    <span className="font-mono-lab text-[#6366f1] text-xs">{item.value}</span>
                  </a>
                ))}
              </div>
              <button onClick={() => setShowContact(false)}
                className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-500 hover:text-white mt-4"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                CLOSE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback popup */}
      <AnimatePresence>
        {showFeedbackPopup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
            onClick={() => setShowFeedbackPopup(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="w-full max-w-md rounded-3xl p-6"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: `1px solid ${mood.color}40`,
                maxHeight: "85vh", overflowY: "auto",
              }}
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-3 mb-5">
                <img src={mood.img} className="w-10 h-10 rounded-full flex-shrink-0"
                  style={{ border: `2px solid ${mood.color}60` }} />
                <div>
                  <p className="font-mono-lab text-xs tracking-widest" style={{ color: mood.color }}>
                    // ONE MORE THING~
                  </p>
                  <h3 className="font-lab text-white font-bold tracking-wide text-sm">
                    {feedbackTitle}
                  </h3>
                </div>
              </div>

              <div className="flex flex-col gap-2 mb-6">
                {feedbackOptions[feedbackKey].map(option => (
                  <button key={option}
                    onClick={() => toggleTag(option)}
                    className="text-left px-4 py-3 rounded-xl transition text-sm"
                    style={{
                      background: selectedTags.includes(option) ? `${mood.color}18` : "rgba(255,255,255,0.03)",
                      border: `1px solid ${selectedTags.includes(option) ? mood.color + "50" : "rgba(255,255,255,0.08)"}`,
                      color: selectedTags.includes(option) ? "#fff" : "#6b7280",
                    }}>
                    {selectedTags.includes(option) ? "✓ " : ""}{option}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button onClick={() => { setShowFeedbackPopup(false); doSubmit() }}
                  className="flex-1 font-lab tracking-widest text-sm py-3 rounded-xl text-gray-500 hover:text-white transition"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  SKIP
                </button>
                <button onClick={handleFeedbackDone}
                  className="flex-1 font-lab tracking-widest text-sm py-3 rounded-xl text-white transition"
                  style={{ background: `${mood.color}cc`, border: `1px solid ${mood.color}80` }}>
                  SUBMIT →
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md">

        {/* XENA — always visible, fixed height */}
        <div className="rounded-2xl p-5 mb-5"
          style={{
            background: "rgba(10,10,20,0.85)",
            border: `1px solid ${mood.color}30`,
            minHeight: "120px",
            transition: "border-color 0.3s",
          }}>
          <AnimatePresence mode="wait">
            <motion.div key={rating}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex items-start gap-4">
              <img src={mood.img} alt="XENA"
                className="w-14 h-14 rounded-full flex-shrink-0 float"
                style={{
                  border: `2px solid ${mood.color}60`,
                  boxShadow: `0 0 16px ${mood.color}30`,
                }} />
              <div className="flex-1">
                <p className="font-mono-lab text-xs tracking-widest mb-1"
                  style={{ color: mood.color }}>// XENA</p>
                <p className="text-gray-300 text-sm leading-relaxed">{mood.message}</p>
                {mood.showContact && (
                  <div className="mt-3">
                    <p className="text-gray-600 text-xs mb-2">{mood.contactMsg}</p>
                    <button onClick={() => setShowContact(true)}
                      className="font-lab tracking-widest text-xs px-4 py-2 rounded-xl transition text-white"
                      style={{
                        background: `${mood.color}20`,
                        border: `1px solid ${mood.color}40`,
                        color: mood.color,
                      }}>
                      CONTACT MASTER KAIZO →
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Project info */}
        <div className="rounded-2xl p-4 mb-5"
          style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.15)" }}>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// PROJECT</p>
          <p className="font-lab text-white font-bold tracking-wide">{project?.title}</p>
          <p className="text-gray-600 text-xs mt-0.5">{project?.type}</p>
        </div>

        {/* Review card */}
        <div className="rounded-2xl p-6"
          style={{ background: "rgba(10,10,20,0.85)", border: "1px solid rgba(99,102,241,0.15)" }}>

          {/* Stars */}
          <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-3">// YOUR RATING</p>
          <div className="flex justify-center gap-3 mb-6">
            {[1, 2, 3, 4, 5].map(star => (
              <button key={star}
                onClick={() => handleRatingClick(star)}
                className="text-4xl transition-all"
                style={{
                  color: star <= rating ? (mood.color || "#eab308") : "#1f2937",
                  transform: star <= rating ? "scale(1.15)" : "scale(1)",
                  filter: star <= rating ? `drop-shadow(0 0 8px ${mood.color}60)` : "none",
                }}>
                ★
              </button>
            ))}
          </div>

          {/* Review text */}
          <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-2">// YOUR REVIEW</p>
          <textarea
            value={reviewText}
            onChange={e => setReviewText(e.target.value)}
            placeholder="Share your experience working with Master Kaizo..."
            rows={4}
            className="w-full rounded-xl px-4 py-3 text-white placeholder-gray-700 focus:outline-none transition resize-none mb-5 text-sm leading-relaxed"
            style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }}
          />

          <button
            onClick={handleSubmitClick}
            disabled={submitting || !rating || !reviewText.trim()}
            className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-xl transition text-white disabled:opacity-40"
            style={{
              background: rating ? `${mood.color}cc` : "rgba(99,102,241,0.85)",
              border: `1px solid ${rating ? mood.color + "80" : "rgba(99,102,241,0.5)"}`,
              boxShadow: rating ? `0 0 20px ${mood.color}30` : "0 0 20px rgba(99,102,241,0.2)",
              transition: "all 0.3s",
            }}>
            {submitting ? "// SUBMITTING..." : "SUBMIT REVIEW →"}
          </button>
        </div>

        <p className="text-center font-mono-lab text-gray-700 text-xs tracking-widest mt-6">
          // XANIN XZ · xaninstudio@gmail.com
        </p>
      </motion.div>
    </div>
  )
}