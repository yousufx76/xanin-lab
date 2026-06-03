import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { db } from "../firebase"
import { doc, getDoc, setDoc, addDoc, collection, serverTimestamp } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { Phone, MessageCircle, Mail, Globe, X, Check } from "lucide-react"
import xenaCelebrate from "../assets/celebrate.png"
import xenaWorried from "../assets/worried.png"
import xenaFocused from "../assets/focused.png"
import xenaLoading from "../assets/loading.png"
import xenaParty from "../assets/party.png"
import xenaSad from "../assets/sadcrying.png"
import xenaHappy from "../assets/welcome.png"
import xenaSurprised from "../assets/surprised.png"

const CONTACT = {
  phone: "01352192471",
  whatsapp: "01352192471",
  discord: "xaninkaizo",
  gmail: "yousufx76@gmail.com",
  portfolio: "https://xanin-xz.vercel.app",
}

const REVIEW_WEBHOOK = "https://discord.com/api/webhooks/1505075476073414706/R5ERl-LEEh64pioxzZ3vJyZDBmsCu2AtAZV2jConOaCV2hHVJq3t-D_uGUQrrdizPph9"

const starMoods = {
  0: {
    img: xenaFocused,
    color: "#6366f1",
    message: "Hey there~ I'm XENA! Please give Master Kaizo an honest rating. It means a lot to us!",
    showContact: false,
  },
  1: {
    img: xenaSad,
    color: "#ef4444",
    message: "O-oh no... I'm so sorry it wasn't great. Please let Master Kaizo know what went wrong — he really wants to fix it for you~",
    showContact: true,
    contactMsg: "Talk to Master Kaizo directly:",
  },
  2: {
    img: xenaWorried,
    color: "#f97316",
    message: "Hmm... that's not what we hoped for~ Master Kaizo takes this seriously! Please reach out so he can make it right for you~",
    showContact: true,
    contactMsg: "Contact Master Kaizo directly:",
  },
  3: {
    img: xenaFocused,
    color: "#eab308",
    message: "Not bad~ but can we do better? If there's anything Master Kaizo can improve for you, please let him know! He'd love to make you fully happy~",
    showContact: true,
    contactMsg: "Want updates or changes? Reach out:",
  },
  4: {
    img: xenaHappy,
    color: "#6366f1",
    message: "Yay~ that makes me so happy! Master Kaizo worked really hard on this. Thank you for the kind rating~",
    showContact: false,
  },
  5: {
    img: xenaParty,
    color: "#4ade80",
    message: "EEEEK~ 5 STARS?! I'm literally jumping right now!! Master Kaizo is going to be SO happy!! Thank youuu~",
    showContact: false,
  },
}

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
            { name: "Client", value: clientName, inline: true },
            { name: "Rating", value: `${stars} (${rating}/5)`, inline: true },
            { name: "Review", value: review, inline: false },
            ...(feedbackTags?.length ? [{ name: "Tags", value: feedbackTags.join(", "), inline: false }] : []),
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
      
      // Send notification to client
      try {
        await addDoc(collection(db, "clients", project.clientEmail, "notifications"), {
          type: "review_requested",
          projectId,
          projectTitle: project.title,
          message: `Thank you for your ${rating}-star review on "${project.title}"! Master Kaizo really appreciates your feedback~`,
          senderName: "XANIN Studio",
          docUrl: null,
          docTitle: null,
          read: false,
          createdAt: serverTimestamp(),
        })
      } catch (err) { console.error("Notif failed silently", err) }
      
      setSubmitted(true)
    } catch (err) { console.error(err) }
    finally { setSubmitting(false) }
  }

  function handleSubmitClick() {
    if (!rating || !reviewText.trim()) return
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

  // Loading
  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-12 h-12 rounded-full mx-auto mb-3 animate-pulse" />
        <p className="text-xs text-lab-muted">Loading your review page...</p>
      </div>
    </div>
  )

  // Invalid
  if (invalid) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaWorried} className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-lab-border dark:border-lab-dark-border" />
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Invalid Link</p>
        <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Hmm~</h2>
        <p className="text-sm text-lab-muted max-w-sm mx-auto">
          This review link doesn't look right. Ask Master Kaizo for a new one~
        </p>
      </motion.div>
    </div>
  )

  // Already reviewed / submitted
  if (submitted || alreadyReviewed) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaCelebrate} className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-[#6366f1]/30" />
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">
          {alreadyReviewed && !submitted ? "Already Reviewed" : "Thank You"}
        </p>
        <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-2">
          {alreadyReviewed && !submitted ? "You already left a review~" : "Review submitted~"}
        </h2>
        {alreadyReviewed && existingReview && (
          <div className="rounded-2xl p-5 max-w-md mx-auto mt-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <div className="flex justify-center gap-1 mb-3">
              {[1,2,3,4,5].map(s => (
                <span key={s} className="text-xl" style={{ color: s <= existingReview.rating ? "#eab308" : "#d1d5db" }}>★</span>
              ))}
            </div>
            <p className="text-lab-muted text-sm leading-relaxed italic">"{existingReview.review}"</p>
          </div>
        )}
        {!alreadyReviewed && (
          <p className="text-sm text-lab-muted max-w-sm mx-auto mt-1">
            Master Kaizo has been notified. Thank you for your feedback~
          </p>
        )}
      </motion.div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-4 py-10 relative">

      {/* Contact Modal */}
      <AnimatePresence>
        {showContact && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowContact(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="w-full max-w-sm rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-0.5">Contact</p>
                  <h3 className="text-base font-bold text-lab-text dark:text-lab-dark-text">Reach Master Kaizo~</h3>
                </div>
                <button onClick={() => setShowContact(false)}
                  className="p-1.5 rounded-lg text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition">
                  <X size={15} />
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {[
                  { label: "Phone", value: CONTACT.phone, href: `tel:${CONTACT.phone}`, icon: Phone },
                  { label: "WhatsApp", value: CONTACT.whatsapp, href: `https://wa.me/${CONTACT.whatsapp}`, icon: MessageCircle },
                  { label: "Discord", value: CONTACT.discord, href: `https://discord.com/users/${CONTACT.discord}`, icon: MessageCircle },
                  { label: "Gmail", value: CONTACT.gmail, href: `mailto:${CONTACT.gmail}`, icon: Mail },
                  { label: "Portfolio", value: "xanin-xz.vercel.app", href: CONTACT.portfolio, icon: Globe },
                ].map((item, i) => (
                  <a key={i} href={item.href} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between px-4 py-3 rounded-xl border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all"
                    onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <item.icon size={13} className="text-lab-muted" />
                      <span className="text-sm text-lab-muted">{item.label}</span>
                    </div>
                    <span className="text-xs text-[#6366f1] font-medium">{item.value}</span>
                  </a>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback Popup */}
      <AnimatePresence>
        {showFeedbackPopup && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowFeedbackPopup(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="w-full max-w-md rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: "85vh", overflowY: "auto" }}
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-3 mb-5">
                <img src={mood.img} className="w-10 h-10 rounded-full flex-shrink-0 border-2 border-lab-border dark:border-lab-dark-border" />
                <div>
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-0.5">One more thing~</p>
                  <h3 className="text-sm font-bold text-lab-text dark:text-lab-dark-text">{feedbackTitle}</h3>
                </div>
              </div>

              <div className="flex flex-col gap-2 mb-6">
                {feedbackOptions[feedbackKey].map(option => (
                  <button key={option}
                    onClick={() => toggleTag(option)}
                    className={`text-left px-4 py-3 rounded-xl text-sm transition-all border flex items-center gap-2 ${
                      selectedTags.includes(option)
                        ? "bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border-[#6366f1]/30 text-lab-text dark:text-lab-dark-text"
                        : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:border-[#6366f1]/20"
                    }`}>
                    {selectedTags.includes(option) && <Check size={12} className="text-[#6366f1] flex-shrink-0" />}
                    {option}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => { setShowFeedbackPopup(false); doSubmit() }}
                  className="flex-1 text-sm py-3 rounded-xl border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                  Skip
                </button>
                <button
                  onClick={handleFeedbackDone}
                  className="flex-1 text-sm py-3 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white transition font-medium">
                  Submit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">

        {/* XENA mood bubble */}
        <div className="rounded-2xl p-5 mb-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border transition-all duration-300"
          style={{ borderColor: `${mood.color}30` }}>
          <AnimatePresence mode="wait">
            <motion.div key={rating}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex items-start gap-4">
              <img src={mood.img} alt="XENA"
                className="w-12 h-12 rounded-full flex-shrink-0 border-2"
                style={{ borderColor: `${mood.color}50` }} />
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: mood.color }}>Xena</p>
                <p className="text-sm text-lab-muted leading-relaxed">{mood.message}</p>
                {mood.showContact && (
                  <div className="mt-3">
                    <p className="text-xs text-lab-muted mb-2">{mood.contactMsg}</p>
                    <button onClick={() => setShowContact(true)}
                      className="text-xs px-3 py-1.5 rounded-xl font-medium transition-all"
                      style={{
                        background: `${mood.color}12`,
                        border: `1px solid ${mood.color}30`,
                        color: mood.color,
                      }}>
                      Contact Master Kaizo
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Project info */}
        <div className="rounded-2xl p-4 mb-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Project</p>
          <p className="font-bold text-lab-text dark:text-lab-dark-text">{project?.title}</p>
          <p className="text-xs text-lab-muted mt-0.5">{project?.type}</p>
        </div>

        {/* Review card */}
        <div className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">

          {/* Stars */}
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Your Rating</p>
          <div className="flex justify-center gap-3 mb-6">
            {[1, 2, 3, 4, 5].map(star => (
              <button key={star}
                onClick={() => handleRatingClick(star)}
                className="text-4xl transition-all duration-200"
                style={{
                  color: star <= rating ? (mood.color || "#eab308") : "#d1d5db",
                  transform: star <= rating ? "scale(1.15)" : "scale(1)",
                }}>
                ★
              </button>
            ))}
          </div>

          {/* Review textarea */}
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Your Review</p>
          <textarea
            value={reviewText}
            onChange={e => setReviewText(e.target.value)}
            placeholder="Share your experience working with Master Kaizo..."
            rows={4}
            className="w-full rounded-xl px-4 py-3 text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition resize-none mb-5 text-sm leading-relaxed"
          />

          <button
            onClick={handleSubmitClick}
            disabled={submitting || !rating || !reviewText.trim()}
            className="w-full text-sm font-semibold py-3.5 rounded-xl transition-all text-white disabled:opacity-40 bg-[#6366f1] hover:bg-[#5254cc]">
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </div>

        <p className="text-center text-xs text-lab-muted mt-6">
          XANIN XZ · xaninstudio@gmail.com
        </p>
      </motion.div>
    </div>
  )
}