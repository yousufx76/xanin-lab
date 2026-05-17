import { useState } from "react"
import { auth, db, googleProvider } from "../firebase"
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth"
import { doc, setDoc, getDoc } from "firebase/firestore"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import xena from "../assets/xena.png"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleLogin(e) {
    if (e) e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      navigate("/dashboard")
    } catch (err) {
      setError("Hmm, I couldn't find that account. Did you get an invite from Master Kaizo? 🐾")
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

      // Check if client doc exists, create/update with google pfp
      const clientRef = doc(db, "clients", u.email)
      const clientSnap = await getDoc(clientRef)
      if (clientSnap.exists()) {
        // Update pfp from Google if not already set
        const data = clientSnap.data()
        if (!data.pfp && u.photoURL) {
          await setDoc(clientRef, { pfp: u.photoURL }, { merge: true })
        }
      } else {
        // New client — save basic info with google pfp
        await setDoc(clientRef, {
          clientName: u.displayName || "",
          pfp: u.photoURL || "",
          createdAt: new Date().toISOString(),
        })
      }
      navigate("/dashboard")
    } catch (err) {
      setError("Google sign-in failed. Try again or use email. 🐾")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-4 relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Background glow */}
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
            <img src={xena} alt="XENA"
              className="w-20 h-20 rounded-full"
              style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 30px rgba(99,102,241,0.2)" }} />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-400 pulse-dot" />
          </div>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// CLIENT PORTAL</p>
          <h1 className="font-lab text-3xl font-bold text-white tracking-wide mb-1">Welcome back~</h1>
          <p className="text-gray-600 text-sm text-center leading-relaxed">
            Sign in to check your project inside XANIN LAB. 🐾
          </p>
        </div>

        {/* Form card */}
        <div className="rounded-2xl p-6 mb-4"
          style={{ background: "rgba(10,10,20,0.85)", border: "1px solid rgba(99,102,241,0.15)" }}>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="font-mono-lab text-gray-600 text-xs tracking-widest">EMAIL</label>
              <input type="email" placeholder="your@email.com" value={email}
                onChange={(e) => setEmail(e.target.value)} required
                className="w-full rounded-xl px-4 py-3 text-white placeholder-gray-700 focus:outline-none transition text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.15)" }} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-mono-lab text-gray-600 text-xs tracking-widest">PASSWORD</label>
              <input type="password" placeholder="••••••••" value={password}
                onChange={(e) => setPassword(e.target.value)} required
                className="w-full rounded-xl px-4 py-3 text-white placeholder-gray-700 focus:outline-none transition text-sm"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.15)" }} />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl px-4 py-3"
                style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)" }}>
                <p className="text-red-300 text-xs leading-relaxed">{error}</p>
              </motion.div>
            )}

            <button type="submit" disabled={loading}
              className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-xl transition text-white disabled:opacity-40 mt-1"
              style={{
                background: "rgba(99,102,241,0.9)",
                boxShadow: "0 0 20px rgba(99,102,241,0.2)",
                border: "1px solid rgba(99,102,241,0.5)",
              }}>
              {loading ? "// CHECKING..." : "SIGN IN →"}
            </button>
          </form>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
          <p className="font-mono-lab text-gray-700 text-xs tracking-widest">OR</p>
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
        </div>

        {/* Google Login */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-white mb-3 flex items-center justify-center gap-3 disabled:opacity-40"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          CONTINUE WITH GOOGLE
        </button>

        {/* Member login */}
        <button
          onClick={() => navigate("/member-login")}
          className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-500 hover:text-white mb-6"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          TEAM MEMBER? LOGIN HERE →
        </button>

        {/* Portfolio link */}
        <p className="text-center font-mono-lab text-gray-700 text-xs tracking-widest">
          // No invite yet?{" "}
          <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
            className="text-[#6366f1] hover:text-indigo-400 transition">
            View Portfolio →
          </a>
        </p>
      </motion.div>
    </div>
  )
}