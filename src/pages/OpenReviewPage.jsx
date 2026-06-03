import { useState } from "react"
import { useParams } from "react-router-dom"
import { auth, db } from "../firebase"
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from "firebase/auth"
import { doc, getDoc, setDoc, addDoc, collection } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { Check, X } from "lucide-react"
import xenaFocused from "../assets/focused.png"
import xenaHappy from "../assets/welcome.png"
import xenaCelebrate from "../assets/celebrate.png"
import xenaWorried from "../assets/worried.png"
import xenaParty from "../assets/party.png"
import xenaSad from "../assets/sadcrying.png"
import xenaLoading from "../assets/loading.png"

const REVIEW_WEBHOOK = "https://discord.com/api/webhooks/1505075476073414706/R5ERl-LEEh64pioxzZ3vJyZDBmsCu2AtAZV2jConOaCV2hHVJq3t-D_uGUQrrdizPph9"

const starMoods = {
  0: { img: xenaFocused, color: "#6366f1", message: "Hey there~ I'm XENA! Give an honest rating — it really helps Master Kaizo grow!" },
  1: { img: xenaSad, color: "#ef4444", message: "Oh no~ I'm sorry it wasn't great. Please share what went wrong!" },
  2: { img: xenaWorried, color: "#f97316", message: "Hmm~ not what we hoped for. Master Kaizo really wants to improve!" },
  3: { img: xenaFocused, color: "#eab308", message: "Not bad~ but there's room to grow! What could be better?" },
  4: { img: xenaHappy, color: "#6366f1", message: "Yay~ that makes me happy! Thank you for the kind rating!" },
  5: { img: xenaParty, color: "#4ade80", message: "EEEEK~ 5 STARS?! Master Kaizo is going to be SO happy!!" },
}

const feedbackOptions = {
  bad: ["Design didn't match expectations", "Took longer than expected", "Communication could be better", "Price wasn't worth it", "Final result had bugs/issues"],
  okay: ["Design was good but not perfect", "Minor communication delays", "Wanted more revision options", "Expected more creativity"],
  great: ["Amazing design quality", "Fast delivery", "Great communication", "Went above and beyond", "Understood my vision perfectly", "Will definitely work again"],
}

export default function OpenReviewPage() {
  const { token } = useParams()
  const [stage, setStage] = useState("auth")
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isRegister, setIsRegister] = useState(true)
  const [authError, setAuthError] = useState("")
  const [name, setName] = useState("")
  const [role, setRole] = useState("")
  const [pfpFile, setPfpFile] = useState(null)
  const [pfpPreview, setPfpPreview] = useState(null)
  const [rating, setRating] = useState(0)
  const [reviewText, setReviewText] = useState("")
  const [selectedTags, setSelectedTags] = useState([])
  const [showTagPopup, setShowTagPopup] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [authChecking, setAuthChecking] = useState(false)

  const mood = starMoods[rating]
  const feedbackKey = rating <= 2 ? "bad" : rating === 3 ? "okay" : "great"

  async function verifyToken() {
    const snap = await getDoc(doc(db, "settings", "connectionlessReview"))
    if (!snap.exists() || snap.data().token !== token) return false
    return true
  }

  async function handleGoogle() {
    setAuthError("")
    setAuthChecking(true)
    try {
      const valid = await verifyToken()
      if (!valid) { setAuthError("This review link is invalid or has expired."); setAuthChecking(false); return }
      const provider = new GoogleAuthProvider()
      const result = await signInWithPopup(auth, provider)
      setUser(result.user)
      setName(result.user.displayName || "")
      setPfpPreview(result.user.photoURL || null)
      setStage("profile")
    } catch (err) { setAuthError("Google sign-in failed. Try email instead!") }
    finally { setAuthChecking(false) }
  }

  async function handleEmailAuth() {
    setAuthError("")
    setAuthChecking(true)
    try {
      const valid = await verifyToken()
      if (!valid) { setAuthError("This review link is invalid or has expired."); setAuthChecking(false); return }
      let result
      if (isRegister) {
        result = await createUserWithEmailAndPassword(auth, email, password)
      } else {
        result = await signInWithEmailAndPassword(auth, email, password)
      }
      setUser(result.user)
      setStage("profile")
    } catch (err) {
      const code = err.code
      if (code === "auth/email-already-in-use") { setAuthError("Already have an account? Try signing in!"); setIsRegister(false) }
      else if (code === "auth/weak-password") setAuthError("Password needs at least 6 characters.")
      else if (code === "auth/invalid-email") setAuthError("That email doesn't look right.")
      else if (code === "auth/wrong-password") setAuthError("Wrong password. Try again!")
      else setAuthError("Something went wrong. Please try again!")
    }
    finally { setAuthChecking(false) }
  }

  async function handleProfileDone() {
    if (!name.trim()) return
    setStage("review")
  }

  async function handleSubmit() {
    if (!rating || !reviewText.trim()) return
    setSubmitting(true)
    try {
      let pfpUrl = pfpPreview || ""
      // Upload pfp if file selected
      if (pfpFile) {
        const { uploadImageToCloudinary } = await import("../utils/uploadToCloudinary")
        pfpUrl = await uploadImageToCloudinary(pfpFile)
      }

      const reviewId = `open_${user.uid}_${Date.now()}`
      await setDoc(doc(db, "reviews", reviewId), {
        clientName: name.trim(),
        clientEmail: user.email,
        clientPfp: pfpUrl,
        clientRole: role.trim(),
        rating,
        review: reviewText.trim(),
        feedbackTags: selectedTags,
        projectTitle: null,
        projectId: null,
        isConnectionless: true,
        createdAt: new Date().toISOString(),
      })

      await setDoc(doc(db, "clients", user.email), {
        email: user.email,
        name: name.trim(),
        pfp: pfpUrl,
        role: role.trim(),
        joinedAt: new Date().toISOString(),
        isConnectionless: true,
      })

      try {
        await fetch(REVIEW_WEBHOOK, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: "⭐ **New Connectionless Review!**",
            embeds: [{
              color: rating >= 4 ? 0x4ade80 : rating === 3 ? 0xeab308 : 0xef4444,
              fields: [
                { name: "👤 Reviewer", value: name.trim(), inline: true },
                { name: "📧 Email", value: user.email, inline: true },
                { name: "⭐ Rating", value: `${"★".repeat(rating)}${"☆".repeat(5 - rating)} (${rating}/5)`, inline: false },
                { name: "💬 Review", value: reviewText.trim(), inline: false },
                ...(role ? [{ name: "🏷 Role", value: role, inline: true }] : []),
              ],
              timestamp: new Date().toISOString(),
              footer: { text: "XANIN LAB • Connectionless Review" }
            }]
          })
        })
      } catch (err) { console.error("Discord notify failed", err) }

      setStage("done")
    } catch (err) { console.error(err) }
    finally { setSubmitting(false) }
  }

  // ── DONE ──────────────────────────────────────────────────
  if (stage === "done") return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaCelebrate} className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-[#6366f1]/30" />
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Thank You!</p>
        <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Review submitted~</h2>
        <p className="text-sm text-lab-muted max-w-sm mx-auto">Master Kaizo has been notified. Your feedback means a lot!</p>
      </motion.div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">

        {/* ── AUTH STAGE ── */}
        {stage === "auth" && (
          <div className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <div className="flex items-center gap-3 mb-6">
              <img src={xenaHappy} className="w-10 h-10 rounded-full border-2 border-[#6366f1]/30" />
              <div>
                <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">XENA</p>
                <p className="text-sm text-lab-muted">Hey~ sign in to leave a review for Master Kaizo!</p>
              </div>
            </div>

            <button onClick={handleGoogle} disabled={authChecking}
              className="w-full flex items-center justify-center gap-3 text-sm font-medium py-3 rounded-xl transition text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 mb-3 disabled:opacity-40">
              <svg width="16" height="16" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
              <p className="text-xs text-lab-muted uppercase tracking-wider">or</p>
              <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
            </div>

            <div className="flex flex-col gap-3 mb-4">
              <input type="email" placeholder="Email address" value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
              <input type="password" placeholder="Password (min 6 characters)" value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            {authError && (
              <div className="rounded-xl px-4 py-3 mb-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                <p className="text-red-600 dark:text-red-400 text-sm">{authError}</p>
              </div>
            )}

            <button onClick={handleEmailAuth} disabled={authChecking || !email || !password}
              className="w-full bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition disabled:opacity-40 mb-3">
              {authChecking ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
            </button>

            <p className="text-center text-sm text-lab-muted">
              {isRegister ? "Already have an account?" : "New here?"}{" "}
              <button onClick={() => setIsRegister(!isRegister)}
                className="text-[#6366f1] hover:text-indigo-400 transition bg-transparent border-none cursor-pointer font-medium">
                {isRegister ? "Sign In" : "Register"}
              </button>
            </p>
          </div>
        )}

        {/* ── PROFILE STAGE ── */}
        {stage === "profile" && (
          <div className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <div className="flex items-center gap-3 mb-6">
              <img src={xenaFocused} className="w-10 h-10 rounded-full border-2 border-[#6366f1]/30" />
              <div>
                <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">XENA</p>
                <p className="text-sm text-lab-muted">Tell us a little about yourself~</p>
              </div>
            </div>

            {/* PFP picker */}
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center bg-[#6366f1]/10 border-2 border-[#6366f1]/20 flex-shrink-0">
                {pfpPreview
                  ? <img src={pfpPreview} alt="pfp" className="w-full h-full object-cover" />
                  : <span className="text-xl text-[#6366f1] font-bold">{name?.[0]?.toUpperCase() || "?"}</span>
                }
              </div>
              <div>
                <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text mb-1">Profile Photo <span className="text-lab-muted">(optional)</span></p>
                <input type="file" accept="image/*" onChange={e => {
                  const file = e.target.files[0]
                  if (file) { setPfpFile(file); setPfpPreview(URL.createObjectURL(file)) }
                }} className="text-xs text-lab-muted" />
              </div>
            </div>

            <div className="flex flex-col gap-3 mb-5">
              <input placeholder="Your name *" value={name} onChange={e => setName(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
              <input placeholder="Your role (e.g. Business Owner, Student) — optional" value={role}
                onChange={e => setRole(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <button onClick={handleProfileDone} disabled={!name.trim()}
              className="w-full bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition disabled:opacity-40">
              Continue →
            </button>
          </div>
        )}

        {/* ── REVIEW STAGE ── */}
        {stage === "review" && (
          <div>
            {/* XENA mood */}
            <div className="rounded-2xl p-5 mb-4 bg-white dark:bg-lab-dark-card border transition-all duration-300"
              style={{ borderColor: `${mood.color}30` }}>
              <AnimatePresence mode="wait">
                <motion.div key={rating} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.2 }}
                  className="flex items-start gap-4">
                  <img src={mood.img} className="w-12 h-12 rounded-full flex-shrink-0 border-2"
                    style={{ borderColor: `${mood.color}50` }} />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: mood.color }}>XENA</p>
                    <p className="text-sm text-lab-muted leading-relaxed">{mood.message}</p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Your Rating</p>
              <div className="flex justify-center gap-3 mb-6">
                {[1,2,3,4,5].map(star => (
                  <button key={star} onClick={() => { setRating(star); setSelectedTags([]) }}
                    className="text-4xl transition-all duration-200"
                    style={{
                      color: star <= rating ? mood.color : "#d1d5db",
                      transform: star <= rating ? "scale(1.15)" : "scale(1)",
                    }}>★</button>
                ))}
              </div>

              <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Your Review</p>
              <textarea value={reviewText} onChange={e => setReviewText(e.target.value)}
                placeholder="Share your experience working with Master Kaizo..."
                rows={4}
                className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition resize-none mb-5 leading-relaxed" />

              <button onClick={() => { if (rating && reviewText.trim()) setShowTagPopup(true) }}
                disabled={submitting || !rating || !reviewText.trim()}
                className="w-full text-sm font-semibold py-3.5 rounded-xl transition text-white disabled:opacity-40 bg-[#6366f1] hover:bg-[#5254cc]">
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* Tag popup */}
      <AnimatePresence>
        {showTagPopup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowTagPopup(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.93, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="w-full max-w-md rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: "85vh", overflowY: "auto" }}
              onClick={e => e.stopPropagation()}>
              <p className="text-sm font-bold text-lab-text dark:text-lab-dark-text mb-4">
                {rating <= 2 ? "What went wrong?" : rating === 3 ? "What could be improved?" : "What did you love most?"}
              </p>
              <div className="flex flex-col gap-2 mb-6">
                {feedbackOptions[feedbackKey].map(option => (
                  <button key={option} onClick={() => setSelectedTags(prev =>
                    prev.includes(option) ? prev.filter(t => t !== option) : [...prev, option]
                  )}
                    className={`text-left px-4 py-3 rounded-xl text-sm transition border flex items-center gap-2 ${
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
                <button onClick={() => { setShowTagPopup(false); handleSubmit() }}
                  className="flex-1 text-sm py-3 rounded-xl border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                  Skip
                </button>
                <button onClick={() => { setShowTagPopup(false); handleSubmit() }}
                  className="flex-1 text-sm py-3 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white transition font-medium">
                  Submit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}