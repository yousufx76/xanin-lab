import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { db } from "../firebase"
import { doc, getDoc, collection, getDocs } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import XenaGuide from "../components/XenaGuide"
import { ArrowLeft, Download, ExternalLink, Check, Star } from "lucide-react"
import xenaLoading from "../assets/loading.png"
import xenaWorried from "../assets/worried.png"
import xenaCelebrate from "../assets/celebrate.png"
import xenaStrict from "../assets/strict.png"
import xenaShocked from "../assets/shocked.png"
import xenaParty from "../assets/party.png"
import xenaSurprised from "../assets/surprised.png"
import xenaSerious from "../assets/serious.png"
import xenaCurious from "../assets/curious.png"

const DISCORD_WEBHOOK = "https://discord.com/api/webhooks/1502984740980916325/G-jOFsSJEwQgVc7BjEIQcmbQz9etrlmnuXKTM3Thdv7y85qzC1djr0rMwj03lFMfTstI"

async function sendDiscordNotification({ project, codeType, identifier }) {
  const time = new Date().toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  })
  const typeEmoji =
    codeType === "master" ? "👑" :
    codeType === "member" ? "🎖️" : "🔑"
  const typeLabel =
    codeType === "master" ? "MASTER CODE (You!)" :
    codeType === "member" ? `MEMBER CODE — ${identifier}` : `CLIENT CODE`
  try {
    await fetch(DISCORD_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: "@everyone",
        embeds: [{
          title: `${typeEmoji} FILE DOWNLOADED — ${project.title}`,
          color: codeType === "master" ? 0xf59e0b : codeType === "member" ? 0x6366f1 : 0x4ade80,
          fields: [
            { name: "📁 Project", value: project.title, inline: true },
            { name: "🏷️ Tag", value: `#${String(project.tag).padStart(3, "0")}`, inline: true },
            { name: "🔐 Access Type", value: typeLabel, inline: false },
            { name: "🕐 Time", value: time, inline: false },
          ],
          footer: { text: "XANIN LAB • File Download Alert" },
          timestamp: new Date().toISOString(),
        }]
      })
    })
  } catch (err) {
    console.warn("Discord notification failed:", err)
  }
}

// ─── Download Popup Flow ──────────────────────────────────────────────────────
function DownloadFlow({ project, onClose }) {
  const [popup, setPopup] = useState("guard")
  const [code, setCode] = useState("")
  const [wrongCount, setWrongCount] = useState(0)
  const [detectedMember, setDetectedMember] = useState(null)
  const [members, setMembers] = useState([])
  const [masterCode, setMasterCode] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadCodes() {
      try {
        const [mSnap, settingsSnap] = await Promise.all([
          getDocs(collection(db, "team")),
          getDoc(doc(db, "settings", "studio"))
        ])
        setMembers(mSnap.docs.map(d => ({ id: d.id, ...d.data() })))
        setMasterCode(settingsSnap.data()?.masterCode || "")
      } catch (err) { console.error(err) }
      finally { setLoading(false) }
    }
    loadCodes()
  }, [])

  function handleCodeSubmit() {
    if (!code || code.length !== 4) return
    if (masterCode && code === masterCode) {
      triggerDownload("master", "Master Kaizo")
      setPopup("master")
      return
    }
    const matchedMember = members.find(m =>
      m.personalCode && m.personalCode === code && m.codeEnabled !== false
    )
    if (matchedMember) {
      setDetectedMember(matchedMember)
      triggerDownload("member", matchedMember.name)
      setPopup("member")
      return
    }
    if (code === project.deliveryCode) {
      triggerDownload("client", "Client")
      setPopup("correct")
      return
    }
    setWrongCount(prev => prev + 1)
    setCode("")
    setPopup("wrong")
  }

  function triggerDownload(codeType, identifier) {
    const a = document.createElement("a")
    a.href = project.driveUrl
    a.download = `${project.title}-files.zip`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    sendDiscordNotification({ project, codeType, identifier })
  }

  const backdropClick = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  const modalBase = "w-full max-w-sm rounded-2xl p-8 text-center bg-white dark:bg-lab-dark-card border"

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
      onClick={backdropClick}
    >
      <AnimatePresence mode="wait">

        {popup === "guard" && (
          <motion.div key="guard"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-lab-border dark:border-lab-dark-border`}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img src={xenaStrict} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-[#6366f1]/30"
              animate={{ rotate: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Security Check</p>
            <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-3 leading-snug">Hold it right there!</h2>
            <p className="text-lab-muted text-sm leading-relaxed mb-6">
              Are you the real owner of this project or a team member of Master Kaizo? These files are not for just anyone.
            </p>
            <div className="flex flex-col gap-2">
              <button onClick={() => setPopup("code")}
                className="w-full bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
                Yes, it's me →
              </button>
              <button onClick={() => setPopup("no")}
                className="w-full text-sm py-3 rounded-xl transition-all duration-200 text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                No, I'm just looking
              </button>
            </div>
          </motion.div>
        )}

        {popup === "no" && (
          <motion.div key="no"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-lab-border dark:border-lab-dark-border`}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img src={xenaCurious} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-lab-border dark:border-lab-dark-border"
              initial={{ scale: 0.8 }} animate={{ scale: 1 }}
            />
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Understood</p>
            <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-3">Didn't think so!</h2>
            <p className="text-lab-muted text-sm leading-relaxed">
              No worries! Feel free to look around the showcase. These files are safe with me.
            </p>
            <motion.div
              initial={{ opacity: 1 }} animate={{ opacity: 0 }}
              transition={{ delay: 3, duration: 0.5 }}
              onAnimationComplete={onClose}
            />
            <div className="mt-4 w-full rounded-full h-1 bg-lab-border dark:bg-lab-dark-border overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-[#6366f1]"
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: 3, ease: "linear" }}
                onAnimationComplete={onClose}
              />
            </div>
          </motion.div>
        )}

        {popup === "code" && (
          <motion.div key="code"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-lab-border dark:border-lab-dark-border`}
            onClick={(e) => e.stopPropagation()}
          >
            {loading ? (
              <div className="py-10">
                <img src={xenaLoading} className="w-10 h-10 rounded-full mx-auto mb-3 animate-pulse" />
                <p className="text-sm text-lab-muted">Loading...</p>
              </div>
            ) : (
              <>
                <motion.img src={xenaCurious} alt="XENA"
                  className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-[#6366f1]/30"
                  animate={{ y: [-3, 3, -3] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Prove It</p>
                <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Okay, prove it!</h2>
                <p className="text-lab-muted text-sm leading-relaxed mb-6">
                  Give me the secret delivery code and I'll let you through. Don't even think about guessing!
                </p>
                <div className="flex items-center justify-center gap-3 mb-4">
                  {[0, 1, 2, 3].map(i => (
                    <div key={i}
                      className={`w-14 h-16 rounded-xl flex items-center justify-center text-3xl font-bold transition-all border-2 ${
                        code[i]
                          ? "bg-[#6366f1]/10 border-[#6366f1]/50 text-lab-text dark:text-lab-dark-text"
                          : "bg-lab-bg dark:bg-lab-dark-bg border-lab-border dark:border-lab-dark-border text-lab-text dark:text-lab-dark-text"
                      }`}>
                      {code[i] || ""}
                    </div>
                  ))}
                </div>
                <input
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/, "").slice(0, 4))}
                  onKeyDown={(e) => e.key === "Enter" && handleCodeSubmit()}
                  className="opacity-0 absolute w-0 h-0"
                  maxLength={4}
                />
                <button
                  onClick={() => document.querySelector('input[maxlength="4"]')?.focus()}
                  className="w-full text-lab-muted text-xs mb-5 py-2 bg-transparent border-none cursor-pointer">
                  Tap here then type your code
                </button>
                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="flex-1 text-sm py-3 rounded-xl transition-all duration-200 text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    Cancel
                  </button>
                  <button
                    onClick={handleCodeSubmit}
                    disabled={code.length !== 4}
                    className="flex-1 bg-[#6366f1] hover:bg-[#5254cc] disabled:opacity-40 text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
                    Confirm →
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}

        {popup === "wrong" && (
          <motion.div key="wrong"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-red-200 dark:border-red-500/20`}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img src={xenaShocked} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-red-300 dark:border-red-500/40"
              animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
              transition={{ duration: 0.5 }}
            />
            <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-3">Wrong Code</p>
            <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-3">
              {wrongCount >= 3 ? "Seriously?!" : "Nope, not even close!"}
            </h2>
            <p className="text-lab-muted text-sm leading-relaxed mb-6">
              {wrongCount >= 3
                ? "You've tried so many times. Are you sure you're supposed to be here? Ask Master Kaizo for the code!"
                : "That's not it! Did you maybe mix up the numbers? Go ask for the right code — I'll be watching!"}
            </p>
            <div className="flex gap-2">
              <button onClick={onClose}
                className="flex-1 text-sm py-3 rounded-xl transition-all duration-200 text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                Close
              </button>
              <button onClick={() => setPopup("code")}
                className="flex-1 bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
                Try Again →
              </button>
            </div>
          </motion.div>
        )}

        {popup === "correct" && (
          <motion.div key="correct"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-green-200 dark:border-green-500/20`}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img src={xenaParty} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-green-300 dark:border-green-500/40"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            />
            <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-3">Access Granted</p>
            <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-3">Welcome! Your files are downloading.</h2>
            <p className="text-lab-muted text-sm leading-relaxed mb-6">
              Identity confirmed. Save them somewhere safe — these are yours forever!
            </p>
            <button onClick={onClose}
              className="w-full text-sm font-semibold py-3 rounded-xl transition-all duration-200 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
              Thank you!
            </button>
          </motion.div>
        )}

        {popup === "master" && (
          <motion.div key="master"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-amber-200 dark:border-amber-500/20`}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img src={xenaSurprised} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-amber-300 dark:border-amber-500/40"
              animate={{ rotate: [-5, 5, -5, 5, 0] }}
              transition={{ duration: 0.6 }}
            />
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-3">Master Access</p>
            <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-3">Master Kaizo?!</h2>
            <p className="text-lab-muted text-sm leading-relaxed mb-6">
              Sorry for being suspicious! Your files are downloading right away.
            </p>
            <button onClick={onClose}
              className="w-full text-sm font-semibold py-3 rounded-xl transition-all duration-200 text-amber-500 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
              It's fine!
            </button>
          </motion.div>
        )}

        {popup === "member" && detectedMember && (
          <motion.div key="member"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className={`${modalBase} border-[#6366f1]/20`}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img src={xenaSerious} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 border-2 border-[#6366f1]/30"
              animate={{ y: [-3, 3, -3] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-3">Team Access</p>
            <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-3">
              Oh, it's {detectedMember.name}!
            </h2>
            <p className="text-lab-muted text-sm leading-relaxed mb-6">
              Sneaking around the files? Your files are downloading. Keep up the good work — Master Kaizo is watching!
            </p>
            <button onClick={onClose}
              className="w-full bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200">
              Got it!
            </button>
          </motion.div>
        )}

      </AnimatePresence>
    </motion.div>
  )
}

// ─── Info Block ───────────────────────────────────────────────────────────────
function InfoBlock({ label, children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="w-full rounded-2xl px-5 py-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
    >
      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">{label}</p>
      {children}
    </motion.div>
  )
}

// ─── Team Member Card ─────────────────────────────────────────────────────────
function TeamMemberCard({ name, members }) {
  // Try to find this member in the loaded team list (to get pfp)
  const memberData = members.find(m =>
    m.name?.toLowerCase() === name?.toLowerCase()
  )
  const pfp = memberData?.pfp || memberData?.avatar || null

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
      {pfp ? (
        <img src={pfp} alt={name}
          className="w-8 h-8 rounded-full object-cover border border-lab-border dark:border-lab-dark-border flex-shrink-0" />
      ) : (
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#6366f1]/15 text-[#6366f1] text-xs font-bold flex-shrink-0">
          {name?.[0]?.toUpperCase()}
        </div>
      )}
      <span className="text-lab-text dark:text-lab-dark-text text-xs font-medium">{name}</span>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProjectPresentation() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [showDownload, setShowDownload] = useState(false)
  const [review, setReview] = useState(null)
  const [teamMembers, setTeamMembers] = useState([])

  useEffect(() => { fetchProject() }, [id])

  async function fetchProject() {
    try {
      const snap = await getDoc(doc(db, "projects", id))
      if (!snap.exists()) { setNotFound(true); return }
      setProject({ id: snap.id, ...snap.data() })
    } catch (err) {
      console.error(err)
      setNotFound(true)
    } finally {
      setLoading(false)
    }
    try {
      const reviewSnap = await getDoc(doc(db, "reviews", id))
      if (reviewSnap.exists()) setReview(reviewSnap.data())
    } catch (err) {
      console.warn("Review fetch silently failed", err)
    }
    // Fetch team members to get pfp data
    try {
      const teamSnap = await getDocs(collection(db, "team"))
      setTeamMembers(teamSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.warn("Team fetch silently failed", err)
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-16 h-16 rounded-full mx-auto mb-4 animate-pulse" />
        <p className="text-sm text-lab-muted">Loading project...</p>
      </div>
    </div>
  )

  if (notFound) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center text-center px-6">
      <img src={xenaWorried} alt="XENA"
        className="w-24 h-24 rounded-full mx-auto mb-6 border-2 border-lab-border dark:border-lab-dark-border" />
      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Not Found</p>
      <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Project not found</h2>
      <p className="text-lab-muted text-sm mb-8">This project doesn't exist or was removed.</p>
      <button onClick={() => navigate("/showcase")}
        className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-200 flex items-center gap-2">
        <ArrowLeft size={14} /> Back to Showcase
      </button>
    </div>
  )

  const completedDate = project.completedAt
    ? new Date(project.completedAt).toLocaleDateString("en-US", {
        month: "long", day: "numeric", year: "numeric"
      })
    : null

  const linkLabel =
    project.linkType === "web"    ? "Visit Live Site" :
    project.linkType === "video"  ? "Watch Video" :
    project.linkType === "design" ? "View Design" : null

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg px-4 sm:px-8 py-8 relative">

      {/* Back button */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={() => navigate("/showcase")}
        className="flex items-center gap-2 text-sm text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text px-4 py-2 rounded-xl transition-all duration-200 mb-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
      >
        <ArrowLeft size={14} /> Showcase
      </motion.button>

      {/* ── TWO COLUMN LAYOUT ── */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-5 items-start">

        {/* ══ LEFT COLUMN — thumbnail + XENA + review ══ */}
        <div className="flex flex-col gap-4">

          {/* Thumbnail */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full rounded-2xl overflow-hidden border border-lab-border dark:border-lab-dark-border"
          >
            {project.thumbnail ? (
              <img src={project.thumbnail} alt={project.title}
                className="w-full object-cover max-h-72" />
            ) : (
              <div className="w-full h-52 flex items-center justify-center bg-white dark:bg-lab-dark-card">
                <span className="text-5xl opacity-20">{getProjectIcon(project.type)}</span>
              </div>
            )}
          </motion.div>

          {/* Action buttons */}
          {(project.linkUrl || project.driveUrl) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="flex gap-3"
            >
              {project.linkUrl && linkLabel && (
                <a href={project.linkUrl} target="_blank" rel="noopener noreferrer"
                  className="flex-1 bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-semibold py-2.5 rounded-xl transition-all duration-200 text-center flex items-center justify-center gap-2">
                  <ExternalLink size={13} /> {linkLabel}
                </a>
              )}
              {project.driveUrl && (
                <button
                  onClick={() => setShowDownload(true)}
                  className="flex-1 text-sm font-semibold py-2.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:border-green-400 dark:hover:border-green-500/40">
                  <Download size={13} /> Get Files
                </button>
              )}
            </motion.div>
          )}

          {/* XENA message */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex items-start gap-3 px-4 py-4 rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
          >
            <img src={xenaCelebrate} alt="XENA"
              className="w-9 h-9 rounded-full flex-shrink-0 border border-[#6366f1]/20" />
            <div>
              <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-1">XENA says</p>
              <p className="text-lab-muted text-xs leading-relaxed">
                This project was completed with care and delivered with love. We're proud of this one!
                {completedDate && <span className="block mt-0.5">Completed {completedDate}</span>}
              </p>
            </div>
          </motion.div>

          {/* Client Review */}
          {review && (
            <InfoBlock label="Client Review" delay={0.15}>
              <div className="flex items-center gap-1 mb-2">
                {[1,2,3,4,5].map(s => (
                  <Star key={s} size={14}
                    className={s <= review.rating ? "text-amber-400 fill-amber-400" : "text-lab-border dark:text-lab-dark-border"} />
                ))}
                <span className="text-xs text-lab-muted ml-1">{review.rating}/5</span>
              </div>
              <p className="text-lab-muted text-xs leading-relaxed italic mb-3">"{review.review}"</p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center bg-[#6366f1]/15 text-[#6366f1] text-xs font-bold">
                  {review.clientName?.[0]}
                </div>
                <p className="text-lab-text dark:text-lab-dark-text text-xs font-medium">{review.clientName}</p>
                <span className="text-lab-muted text-xs ml-auto">
                  {review.createdAt ? new Date(review.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric", month: "short", year: "numeric"
                  }) : ""}
                </span>
              </div>
            </InfoBlock>
          )}
        </div>

        {/* ══ RIGHT COLUMN — all info ══ */}
        <div className="flex flex-col gap-4">

          {/* Project header */}
          <InfoBlock label="Project" delay={0.08}>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{getProjectIcon(project.type)}</span>
              <h1 className="text-xl sm:text-2xl font-bold text-lab-text dark:text-lab-dark-text leading-tight">
                {project.title}
              </h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 px-2.5 py-1 rounded-full text-xs font-medium">
                {project.type}
              </span>
              <span className="text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border px-2.5 py-1 rounded-full text-xs font-medium">
                #{String(project.tag).padStart(3, "0")}
              </span>
              <span className="text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                <Check size={10} /> Completed
              </span>
            </div>
          </InfoBlock>

          {/* How it was done */}
          {project.process && (
            <InfoBlock label="How It Was Done" delay={0.12}>
              <p className="text-lab-muted leading-relaxed text-sm">{project.process}</p>
            </InfoBlock>
          )}

          {/* Project Brief */}
          {project.description && (
            <InfoBlock label="Project Brief" delay={0.15}>
              <p className="text-lab-muted leading-relaxed text-sm">{project.description}</p>
            </InfoBlock>
          )}

          {/* Deliverables */}
          {project.deliverables && (
            <InfoBlock label="Deliverables" delay={0.18}>
              <p className="text-lab-muted leading-relaxed text-sm">{project.deliverables}</p>
            </InfoBlock>
          )}

          {/* Tools */}
          {project.tools?.length > 0 && (
            <InfoBlock label="Tools Used" delay={0.2}>
              <div className="flex gap-2 flex-wrap">
                {project.tools.map(t => (
                  <span key={t}
                    className="text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 px-2.5 py-1 rounded-full text-xs font-medium">
                    {t}
                  </span>
                ))}
              </div>
            </InfoBlock>
          )}

          {/* Client + Timeline side by side */}
          {(project.clientName || project.timeline) && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 }}
              className="grid grid-cols-2 gap-4"
            >
              {project.clientName && (
                <div className="rounded-2xl px-5 py-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Client</p>
                  <p className="text-lab-text dark:text-lab-dark-text font-semibold text-sm">{project.clientName}</p>
                  {project.clientContact && (
                    <p className="text-lab-muted text-xs mt-0.5">{project.clientContact}</p>
                  )}
                </div>
              )}
              {project.timeline && (
                <div className="rounded-2xl px-5 py-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Timeline</p>
                  <p className="text-lab-text dark:text-lab-dark-text font-semibold text-sm">{project.timeline}</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Team with pfp */}
          {project.assignedTo?.length > 0 && (
            <InfoBlock label="Team" delay={0.25}>
              <div className="flex gap-3 flex-wrap">
                {project.assignedTo.map((name, i) => (
                  <TeamMemberCard key={i} name={name} members={teamMembers} />
                ))}
              </div>
            </InfoBlock>
          )}

        </div>
      </div>

      {/* Download popup */}
      <AnimatePresence>
        {showDownload && (
          <DownloadFlow project={project} onClose={() => setShowDownload(false)} />
        )}
      </AnimatePresence>

      <XenaGuide
        mood="celebrate"
        message="This is the finished work."
        detail="Everything about this project is presented here — how it was made, what tools were used, and how to get your files!"
      />
    </div>
  )
}