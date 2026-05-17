import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import xena from "../assets/xena.png"
import XenaGuide from "../components/XenaGuide"

export default function XenaFlow() {
  const navigate = useNavigate()

  useEffect(() => {
    function handleKey(e) {
      if (e.shiftKey && e.key === "A") navigate("/studio")
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [navigate])

  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-5 sm:px-6 text-center relative overflow-hidden">
      <div className="scan-line fixed inset-0 pointer-events-none z-0 h-40 w-full" />

      {/* Background glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)", filter: "blur(40px)" }} />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)", filter: "blur(30px)" }} />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center">

        {/* XENA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative mb-8 float"
        >
          <div className="absolute inset-0 rounded-full blur-2xl opacity-30"
            style={{ background: "radial-gradient(circle, #6366f1, transparent)" }} />
          <img src={xena} alt="XENA"
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full relative z-10"
            style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 40px rgba(99,102,241,0.25)" }} />
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-400 pulse-dot z-20" />
        </motion.div>

        {/* Label */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="font-mono-lab text-[#6366f1] text-xs tracking-[0.3em] mb-4"
        >
          // SYSTEM ONLINE · XANIN LAB v1.0
        </motion.p>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="font-lab text-5xl sm:text-7xl font-bold text-white tracking-widest mb-3"
          style={{ textShadow: "0 0 60px rgba(99,102,241,0.2)" }}
        >
          XANIN LAB
        </motion.h1>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="font-mono-lab text-gray-600 text-xs sm:text-sm tracking-widest mb-10"
        >
          CREATIVE STUDIO · EST. 2025
        </motion.p>

        {/* Divider line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="w-32 h-px mb-10"
          style={{ background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.5), transparent)" }}
        />

        {/* Description */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          className="text-gray-500 max-w-sm text-sm leading-relaxed mb-10 px-4"
        >
          A private creative studio where ideas become reality. If you received an invite from Master Kaizo, click it to get started.
        </motion.p>

        {/* Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.5 }}
          className="flex flex-col items-center gap-3 w-full"
        >
          <button
            onClick={() => navigate("/login")}
            className="font-lab tracking-widest text-sm font-semibold px-10 py-3.5 rounded-2xl transition text-white w-full max-w-[260px]"
            style={{
              background: "rgba(99,102,241,0.9)",
              boxShadow: "0 0 24px rgba(99,102,241,0.3)",
              border: "1px solid rgba(99,102,241,0.6)",
            }}
          >
            CLIENT LOGIN →
          </button>

          <button
            onClick={() => navigate("/member-login")}
            className="font-lab tracking-widest text-sm px-10 py-3 rounded-2xl transition text-gray-500 hover:text-white w-full max-w-[260px]"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            TEAM MEMBER →
          </button>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="flex items-center gap-8 mt-14"
        >
          {[
            { value: "∞", label: "IDEAS" },
            { value: "01", label: "STUDIO" },
            { value: "🐾", label: "XENA" },
          ].map((s, i) => (
            <div key={i} className="text-center">
              <p className="font-lab text-xl font-bold text-white mb-1"
                style={{ textShadow: "0 0 20px rgba(99,102,241,0.3)" }}>{s.value}</p>
              <p className="font-mono-lab text-gray-700 text-xs tracking-widest">{s.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Hidden hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="font-mono-lab text-gray-900 text-xs mt-14 select-none hidden sm:block tracking-widest"
        >
          // you know what to press
        </motion.p>
      </div>

      <XenaGuide
        mood="welcome"
        message="Hii~ I'm XENA! Welcome to XANIN LAB 🐾"
        detail="If you received an invite from Master Kaizo click it to get started. Already have an account? Sign in as a client or team member!"
      />
    </div>
  )
}