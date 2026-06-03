import { useState } from "react"
import { db } from "../firebase"
import { doc, updateDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { Check, X } from "lucide-react"
import { createPendingNotif } from "../utils/sendNotification"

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
      
      await createPendingNotif({
        clientId: project.clientEmail,
        clientName: project.clientName,
        projectId: project.id,
        projectTitle: project.title,
        type: "project_delivered",
        createdBy: "Admin",
      })
      
      onDone()
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          className="w-full max-w-md rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
          onClick={e => e.stopPropagation()}>

          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-xs font-semibold text-green-500 uppercase tracking-wider mb-1">Mark as Delivered</p>
              <h2 className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{project.title}</h2>
              <p className="text-xs text-lab-muted mt-0.5">{project.clientEmail}</p>
            </div>
            <button onClick={onClose}
              className="p-1.5 rounded-lg text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition">
              <X size={15} />
            </button>
          </div>

          <div className="rounded-2xl p-4 mb-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Confirm Price</p>
            <input
              placeholder="e.g. 500 BDT"
              value={price}
              onChange={e => setPrice(e.target.value)}
              className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
            />
            <p className="text-xs text-lab-muted mt-2">This will be shown on the client's profile as total invested.</p>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose}
              className="flex-1 text-sm py-3 rounded-xl border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
              Cancel
            </button>
            <button onClick={handleDeliver} disabled={saving || !price}
              className="flex-1 text-sm py-3 rounded-xl transition text-white disabled:opacity-40 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-green-600">
              {saving ? (
                <span className="text-sm">Saving...</span>
              ) : (
                <>
                  <Check size={14} />
                  <span>Confirm Delivered</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}