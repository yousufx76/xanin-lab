import { db } from "../../firebase"
import { collection, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore"
import { useState } from "react"
import { X, Check, Copy, Star, Layout } from "lucide-react"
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

  const [approvingProject, setApprovingProject] = useState(null)
  const [completingProject, setCompletingProject] = useState(null)
  const [deliveringProject, setDeliveringProject] = useState(null)
  const [copiedReview, setCopiedReview] = useState(null)

  const pending = projects.filter(p => !p.approved && !p.portfolioOnly)
  const active = projects.filter(p => p.approved && !p.portfolioOnly)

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
      portfolioOnly: pPortfolioOnly,
      featured: pFeatured,
      category: pCategory || pType,
      year: pYear,
      timeSpent: pTimeSpent,
      video: pVideoUrl,
      description: pDescription,
    })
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
      if (project) { setCompletingProject(project); return }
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

  const inputClass = "w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
  const selectClass = "rounded-xl px-4 py-2 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"

  return (
    <div>

      {/* Pending Approvals */}
      {pending.length > 0 && (
        <div className="mb-8">
          <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-3">Pending Approval</p>
          <div className="flex flex-col gap-3">
            {pending.map(p => (
              <div key={p.id}
                className="rounded-2xl p-5 flex flex-wrap items-center gap-4 bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-lab-text dark:text-lab-dark-text">{p.title}</h3>
                  <p className="text-sm text-lab-muted">{p.clientEmail}</p>
                  <p className="text-xs text-lab-muted mt-1">{p.clientName} · {p.type} · {p.price}</p>
                </div>
                <button
                  onClick={() => setApprovingProject(p)}
                  className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-medium px-4 py-2 rounded-xl transition flex items-center gap-2">
                  <Check size={14} /> Approve
                </button>
                <button
                  onClick={() => deleteProject(p.id)}
                  className="text-lab-muted hover:text-red-400 text-sm transition">
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Project Manually */}
      <div className="rounded-2xl p-6 mb-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-4">Add Project Manually</p>

        {/* Portfolio Only Toggle */}
        <div className="flex items-center gap-3 mb-5 p-4 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
          <button onClick={() => setPPortfolioOnly(p => !p)}
            className="w-10 h-6 rounded-full transition-all flex-shrink-0 relative"
            style={{ background: pPortfolioOnly ? "#6366f1" : "#e8e8f0" }}>
            <div className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm"
              style={{ left: pPortfolioOnly ? "22px" : "2px" }} />
          </button>
          <div>
            <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text">Portfolio / Showcase Only</p>
            <p className="text-xs text-lab-muted">No client — personal or showcase work</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <input placeholder="Project Title *" value={pTitle} onChange={e => setPTitle(e.target.value)} className={inputClass} />
          <input placeholder="Work Type (e.g. Web Design)" value={pType} onChange={e => setPType(e.target.value)} className={inputClass} />

          <select value={pCategory} onChange={e => setPCategory(e.target.value)} className={selectClass + " w-full"}>
            <option value="">Portfolio Category</option>
            <option>Graphic Design</option>
            <option>Web Development</option>
            <option>Video Editing</option>
          </select>

          <input placeholder="Year (e.g. 2026)" value={pYear} onChange={e => setPYear(e.target.value)} className={inputClass} />

          {!pPortfolioOnly && (
            <>
              <input placeholder="Client Email" value={pClient} onChange={e => setPClient(e.target.value)} className={inputClass} />
              <input placeholder="Price (e.g. 500 BDT)" value={pPrice} onChange={e => setPPrice(e.target.value)} className={inputClass} />
            </>
          )}

          <input placeholder="#TAG (e.g. 001)" value={pTag} onChange={e => setPTag(e.target.value)} className={inputClass} />
          <input placeholder="Time Spent (e.g. 3 Hours)" value={pTimeSpent} onChange={e => setPTimeSpent(e.target.value)} className={inputClass} />
          <input placeholder="Video URL (YouTube, optional)" value={pVideoUrl} onChange={e => setPVideoUrl(e.target.value)} className={inputClass + " col-span-2"} />

          {!pPortfolioOnly && (
            <>
              <select value={pStatus} onChange={e => setPStatus(e.target.value)} className={selectClass + " w-full"}>
                <option>Queued</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
              <input type="number" placeholder="Progress %" value={pProgress}
                onChange={e => setPProgress(e.target.value)} min={0} max={100} className={inputClass} />
              <input type="date" value={pDeadline} onChange={e => setPDeadline(e.target.value)}
                className={inputClass + " col-span-2"} />
            </>
          )}
        </div>

        <textarea placeholder="Description (shown on portfolio)" value={pDescription}
          onChange={e => setPDescription(e.target.value)} rows={3}
          className={inputClass + " resize-none mb-4"} />

        {/* Featured toggle */}
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => setPFeatured(p => !p)}
            className="w-10 h-6 rounded-full transition-all flex-shrink-0 relative"
            style={{ background: pFeatured ? "#eab308" : "#e8e8f0" }}>
            <div className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm"
              style={{ left: pFeatured ? "22px" : "2px" }} />
          </button>
          <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text flex items-center gap-1.5">
            <Star size={13} className="text-amber-400" /> Featured on Portfolio Homepage
          </p>
        </div>

        <button onClick={addProject} disabled={!pTitle}
          className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-medium px-6 py-3 rounded-xl transition disabled:opacity-40">
          + Add Project
        </button>
      </div>

      {/* Active Projects */}
      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Active Projects</p>
      <div className="flex flex-col gap-4">
        {active.length === 0 && (
          <p className="text-xs text-lab-muted text-center py-6">No active projects yet.</p>
        )}
        {active.map(p => (
          <div key={p.id}
            className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/20 dark:hover:border-[#6366f1]/20 transition-all duration-200">

            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="text-xs text-[#6366f1] font-medium">#{p.tag}</span>
                <h3 className="font-bold text-lab-text dark:text-lab-dark-text text-base">{p.title}</h3>
                <p className="text-sm text-lab-muted">{p.clientEmail} · {p.price}</p>
              </div>
              <button onClick={() => deleteProject(p.id)}
                className="p-1.5 rounded-lg text-lab-muted hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition">
                <X size={14} />
              </button>
            </div>

            {/* Assigned Members */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Assigned Members</p>
              <div className="flex gap-2 flex-wrap mb-2">
                {(Array.isArray(p.assignedTo) ? p.assignedTo : []).map((m, i) => (
                  <span key={i}
                    className="text-xs px-3 py-1 rounded-lg text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 flex items-center gap-1.5">
                    {m}
                    <button onClick={() => removeMember(p, m)}
                      className="text-lab-muted hover:text-red-400 transition">
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
              <select
                onChange={e => { if (e.target.value) { assignMember(p, e.target.value); e.target.value = "" } }}
                className={selectClass}>
                <option value="">+ Assign member</option>
                {members.map(m => (
                  <option key={m.id} value={m.name}>{m.name}</option>
                ))}
              </select>
            </div>

            {/* Progress */}
            <div className="mb-4">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-lab-muted font-medium">Progress</span>
                <span className="text-[#6366f1] font-medium">{p.progress}%</span>
              </div>
              <input type="range" min={0} max={100} value={p.progress}
                onChange={e => updateProgress(p.id, e.target.value)}
                className="w-full accent-[#6366f1]" />
            </div>

            {/* Status & Deadline */}
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Status</p>
                <select value={p.status} onChange={e => updateStatus(p.id, e.target.value)} className={selectClass}>
                  <option>Queued</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Deadline</p>
                <input type="date"
                  value={p.deadline ? p.deadline.split("T")[0] : ""}
                  onChange={async e => {
                    await updateDoc(doc(db, "projects", p.id), { deadline: e.target.value })
                    fetchAll()
                  }}
                  className={selectClass} />
              </div>
            </div>

            {/* Featured + Portfolio toggles */}
            <div className="flex items-center gap-2 mt-4 flex-wrap">
              <button
                onClick={async () => {
                  await updateDoc(doc(db, "projects", p.id), { featured: !p.featured })
                  fetchAll()
                }}
                className={`text-xs px-3 py-1.5 rounded-xl transition border flex items-center gap-1.5 ${
                  p.featured
                    ? "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20 text-amber-500"
                    : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:border-amber-200"
                }`}>
                <Star size={11} />
                {p.featured ? "Featured" : "Mark Featured"}
              </button>
              <button
                onClick={async () => {
                  await updateDoc(doc(db, "projects", p.id), { portfolioOnly: !p.portfolioOnly })
                  fetchAll()
                }}
                className={`text-xs px-3 py-1.5 rounded-xl transition border flex items-center gap-1.5 ${
                  p.portfolioOnly
                    ? "bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border-[#6366f1]/20 text-[#6366f1]"
                    : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:border-[#6366f1]/20"
                }`}>
                <Layout size={11} />
                {p.portfolioOnly ? "Showcase Only" : "Mark Showcase"}
              </button>
            </div>

            {/* Delivery Code */}
            {p.deliveryCode && (
              <div className="mt-4 flex items-center gap-3">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Delivery Code</p>
                <span className="text-lg font-bold tracking-[0.3em] px-3 py-1 rounded-lg text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
                  {p.deliveryCode}
                </span>
              </div>
            )}

            {/* Mark as Delivered */}
            {p.status === "Completed" && !p.delivered && (
              <button
                onClick={() => setDeliveringProject(p)}
                className="mt-4 w-full text-sm font-medium py-2.5 rounded-xl transition flex items-center justify-center gap-2 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:border-green-300 dark:hover:border-green-500/40">
                <Check size={14} /> Mark as Delivered
              </button>
            )}

            {/* Delivered status */}
            {p.delivered && (
              <div className="mt-4 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                  <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                    Delivered · {p.price} · {p.deliveredAt ? new Date(p.deliveredAt).toLocaleDateString() : ""}
                  </p>
                </div>
                <button
                  onClick={() => copyReviewLink(p)}
                  className={`text-xs px-3 py-1.5 rounded-xl transition w-fit border flex items-center gap-1.5 ${
                    copiedReview === p.id
                      ? "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20 text-green-600 dark:text-green-400"
                      : "bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border-[#6366f1]/20 text-[#6366f1]"
                  }`}>
                  {copiedReview === p.id ? <Check size={11} /> : <Copy size={11} />}
                  {copiedReview === p.id ? "Link Copied" : "Copy Review Link"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {approvingProject && (
        <ApproveModal
          project={approvingProject}
          members={members}
          onApprove={approveProject}
          onClose={() => setApprovingProject(null)}
        />
      )}

      {completingProject && (
        <CompleteProjectModal
          project={completingProject}
          onClose={() => setCompletingProject(null)}
          onDone={() => { setCompletingProject(null); fetchAll() }}
        />
      )}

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