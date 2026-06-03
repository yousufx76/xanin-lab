import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, getDocs, addDoc, deleteDoc, doc } from "firebase/firestore"
import { motion } from "framer-motion"
import { FileText, Upload, ExternalLink, X } from "lucide-react"

const CLOUD_NAME = "dc5hs65xw"
const UPLOAD_PRESET = "xanin-unsigned"

export default function AgreementsTab() {
  const [agreements, setAgreements] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [clientName, setClientName] = useState("")
  const [projectTitle, setProjectTitle] = useState("")
  const [file, setFile] = useState(null)

  useEffect(() => { fetchAgreements() }, [])

  async function fetchAgreements() {
    try {
      const snap = await getDocs(collection(db, "agreements"))
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setAgreements(data.sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0)))
    } catch (err) {
      console.error("Failed to fetch agreements:", err)
    } finally {
      setLoading(false)
    }
  }

  async function uploadAgreement() {
    if (!file || !clientName) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("upload_preset", UPLOAD_PRESET)
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
        { method: "POST", body: formData }
      )
      const data = await response.json()
      if (data.secure_url) {
        await addDoc(collection(db, "agreements"), {
          clientName,
          projectTitle: projectTitle || "Untitled Project",
          fileUrl: data.secure_url,
          uploadedAt: new Date().toISOString(),
        })
        setClientName("")
        setProjectTitle("")
        setFile(null)
        fetchAgreements()
      }
    } catch (err) {
      console.error("Upload failed", err)
      alert("Upload failed. Please check your connection or Cloudinary settings.")
    } finally {
      setUploading(false)
    }
  }

  async function deleteAgreement(id) {
    if (!window.confirm("Are you sure you want to delete this agreement?")) return
    try {
      await deleteDoc(doc(db, "agreements", id))
      fetchAgreements()
    } catch (err) {
      console.error("Delete failed", err)
    }
  }

  if (loading) return (
    <p className="text-xs text-lab-muted text-center py-10">Loading agreements...</p>
  )

  const inputClass = "w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"

  return (
    <div>
      {/* Upload Form */}
      <div className="rounded-2xl p-6 mb-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Upload Agreement</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <input
            placeholder="Client Name"
            value={clientName}
            onChange={e => setClientName(e.target.value)}
            className={inputClass}
          />
          <input
            placeholder="Project Title"
            value={projectTitle}
            onChange={e => setProjectTitle(e.target.value)}
            className={inputClass}
          />
        </div>

        {/* File Upload */}
        <label className="flex flex-col items-center justify-center w-full h-32 rounded-xl cursor-pointer mb-4 transition bg-lab-bg dark:bg-lab-dark-bg border-2 border-dashed border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/40">
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={e => {
              setFile(e.target.files[0])
              e.target.value = null
            }}
          />
          {file ? (
            <div className="text-center px-4">
              <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-1">File Selected</p>
              <p className="text-sm text-lab-text dark:text-lab-dark-text truncate max-w-xs">{file.name}</p>
            </div>
          ) : (
            <div className="text-center px-4 flex flex-col items-center gap-2">
              <Upload size={18} className="text-lab-muted" />
              <p className="text-sm text-lab-muted">Drop file here or click to browse</p>
              <p className="text-xs text-lab-muted/60">PDF, JPG or PNG accepted</p>
            </div>
          )}
        </label>

        <button
          onClick={uploadAgreement}
          disabled={!file || !clientName || uploading}
          className="w-full sm:w-auto bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-medium px-8 py-3 rounded-xl transition disabled:opacity-40">
          {uploading ? "Uploading..." : "+ Upload Agreement"}
        </button>
      </div>

      {/* Agreements List */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Stored Agreements</p>
        <p className="text-sm text-lab-muted">{agreements.length} on file</p>
      </div>

      {agreements.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-sm text-lab-muted">No agreements stored yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {agreements.map((ag, i) => (
            <motion.div
              key={ag.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl p-5 flex flex-wrap sm:flex-nowrap items-center gap-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200"
            >
              {/* Icon */}
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20">
                <FileText size={16} className="text-[#6366f1]" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lab-text dark:text-lab-dark-text truncate">{ag.clientName}</h3>
                <p className="text-sm text-lab-muted truncate">{ag.projectTitle}</p>
                <p className="text-xs text-lab-muted mt-0.5">
                  {new Date(ag.uploadedAt).toLocaleDateString("en-US", {
                    year: "numeric", month: "long", day: "numeric",
                  })}
                </p>
              </div>

              {/* Stored badge */}
              <span className="hidden sm:inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
                Stored
              </span>

              {/* Actions */}
              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                <a
                  href={ag.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl transition text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:border-[#6366f1]/40 flex-shrink-0"
                >
                  <ExternalLink size={12} /> View
                </a>
                <button
                  onClick={() => deleteAgreement(ag.id)}
                  className="p-1.5 rounded-lg text-lab-muted hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition flex-shrink-0"
                >
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}