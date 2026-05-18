import { db } from "../../firebase"
import { collection, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore"
import { useState } from "react"
import ApproveModal from "./ApproveModal"
import CompleteProjectModal from "../CompleteProjectModal"
import DeliveredModal from "../DeliveredModal"

export default function ProjectsTab({ projects, members, fetchAll }) {
  const [pTitle, setPTitle] = useState("")
  const [pType, setPType] = useState("")
  const [pClient, setPClient] = useState("")
  const [pAssigned, setPAssigned] = useState("")
  const [pStatus, setPStatus] = useState("Queued")
  const [pProgress, setPProgress] = useState(0)
  const [pTag, setPTag] = useState("")
  const [pPrice, setPPrice] = useState("")
  const [pDeadline, setPDeadline] = useState("")
  const [pPortfolioOnly, setPPortfolioOnly] = useState(false)
  const [pFeatured, setPFeatured] = useState(false)
  const [pCategory, setPCategory] = useState("")
  const [pYear, setPYear] = useState(new Date().getFullYear().toString())
  const [pTimeSpent, setPTimeSpent] = useState("")
  const [pVideoUrl, setPVideoUrl] = useState("")
  const [pDescription, setPDescription] = useState("")
  
  // Modal State
  const [approvingProject, setApprovingProject] = useState(null)
  const [completingProject, setCompletingProject] = useState(null)
  const [deliveringProject, setDeliveringProject] = useState(null)
  const [copiedReview, setCopiedReview] = useState(null)

  const pending = projects.filter(p => !p.approved && !p.portfolioOnly)
  const active = projects.filter(p => p.approved && !p.portfolioOnly)
  const completed = active.filter(p => p.status === "Completed" && !p.delivered)
  const delivered = active.filter(p => p.delivered)

  async function approveProject(id, assignedMembers) {
    const tagInput = projects.find(p => p.id === id)?.tag || ""
    await updateDoc(doc(db, "projects", id), {
      approved: true,
      assignedTo: assignedMembers,
      tag: tagInput,
    })
    setApprovingProject(null)
    fetchAll()
  }

  async function addProject() {
    if (!pTitle) return
    await addDoc(collection(db, "projects"), {
      title: pTitle,
      type: pType,
      clientEmail: pPortfolioOnly ? "" : pClient,
      assignedTo: [],
      status: pPortfolioOnly ? "Completed" : pStatus,
      progress: pPortfolioOnly ? 100 : Number(pProgress),
      approved: true,
      tag: pTag,
      price: pPortfolioOnly ? "" : pPrice,
      createdAt: new Date().toISOString(),
      deadline: pPortfolioOnly ? null : (pDeadline || null),
      // Portfolio fields
      portfolioOnly: pPortfolioOnly,
      featured: pFeatured,
      category: pCategory || pType,
      year: pYear,
      timeSpent: pTimeSpent,
      video: pVideoUrl,
      description: pDescription,
    })
    // Reset all
    setPTitle(""); setPType(""); setPClient("")
    setPStatus("Queued"); setPProgress(0)
    setPTag(""); setPPrice(""); setPDeadline("")
    setPPortfolioOnly(false); setPFeatured(false)
    setPCategory(""); setPYear(new Date().getFullYear().toString())
    setPTimeSpent(""); setPVideoUrl(""); setPDescription("")
    fetchAll()
  }

  async function updateProgress(id, value) {
    await updateDoc(doc(db, "projects", id), { progress: Number(value) })
    fetchAll()
  }

  async function updateStatus(id, value) {
    if (value === "Completed") {
      const project = active.find(p => p.id === id)
      if (project) { 
        setCompletingProject(project)
        return 
      }
    }
    await updateDoc(doc(db, "projects", id), { status: value })
    fetchAll()
  }

  async function deleteProject(id) {
    await deleteDoc(doc(db, "projects", id))
    fetchAll()
  }

  async function copyReviewLink(project) {
    let token = project.reviewToken
    if (!token) {
      token = Math.random().toString(36).substring(2, 18)
      await updateDoc(doc(db, "projects", project.id), { reviewToken: token })
    }
    const link = `${window.location.origin}/review/${project.id}/${token}`
    navigator.clipboard.writeText(link)
    setCopiedReview(project.id)
    setTimeout(() => setCopiedReview(null), 2000)
  }

  async function assignMember(project, memberName) {
    const current = Array.isArray(project.assignedTo) ? project.assignedTo : []
    if (current.includes(memberName)) return
    await updateDoc(doc(db, "projects", project.id), {
      assignedTo: [...current, memberName]
    })
    fetchAll()
  }

  async function removeMember(project, memberName) {
    const current = Array.isArray(project.assignedTo) ? project.assignedTo : []
    await updateDoc(doc(db, "projects", project.id), {
      assignedTo: current.filter(x => x !== memberName)
    })
    fetchAll()
  }

  return (
    <div>
      {/* Pending Approvals */}
      {pending.length > 0 && (
        <div className="mb-8">
          <p className="font-mono-lab text-yellow-500 text-xs tracking-widest mb-3">// PENDING APPROVAL</p>
          <div className="flex flex-col gap-3">
            {pending.map((p) => {
              return (
                <div key={p.id} className="rounded-2xl p-5 flex flex-wrap items-center gap-4"
                  style={{ background: "rgba(234,179,8,0.05)", border: "1px solid rgba(234,179,8,0.2)" }}>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-lab text-white font-bold">{p.title}</h3>
                    <p className="text-gray-500 text-sm">{p.clientEmail}</p>
                    <p className="font-mono-lab text-gray-600 text-xs mt-1">
                      {p.clientName} · {p.type} · {p.price}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => setApprovingProject(p)}
                    className="bg-[#6366f1] hover:bg-indigo-500 text-white text-sm font-lab tracking-wide px-4 py-2 rounded-xl transition"
                  >
                    APPROVE ✓
                  </button>
                  <button
                    onClick={() => deleteProject(p.id)}
                    className="text-gray-600 hover:text-red-400 text-sm transition"
                  >
                    Delete
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Add Project Manually */}
      <div className="rounded-2xl p-6 mb-8 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// ADD PROJECT MANUALLY</p>

        {/* Portfolio Only Toggle */}
        <div className="flex items-center gap-3 mb-5 p-4 rounded-xl"
          style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.15)" }}>
          <button onClick={() => setPPortfolioOnly(p => !p)}
            className="w-10 h-6 rounded-full transition-all flex-shrink-0 relative"
            style={{ background: pPortfolioOnly ? "rgba(99,102,241,0.85)" : "rgba(255,255,255,0.1)" }}>
            <div className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
              style={{ left: pPortfolioOnly ? "22px" : "2px" }} />
          </button>
          <div>
            <p className="font-lab text-white text-sm tracking-wide">Portfolio / Showcase Only</p>
            <p className="font-mono-lab text-gray-600 text-xs">No client — personal or showcase work</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <input placeholder="Project Title *" value={pTitle} onChange={(e) => setPTitle(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
          <input placeholder="Work Type (e.g. Web Design)" value={pType} onChange={(e) => setPType(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />

          {/* Category for portfolio display */}
          <select value={pCategory} onChange={(e) => setPCategory(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1] transition">
            <option value="">Portfolio Category</option>
            <option>Graphic Design</option>
            <option>Web Development</option>
            <option>Video Editing</option>
          </select>

          <input placeholder="Year (e.g. 2026)" value={pYear} onChange={(e) => setPYear(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />

          {!pPortfolioOnly && (
            <>
              <input placeholder="Client Email" value={pClient} onChange={(e) => setPClient(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
              <input placeholder="Price (e.g. 500 BDT)" value={pPrice} onChange={(e) => setPPrice(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
            </>
          )}

          <input placeholder="#TAG (e.g. 001)" value={pTag} onChange={(e) => setPTag(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />

          <input placeholder="Time Spent (e.g. 3 Hours)" value={pTimeSpent} onChange={(e) => setPTimeSpent(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />

          <input placeholder="Video URL (YouTube, optional)" value={pVideoUrl} onChange={(e) => setPVideoUrl(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition col-span-2" />

          {!pPortfolioOnly && (
            <>
              <select value={pStatus} onChange={(e) => setPStatus(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1] transition">
                <option>Queued</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
              <input type="number" placeholder="Progress %" value={pProgress}
                onChange={(e) => setPProgress(e.target.value)} min={0} max={100}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition" />
              <input type="date" value={pDeadline} onChange={(e) => setPDeadline(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1] transition col-span-2"
                style={{ colorScheme: "dark" }} />
            </>
          )}
        </div>

        {/* Description */}
        <textarea placeholder="Description (shown on portfolio)" value={pDescription}
          onChange={(e) => setPDescription(e.target.value)} rows={3}
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#6366f1] transition resize-none mb-4" />

        {/* Featured toggle */}
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => setPFeatured(p => !p)}
            className="w-10 h-6 rounded-full transition-all flex-shrink-0 relative"
            style={{ background: pFeatured ? "rgba(234,179,8,0.85)" : "rgba(255,255,255,0.1)" }}>
            <div className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
              style={{ left: pFeatured ? "22px" : "2px" }} />
          </button>
          <p className="font-lab text-white text-sm tracking-wide">⭐ Featured on Portfolio Homepage</p>
        </div>

        <button onClick={addProject} disabled={!pTitle}
          className="bg-[#6366f1] hover:bg-indigo-500 text-white font-lab tracking-widest text-sm px-6 py-3 rounded-xl transition disabled:opacity-40">
          + ADD PROJECT
        </button>
      </div>

      {/* Active Projects */}
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// ACTIVE PROJECTS</p>
      <div className="flex flex-col gap-4">
        {active.length === 0 && (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-6 tracking-widest">// NO ACTIVE PROJECTS</p>
        )}
        {active.map((p) => (
          <div key={p.id} className="rounded-2xl p-6 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="font-mono-lab text-[#6366f1] text-xs">#{p.tag}</span>
                <h3 className="font-lab text-white font-bold text-lg">{p.title}</h3>
                <p className="text-gray-500 text-sm">{p.clientEmail} · {p.price}</p>
              </div>
              <button onClick={() => deleteProject(p.id)}
                className="text-gray-600 hover:text-red-400 text-sm transition">
                Delete
              </button>
            </div>

            {/* Assigned Members */}
            <div className="mb-4">
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-2">ASSIGNED MEMBERS</p>
              <div className="flex gap-2 flex-wrap mb-2">
                {(Array.isArray(p.assignedTo) ? p.assignedTo : []).map((m, i) => (
                  <span key={i} className="font-mono-lab text-xs px-3 py-1 rounded-lg text-[#6366f1] flex items-center gap-2"
                    style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
                    {m}
                    <button onClick={() => removeMember(p, m)}
                      className="text-gray-500 hover:text-red-400 transition">✕</button>
                  </span>
                ))}
              </div>
              <select onChange={(e) => { if (e.target.value) { assignMember(p, e.target.value); e.target.value = "" } }}
                className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-[#6366f1] transition">
                <option value="">+ Assign member</option>
                {members.map((m) => (
                  <option key={m.id} value={m.name}>{m.name}</option>
                ))}
              </select>
            </div>

            {/* Progress */}
            <div className="mb-3">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-mono-lab text-gray-600 tracking-widest">PROGRESS</span>
                <span className="font-mono-lab text-[#6366f1]">{p.progress}%</span>
              </div>
              <input type="range" min={0} max={100} value={p.progress}
                onChange={(e) => updateProgress(p.id, e.target.value)}
                className="w-full accent-[#6366f1]" />
            </div>

            {/* Status & Deadline */}
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">STATUS</p>
                <select value={p.status} onChange={(e) => updateStatus(p.id, e.target.value)}
                  className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-[#6366f1] transition">
                  <option>Queued</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>

              <div>
                <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-1">DEADLINE</p>
                <input type="date"
                  value={p.deadline ? p.deadline.split("T")[0] : ""}
                  onChange={async (e) => {
                    await updateDoc(doc(db, "projects", p.id), { deadline: e.target.value })
                    fetchAll()
                  }}
                  className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-[#6366f1] transition"
                  style={{ colorScheme: "dark" }} />
              </div>
            </div>

            {/* Featured + Portfolio toggles */}
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <button onClick={async () => {
                await updateDoc(doc(db, "projects", p.id), { featured: !p.featured })
                fetchAll()
              }}
                className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                style={{
                  background: p.featured ? "rgba(234,179,8,0.15)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${p.featured ? "rgba(234,179,8,0.4)" : "rgba(255,255,255,0.08)"}`,
                  color: p.featured ? "#eab308" : "#6b7280",
                }}>
                {p.featured ? "⭐ FEATURED" : "☆ MARK FEATURED"}
              </button>
              <button onClick={async () => {
                await updateDoc(doc(db, "projects", p.id), { portfolioOnly: !p.portfolioOnly })
                fetchAll()
              }}
                className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                style={{
                  background: p.portfolioOnly ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${p.portfolioOnly ? "rgba(99,102,241,0.4)" : "rgba(255,255,255,0.08)"}`,
                  color: p.portfolioOnly ? "#6366f1" : "#6b7280",
                }}>
                {p.portfolioOnly ? "◈ SHOWCASE ONLY" : "◈ MARK SHOWCASE"}
              </button>
            </div>

            {/* Delivery Code Display */}
            {p.deliveryCode && (
              <div className="mt-3 flex items-center gap-3">
                <p className="font-mono-lab text-gray-600 text-xs tracking-widest">DELIVERY CODE</p>
                <span className="font-lab text-white text-lg font-bold tracking-[0.3em] px-3 py-1 rounded-lg"
                  style={{ background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)", color: "#4ade80" }}>
                  {p.deliveryCode}
                </span>
              </div>
            )}

            {/* Mark as Delivered Button */}
            {p.status === "Completed" && !p.delivered && (
              <button
                onClick={() => setDeliveringProject(p)}
                className="mt-3 w-full font-lab tracking-widest text-sm py-2.5 rounded-xl transition"
                style={{
                  background: "rgba(74,222,128,0.1)",
                  border: "1px solid rgba(74,222,128,0.3)",
                  color: "#4ade80",
                }}>
                ★ MARK AS DELIVERED
              </button>
            )}

            {/* Delivered Status Display */}
            {p.delivered && (
              <div className="mt-3 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                  <p className="font-mono-lab text-green-400 text-xs tracking-widest">
                    DELIVERED · {p.price} · {p.deliveredAt ? new Date(p.deliveredAt).toLocaleDateString() : ""}
                  </p>
                </div>
                <button
                  onClick={() => copyReviewLink(p)}
                  className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition w-fit"
                  style={{
                    background: copiedReview === p.id ? "rgba(74,222,128,0.1)" : "rgba(99,102,241,0.08)",
                    border: `1px solid ${copiedReview === p.id ? "rgba(74,222,128,0.3)" : "rgba(99,102,241,0.2)"}`,
                    color: copiedReview === p.id ? "#4ade80" : "#6366f1",
                  }}>
                  {copiedReview === p.id ? "✓ LINK COPIED" : "⟡ COPY REVIEW LINK"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Approve Modal Overlay */}
      {approvingProject && (
        <ApproveModal
          project={approvingProject}
          members={members}
          onApprove={approveProject}
          onClose={() => setApprovingProject(null)}
        />
      )}

      {/* Complete Project Modal Overlay */}
      {completingProject && (
        <CompleteProjectModal
          project={completingProject}
          onClose={() => setCompletingProject(null)}
          onDone={() => { 
            setCompletingProject(null); 
            fetchAll() 
          }}
        />
      )}

      {/* Delivered Modal Overlay */}
      {deliveringProject && (
        <DeliveredModal
          project={deliveringProject}
          onClose={() => setDeliveringProject(null)}
          onDone={() => { setDeliveringProject(null); fetchAll() }}
        />
      )}
    </div>
  )
}