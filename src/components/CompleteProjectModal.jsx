import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { db } from "../firebase"
import { doc, updateDoc } from "firebase/firestore"
import { X, Plus, Check, Copy, ArrowLeft, Globe, Video, Palette } from "lucide-react"
import xenaParty from "../assets/party.png"
import xenaLoading from "../assets/loading.png"
import xenaCelebrate from "../assets/celebrate.png"
import { createPendingNotif } from "../utils/sendNotification"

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
  const [step, setStep] = useState(1)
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
      const formData = new FormData()
      formData.append("file", thumbnailFile)
      formData.append("upload_preset", UPLOAD_PRESET)
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData }
      )
      const data = await res.json()
      const thumbnailUrl = data.secure_url

      const code = generateCode()
      setDeliveryCode(code)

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

      setStep(4)

      await createPendingNotif({
        clientId: project.clientEmail,
        clientName: project.clientName,
        projectId: project.id,
        projectTitle: project.title,
        type: "project_complete",
        createdBy: project.assignedTo?.[0] || "Team",
      })
    } catch (err) {
      console.error(err)
      setError("Something went wrong. Please try again.")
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
        className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
        onClick={step === 4 ? undefined : onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
          style={{ maxHeight: "92vh", overflowY: "auto" }}
          onClick={e => e.stopPropagation()}
        >
          {/* Step 4: Done */}
          {step === 4 && deliveryCode && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-6 py-10 flex flex-col items-center text-center"
            >
              <img src={xenaCelebrate} alt="XENA"
                className="w-20 h-20 rounded-full mb-4 border-2 border-green-300/40" />

              <p className="text-xs font-semibold text-green-500 uppercase tracking-wider mb-2">Project Complete</p>
              <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-2">{project.title}</h2>
              <p className="text-sm text-lab-muted leading-relaxed mb-8">
                Amazing work~ The project has been marked complete and added to the Showcase.
              </p>

              {/* Code display */}
              <div className="w-full rounded-2xl p-6 mb-3 bg-green-50 dark:bg-green-500/8 border border-green-200 dark:border-green-500/20">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">
                  Client Delivery Code — share this with your client
                </p>
                <div className="flex items-center justify-center gap-3 mb-4">
                  {deliveryCode.split("").map((digit, i) => (
                    <div key={i}
                      className="w-14 h-16 rounded-2xl flex items-center justify-center text-3xl font-bold text-green-600 dark:text-green-400 bg-white dark:bg-green-500/10 border-2 border-green-200 dark:border-green-500/30">
                      {digit}
                    </div>
                  ))}
                </div>
                <CopyButton code={deliveryCode} />
              </div>

              <p className="text-xs text-lab-muted mb-8 leading-relaxed">
                Send this code to your client. They'll need it to download their project files from the presentation page.
              </p>

              <button
                onClick={onDone}
                className="w-full text-sm font-semibold py-3.5 rounded-xl transition text-white bg-[#6366f1] hover:bg-[#5254cc]">
                Done
              </button>
            </motion.div>
          )}

          {/* Steps 1–3 */}
          {step !== 4 && (
            <>
              {/* Header */}
              <div className="px-6 pt-6 pb-4 border-b border-lab-border dark:border-lab-dark-border">
                <div className="flex items-center gap-3 mb-4">
                  <img src={xenaParty} alt="XENA"
                    className="w-10 h-10 rounded-full border-2 border-[#6366f1]/30" />
                  <div>
                    <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">Complete Project</p>
                    <h2 className="text-sm font-bold text-lab-text dark:text-lab-dark-text">{project.title}</h2>
                  </div>
                  <button onClick={onClose}
                    className="ml-auto p-1.5 rounded-lg text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition">
                    <X size={15} />
                  </button>
                </div>

                {/* Step indicators */}
                <div className="flex items-center gap-2">
                  {steps.map((s, i) => (
                    <div key={s} className="flex items-center gap-2 flex-1">
                      <div className="flex items-center gap-1.5">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-all"
                          style={{
                            background: step > i + 1 ? "#22c55e" : step === i + 1 ? "#6366f1" : "transparent",
                            color: step >= i + 1 ? "#fff" : "#9ca3af",
                            border: step > i + 1 ? "none" : step === i + 1 ? "none" : "1px solid #e8e8f0",
                          }}
                        >
                          {step > i + 1 ? <Check size={10} /> : i + 1}
                        </div>
                        <span className={`text-xs font-medium ${step === i + 1 ? "text-lab-text dark:text-lab-dark-text" : "text-lab-muted"}`}>
                          {s}
                        </span>
                      </div>
                      {i < steps.length - 1 && (
                        <div className="flex-1 h-px mx-1 bg-lab-border dark:bg-lab-dark-border" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 py-5">

                {/* Step 1: Thumbnail */}
                {step === 1 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Upload Thumbnail</p>
                    <label className="block cursor-pointer mb-4">
                      <input type="file" accept="image/*" className="hidden" onChange={handleThumbnailChange} />
                      {thumbnailPreview ? (
                        <div className="relative w-full h-48 rounded-2xl overflow-hidden border border-lab-border dark:border-lab-dark-border">
                          <img src={thumbnailPreview} alt="preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition bg-black/50">
                            <p className="text-white text-xs font-medium">Click to change</p>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-48 rounded-2xl flex flex-col items-center justify-center gap-3 transition border-2 border-dashed border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/40 bg-lab-bg dark:bg-lab-dark-bg">
                          <div className="w-10 h-10 rounded-xl bg-[#6366f1]/10 flex items-center justify-center">
                            <Plus size={18} className="text-[#6366f1]" />
                          </div>
                          <p className="text-sm text-lab-muted">Click to upload thumbnail</p>
                          <p className="text-xs text-lab-muted/60">JPG, PNG, WEBP</p>
                        </div>
                      )}
                    </label>
                    <p className="text-xs text-lab-muted leading-relaxed">
                      This image will show in the Showcase gallery and presentation page. Make it count~
                    </p>
                  </motion.div>
                )}

                {/* Step 2: Details */}
                {step === 2 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                    className="flex flex-col gap-4">
                    <div>
                      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Tools Used</p>
                      <div className="flex gap-2 flex-wrap mb-2">
                        {tools.map(t => (
                          <span key={t}
                            className="text-xs px-3 py-1 rounded-lg text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 flex items-center gap-1.5">
                            {t}
                            <button onClick={() => removeTool(t)}
                              className="text-lab-muted hover:text-red-400 transition">
                              <X size={10} />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2 mb-2">
                        <input
                          value={toolInput}
                          onChange={e => setToolInput(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") addTool(toolInput) }}
                          placeholder="Type a tool and press Enter"
                          className="flex-1 rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
                        />
                        <button onClick={() => addTool(toolInput)}
                          className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-[#6366f1] hover:bg-[#5254cc] transition">
                          Add
                        </button>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {TOOL_SUGGESTIONS.filter(t => !tools.includes(t)).slice(0, 6).map(t => (
                          <button key={t} onClick={() => addTool(t)}
                            className="text-xs px-2.5 py-1 rounded-lg text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 transition">
                            + {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">How It Was Done</p>
                      <textarea
                        value={process}
                        onChange={e => setProcess(e.target.value)}
                        placeholder="Describe the process, approach, challenges, and outcome..."
                        rows={4}
                        className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition resize-none"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Client Contact</p>
                      <input
                        value={clientContact}
                        onChange={e => setClientContact(e.target.value)}
                        placeholder="Phone, email, social — anything the client approves sharing"
                        className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
                      />
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Links */}
                {step === 3 && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                    className="flex flex-col gap-5">

                    <div>
                      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Project Link</p>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        {[
                          { key: "web",    label: "Website", icon: Globe },
                          { key: "video",  label: "Video",   icon: Video },
                          { key: "design", label: "Design",  icon: Palette },
                        ].map(lt => (
                          <button key={lt.key} onClick={() => setLinkType(lt.key)}
                            className={`py-3 rounded-xl text-sm transition flex flex-col items-center gap-1.5 border ${
                              linkType === lt.key
                                ? "bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border-[#6366f1]/30 text-[#6366f1]"
                                : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:border-[#6366f1]/20"
                            }`}>
                            <lt.icon size={15} />
                            <span className="text-xs font-medium">{lt.label}</span>
                          </button>
                        ))}
                      </div>
                      <input
                        value={linkUrl}
                        onChange={e => setLinkUrl(e.target.value)}
                        placeholder={
                          linkType === "web"   ? "https://yourproject.com" :
                          linkType === "video" ? "https://youtube.com/..." :
                          "https://figma.com/... or drive link"
                        }
                        className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Delivery Files Link</p>
                      <p className="text-xs text-lab-muted mb-3 leading-relaxed">
                        Upload the zip to Google Drive and paste the direct download link here.
                        Format: drive.google.com/uc?export=download&id=FILE_ID
                      </p>
                      <input
                        value={driveUrl}
                        onChange={e => setDriveUrl(e.target.value)}
                        placeholder="https://drive.google.com/uc?export=download&id=..."
                        className="w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
                      />
                    </div>

                    {/* Summary */}
                    <div className="rounded-2xl p-4 bg-green-50 dark:bg-green-500/8 border border-green-200 dark:border-green-500/20">
                      <p className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-3">
                        Ready to Mark Complete
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {[
                          "Thumbnail ready",
                          `${tools.length} tool${tools.length !== 1 ? "s" : ""} added`,
                          "Process described",
                          ...(linkUrl ? [`${linkType} link added`] : []),
                          ...(driveUrl ? ["Delivery files link added"] : []),
                        ].map((item, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <Check size={11} className="text-green-500 flex-shrink-0" />
                            <span className="text-xs text-lab-muted">{item}</span>
                          </div>
                        ))}
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#6366f1]/40 flex-shrink-0" />
                          <span className="text-xs text-lab-muted">4-digit delivery code will be auto-generated</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Error */}
                {error && (
                  <div className="mt-4 rounded-xl px-4 py-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                    <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
                  </div>
                )}

                {/* Navigation */}
                <div className="flex gap-3 mt-6">
                  {step > 1 && (
                    <button onClick={() => setStep(s => s - 1)}
                      className="flex-1 text-sm py-3 rounded-xl border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition flex items-center justify-center gap-2">
                      <ArrowLeft size={14} /> Back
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
                      className="flex-1 text-sm font-semibold py-3 rounded-xl transition text-white bg-[#6366f1] hover:bg-[#5254cc]">
                      Next
                    </button>
                  ) : (
                    <button onClick={handleSubmit} disabled={uploading}
                      className="flex-1 text-sm font-semibold py-3 rounded-xl transition text-white disabled:opacity-50 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700">
                      {uploading ? (
                        <>
                          <img src={xenaLoading} className="w-5 h-5 rounded-full animate-pulse" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Check size={15} />
                          <span>Mark Complete</span>
                        </>
                      )}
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

function CopyButton({ code }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button onClick={handleCopy}
      className={`w-full text-sm py-2.5 rounded-xl transition flex items-center justify-center gap-2 border ${
        copied
          ? "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20 text-green-600 dark:text-green-400"
          : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text"
      }`}>
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied!" : "Copy Code"}
    </button>
  )
}