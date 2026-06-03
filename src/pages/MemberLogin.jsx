import { useState, useEffect } from "react"
import { auth, db } from "../firebase"
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged } from "firebase/auth"
import { collection, getDocs, query, where, updateDoc, doc } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { AlertCircle } from "lucide-react"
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

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const member = await checkTeamEmail(u.email)
        if (member) navigate("/member/projects")
      }
    })
    return () => unsub()
  }, [navigate])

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
        setError("This email isn't on the team roster. Ask Master Kaizo to add you first.")
        setLoading(false)
        return
      }
      try {
        await updateDoc(doc(db, "team", member.id), {
          active: true, lastSeen: new Date().toISOString()
        })
      } catch (e) { console.warn("Presence update failed:", e) }
      navigate("/member/projects")
    } catch (err) {
      const code = err.code
      if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setError("Wrong email or password. Try again.")
      } else {
        setError("Something went wrong. Try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    setError("")
    if (password !== confirmPassword) { setError("Passwords don't match."); return }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return }
    setLoading(true)
    try {
      const member = await checkTeamEmail(email)
      if (!member) {
        setError("This email isn't on the team roster. Ask Master Kaizo to add you first.")
        setLoading(false)
        return
      }
      await createUserWithEmailAndPassword(auth, email, password)
      try {
        await updateDoc(doc(db, "team", member.id), {
          active: true, lastSeen: new Date().toISOString()
        })
      } catch (e) { console.warn("Presence update failed:", e) }
      navigate("/member/projects")
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("Account already exists. Switch to Login.")
      } else {
        setError("Something went wrong. Try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-sm">

        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-5">
            <motion.img
              key={mode}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
              src={mode === "login" ? xenaStrict : xenaFocused}
              alt="XENA"
              className="w-16 h-16 rounded-full"
              style={{ border: "2px solid rgba(99,102,241,0.3)", boxShadow: "0 4px 20px rgba(99,102,241,0.15)" }}
            />
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#6366f1] border-2 border-white dark:border-lab-dark-bg" />
          </div>
          <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-1">
            {mode === "login" ? "Member Portal" : "Create Account"}
          </h1>
          <p className="text-sm text-lab-muted text-center leading-relaxed">
            {mode === "login"
              ? "Team members only. Not on the roster? Ask Master Kaizo."
              : "First time? Set your password to access the portal."}
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-1 mb-5 p-1 rounded-xl bg-lab-border dark:bg-lab-dark-border">
          {[
            { key: "login", label: "Login" },
            { key: "create", label: "First Time?" },
          ].map(m => (
            <button key={m.key} onClick={() => { setMode(m.key); setError("") }}
              className={`flex-1 text-xs font-semibold py-2 rounded-lg transition-all ${
                mode === m.key
                  ? 'bg-white dark:bg-lab-dark-card text-lab-text dark:text-lab-dark-text shadow-sm'
                  : 'text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
              }`}>
              {m.label}
            </button>
          ))}
        </div>

        {/* Form card */}
        <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border p-6 mb-4 shadow-sm">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-lab-muted uppercase tracking-wider">Email</label>
              <input type="email" placeholder="your@email.com" value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-lab-muted uppercase tracking-wider">
                {mode === "create" ? "Create Password" : "Password"}
              </label>
              <input type="password" placeholder="••••••••" value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && mode === "login" && handleLogin()}
                className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <AnimatePresence>
              {mode === "create" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden space-y-1.5">
                  <label className="text-xs font-medium text-lab-muted uppercase tracking-wider">Confirm Password</label>
                  <input type="password" placeholder="••••••••" value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleCreate()}
                    className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-xl px-4 py-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 flex items-start gap-2">
                <AlertCircle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-600 dark:text-red-400 text-xs leading-relaxed">{error}</p>
              </motion.div>
            )}

            <button
              onClick={mode === "login" ? handleLogin : handleCreate}
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-[#6366f1] hover:bg-[#5254cc] transition disabled:opacity-40">
              {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
          <p className="text-xs text-lab-muted">or</p>
          <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
        </div>

        <button onClick={() => navigate("/login")}
          className="w-full py-2.5 rounded-xl text-sm font-medium text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition">
          Client Login
        </button>
      </motion.div>
    </div>
  )
}