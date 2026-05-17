import { useState } from "react"
import { auth, db } from "../firebase"
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth"
import { collection, getDocs, query, where, updateDoc, doc } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import xenaStrict from "../assets/strict.png"
import xenaFocused from "../assets/focused.png"

export default function MemberLogin() {
  const [mode, setMode] = useState("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function checkTeamEmail(email) {
    const snap = await getDocs(query(collection(db, "team"), where("email", "==", email)))
    return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() }
  }

  async function handleLogin() {
    setError("")
    setLoading(true)
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      const member = await checkTeamEmail(cred.user.email)
      if (!member) {
        setError("Hmm~ this email isn't on the team roster. Ask Master Kaizo to add you first! 🐾")
        setLoading(false)
        return
      }
      try {
        await updateDoc(doc(db, "team", member.id), {
          active: true,
          lastSeen: new Date().toISOString()
        })
      } catch (e) { console.warn("Presence update failed:", e) }
      navigate("/member/projects")
    } catch (err) {
      const code = err.code
      if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setError("Wrong email or password~ Try again! 🐾")
      } else {
        setError("Something went wrong~ 🐾")
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    setError("")
    if (password !== confirmPassword) { setError("Passwords don't match~ Try again! 🐾"); return }
    if (password.length < 6) { setError("Password must be at least 6 characters~ 🐾"); return }
    setLoading(true)
    try {
      const member = await checkTeamEmail(email)
      if (!member) {
        setError("This email isn't on the team roster. Ask Master Kaizo to add you first! 🐾")
        setLoading(false)
        return
      }
      await createUserWithEmailAndPassword(auth, email, password)
      try {
        await updateDoc(doc(db, "team", member.id), {
          active: true,
          lastSeen: new Date().toISOString()
        })
      } catch (e) { console.warn("Presence update failed:", e) }
      navigate("/member/projects")
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("Account already exists~ Switch to Login mode! 🐾")
      } else {
        setError("Something went wrong~ 🐾")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-4 relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)", filter: "blur(40px)" }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-sm relative z-10"
      >
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-5 float">
            <motion.img
              key={mode}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              src={mode === "login" ? xenaStrict : xenaFocused}
              alt="XENA"
              className="w-20 h-20 rounded-full"
              style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 30px rgba(99,102,241,0.2)" }}
            />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#6366f1] pulse-dot" />
          </div>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// TEAM ACCESS</p>
          <h1 className="font-lab text-3xl font-bold text-white tracking-wide mb-1">
            {mode === "login" ? "Member Portal" : "Create Account"}
          </h1>
          <p className="text-gray-600 text-sm text-center leading-relaxed">
            {mode === "login"
              ? "Team members only~ Don't even try if you're not on the roster. 😌"
              : "First time? Set your password to access the member portal~ 🐾"}
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-1.5 mb-5 p-1 rounded-xl"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
          {[
            { key: "login",  label: "LOGIN"       },
            { key: "create", label: "FIRST TIME?" },
          ].map(m => (
            <button key={m.key} onClick={() => { setMode(m.key); setError("") }}
              className="flex-1 font-lab tracking-widest text-xs py-2.5 rounded-lg transition"
              style={{
                background: mode === m.key ? "rgba(99,102,241,0.85)" : "transparent",
                color: mode === m.key ? "#fff" : "#6b7280",
                boxShadow: mode === m.key ? "0 0 12px rgba(99,102,241,0.2)" : "none",
              }}>
              {m.label}
            </button>
          ))}
        </div>

        {/* Form card */}
        <div className="rounded-2xl p-6 mb-4"
          style={{ background: "rgba(10,10,20,0.85)", border: "1px solid rgba(99,102,241,0.15)" }}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="font-mono-lab text-gray-600 text-xs tracking-widest">EMAIL</label>
              <input type="email" placeholder="your@email.com" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-white placeholder-gray-700 focus:outline-none transition text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.15)" }} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-mono-lab text-gray-600 text-xs tracking-widest">
                {mode === "create" ? "CREATE PASSWORD" : "PASSWORD"}
              </label>
              <input type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && mode === "login" && handleLogin()}
                className="w-full rounded-xl px-4 py-3 text-white placeholder-gray-700 focus:outline-none transition text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.15)" }} />
            </div>

            <AnimatePresence>
              {mode === "create" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden flex flex-col gap-1.5"
                >
                  <label className="font-mono-lab text-gray-600 text-xs tracking-widest">CONFIRM PASSWORD</label>
                  <input type="password" placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                    className="w-full rounded-xl px-4 py-3 text-white placeholder-gray-700 focus:outline-none transition text-sm"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.15)" }} />
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl px-4 py-3"
                style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)" }}>
                <p className="text-red-300 text-xs leading-relaxed">{error}</p>
              </motion.div>
            )}

            <button
              onClick={mode === "login" ? handleLogin : handleCreate}
              disabled={loading}
              className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-xl transition text-white disabled:opacity-40 mt-1"
              style={{
                background: "rgba(99,102,241,0.9)",
                boxShadow: "0 0 20px rgba(99,102,241,0.2)",
                border: "1px solid rgba(99,102,241,0.5)",
              }}>
              {loading ? "// CHECKING..." : mode === "login" ? "ENTER →" : "CREATE ACCOUNT →"}
            </button>
          </div>
        </div>

        {/* Back to client login */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
          <p className="font-mono-lab text-gray-700 text-xs tracking-widest">OR</p>
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
        </div>

        <button onClick={() => navigate("/login")}
          className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-500 hover:text-white"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
          CLIENT LOGIN →
        </button>
      </motion.div>
    </div>
  )
}