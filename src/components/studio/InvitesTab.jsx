import { useState } from "react"
import { db } from "../../firebase"
import { collection, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore"

export default function InvitesTab({ invites, fetchAll }) {
  const [iName, setIName] = useState("")
  const [iWork, setIWork] = useState("")
  const [iDesc, setIDesc] = useState("") // Added Description state
  const [iTools, setITools] = useState("")
  const [iDeliverables, setIDeliverables] = useState("")
  const [iTimeline, setITimeline] = useState("")
  const [iPrice, setIPrice] = useState("")
  const [copiedId, setCopiedId] = useState(null)
  
  // New states
  const [showMore, setShowMore] = useState(false)
  const [iProjectName, setIProjectName] = useState("")
  const [iPaymentTerms, setIPaymentTerms] = useState("50% upfront payment required to begin. Remaining 50% due upon project delivery.")
  const [iRevisionPolicy, setIRevisionPolicy] = useState("2 rounds of revisions included. Additional revisions will be billed separately.")
  const [iFileOwnership, setIFileOwnership] = useState("All final files and assets transfer fully to the client upon receipt of complete payment.")
  const [iCancellationPolicy, setICancellationPolicy] = useState("If the project is cancelled after work has begun, the upfront payment is non-refundable.")

  async function createInvite() {
    if (!iName || !iWork || !iPrice) return
    await addDoc(collection(db, "invites"), {
      clientName: iName,
      workType: iWork,
      projectName: iProjectName,
      description: iDesc,
      tools: iTools.split(",").map((t) => t.trim()),
      deliverables: iDeliverables.split(",").map((d) => d.trim()),
      timeline: iTimeline,
      price: iPrice,
      paymentTerms: iPaymentTerms,
      revisionPolicy: iRevisionPolicy,
      fileOwnership: iFileOwnership,
      cancellationPolicy: iCancellationPolicy,
      status: "pending",
      createdAt: new Date().toISOString(),
    })
    // Reset all fields
    setIName(""); setIWork(""); setIDesc(""); setITools("")
    setIDeliverables(""); setITimeline(""); setIPrice("")
    setIProjectName(""); setShowMore(false)
    setIPaymentTerms("50% upfront payment required to begin. Remaining 50% due upon project delivery.")
    setIRevisionPolicy("2 rounds of revisions included. Additional revisions will be billed separately.")
    setIFileOwnership("All final files and assets transfer fully to the client upon receipt of complete payment.")
    setICancellationPolicy("If the project is cancelled after work has begun, the upfront payment is non-refundable.")
    fetchAll()
  }

  function copyLink(id) {
    const link = `${window.location.origin}/invite/${id}`
    navigator.clipboard.writeText(link)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  async function deleteInvite(id) {
    await deleteDoc(doc(db, "invites", id))
    fetchAll()
  }

  return (
    <div>
      {/* Create Invite Form */}
      <div className="rounded-2xl p-6 mb-8 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// NEW INVITE</p>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <input placeholder="Client Name" value={iName} onChange={(e) => setIName(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
          
          <input placeholder="Work Type (e.g. Web Design)" value={iWork} onChange={(e) => setIWork(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />

          {/* Project Name - Spans 2 columns */}
          <input placeholder="Project Name (e.g. Nexora Lab Website)" value={iProjectName}
            onChange={(e) => setIProjectName(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition col-span-2" />

          {/* Project Description - Spans 2 columns */}
          <input placeholder="Project Description" value={iDesc} onChange={(e) => setIDesc(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition col-span-2" />

          <input placeholder="Tools (comma separated)" value={iTools} onChange={(e) => setITools(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
          
          <input placeholder="Deliverables (comma separated)" value={iDeliverables} onChange={(e) => setIDeliverables(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
          
          <input placeholder="Timeline (e.g. 7-14 days)" value={iTimeline} onChange={(e) => setITimeline(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
          
          <input placeholder="Price (e.g. $150)" value={iPrice} onChange={(e) => setIPrice(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
        </div>

        {/* Toggle more details */}
        <button
          onClick={() => setShowMore(p => !p)}
          className="font-mono-lab text-xs tracking-widest text-gray-500 hover:text-[#6366f1] transition mb-4 flex items-center gap-2">
          {showMore ? "▲ HIDE DETAILS" : "▼ SEE MORE DETAILS"}
        </button>

        {/* Extra fields */}
        {showMore && (
          <div className="flex flex-col gap-3 mb-4 p-4 rounded-xl" style={{ background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.1)" }}>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// CONTRACT DETAILS</p>
            
            <div>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">PAYMENT TERMS</p>
              <textarea value={iPaymentTerms} onChange={(e) => setIPaymentTerms(e.target.value)}
                rows={2} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <div>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">REVISION POLICY</p>
              <textarea value={iRevisionPolicy} onChange={(e) => setIRevisionPolicy(e.target.value)}
                rows={2} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <div>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">FILE OWNERSHIP</p>
              <textarea value={iFileOwnership} onChange={(e) => setIFileOwnership(e.target.value)}
                rows={2} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-[#6366f1] transition" />
            </div>

            <div>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">CANCELLATION POLICY</p>
              <textarea value={iCancellationPolicy} onChange={(e) => setICancellationPolicy(e.target.value)}
                rows={2} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-[#6366f1] transition" />
            </div>
          </div>
        )}

        <button onClick={createInvite}
          className="bg-[#6366f1] hover:bg-indigo-500 text-white font-lab tracking-widest text-sm px-6 py-3 rounded-xl transition">
          + GENERATE INVITE LINK
        </button>
      </div>

      {/* Invites List */}
      <div className="flex flex-col gap-4">
        {invites.length === 0 && (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO INVITES YET</p>
        )}
        {invites.map((inv) => (
          <div key={inv.id} className="rounded-2xl p-6 glow-border glow-border-hover"
            style={{ background: "rgba(10,10,20,0.8)" }}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-lab text-white font-bold text-lg">{inv.clientName}</h3>
                <p className="text-gray-500 text-sm">{inv.workType} · {inv.price}</p>
                {inv.projectName && <p className="text-gray-600 text-xs mt-1">{inv.projectName}</p>}
              </div>
              <span className={`font-mono-lab text-xs tracking-widest px-3 py-1.5 rounded-lg ${
                inv.status === "confirmed" ? "text-green-400" :
                inv.status === "declined" ? "text-red-400" : "text-gray-500"
              }`} style={{
                background: inv.status === "confirmed" ? "rgba(74,222,128,0.08)" :
                  inv.status === "declined" ? "rgba(248,113,113,0.08)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${inv.status === "confirmed" ? "rgba(74,222,128,0.2)" :
                  inv.status === "declined" ? "rgba(248,113,113,0.2)" : "rgba(255,255,255,0.08)"}`
              }}>
                {inv.status.toUpperCase()}
              </span>
            </div>
            <p className="font-mono-lab text-gray-700 text-xs mb-4 truncate">
              {window.location.origin}/invite/{inv.id}
            </p>
            <div className="flex gap-3">
              <button onClick={() => copyLink(inv.id)}
                className="bg-[#6366f1] hover:bg-indigo-500 text-white text-sm font-lab tracking-wide px-4 py-2 rounded-xl transition">
                {copiedId === inv.id ? "COPIED ✓" : "COPY LINK"}
              </button>
              <button onClick={() => deleteInvite(inv.id)}
                className="text-gray-600 hover:text-red-400 text-sm transition">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}