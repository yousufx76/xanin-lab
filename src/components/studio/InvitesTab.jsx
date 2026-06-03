import { useState } from "react"
import { db } from "../../firebase"
import { collection, addDoc, deleteDoc, doc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronDown, ChevronUp, Copy, Check, Trash2, Plus, Link } from "lucide-react"

export default function InvitesTab({ invites, fetchAll }) {
  const [iName, setIName] = useState("")
  const [iWork, setIWork] = useState("")
  const [iTitle, setITitle] = useState("")
  const [iDesc, setIDesc] = useState("")
  const [iTools, setITools] = useState("")
  const [iDeliverables, setIDeliverables] = useState("")
  const [iTimeline, setITimeline] = useState("")
  const [iPrice, setIPrice] = useState("")
  const [copiedId, setCopiedId] = useState(null)
  const [showMore, setShowMore] = useState(false)
  const [creating, setCreating] = useState(false)
  const [iPaymentTerms, setIPaymentTerms] = useState("50% upfront payment required to begin. Remaining 50% due upon project delivery.")
  const [iRevisionPolicy, setIRevisionPolicy] = useState("2 rounds of revisions included. Additional revisions will be billed separately.")
  const [iFileOwnership, setIFileOwnership] = useState("All final files and assets transfer fully to the client upon receipt of complete payment.")
  const [iCancellationPolicy, setICancellationPolicy] = useState("If the project is cancelled after work has begun, the upfront payment is non-refundable.")

  async function createInvite() {
    if (!iName || !iWork || !iPrice) return
    setCreating(true)
    try {
      await addDoc(collection(db, "invites"), {
        clientName: iName,
        workType: iWork,
        title: iTitle,           // ✅ fixed: was projectName
        description: iDesc,      // ✅ fixed: stays as description
        tools: iTools.split(",").map(t => t.trim()).filter(Boolean),
        deliverables: iDeliverables.split(",").map(d => d.trim()).filter(Boolean),
        timeline: iTimeline,
        price: iPrice,
        paymentTerms: iPaymentTerms,
        revisionPolicy: iRevisionPolicy,
        fileOwnership: iFileOwnership,
        cancellationPolicy: iCancellationPolicy,
        status: "pending",
        createdAt: new Date().toISOString(),
      })
      setIName(""); setIWork(""); setITitle(""); setIDesc("")
      setITools(""); setIDeliverables(""); setITimeline(""); setIPrice("")
      setShowMore(false)
      setIPaymentTerms("50% upfront payment required to begin. Remaining 50% due upon project delivery.")
      setIRevisionPolicy("2 rounds of revisions included. Additional revisions will be billed separately.")
      setIFileOwnership("All final files and assets transfer fully to the client upon receipt of complete payment.")
      setICancellationPolicy("If the project is cancelled after work has begun, the upfront payment is non-refundable.")
      fetchAll()
    } catch (e) { console.error(e) }
    finally { setCreating(false) }
  }

  function copyLink(id) {
    navigator.clipboard.writeText(`${window.location.origin}/invite/${id}`)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  async function deleteInvite(id) {
    await deleteDoc(doc(db, "invites", id))
    fetchAll()
  }

  const inputClass = "w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted focus:outline-none focus:border-[#6366f1] transition"

  return (
    <div className="space-y-6">

      {/* Create Invite Form */}
      <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
        <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
          <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">New Invite</p>
          <p className="text-xs text-lab-muted mt-0.5">Generate an invite link to send to a client</p>
        </div>

        <div className="p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Client Name *" value={iName} onChange={e => setIName(e.target.value)}
              className={inputClass} />
            <input placeholder="Work Type (e.g. Web Design) *" value={iWork} onChange={e => setIWork(e.target.value)}
              className={inputClass} />
          </div>

          <input
            placeholder="Project Title (e.g. Nexora Lab Website)"
            value={iTitle}
            onChange={e => setITitle(e.target.value)}
            className={inputClass} />

          <input
            placeholder="Project Description"
            value={iDesc}
            onChange={e => setIDesc(e.target.value)}
            className={inputClass} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Tools (comma separated)" value={iTools} onChange={e => setITools(e.target.value)}
              className={inputClass} />
            <input placeholder="Deliverables (comma separated)" value={iDeliverables} onChange={e => setIDeliverables(e.target.value)}
              className={inputClass} />
            <input placeholder="Timeline (e.g. 7–14 days)" value={iTimeline} onChange={e => setITimeline(e.target.value)}
              className={inputClass} />
            <input placeholder="Price (e.g. 5000 BDT) *" value={iPrice} onChange={e => setIPrice(e.target.value)}
              className={inputClass} />
          </div>

          {/* Toggle more */}
          <button onClick={() => setShowMore(p => !p)}
            className="flex items-center gap-1.5 text-xs font-medium text-lab-muted hover:text-[#6366f1] transition">
            {showMore ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showMore ? "Hide contract details" : "Show contract details"}
          </button>

          <AnimatePresence>
            {showMore && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden">
                <div className="rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border p-4 space-y-3">
                  <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Contract Details</p>
                  {[
                    { label: "Payment Terms", value: iPaymentTerms, set: setIPaymentTerms },
                    { label: "Revision Policy", value: iRevisionPolicy, set: setIRevisionPolicy },
                    { label: "File Ownership", value: iFileOwnership, set: setIFileOwnership },
                    { label: "Cancellation Policy", value: iCancellationPolicy, set: setICancellationPolicy },
                  ].map(f => (
                    <div key={f.label}>
                      <p className="text-xs text-lab-muted mb-1">{f.label}</p>
                      <textarea value={f.value} onChange={e => f.set(e.target.value)} rows={2}
                        className="w-full bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text focus:outline-none focus:border-[#6366f1] transition resize-none" />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button onClick={createInvite} disabled={creating || !iName || !iWork || !iPrice}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#6366f1] hover:bg-[#5254cc] transition disabled:opacity-40">
            <Plus size={15} />
            {creating ? "Creating..." : "Generate Invite Link"}
          </button>
        </div>
      </div>

      {/* Invites List */}
      <div className="space-y-3">
        {invites.length === 0 && (
          <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <Link size={20} className="text-lab-muted mx-auto mb-2" />
            <p className="text-sm text-lab-muted">No invites yet</p>
          </div>
        )}
        {invites.map(inv => (
          <div key={inv.id}
            className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
              <div className="min-w-0">
                <h3 className="font-semibold text-lab-text dark:text-lab-dark-text">{inv.clientName}</h3>
                <p className="text-xs text-lab-muted mt-0.5">
                  {inv.workType}{inv.price ? ` · ${inv.price}` : ""}
                </p>
                {/* ✅ show title field correctly */}
                {inv.title && (
                  <p className="text-xs text-lab-muted mt-0.5">{inv.title}</p>
                )}
                {/* fallback for old invites that used projectName */}
                {!inv.title && inv.projectName && (
                  <p className="text-xs text-lab-muted mt-0.5">{inv.projectName}</p>
                )}
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${
                inv.status === "confirmed"
                  ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                  : inv.status === "declined"
                  ? "text-red-500 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20"
                  : "text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border"
              }`}>
                {inv.status?.charAt(0).toUpperCase() + inv.status?.slice(1)}
              </span>
            </div>

            <p className="text-xs text-lab-muted truncate mb-3 font-mono">
              {window.location.origin}/invite/{inv.id}
            </p>

            <div className="flex gap-2">
              <button onClick={() => copyLink(inv.id)}
                className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition ${
                  copiedId === inv.id
                    ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                    : "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20 hover:bg-[#6366f1]/15"
                }`}>
                {copiedId === inv.id ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy Link</>}
              </button>
              <button onClick={() => deleteInvite(inv.id)}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl text-lab-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 border border-lab-border dark:border-lab-dark-border hover:border-red-200 dark:hover:border-red-500/20 transition">
                <Trash2 size={12} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}