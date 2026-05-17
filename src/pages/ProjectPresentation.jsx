import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { db } from "../firebase"
import { doc, getDoc, collection, getDocs } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { getProjectIcon } from "../utils/projectIcon"
import XenaGuide from "../components/XenaGuide"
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
    codeType === "member" ? `MEMBER CODE — ${identifier}` :
    `CLIENT CODE`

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
  const [popup, setPopup] = useState("guard") // guard | no | code | wrong | correct | master | member
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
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

    // Check master code
    if (masterCode && code === masterCode) {
      triggerDownload("master", "Master Kaizo")
      setPopup("master")
      return
    }

    // Check member codes
    const matchedMember = members.find(m =>
      m.personalCode && m.personalCode === code && m.codeEnabled !== false
    )
    if (matchedMember) {
      setDetectedMember(matchedMember)
      triggerDownload("member", matchedMember.name)
      setPopup("member")
      return
    }

    // Check project delivery code
    if (code === project.deliveryCode) {
      triggerDownload("client", "Client")
      setPopup("correct")
      return
    }

    // Wrong code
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
      onClick={backdropClick}
    >
      <AnimatePresence mode="wait">

        {/* ── POPUP 1: Security Guard ── */}
        {popup === "guard" && (
          <motion.div key="guard"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(99,102,241,0.25)",
              boxShadow: "0 0 60px rgba(99,102,241,0.15)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              src={xenaStrict} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 float"
              style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 24px rgba(99,102,241,0.3)" }}
              animate={{ rotate: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// SECURITY CHECK</p>
            <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-3 leading-snug">
              Hold it right there~
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Are you the real owner of this project or a team member of Master Kaizo? These files are not for just anyone~ 👀
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setPopup("code")}
                className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-2xl transition text-white"
                style={{ background: "rgba(99,102,241,0.8)", boxShadow: "0 0 20px rgba(99,102,241,0.2)" }}
              >
                YES, IT'S ME →
              </button>
              <button
                onClick={() => setPopup("no")}
                className="w-full font-lab tracking-widest text-sm py-3 rounded-2xl transition text-gray-500 hover:text-white"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                No, I'm just looking~
              </button>
            </div>
          </motion.div>
        )}

        {/* ── POPUP: No button response ── */}
        {popup === "no" && (
          <motion.div key="no"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(99,102,241,0.2)",
              boxShadow: "0 0 40px rgba(99,102,241,0.1)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              src={xenaCurious} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 float"
              style={{ border: "2px solid rgba(99,102,241,0.4)" }}
              initial={{ scale: 0.8 }} animate={{ scale: 1 }}
            />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// UNDERSTOOD~</p>
            <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-3">
              Didn't think so~ 😌
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              No worries! Feel free to look around the showcase. These files are safe with me~ 🐾
            </p>
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ delay: 3, duration: 0.5 }}
              onAnimationComplete={onClose}
            />
            <div className="mt-4 w-full rounded-full h-0.5 overflow-hidden"
              style={{ background: "rgba(99,102,241,0.1)" }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: "rgba(99,102,241,0.5)" }}
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: 3, ease: "linear" }}
                onAnimationComplete={onClose}
              />
            </div>
          </motion.div>
        )}

        {/* ── POPUP 2: Code Input ── */}
        {popup === "code" && (
          <motion.div key="code"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(99,102,241,0.25)",
              boxShadow: "0 0 60px rgba(99,102,241,0.15)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {loading ? (
              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest py-10">// LOADING...</p>
            ) : (
              <>
                <motion.img
                  src={xenaCurious} alt="XENA"
                  className="w-20 h-20 rounded-full mx-auto mb-5 float"
                  style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 20px rgba(99,102,241,0.25)" }}
                  animate={{ y: [-3, 3, -3] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// PROVE IT THEN~</p>
                <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-2">
                  Okay okay~ prove it! 😏
                </h2>
                <p className="text-gray-400 text-sm leading-relaxed mb-6">
                  Give me the secret delivery code and I'll let you through~ Don't even think about guessing!
                </p>

                {/* Code boxes */}
                <div className="flex items-center justify-center gap-3 mb-4">
                  {[0, 1, 2, 3].map(i => (
                    <div key={i}
                      className="w-14 h-16 rounded-2xl flex items-center justify-center font-lab text-3xl font-bold transition-all"
                      style={{
                        background: code[i] ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.04)",
                        border: `2px solid ${code[i] ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
                        color: "#fff",
                        boxShadow: code[i] ? "0 0 12px rgba(99,102,241,0.2)" : "none",
                      }}>
                      {code[i] || ""}
                    </div>
                  ))}
                </div>

                {/* Hidden input */}
                <input
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/, "").slice(0, 4))}
                  onKeyDown={(e) => e.key === "Enter" && handleCodeSubmit()}
                  className="opacity-0 absolute w-0 h-0"
                  maxLength={4}
                />

                {/* Visible tap area */}
                <button
                  onClick={() => document.querySelector('input[maxlength="4"]')?.focus()}
                  className="w-full font-mono-lab text-gray-600 text-xs tracking-widest mb-5 py-2"
                >
                  // tap here then type your code
                </button>

                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="flex-1 font-lab tracking-widest text-sm py-3 rounded-2xl transition text-gray-500 hover:text-white"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                    CANCEL
                  </button>
                  <button
                    onClick={handleCodeSubmit}
                    disabled={code.length !== 4}
                    className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-2xl transition text-white disabled:opacity-40"
                    style={{ background: "rgba(99,102,241,0.8)", boxShadow: code.length === 4 ? "0 0 16px rgba(99,102,241,0.25)" : "none" }}
                  >
                    CONFIRM →
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* ── POPUP 3a: Wrong Code ── */}
        {popup === "wrong" && (
          <motion.div key="wrong"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(248,113,113,0.2)",
              boxShadow: "0 0 40px rgba(248,113,113,0.08)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              src={xenaShocked} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5"
              style={{ border: "2px solid rgba(248,113,113,0.4)" }}
              animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
              transition={{ duration: 0.5 }}
            />
            <p className="font-mono-lab text-red-400 text-xs tracking-widest mb-3">// WRONG CODE~</p>
            <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-3">
              {wrongCount >= 3
                ? "HAHAHA~ seriously?! 😂"
                : "Nope~ not even close! 😂"}
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              {wrongCount >= 3
                ? "You've tried so many times~ Are you sure you're supposed to be here? Ask Master Kaizo for the code! 🐾"
                : "That's not it! Did you maybe mix up the numbers? Go ask for the right code~ I'll be watching! 👀"}
            </p>
            <div className="flex gap-2">
              <button onClick={onClose}
                className="flex-1 font-lab tracking-widest text-sm py-3 rounded-2xl transition text-gray-500 hover:text-white"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                CLOSE
              </button>
              <button onClick={() => setPopup("code")}
                className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-2xl transition text-white"
                style={{ background: "rgba(99,102,241,0.8)" }}>
                TRY AGAIN →
              </button>
            </div>
          </motion.div>
        )}

        {/* ── POPUP 3b: Correct — Client ── */}
        {popup === "correct" && (
          <motion.div key="correct"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(74,222,128,0.25)",
              boxShadow: "0 0 60px rgba(74,222,128,0.12)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              src={xenaParty} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 float"
              style={{ border: "2px solid rgba(74,222,128,0.5)", boxShadow: "0 0 24px rgba(74,222,128,0.3)" }}
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            />
            <p className="font-mono-lab text-green-400 text-xs tracking-widest mb-3">// ACCESS GRANTED~</p>
            <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-3">
              YESSS~ Welcome! 🎉
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Identity confirmed~ Your files are downloading right now! Save them somewhere safe — these are yours forever! 💚🐾
            </p>
            <button onClick={onClose}
              className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-2xl transition text-white"
              style={{ background: "rgba(74,222,128,0.25)", border: "1px solid rgba(74,222,128,0.35)" }}>
              THANK YOU XENA~ 🐾
            </button>
          </motion.div>
        )}

        {/* ── POPUP 3c: Master Code ── */}
        {popup === "master" && (
          <motion.div key="master"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(245,158,11,0.3)",
              boxShadow: "0 0 60px rgba(245,158,11,0.12)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              src={xenaSurprised} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5"
              style={{ border: "2px solid rgba(245,158,11,0.5)", boxShadow: "0 0 24px rgba(245,158,11,0.3)" }}
              animate={{ rotate: [-5, 5, -5, 5, 0] }}
              transition={{ duration: 0.6 }}
            />
            <p className="font-mono-lab text-yellow-400 text-xs tracking-widest mb-3">// MASTER ACCESS~</p>
            <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-3">
              M-Master Kaizo?! 😱
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              O-oh!! I'm so sorry for being suspicious earlier~ Please forgive me! 🙈 Your files are downloading right away! I'll be more careful next time, I promise~ 🐾
            </p>
            <button onClick={onClose}
              className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-2xl transition text-white"
              style={{ background: "rgba(245,158,11,0.25)", border: "1px solid rgba(245,158,11,0.35)" }}>
              IT'S FINE XENA~ 😄
            </button>
          </motion.div>
        )}

        {/* ── POPUP 3d: Member Code ── */}
        {popup === "member" && detectedMember && (
          <motion.div key="member"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="w-full max-w-sm rounded-3xl p-8 text-center"
            style={{
              background: "rgba(10,10,20,0.99)",
              border: "1px solid rgba(99,102,241,0.3)",
              boxShadow: "0 0 60px rgba(99,102,241,0.15)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.img
              src={xenaSerious} alt="XENA"
              className="w-20 h-20 rounded-full mx-auto mb-5 float"
              style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 24px rgba(99,102,241,0.3)" }}
              animate={{ y: [-3, 3, -3] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// TEAM ACCESS~</p>
            <h2 className="font-lab text-xl font-bold text-white tracking-wide mb-3">
              Oh~ it's {detectedMember.name}! 👀
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Sneaking around the files, are we? 😏 Your files are downloading~ By the way, don't forget about your ranking — Master Kaizo is watching! Keep up the good work~ 🐾
            </p>
            <button onClick={onClose}
              className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-2xl transition text-white"
              style={{ background: "rgba(99,102,241,0.8)", boxShadow: "0 0 16px rgba(99,102,241,0.2)" }}>
              GOT IT XENA~ 😄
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
      className="w-full rounded-2xl px-6 py-5"
      style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}
    >
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">{label}</p>
      {children}
    </motion.div>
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
  }

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-16 h-16 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.6)" }} />
        <p className="font-mono-lab text-[#6366f1] text-sm tracking-widest">// LOADING PROJECT...</p>
      </div>
    </div>
  )

  if (notFound) return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center text-center px-6">
      <img src={xenaWorried} alt="XENA" className="w-24 h-24 rounded-full mx-auto mb-6 float"
        style={{ border: "2px solid rgba(99,102,241,0.6)", boxShadow: "0 0 40px rgba(99,102,241,0.3)" }} />
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// NOT FOUND</p>
      <h2 className="font-lab text-3xl font-bold text-white mb-2 tracking-wide">Project not found~</h2>
      <p className="text-gray-500 text-sm mb-8">This project doesn't exist or was removed. 🐾</p>
      <button onClick={() => navigate("/showcase")}
        className="font-lab tracking-widest text-sm px-6 py-3 rounded-xl text-white transition"
        style={{ background: "rgba(99,102,241,0.8)" }}>
        ← BACK TO SHOWCASE
      </button>
    </div>
  )

  const completedDate = project.completedAt
    ? new Date(project.completedAt).toLocaleDateString("en-US", {
        month: "long", day: "numeric", year: "numeric"
      })
    : null

  const linkLabel =
    project.linkType === "web"    ? "🌐 VISIT LIVE SITE" :
    project.linkType === "video"  ? "🎬 WATCH VIDEO" :
    project.linkType === "design" ? "🎨 VIEW DESIGN" : null

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-8 py-10 relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Back button */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={() => navigate("/showcase")}
        className="font-mono-lab text-gray-500 hover:text-white text-xs tracking-widest px-4 py-2 rounded-xl transition mb-8 inline-flex items-center gap-2"
        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        ← SHOWCASE
      </motion.button>

      {/* Main layout */}
      <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 items-start">

        {/* ── LEFT SIDE ── */}
        <div className="w-full lg:w-[420px] flex-shrink-0 flex flex-col gap-4">

          {/* Thumbnail */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full rounded-2xl overflow-hidden"
            style={{ border: "1px solid rgba(99,102,241,0.15)" }}
          >
            {project.thumbnail ? (
              <img src={project.thumbnail} alt={project.title}
                className="w-full object-cover" style={{ maxHeight: "300px" }} />
            ) : (
              <div className="w-full h-56 flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(10,10,20,1))" }}>
                <span className="text-5xl opacity-30">{getProjectIcon(project.type)}</span>
              </div>
            )}
          </motion.div>

          {/* Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex gap-3"
          >
            {project.linkUrl && linkLabel && (
              <a href={project.linkUrl} target="_blank" rel="noopener noreferrer"
                className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-2xl transition text-white text-center"
                style={{
                  background: "rgba(99,102,241,0.8)",
                  border: "1px solid rgba(99,102,241,0.5)",
                  boxShadow: "0 0 20px rgba(99,102,241,0.2)",
                }}>
                {linkLabel}
              </a>
            )}
            {project.driveUrl && (
              <button
                onClick={() => setShowDownload(true)}
                className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-2xl transition text-white"
                style={{
                  background: "rgba(74,222,128,0.15)",
                  border: "1px solid rgba(74,222,128,0.3)",
                  boxShadow: "0 0 16px rgba(74,222,128,0.08)",
                }}
              >
                ⬇ GET FILES
              </button>
            )}
          </motion.div>

          {/* XENA message */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-start gap-3 px-4 py-4 rounded-2xl"
            style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)" }}
          >
            <img src={xenaCelebrate} alt="XENA" className="w-10 h-10 rounded-full float flex-shrink-0"
              style={{ border: "1px solid rgba(99,102,241,0.4)" }} />
            <div>
              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// XENA SAYS</p>
              <p className="text-gray-400 text-xs leading-relaxed">
                This project was completed with care and delivered with love~ We're proud of this one! 🐾
                {completedDate && (
                  <span className="block mt-1 text-gray-600">Completed {completedDate}</span>
                )}
              </p>
            </div>
          </motion.div>
        </div>

        {/* ── RIGHT SIDE ── */}
        <div className="flex-1 flex flex-col gap-4">
          <InfoBlock label="// PROJECT" delay={0.1}>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-2xl" style={{ textShadow: "0 0 12px rgba(99,102,241,0.5)" }}>
                {getProjectIcon(project.type)}
              </span>
              <h1 className="font-lab text-2xl sm:text-3xl font-bold text-white tracking-wide leading-tight">
                {project.title}
              </h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap mt-2">
              <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-gray-400"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                {project.type}
              </span>
              <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-[#6366f1]"
                style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
                #{String(project.tag).padStart(3, "0")}
              </span>
              <span className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-green-400"
                style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                COMPLETED ✓
              </span>
              {project.price && (
                <span className="font-lab text-green-400 font-bold ml-auto">{project.price}</span>
              )}
            </div>
          </InfoBlock>

          {project.process && (
            <InfoBlock label="// HOW IT WAS DONE" delay={0.15}>
              <p className="text-gray-300 leading-relaxed text-sm">{project.process}</p>
            </InfoBlock>
          )}

          {project.description && (
            <InfoBlock label="// PROJECT BRIEF" delay={0.2}>
              <p className="text-gray-300 leading-relaxed text-sm">{project.description}</p>
            </InfoBlock>
          )}

          {project.deliverables && (
            <InfoBlock label="// DELIVERABLES" delay={0.22}>
              <p className="text-gray-300 leading-relaxed text-sm">{project.deliverables}</p>
            </InfoBlock>
          )}

          {project.tools?.length > 0 && (
            <InfoBlock label="// TOOLS USED" delay={0.25}>
              <div className="flex gap-2 flex-wrap">
                {project.tools.map(t => (
                  <span key={t} className="font-mono-lab text-sm px-3 py-1.5 rounded-xl text-white"
                    style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.22)" }}>
                    {t}
                  </span>
                ))}
              </div>
            </InfoBlock>
          )}

          {project.assignedTo?.length > 0 && (
            <InfoBlock label="// TEAM" delay={0.28}>
              <div className="flex gap-3 flex-wrap">
                {project.assignedTo.map((name, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-xl"
                    style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.15)" }}>
                    <div className="w-7 h-7 rounded-full flex items-center justify-center font-lab text-white text-sm font-bold"
                      style={{ background: "rgba(99,102,241,0.3)" }}>
                      {name[0]}
                    </div>
                    <span className="font-lab text-white text-sm tracking-wide">{name}</span>
                  </div>
                ))}
              </div>
            </InfoBlock>
          )}

          {(project.clientName || project.clientContact) && (
            <InfoBlock label="// CLIENT" delay={0.3}>
              {project.clientName && (
                <p className="font-lab text-white font-bold tracking-wide mb-1">{project.clientName}</p>
              )}
              {project.clientContact && (
                <p className="font-mono-lab text-gray-500 text-xs leading-relaxed">{project.clientContact}</p>
              )}
            </InfoBlock>
          )}

          {project.timeline && (
            <InfoBlock label="// TIMELINE" delay={0.32}>
              <p className="font-lab text-white font-bold">{project.timeline}</p>
            </InfoBlock>
          )}

          {/* Client Review Block */}
          {review && (
            <InfoBlock label="// CLIENT REVIEW" delay={0.35}>
              <div className="flex items-center gap-1 mb-3">
                {[1,2,3,4,5].map(s => (
                  <span key={s} className="text-lg"
                    style={{ color: s <= review.rating ? "#eab308" : "#1f2937" }}>★</span>
                ))}
                <span className="font-mono-lab text-xs text-gray-600 ml-2 tracking-widest">
                  {review.rating}/5
                </span>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed italic mb-3">
                "{review.review}"
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center font-lab text-white text-xs font-bold"
                  style={{ background: "rgba(99,102,241,0.3)" }}>
                  {review.clientName?.[0]}
                </div>
                <p className="font-lab text-white text-sm tracking-wide">{review.clientName}</p>
                <span className="font-mono-lab text-gray-600 text-xs ml-auto">
                  {review.createdAt ? new Date(review.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric", month: "short", year: "numeric"
                  }) : ""}
                </span>
              </div>
            </InfoBlock>
          )}
        </div>
      </div>

      {/* Download popup flow */}
      <AnimatePresence>
        {showDownload && (
          <DownloadFlow
            project={project}
            onClose={() => setShowDownload(false)}
          />
        )}
      </AnimatePresence>

      <XenaGuide
        mood="celebrate"
        message="This is the finished work~ 🐾"
        detail="Everything about this project is presented here — how it was made, what tools were used, and how to get your files!"
      />
    </div>
  )
}