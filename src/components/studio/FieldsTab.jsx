import { useState, useEffect } from "react"
import { db } from "../../firebase"
import { collection, addDoc, getDocs, deleteDoc, doc } from "firebase/firestore"
import { motion } from "framer-motion"

export default function FieldsTab() {
  const [fields, setFields] = useState([])
  const [newField, setNewField] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchFields() }, [])

  async function fetchFields() {
    try {
      const snap = await getDocs(collection(db, "fields"))
      setFields(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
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
      <div className="rounded-2xl p-6 mb-8 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// ADD FIELD TAG</p>
        <p className="text-gray-500 text-sm mb-4">
          Field tags appear as filters on the Team page and as badges on member profiles.
        </p>
        <div className="flex gap-3">
          <input
            placeholder="e.g. Web Designer, Video Editor..."
            value={newField}
            onChange={(e) => setNewField(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addField()}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition"
          />
          <button onClick={addField}
            className="bg-[#6366f1] hover:bg-indigo-500 text-white font-lab tracking-widest text-sm px-6 py-3 rounded-xl transition">
            + ADD
          </button>
        </div>
      </div>

      {/* Fields List */}
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// CURRENT FIELDS</p>
      {loading ? (
        <p className="font-mono-lab text-gray-600 text-xs tracking-widest text-center py-10">// LOADING...</p>
      ) : fields.length === 0 ? (
        <div className="rounded-2xl p-10 text-center glow-border" style={{ background: "rgba(99,102,241,0.03)" }}>
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO FIELDS ADDED YET</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {fields.map((field, i) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl"
              style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.3)" }}
            >
              <span className="font-lab text-white tracking-wide text-sm">{field.name}</span>
              <button onClick={() => deleteField(field.id)}
                className="text-gray-600 hover:text-red-400 transition text-xs ml-1">
                ✕
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}