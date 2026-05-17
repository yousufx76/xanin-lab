import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"

import xenaCurious from "../assets/curious.png"
import xenaHappy from "../assets/welcome.png"
import xenaCelebrate from "../assets/celebrate.png"
import xenaParty from "../assets/party.png"
import xenaFocused from "../assets/focused.png"
import xenaLoading from "../assets/loading.png"
import xenaSadcrying from "../assets/sadcrying.png"
import xenaDisappointed from "../assets/disappointed.png"
import xenaWorried from "../assets/worried.png"
import xenaShocked from "../assets/shocked.png"
import xenaSurprised from "../assets/surprised.png"
import xenaSleepy from "../assets/sleepy.png"
import xenaStrict from "../assets/strict.png"
import xenaSerious from "../assets/serious.png"

export const XENA_MOODS = {
  curious:     xenaCurious,
  happy:       xenaHappy,
  welcome:     xenaHappy,
  celebrate:   xenaCelebrate,
  party:       xenaParty,
  focused:     xenaFocused,
  loading:     xenaLoading,
  sadcrying:   xenaSadcrying,
  disappointed: xenaDisappointed,
  worried:     xenaWorried,
  shocked:     xenaShocked,
  surprised:   xenaSurprised,
  sleepy:      xenaSleepy,
  strict:      xenaStrict,
  serious:     xenaSerious,
}

export default function XenaGuide({ mood = "curious", message, detail }) {
  const [open, setOpen] = useState(false)
  const [bubble, setBubble] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)
  const timerRef = useRef(null)

  // Show bubble briefly on mount then hide
  useEffect(() => {
    if (!message) return
    const show = setTimeout(() => setBubble(true), 800)
    const hide = setTimeout(() => setBubble(false), 4500)
    return () => { clearTimeout(show); clearTimeout(hide) }
  }, [message])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handle(e) {
      if (!e.target.closest("[data-xena-guide]")) setOpen(false)
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [open])

  function handleClick() {
    setOpen(prev => !prev)
    setBubble(false)
    if (!hasOpened) setHasOpened(true)
  }

  return (
    <div data-xena-guide className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">

      {/* Auto bubble — shows on page load briefly */}
      <AnimatePresence>
        {bubble && !open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92, x: 10 }}
            animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="max-w-[220px] rounded-2xl px-4 py-3 relative"
            style={{
              background: "rgba(10,10,20,0.95)",
              border: "1px solid rgba(99,102,241,0.2)",
              boxShadow: "0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px rgba(99,102,241,0.05)",
            }}
          >
            {/* Tail */}
            <div className="absolute -bottom-1.5 right-6 w-3 h-3 rotate-45"
              style={{
                background: "rgba(10,10,20,0.95)",
                border: "1px solid rgba(99,102,241,0.2)",
                borderTop: "none",
                borderLeft: "none",
              }} />
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// XENA</p>
            <p className="text-gray-300 text-xs leading-relaxed">{message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail panel — opens on click */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95, x: 10 }}
            animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            className="w-72 rounded-2xl overflow-hidden relative"
            style={{
              background: "rgba(10,10,20,0.98)",
              border: "1px solid rgba(99,102,241,0.2)",
              boxShadow: "0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.05)",
            }}
          >
            {/* Tail */}
            <div className="absolute -bottom-1.5 right-6 w-3 h-3 rotate-45"
              style={{
                background: "rgba(10,10,20,0.98)",
                border: "1px solid rgba(99,102,241,0.2)",
                borderTop: "none",
                borderLeft: "none",
              }} />

            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-4"
              style={{ borderBottom: "1px solid rgba(99,102,241,0.1)" }}>
              <motion.img
                key={mood}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={XENA_MOODS[mood]}
                alt="XENA"
                className="w-10 h-10 rounded-full flex-shrink-0 float"
                style={{ border: "1px solid rgba(99,102,241,0.35)" }}
              />
              <div className="flex-1 min-w-0">
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// XENA GUIDE</p>
                <p className="font-lab text-white text-sm tracking-wide font-bold">Lab Assistant</p>
              </div>
              <button onClick={() => setOpen(false)}
                className="font-mono-lab text-gray-600 hover:text-white transition text-xs flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-lg"
                style={{ background: "rgba(255,255,255,0.04)" }}>
                ✕
              </button>
            </div>

            {/* Message */}
            <div className="px-4 py-4">
              <p className="text-gray-300 text-sm leading-relaxed">
                {detail || message || "Hi~ I'm XENA! I'm here to help you navigate XANIN LAB. 🐾"}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* XENA button */}
      <motion.button
        onClick={handleClick}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="relative"
        style={{ filter: open ? "drop-shadow(0 0 12px rgba(99,102,241,0.4))" : "none" }}
      >
        <motion.img
          key={mood}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25 }}
          src={XENA_MOODS[mood]}
          alt="XENA"
          className="w-12 h-12 rounded-full float"
          style={{
            border: open
              ? "2px solid rgba(99,102,241,0.7)"
              : "2px solid rgba(99,102,241,0.4)",
            boxShadow: open
              ? "0 0 24px rgba(99,102,241,0.3)"
              : "0 0 12px rgba(99,102,241,0.15)",
            transition: "border-color 0.2s, box-shadow 0.2s",
          }}
        />
        {/* Pulse dot */}
        <div className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full pulse-dot"
          style={{ background: "#6366f1", boxShadow: "0 0 6px rgba(99,102,241,0.6)" }} />

        {/* Unread indicator — shows if bubble appeared but panel not opened */}
        <AnimatePresence>
          {!hasOpened && !bubble && message && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -top-0.5 -left-0.5 w-3 h-3 rounded-full"
              style={{ background: "#f59e0b", boxShadow: "0 0 6px rgba(245,158,11,0.6)" }}
            />
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  )
}