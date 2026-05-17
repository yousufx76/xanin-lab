import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import xenaStrict from "../../assets/strict.png"

export default function ApproveModal({ project, members, onApprove, onClose }) {
  const [selected, setSelected] = useState([])

  function toggleMember(name) {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name]
    )
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center px-4"
        style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md rounded-3xl p-6 sm:p-8"
          style={{
            background: "rgba(10,10,20,0.98)",
            border: "1px solid rgba(99,102,241,0.3)",
            boxShadow: "0 0 60px rgba(99,102,241,0.15)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* XENA Header */}
          <div className="flex items-center gap-4 mb-6">
            <img src={xenaStrict} alt="XENA"
              className="w-14 h-14 rounded-full float flex-shrink-0"
              style={{ border: "2px solid rgba(99,102,241,0.6)", boxShadow: "0 0 15px rgba(99,102,241,0.3)" }}
            />
            <div>
              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// APPROVAL REQUIRED</p>
              <p className="text-gray-500 text-xs mt-1">Assign team before approving</p>
            </div>
          </div>

          {/* Project Info */}
          <div className="rounded-2xl p-4 mb-6"
            style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.15)" }}>
            <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-1">PROJECT</p>
            <h3 className="font-lab text-white font-bold text-lg">{project.title}</h3>
            <p className="text-gray-500 text-sm">{project.clientName} · {project.price}</p>
          </div>

          {/* Member Selection */}
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// ASSIGN MEMBERS</p>
          {members.length === 0 ? (
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest text-center py-6">
              // NO TEAM MEMBERS YET — ADD SOME FIRST
            </p>
          ) : (
            <div className="flex flex-col gap-2 mb-6">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggleMember(m.name)}
                  className="flex items-center gap-4 p-3 rounded-xl transition text-left"
                  style={{
                    background: selected.includes(m.name)
                      ? "rgba(99,102,241,0.15)"
                      : "rgba(255,255,255,0.03)",
                    border: `1px solid ${selected.includes(m.name)
                      ? "rgba(99,102,241,0.4)"
                      : "rgba(255,255,255,0.06)"}`,
                  }}
                >
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold font-lab flex-shrink-0"
                    style={{ background: "rgba(99,102,241,0.3)", border: "1px solid rgba(99,102,241,0.4)" }}>
                    {m.name[0]}
                  </div>
                  <div className="flex-1">
                    <p className="font-lab text-white font-bold">{m.name}</p>
                    <p className="text-gray-500 text-xs">{m.role}</p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                    selected.includes(m.name)
                      ? "border-[#6366f1] bg-[#6366f1]"
                      : "border-gray-700"
                  }`}>
                    {selected.includes(m.name) && (
                      <span className="text-white text-xs">✓</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Selected count */}
          {selected.length > 0 && (
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4 text-center">
              // {selected.length} MEMBER{selected.length > 1 ? "S" : ""} SELECTED
            </p>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button onClick={onClose}
              className="flex-1 font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-400 hover:text-white"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              CANCEL
            </button>
            <button
              onClick={() => onApprove(project.id, selected)}
              disabled={selected.length === 0}
              className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-xl transition text-white disabled:opacity-40"
              style={{ background: "rgba(99,102,241,0.8)", boxShadow: selected.length > 0 ? "0 0 20px rgba(99,102,241,0.3)" : "none" }}
            >
              APPROVE ✓
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}