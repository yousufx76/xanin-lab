import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { db } from "../firebase"
import { doc, updateDoc } from "firebase/firestore"
import xenaParty from "../assets/party.png"
import xenaLoading from "../assets/loading.png"
import xenaCelebrate from "../assets/celebrate.png"

const CLOUD_NAME = "dw0oqo2eu"
const UPLOAD_PRESET = "xaninxz_uploads"

const TOOL_SUGGESTIONS = [
  "Figma", "React", "After Effects", "Premiere Pro", "Photoshop",
  "Illustrator", "Tailwind CSS", "Firebase", "Blender", "CapCut",
  "DaVinci Resolve", "Canva", "Next.js", "Node.js", "Framer"
]

function generateCode() {
  return String(Math.floor(1000 + Math.random() * 9000))
}

export default function CompleteProjectModal({ project, onClose, onDone }) {
  const [step, setStep] = useState(1) // 1=thumbnail, 2=details, 3=links, 4=done
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState(null)
  const [tools, setTools] = useState([])
  const [toolInput, setToolInput] = useState("")
  const [process, setProcess] = useState("")
  const [clientContact, setClientContact] = useState("")
  const [linkType, setLinkType] = useState("web")
  const [linkUrl, setLinkUrl] = useState("")
  const [driveUrl, setDriveUrl] = useState("")
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [deliveryCode, setDeliveryCode] = useState(null)

  function handleThumbnailChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setThumbnailFile(file)
    setThumbnailPreview(URL.createObjectURL(file))
  }

  function addTool(name) {
    const clean = name.trim()
    if (!clean || tools.includes(clean)) return
    setTools(prev => [...prev, clean])
    setToolInput("")
  }

  function removeTool(name) {
    setTools(prev => prev.filter(t => t !== name))
  }

  async function handleSubmit() {
    if (!thumbnailFile) { setError("Please upload a thumbnail first."); return }
    if (tools.length === 0) { setError("Add at least one tool used."); return }
    if (!process.trim()) { setError("Please describe the process."); return }

    setError("")
    setUploading(true)

    try {
      // Upload thumbnail to Cloudinary
      const formData = new FormData()
      formData.append("file", thumbnailFile)
      formData.append("upload_preset", UPLOAD_PRESET)
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData }
      )
      const data = await res.json()
      const thumbnailUrl = data.secure_url

      // Auto generate delivery code
      const code = generateCode()
      setDeliveryCode(code)

      // Save everything to Firestore
      await updateDoc(doc(db, "projects", project.id), {
        status: "Completed",
        thumbnail: thumbnailUrl,
        tools,
        process: process.trim(),
        clientContact: clientContact.trim(),
        linkType,
        linkUrl: linkUrl.trim(),
        driveUrl: driveUrl.trim(),
        deliveryCode: code,
        completedAt: new Date().toISOString(),
      })

      // Move to done step
      setStep(4)
    } catch (err) {
      console.error(err)
      setError("Something went wrong~ Try again. 🐾")
    } finally {
      setUploading(false)
    }
  }

  const steps = ["Thumbnail", "Details", "Links"]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
        style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
        onClick={step === 4 ? undefined : onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          className="w-full max-w-lg rounded-3xl overflow-hidden"
          style={{
            background: "rgba(10,10,20,0.99)",
            border: "1px solid rgba(99,102,241,0.25)",
            boxShadow: "0 0 60px rgba(99,102,241,0.15)",
            maxHeight: "92vh",
            overflowY: "auto",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* ── STEP 4: Done + Code reveal ── */}
          {step === 4 && deliveryCode && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-6 py-10 flex flex-col items-center text-center"
            >
              <img src={xenaCelebrate} alt="XENA" className="w-20 h-20 rounded-full float mb-4"
                style={{ border: "2px solid rgba(74,222,128,0.5)", boxShadow: "0 0 30px rgba(74,222,128,0.2)" }} />

              <p className="font-mono-lab text-green-400 text-xs tracking-widest mb-2">// PROJECT COMPLETE</p>
              <h2 className="font-lab text-2xl font-bold text-white tracking-wide mb-2">
                {project.title}
              </h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-8">
                Amazing work~ The project has been marked complete and added to the Showcase. 🐾
              </p>

              {/* Code display */}
              <div className="w-full rounded-2xl p-6 mb-3"
                style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)" }}>
                <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-3">
                  // CLIENT DELIVERY CODE — share this with your client
                </p>
                <div className="flex items-center justify-center gap-3 mb-4">
                  {deliveryCode.split("").map((digit, i) => (
                    <div key={i}
                      className="w-14 h-16 rounded-2xl flex items-center justify-center font-lab text-3xl font-bold text-white"
                      style={{
                        background: "rgba(74,222,128,0.1)",
                        border: "2px solid rgba(74,222,128,0.3)",
                        boxShadow: "0 0 16px rgba(74,222,128,0.1)",
                      }}>
                      {digit}
                    </div>
                  ))}
                </div>
                <CopyButton code={deliveryCode} />
              </div>

              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-8 leading-relaxed">
                // Send this code to your client. They'll need it to download their project files from the presentation page.
              </p>

              <button
                onClick={onDone}
                className="w-full font-lab tracking-widest text-sm font-semibold py-3.5 rounded-2xl transition text-white"
                style={{ background: "rgba(99,102,241,0.8)", boxShadow: "0 0 20px rgba(99,102,241,0.2)" }}
              >
                DONE →
              </button>
            </motion.div>
          )}

          {/* ── STEPS 1-3 ── */}
          {step !== 4 && (
            <>
              {/* Header */}
              <div className="px-6 pt-6 pb-4"
                style={{ borderBottom: "1px solid rgba(99,102,241,0.1)" }}>
                <div className="flex items-center gap-3 mb-4">
                  <img src={xenaParty} alt="XENA" className="w-10 h-10 rounded-full float"
                    style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
                  <div>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// PROJECT COMPLETE</p>
                    <h2 className="font-lab text-white font-bold tracking-wide">{project.title}</h2>
                  </div>
                  <button onClick={onClose}
                    className="ml-auto font-mono-lab text-gray-600 hover:text-white text-xs tracking-widest transition">
                    ✕
                  </button>
                </div>

                {/* Step indicators */}
                <div className="flex items-center gap-2">
                  {steps.map((s, i) => (
                    <div key={s} className="flex items-center gap-2 flex-1">
                      <div className="flex items-center gap-1.5">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-lab font-bold transition-all"
                          style={{
                            background: step > i + 1 ? "#4ade80" : step === i + 1 ? "rgba(99,102,241,0.8)" : "rgba(255,255,255,0.06)",
                            color: step >= i + 1 ? "#fff" : "#4b5563",
                            border: step === i + 1 ? "1px solid rgba(99,102,241,0.5)" : "1px solid transparent",
                          }}
                        >
                          {step > i + 1 ? "✓" : i + 1}
                        </div>
                        <span className={`font-mono-lab text-xs tracking-widest ${step === i + 1 ? "text-white" : "text-gray-600"}`}>
                          {s}
                        </span>
                      </div>
                      {i < steps.length - 1 && (
                        <div className="flex-1 h-px mx-1"
                          style={{ background: step > i + 1 ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.06)" }} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 py-5">
                {/* ── STEP 1: Thumbnail ── */}
                {step === 1 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// UPLOAD THUMBNAIL</p>
                    <label className="block cursor-pointer mb-4">
                      <input type="file" accept="image/*" className="hidden" onChange={handleThumbnailChange} />
                      {thumbnailPreview ? (
                        <div className="relative w-full h-48 rounded-2xl overflow-hidden"
                          style={{ border: "1px solid rgba(99,102,241,0.3)" }}>
                          <img src={thumbnailPreview} alt="preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition"
                            style={{ background: "rgba(0,0,0,0.5)" }}>
                            <p className="font-mono-lab text-white text-xs tracking-widest">// CLICK TO CHANGE</p>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-48 rounded-2xl flex flex-col items-center justify-center gap-3 transition"
                          style={{ background: "rgba(99,102,241,0.04)", border: "2px dashed rgba(99,102,241,0.2)" }}>
                          <span className="text-3xl opacity-30">⬆</span>
                          <p className="font-lab text-gray-500 tracking-wide text-sm">Click to upload thumbnail</p>
                          <p className="font-mono-lab text-gray-700 text-xs tracking-widest">// JPG, PNG, WEBP</p>
                        </div>
                      )}
                    </label>
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest leading-relaxed">
                      // This image will show in the Showcase gallery and presentation page. Make it count~
                    </p>
                  </motion.div>
                )}

                {/* ── STEP 2: Details ── */}
                {step === 2 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                    className="flex flex-col gap-4">
                    <div>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// TOOLS USED</p>
                      <div className="flex gap-2 flex-wrap mb-2">
                        {tools.map(t => (
                          <span key={t}
                            className="font-mono-lab text-xs px-3 py-1 rounded-lg text-white flex items-center gap-2"
                            style={{ background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.25)" }}>
                            {t}
                            <button onClick={() => removeTool(t)}
                              className="text-gray-500 hover:text-red-400 transition">✕</button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2 mb-2">
                        <input value={toolInput} onChange={(e) => setToolInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") addTool(toolInput) }}
                          placeholder="Type a tool and press Enter"
                          className="flex-1 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none transition"
                          style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }} />
                        <button onClick={() => addTool(toolInput)}
                          className="font-lab text-sm px-4 py-2 rounded-xl text-white transition"
                          style={{ background: "rgba(99,102,241,0.3)", border: "1px solid rgba(99,102,241,0.3)" }}>
                          ADD
                        </button>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {TOOL_SUGGESTIONS.filter(t => !tools.includes(t)).slice(0, 6).map(t => (
                          <button key={t} onClick={() => addTool(t)}
                            className="font-mono-lab text-xs px-2.5 py-1 rounded-lg text-gray-500 hover:text-white transition"
                            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                            + {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// HOW IT WAS DONE</p>
                      <textarea value={process} onChange={(e) => setProcess(e.target.value)}
                        placeholder="Describe the process, approach, challenges, and outcome..."
                        rows={4}
                        className="w-full rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none transition resize-none"
                        style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }} />
                    </div>

                    <div>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// CLIENT CONTACT</p>
                      <input value={clientContact} onChange={(e) => setClientContact(e.target.value)}
                        placeholder="Phone, email, social — anything the client approves sharing"
                        className="w-full rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none transition"
                        style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }} />
                    </div>
                  </motion.div>
                )}

                {/* ── STEP 3: Links ── */}
                {step === 3 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                    className="flex flex-col gap-5">

                    {/* Project link */}
                    <div>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// PROJECT LINK</p>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        {[
                          { key: "web",    label: "Website", icon: "🌐" },
                          { key: "video",  label: "Video",   icon: "🎬" },
                          { key: "design", label: "Design",  icon: "🎨" },
                        ].map(lt => (
                          <button key={lt.key} onClick={() => setLinkType(lt.key)}
                            className="py-3 rounded-xl font-lab tracking-widest text-sm transition flex flex-col items-center gap-1"
                            style={{
                              background: linkType === lt.key ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.03)",
                              border: `1px solid ${linkType === lt.key ? "rgba(99,102,241,0.4)" : "rgba(255,255,255,0.07)"}`,
                              color: linkType === lt.key ? "#fff" : "#6b7280",
                            }}>
                            <span>{lt.icon}</span>
                            <span className="text-xs">{lt.label}</span>
                          </button>
                        ))}
                      </div>
                      <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)}
                        placeholder={
                          linkType === "web"    ? "https://yourproject.com" :
                          linkType === "video"  ? "https://youtube.com/..." :
                          "https://figma.com/... or drive link"
                        }
                        className="w-full rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none transition"
                        style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }} />
                    </div>

                    {/* Delivery files link */}
                    <div>
                      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">// DELIVERY FILES LINK</p>
                      <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-3 leading-relaxed">
                        // Upload the zip file to Google Drive and paste the direct download link here. Format: drive.google.com/uc?export=download&id=FILE_ID
                      </p>
                      <input value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)}
                        placeholder="https://drive.google.com/uc?export=download&id=..."
                        className="w-full rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none transition"
                        style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }} />
                    </div>

                    {/* Summary */}
                    <div className="rounded-2xl p-4"
                      style={{ background: "rgba(74,222,128,0.04)", border: "1px solid rgba(74,222,128,0.12)" }}>
                      <p className="font-mono-lab text-green-400 text-xs tracking-widest mb-3">// READY TO MARK COMPLETE</p>
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 text-xs">✓</span>
                          <span className="font-mono-lab text-gray-400 text-xs">Thumbnail ready</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 text-xs">✓</span>
                          <span className="font-mono-lab text-gray-400 text-xs">{tools.length} tool{tools.length !== 1 ? "s" : ""} added</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-green-400 text-xs">✓</span>
                          <span className="font-mono-lab text-gray-400 text-xs">Process described</span>
                        </div>
                        {linkUrl && (
                          <div className="flex items-center gap-2">
                            <span className="text-green-400 text-xs">✓</span>
                            <span className="font-mono-lab text-gray-400 text-xs">{linkType} link added</span>
                          </div>
                        )}
                        {driveUrl && (
                          <div className="flex items-center gap-2">
                            <span className="text-green-400 text-xs">✓</span>
                            <span className="font-mono-lab text-gray-400 text-xs">Delivery files link added</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <span className="text-[#6366f1] text-xs">⟡</span>
                          <span className="font-mono-lab text-gray-400 text-xs">4-digit delivery code will be auto-generated</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Error */}
                {error && (
                  <div className="mt-4 rounded-xl px-4 py-3"
                    style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)" }}>
                    <p className="text-red-300 text-sm font-mono-lab">{error}</p>
                  </div>
                )}

                {/* Navigation */}
                <div className="flex gap-3 mt-6">
                  {step > 1 && (
                    <button onClick={() => setStep(s => s - 1)}
                      className="flex-1 font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-400 hover:text-white"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                      ← BACK
                    </button>
                  )}
                  {step < 3 ? (
                    <button
                      onClick={() => {
                        if (step === 1 && !thumbnailFile) { setError("Upload a thumbnail first~"); return }
                        if (step === 2 && tools.length === 0) { setError("Add at least one tool~"); return }
                        if (step === 2 && !process.trim()) { setError("Describe the process~"); return }
                        setError("")
                        setStep(s => s + 1)
                      }}
                      className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-xl transition text-white"
                      style={{ background: "rgba(99,102,241,0.8)", boxShadow: "0 0 20px rgba(99,102,241,0.2)" }}
                    >
                      NEXT →
                    </button>
                  ) : (
                    <button onClick={handleSubmit} disabled={uploading}
                      className="flex-1 font-lab tracking-widest text-sm font-semibold py-3 rounded-xl transition text-white disabled:opacity-50 flex items-center justify-center gap-2"
                      style={{ background: "rgba(74,222,128,0.25)", border: "1px solid rgba(74,222,128,0.35)", boxShadow: "0 0 20px rgba(74,222,128,0.1)" }}>
                      {uploading ? (
                        <>
                          <img src={xenaLoading} className="w-5 h-5 rounded-full" />
                          <span>// SAVING...</span>
                        </>
                      ) : "MARK COMPLETE ✓"}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// Copy button component
function CopyButton({ code }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button onClick={handleCopy}
      className="w-full font-lab tracking-widest text-sm py-2.5 rounded-xl transition flex items-center justify-center gap-2"
      style={{
        background: copied ? "rgba(74,222,128,0.15)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${copied ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.1)"}`,
        color: copied ? "#4ade80" : "#9ca3af",
      }}>
      {copied ? "✓ COPIED!" : "⎘ COPY CODE"}
    </button>
  )
}