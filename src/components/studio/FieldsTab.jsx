import { useState, useEffect } from "react"
import { db } from "../../firebase"
import { collection, addDoc, getDocs, deleteDoc, doc } from "firebase/firestore"
import { motion } from "framer-motion"
import { X } from "lucide-react"

export default function FieldsTab() {
  const [fields, setFields] = useState([])
  const [newField, setNewField] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchFields() }, [])

  async function fetchFields() {
    try {
      const snap = await getDocs(collection(db, "fields"))
      setFields(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function addField() {
    if (!newField.trim()) return
    await addDoc(collection(db, "fields"), {
      name: newField.trim(),
      createdAt: new Date().toISOString(),
    })
    setNewField("")
    fetchFields()
  }

  async function deleteField(id) {
    await deleteDoc(doc(db, "fields", id))
    fetchFields()
  }

  return (
    <div>

      {/* Add Field */}
      <div className="rounded-2xl p-6 mb-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Add Field Tag</p>
        <p className="text-sm text-lab-muted mb-4">
          Field tags appear as filters on the Team page and as badges on member profiles.
        </p>
        <div className="flex gap-3">
          <input
            placeholder="e.g. Web Designer, Video Editor..."
            value={newField}
            onChange={e => setNewField(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addField()}
            className="flex-1 rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
          />
          <button onClick={addField}
            className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-medium px-6 py-3 rounded-xl transition">
            + Add
          </button>
        </div>
      </div>

      {/* Fields List */}
      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Current Fields</p>
      {loading ? (
        <p className="text-xs text-lab-muted text-center py-10">Loading...</p>
      ) : fields.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-sm text-lab-muted">No fields added yet.</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {fields.map((field, i) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20"
            >
              <span className="text-sm font-medium">{field.name}</span>
              <button onClick={() => deleteField(field.id)}
                className="text-lab-muted hover:text-red-400 transition ml-1">
                <X size={12} />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}