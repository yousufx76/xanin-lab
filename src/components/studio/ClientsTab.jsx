import { useState } from "react"
import { db } from "../../firebase"
import { doc, setDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { X, Star, Link, Check, Smile, Pencil } from "lucide-react"

export default function ClientsTab({ clients = [], projects = [], reviews = [], fetchAll }) {
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState("all")
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState("")
  const [editCompany, setEditCompany] = useState("")
  const [editRole, setEditRole] = useState("")
  const [editPhone, setEditPhone] = useState("")
  const [editClientType, setEditClientType] = useState("local")
  const [saving, setSaving] = useState(false)
  const [copiedReview, setCopiedReview] = useState(null)

  function getClientProjects(email) {
    return projects.filter(p => p.clientEmail === email)
  }

  function getClientStatus(email) {
    const cp = getClientProjects(email)
    if (cp.some(p => p.delivered)) return "delivered"
    if (cp.some(p => p.status === "Completed")) return "completed"
    if (cp.some(p => p.approved)) return "active"
    if (cp.some(p => !p.approved)) return "pending"
    return "none"
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case "delivered": return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
      case "completed": return "text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20"
      case "active":    return "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20"
      case "pending":   return "text-amber-500 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20"
      default:          return "text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border"
    }
  }

  function getStatusLabel(status) {
    switch (status) {
      case "delivered": return "Delivered"
      case "completed": return "Completed"
      case "active":    return "Active"
      case "pending":   return "Pending"
      default:          return "No Projects"
    }
  }

  function getAvatarAccent(status) {
    switch (status) {
      case "delivered": return "ring-green-400/30"
      case "completed": return "ring-purple-400/30"
      case "active":    return "ring-[#6366f1]/30"
      case "pending":   return "ring-amber-400/30"
      default:          return "ring-lab-border dark:ring-lab-dark-border"
    }
  }

  const filtered = filter === "all"
    ? clients
    : clients.filter(c => getClientStatus(c.email || c.id) === filter)

  function openClient(client) {
    setSelected(client)
    setEditing(false)
    setEditName(client.clientName || client.name || "")
    setEditCompany(client.company || "")
    setEditRole(client.role || "")
    setEditPhone(client.phone || "")
    setEditClientType(client.clientType || "local")
  }

  async function saveClient() {
    if (!selected) return
    setSaving(true)
    try {
      await setDoc(doc(db, "clients", selected.id), {
        ...selected,
        clientName: editName,
        company: editCompany,
        role: editRole,
        phone: editPhone,
        clientType: editClientType,
      }, { merge: true })
      fetchAll()
      setEditing(false)
      setSelected(prev => ({ ...prev, clientName: editName, company: editCompany, role: editRole, phone: editPhone, clientType: editClientType }))
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }

  async function copyReviewLink(project) {
    let token = project.reviewToken
    if (!token) {
      token = Math.random().toString(36).substring(2, 18)
      const { updateDoc, doc: fDoc } = await import("firebase/firestore")
      await updateDoc(fDoc(db, "projects", project.id), { reviewToken: token })
    }
    const link = `${window.location.origin}/review/${project.id}/${token}`
    navigator.clipboard.writeText(link)
    setCopiedReview(project.id)
    setTimeout(() => setCopiedReview(null), 2000)
  }

  const selectedEmail = selected?.email || selected?.id
  const selectedProjects = selected ? getClientProjects(selectedEmail) : []
  const selectedStatus = selected ? getClientStatus(selectedEmail) : "none"

  return (
    <div>
      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-6">
        {[
          { key: "all",       label: "All" },
          { key: "pending",   label: "Pending" },
          { key: "active",    label: "Active" },
          { key: "completed", label: "Completed" },
          { key: "delivered", label: "Delivered" },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
              filter === f.key
                ? "bg-[#6366f1] text-white"
                : "bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text"
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Client grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-sm text-lab-muted">No clients found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((client, i) => {
            const email = client.email || client.id
            const status = getClientStatus(email)
            const badgeClass = getStatusBadgeClass(status)
            const avatarAccent = getAvatarAccent(status)
            const clientProjects = getClientProjects(email)
            const reviewed = client.happyClient || reviews.some(r => clientProjects.find(p => p.id === r.projectId))

            return (
              <motion.div key={client.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => openClient(client)}
                className="rounded-2xl p-5 cursor-pointer relative bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200">

                {/* Happy Client badge */}
                {(client.happyClient || reviewed) && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 px-2 py-0.5 rounded-full text-xs font-medium">
                    <Smile size={11} />
                    Happy
                  </div>
                )}

                {/* Avatar */}
                <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white text-base font-bold mb-3 overflow-hidden ring-2 ${avatarAccent} bg-[#6366f1]/10`}>
                  {client.pfp
                    ? <img src={client.pfp} alt="" className="w-full h-full object-cover rounded-full" />
                    : <span className="text-[#6366f1]">{(client.clientName || client.name || email)?.[0]?.toUpperCase()}</span>
                  }
                </div>

                <h3 className="font-semibold text-sm text-lab-text dark:text-lab-dark-text mb-0.5 truncate">
                  {client.clientName || client.name || "Unknown"}
                </h3>
                <p className="text-xs text-lab-muted mb-3 truncate">{email}</p>

                {client.company && (
                  <p className="text-xs text-lab-muted mb-3">{client.company}{client.role ? ` · ${client.role}` : ""}</p>
                )}

                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${badgeClass}`}>
                    {getStatusLabel(status)}
                  </span>
                  <span className="text-xs text-lab-muted">
                    {clientProjects.length} project{clientProjects.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Client detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 bg-black/50 backdrop-blur-sm"
            onClick={() => setSelected(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
              style={{ maxHeight: "90vh", overflowY: "auto" }}
              onClick={e => e.stopPropagation()}>

              {/* Modal Header */}
              <div className="p-6 pb-0">
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold overflow-hidden ring-2 ${getAvatarAccent(selectedStatus)} bg-[#6366f1]/10`}>
                      {selected.pfp
                        ? <img src={selected.pfp} alt="" className="w-full h-full object-cover" />
                        : <span className="text-[#6366f1]">{(selected.clientName || selected.name || selectedEmail)?.[0]?.toUpperCase()}</span>
                      }
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h2 className="text-lg font-bold text-lab-text dark:text-lab-dark-text">
                          {selected.clientName || selected.name || "Unknown"}
                        </h2>
                        {(selected.happyClient || selectedProjects.some(p => p.reviewToken && p.delivered)) && (
                          <span className="flex items-center gap-1 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 px-2 py-0.5 rounded-full text-xs font-medium">
                            <Smile size={11} /> Happy Client
                          </span>
                        )}
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(selectedStatus)}`}>
                        {getStatusLabel(selectedStatus)}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)}
                    className="p-2 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all">
                    <X size={15} />
                  </button>
                </div>

                {/* Details / Edit */}
                {!editing ? (
                  <div className="rounded-2xl p-4 mb-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: "Email", value: selectedEmail },
                        { label: "Phone", value: selected.phone || "—" },
                        { label: "Company", value: selected.company || "—" },
                        { label: "Role", value: selected.role || "—" },
                        { label: "Joined", value: selected.joinedAt ? new Date(selected.joinedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—" },
                        { label: "Client Type", value: selected.clientType === "international" ? "🌍 International" : "🇧🇩 Local" },
                      ].map((item, i) => (
                        <div key={i} className={i === 0 ? "col-span-2" : ""}>
                          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-0.5">{item.label}</p>
                          <p className="text-sm text-lab-text dark:text-lab-dark-text">{item.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-lab-border dark:border-lab-dark-border">
                      <button onClick={() => setEditing(true)}
                        className="flex items-center gap-1.5 text-xs font-medium text-lab-muted hover:text-[#6366f1] transition-colors">
                        <Pencil size={12} /> Edit details
                      </button>
                      <button
                        onClick={async () => {
                          const { updateDoc: ud, doc: fd } = await import("firebase/firestore")
                          await ud(fd(db, "clients", selected.id), { happyClient: !selected.happyClient })
                          setSelected(prev => ({ ...prev, happyClient: !prev.happyClient }))
                          fetchAll()
                        }}
                        className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                          selected.happyClient
                            ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                            : "text-lab-muted bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text"
                        }`}>
                        <Smile size={12} />
                        {selected.happyClient ? "Marked as Happy Client" : "Mark as Happy Client"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl p-4 mb-4 bg-lab-bg dark:bg-lab-dark-bg border border-[#6366f1]/20">
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Edit Client</p>
                    <div className="flex flex-col gap-2">
                      {[
                        { placeholder: "Full Name", value: editName, set: setEditName },
                        { placeholder: "Company", value: editCompany, set: setEditCompany },
                        { placeholder: "Role", value: editRole, set: setEditRole },
                        { placeholder: "Phone", value: editPhone, set: setEditPhone },
                      ].map((f, i) => (
                        <input key={i}
                          placeholder={f.placeholder}
                          value={f.value}
                          onChange={e => f.set(e.target.value)}
                          className="w-full bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-3 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition" />
                      ))}
                      
                      {/* Client Type Toggle */}
                      <div>
                        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Client Type</p>
                        <div className="flex gap-2">
                          {["local", "international"].map(t => (
                            <button key={t}
                              onClick={() => setEditClientType(t)}
                              className={`flex-1 text-xs font-medium py-2 rounded-xl border transition capitalize ${
                                editClientType === t
                                  ? "bg-lab-accent text-white border-lab-accent"
                                  : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text"
                              }`}>
                              {t === "local" ? "🇧🇩 Local" : "🌍 International"}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => setEditing(false)}
                        className="flex-1 text-xs font-medium py-2 rounded-xl text-lab-muted bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border transition">
                        Cancel
                      </button>
                      <button onClick={saveClient} disabled={saving}
                        className="flex-1 text-xs font-medium py-2 rounded-xl text-white bg-[#6366f1] hover:bg-[#5254cc] transition disabled:opacity-40">
                        {saving ? "Saving..." : "Save"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Projects */}
              <div className="px-6 pb-6">
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">
                  Projects ({selectedProjects.length})
                </p>

                {selectedProjects.length === 0 ? (
                  <p className="text-sm text-lab-muted">No projects yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {selectedProjects.map(p => {
                      const review = reviews.find(rv => rv.projectId === p.id)
                      const projStatus = p.delivered ? "delivered"
                        : p.status === "Completed" ? "completed"
                        : p.status === "In Progress" ? "active"
                        : "pending"

                      return (
                        <div key={p.id}
                          className="rounded-2xl p-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-[#6366f1] font-medium mb-0.5">
                                #{String(p.tag).padStart(3, "0")}
                              </p>
                              <p className="font-semibold text-sm text-lab-text dark:text-lab-dark-text truncate">{p.title}</p>
                              <p className="text-xs text-lab-muted">{p.type}</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium flex-shrink-0 ${getStatusBadgeClass(projStatus)}`}>
                              {p.delivered ? "Delivered" : p.status}
                            </span>
                          </div>

                          <div className="flex items-center justify-between flex-wrap gap-2">
                            {p.price && (
                              <p className="text-xs font-medium text-green-600 dark:text-green-400">{p.price}</p>
                            )}
                            {p.delivered && (
                              <button onClick={() => copyReviewLink(p)}
                                className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                                  copiedReview === p.id
                                    ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                                    : "text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20"
                                }`}>
                                {copiedReview === p.id
                                  ? <><Check size={12} /> Copied</>
                                  : <><Link size={12} /> Copy Review Link</>
                                }
                              </button>
                            )}
                          </div>

                          {/* Review */}
                          {review && (
                            <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                              <div className="flex items-center gap-0.5 mb-1.5">
                                {[1,2,3,4,5].map(s => (
                                  <Star key={s} size={13}
                                    className={s <= review.rating ? "text-amber-400 fill-amber-400" : "text-lab-border dark:text-lab-dark-border"} />
                                ))}
                              </div>
                              <p className="text-xs text-lab-muted italic">"{review.review}"</p>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}