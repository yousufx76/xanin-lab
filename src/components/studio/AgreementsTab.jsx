import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, getDocs, addDoc, deleteDoc, doc } from "firebase/firestore"
import { motion } from "framer-motion"

const CLOUD_NAME = "dc5hs65xw"
const UPLOAD_PRESET = "xanin-unsigned"

export default function AgreementsTab() {
  const [agreements, setAgreements] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [clientName, setClientName] = useState("")
  const [projectTitle, setProjectTitle] = useState("")
  const [file, setFile] = useState(null)

  useEffect(() => {
    fetchAgreements()
  }, [])

  async function fetchAgreements() {
    try {
      const snap = await getDocs(collection(db, "agreements"))
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      // Sort by date (handles potential missing dates gracefully)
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
        
        // Reset Form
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
    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest text-center py-10">
      // LOADING AGREEMENTS...
    </p>
  )

  return (
    <div>
      {/* Upload Form */}
      <div className="rounded-2xl p-6 mb-8 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// UPLOAD AGREEMENT</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <input
            placeholder="Client Name"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition"
          />
          <input
            placeholder="Project Title"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition"
          />
        </div>

        {/* File Upload Label */}
        <label className="flex flex-col items-center justify-center w-full h-32 rounded-xl cursor-pointer mb-4 transition hover:bg-[#6366f10a]"
          style={{
            background: "rgba(99,102,241,0.05)",
            border: "2px dashed rgba(99,102,241,0.3)",
          }}>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files[0])
              // Reset target so the same file can be selected again if cleared
              e.target.value = null 
            }}
          />
          {file ? (
            <div className="text-center px-4">
              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-1">// FILE SELECTED</p>
              <p className="text-white text-sm truncate max-w-xs">{file.name}</p>
            </div>
          ) : (
            <div className="text-center px-4">
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">// DROP FILE HERE</p>
              <p className="text-gray-500 text-sm">PDF, JPG or PNG accepted</p>
            </div>
          )}
        </label>

        <button
          onClick={uploadAgreement}
          disabled={!file || !clientName || uploading}
          className="w-full sm:w-auto bg-[#6366f1] hover:bg-indigo-500 text-white font-lab tracking-widest text-sm px-8 py-3 rounded-xl transition disabled:opacity-40"
        >
          {uploading ? "// UPLOADING..." : "+ UPLOAD AGREEMENT"}
        </button>
      </div>

      {/* Agreements List */}
      <div className="flex items-center justify-between mb-4 px-2">
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// STORED AGREEMENTS</p>
        <p className="text-gray-500 text-sm">{agreements.length} on file</p>
      </div>

      {agreements.length === 0 ? (
        <div className="rounded-2xl p-10 text-center glow-border"
          style={{ background: "rgba(99,102,241,0.03)" }}>
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO AGREEMENTS STORED YET</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {agreements.map((ag, i) => (
            <motion.div
              key={ag.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl p-5 flex flex-wrap sm:flex-nowrap items-center gap-4 glow-border glow-border-hover"
              style={{ background: "rgba(10,10,20,0.8)" }}
            >
              {/* Icon */}
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 font-mono-lab text-lg text-[#6366f1]"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                ◈
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <h3 className="font-lab text-white font-bold tracking-wide truncate">{ag.clientName}</h3>
                <p className="text-gray-500 text-sm truncate">{ag.projectTitle}</p>
                <p className="font-mono-lab text-gray-700 text-xs mt-1 tracking-wide">
                  {new Date(ag.uploadedAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>

              {/* Status Tag */}
              <span className="hidden sm:inline-block font-mono-lab text-xs tracking-widest px-3 py-1.5 rounded-lg text-green-400 flex-shrink-0"
                style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)" }}>
                STORED
              </span>

              {/* Action Buttons */}
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
                <a
                  href={ag.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-lab tracking-widest text-xs px-4 py-2 rounded-xl transition text-white flex-shrink-0 hover:bg-[#6366f144]"
                  style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.3)" }}
                >
                  VIEW ↗
                </a>

                <button
                  onClick={() => deleteAgreement(ag.id)}
                  className="text-gray-600 hover:text-red-400 text-xs transition flex-shrink-0 uppercase font-mono-lab tracking-tighter"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}