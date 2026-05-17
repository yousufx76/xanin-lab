import { useState } from "react"
import { db } from "../firebase"
import { doc, updateDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"

export default function DeliveredModal({ project, onClose, onDone }) {
  const [price, setPrice] = useState(project.price || "")
  const [saving, setSaving] = useState(false)

  async function handleDeliver() {
    if (!price) return
    setSaving(true)
    try {
      await updateDoc(doc(db, "projects", project.id), {
        delivered: true,
        deliveredAt: new Date().toISOString(),
        price: price,
      })
      onDone()
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center px-4"
        style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
        onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          className="w-full max-w-md rounded-3xl p-6"
          style={{
            background: "rgba(10,10,20,0.99)",
            border: "1px solid rgba(74,222,128,0.25)",
            boxShadow: "0 0 60px rgba(74,222,128,0.08)",
          }}
          onClick={e => e.stopPropagation()}>

          <p className="font-mono-lab text-green-400 text-xs tracking-widest mb-1">// MARK AS DELIVERED</p>
          <h2 className="font-lab text-white text-xl font-bold tracking-wide mb-1">{project.title}</h2>
          <p className="text-gray-600 text-xs mb-6">{project.clientEmail}</p>

          <div className="rounded-2xl p-5 mb-4"
            style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(74,222,128,0.1)" }}>
            <p className="font-mono-lab text-green-400 text-xs tracking-widest mb-2">// CONFIRM PRICE</p>
            <input
              placeholder="e.g. 500 BDT"
              value={price}
              onChange={e => setPrice(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition"
            />
            <p className="text-gray-600 text-xs mt-2">This will be shown on the client's profile as total invested.</p>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose}
              className="flex-1 font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-500 hover:text-white"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              CANCEL
            </button>
            <button onClick={handleDeliver} disabled={saving || !price}
              className="flex-1 font-lab tracking-widest text-sm py-3 rounded-xl transition text-white disabled:opacity-40"
              style={{
                background: "rgba(74,222,128,0.15)",
                border: "1px solid rgba(74,222,128,0.35)",
                color: "#4ade80",
              }}>
              {saving ? "// SAVING..." : "★ CONFIRM DELIVERED"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}