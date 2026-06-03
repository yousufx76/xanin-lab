import { useState, useEffect } from "react"
import { auth, db, googleProvider } from "../firebase"
import { signInWithEmailAndPassword, signInWithPopup, onAuthStateChanged } from "firebase/auth"
import { doc, setDoc, getDoc } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { AlertCircle } from "lucide-react"
import xena from "../assets/xena.png"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) navigate("/dashboard")
    })
    return () => unsub()
  }, [navigate])

  async function handleLogin(e) {
    if (e) e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      navigate("/dashboard")
    } catch (err) {
      setError("Couldn't find that account. Did you get an invite from Master Kaizo?")
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleLogin() {
    setError("")
    setLoading(true)
    try {
      const result = await signInWithPopup(auth, googleProvider)
      const u = result.user
      const clientRef = doc(db, "clients", u.email)
      const clientSnap = await getDoc(clientRef)
      if (clientSnap.exists()) {
        const data = clientSnap.data()
        if (!data.pfp && u.photoURL) {
          await setDoc(clientRef, { pfp: u.photoURL }, { merge: true })
        }
      } else {
        await setDoc(clientRef, {
          clientName: u.displayName || "",
          pfp: u.photoURL || "",
          createdAt: new Date().toISOString(),
        })
      }
      navigate("/dashboard")
    } catch (err) {
      setError("Google sign-in failed. Try again or use email.")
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
            <img src={xena} alt="XENA" className="w-16 h-16 rounded-full"
              style={{ border: "2px solid rgba(99,102,241,0.3)", boxShadow: "0 4px 20px rgba(99,102,241,0.15)" }} />
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white dark:border-lab-dark-bg" />
          </div>
          <h1 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-1">Welcome back</h1>
          <p className="text-sm text-lab-muted text-center">
            Sign in to check your project inside XANIN LAB.
          </p>
        </div>

        {/* Form card */}
        <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border p-6 mb-4 shadow-sm">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-lab-muted uppercase tracking-wider">Email</label>
              <input type="email" placeholder="your@email.com" value={email}
                onChange={e => setEmail(e.target.value)} required
                className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-lab-muted uppercase tracking-wider">Password</label>
              <input type="password" placeholder="••••••••" value={password}
                onChange={e => setPassword(e.target.value)} required
                className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-xl px-4 py-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 flex items-start gap-2">
                <AlertCircle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-600 dark:text-red-400 text-xs leading-relaxed">{error}</p>
              </motion.div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-[#6366f1] hover:bg-[#5254cc] transition disabled:opacity-40">
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
          <p className="text-xs text-lab-muted">or</p>
          <div className="flex-1 h-px bg-lab-border dark:bg-lab-dark-border" />
        </div>

        {/* Google */}
        <button onClick={handleGoogleLogin} disabled={loading}
          className="w-full py-2.5 rounded-xl text-sm font-medium text-lab-text dark:text-lab-dark-text bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition mb-3 flex items-center justify-center gap-2.5 disabled:opacity-40 shadow-sm">
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>

        {/* Member login */}
        <button onClick={() => navigate("/member-login")}
          className="w-full py-2.5 rounded-xl text-sm font-medium text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition mb-6">
          Team Member? Login here
        </button>

        {/* Footer */}
        <p className="text-center text-xs text-lab-muted">
          No invite yet?{" "}
          <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
            className="text-[#6366f1] hover:underline transition">
            View Portfolio →
          </a>
        </p>
      </motion.div>
    </div>
  )
}