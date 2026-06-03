import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X } from "lucide-react"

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
  curious:      xenaCurious,
  happy:        xenaHappy,
  welcome:      xenaHappy,
  celebrate:    xenaCelebrate,
  party:        xenaParty,
  focused:      xenaFocused,
  loading:      xenaLoading,
  sadcrying:    xenaSadcrying,
  disappointed: xenaDisappointed,
  worried:      xenaWorried,
  shocked:      xenaShocked,
  surprised:    xenaSurprised,
  sleepy:       xenaSleepy,
  strict:       xenaStrict,
  serious:      xenaSerious,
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

      {/* Auto bubble */}
      <AnimatePresence>
        {bubble && !open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.92, x: 10 }}
            animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="max-w-[220px] rounded-2xl px-4 py-3 relative bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border shadow-lg"
          >
            {/* Tail */}
            <div className="absolute -bottom-1.5 right-6 w-3 h-3 rotate-45 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border border-t-0 border-l-0" />
            <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-1">Xena</p>
            <p className="text-xs text-lab-muted leading-relaxed">{message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95, x: 10 }}
            animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", damping: 22, stiffness: 280 }}
            className="w-72 rounded-2xl overflow-hidden relative bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border shadow-xl"
          >
            {/* Tail */}
            <div className="absolute -bottom-1.5 right-6 w-3 h-3 rotate-45 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border border-t-0 border-l-0" />

            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-4 border-b border-lab-border dark:border-lab-dark-border">
              <motion.img
                key={mood}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={XENA_MOODS[mood]}
                alt="XENA"
                className="w-10 h-10 rounded-full flex-shrink-0 border-2 border-[#6366f1]/30"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">Xena Guide</p>
                <p className="text-sm font-bold text-lab-text dark:text-lab-dark-text">Lab Assistant</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition flex-shrink-0">
                <X size={13} />
              </button>
            </div>

            {/* Message */}
            <div className="px-4 py-4">
              <p className="text-sm text-lab-muted leading-relaxed">
                {detail || message || "Hi~ I'm XENA! I'm here to help you navigate XANIN LAB."}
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
      >
        <motion.img
          key={mood}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25 }}
          src={XENA_MOODS[mood]}
          alt="XENA"
          className="w-12 h-12 rounded-full"
          style={{
            border: open ? "2px solid rgba(99,102,241,0.7)" : "2px solid rgba(99,102,241,0.35)",
            boxShadow: open ? "0 0 20px rgba(99,102,241,0.25)" : "0 0 10px rgba(99,102,241,0.1)",
            transition: "border-color 0.2s, box-shadow 0.2s",
          }}
        />

        {/* Active pulse dot */}
        <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#6366f1] animate-pulse" />

        {/* Unread indicator */}
        <AnimatePresence>
          {!hasOpened && !bubble && message && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-amber-400"
            />
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  )
}