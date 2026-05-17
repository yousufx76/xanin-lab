import { useState } from "react"
import { db } from "../../firebase"
import { doc, setDoc, getDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"

export default function ClientsTab({ clients = [], projects = [], reviews = [], fetchAll }) {
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState("all")
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState("")
  const [editCompany, setEditCompany] = useState("")
  const [editRole, setEditRole] = useState("")
  const [editPhone, setEditPhone] = useState("")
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

  function getStatusTheme(status) {
    switch (status) {
      case "delivered": return { color: "#4ade80", border: "rgba(74,222,128,0.25)", bg: "rgba(74,222,128,0.06)", label: "DELIVERED" }
      case "completed": return { color: "#a78bfa", border: "rgba(167,139,250,0.25)", bg: "rgba(167,139,250,0.06)", label: "COMPLETED" }
      case "active":    return { color: "#6366f1", border: "rgba(99,102,241,0.25)",  bg: "rgba(99,102,241,0.06)",  label: "ACTIVE" }
      case "pending":   return { color: "#eab308", border: "rgba(234,179,8,0.25)",   bg: "rgba(234,179,8,0.06)",   label: "PENDING" }
      default:          return { color: "#6b7280", border: "rgba(107,114,128,0.2)",  bg: "rgba(107,114,128,0.04)", label: "NO PROJECTS" }
    }
  }

  function hasReview(email) {
    const cp = getClientProjects(email)
    return cp.some(p => p.reviewToken && p.delivered)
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
      }, { merge: true })
      fetchAll()
      setEditing(false)
      setSelected(prev => ({ ...prev, clientName: editName, company: editCompany, role: editRole, phone: editPhone }))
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
  const selectedTheme = getStatusTheme(selectedStatus)

  return (
    <div>
      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-6">
        {[
          { key: "all",       label: "ALL" },
          { key: "pending",   label: "PENDING" },
          { key: "active",    label: "ACTIVE" },
          { key: "completed", label: "COMPLETED" },
          { key: "delivered", label: "DELIVERED" },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className="font-mono-lab text-xs tracking-widest px-4 py-2 rounded-xl transition"
            style={{
              background: filter === f.key ? "rgba(99,102,241,0.85)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${filter === f.key ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
              color: filter === f.key ? "#fff" : "#6b7280",
            }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Client grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl p-10 text-center"
          style={{ background: "rgba(10,10,20,0.6)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO CLIENTS YET</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((client, i) => {
            const email = client.email || client.id
            const status = getClientStatus(email)
            const theme = getStatusTheme(status)
            const clientProjects = getClientProjects(email)
            const reviewed = client.happyClient || reviews.some(r => clientProjects.find(p => p.id === r.projectId))

            return (
              <motion.div key={client.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => openClient(client)}
                className="rounded-2xl p-5 cursor-pointer relative group"
                style={{ background: theme.bg, border: `1px solid ${theme.border}` }}
                whileHover={{ borderColor: theme.color + "80" }}>

                {/* Happy Client stamp */}
                {(client.happyClient || reviewed) && (
                  <div className="absolute top-3 right-3 font-mono-lab text-xs px-2 py-1 rounded-lg"
                    style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80" }}>
                    ✦ HAPPY
                  </div>
                )}

                {/* Avatar */}
                <div className="w-12 h-12 rounded-full flex items-center justify-center font-lab text-white text-lg font-bold mb-3"
                  style={{ background: theme.border, border: `2px solid ${theme.color}40` }}>
                  {client.pfp
                    ? <img src={client.pfp} alt="" className="w-full h-full object-cover rounded-full" />
                    : (client.clientName || client.name || email)?.[0]?.toUpperCase()}
                </div>

                <h3 className="font-lab text-white font-bold tracking-wide text-sm mb-0.5">
                  {client.clientName || client.name || "Unknown"}
                </h3>
                <p className="font-mono-lab text-xs mb-2" style={{ color: theme.color }}>
                  {email}
                </p>

                {client.company && (
                  <p className="text-gray-600 text-xs mb-2">{client.company} · {client.role}</p>
                )}

                <div className="flex items-center justify-between">
                  <span className="font-mono-lab text-xs px-2 py-1 rounded-lg"
                    style={{ background: theme.border, color: theme.color }}>
                    {theme.label}
                  </span>
                  <span className="font-mono-lab text-gray-700 text-xs">
                    {clientProjects.length} PROJECT{clientProjects.length !== 1 ? "S" : ""}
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
            onClick={() => setSelected(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 24 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.99)",
                border: `1px solid ${selectedTheme.border}`,
                boxShadow: `0 0 60px ${selectedTheme.bg}`,
                maxHeight: "90vh", overflowY: "auto",
              }}
              onClick={e => e.stopPropagation()}>

              {/* Header */}
              <div className="p-6 pb-0">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full flex items-center justify-center font-lab text-white text-xl font-bold overflow-hidden"
                      style={{ background: selectedTheme.border, border: `2px solid ${selectedTheme.color}40` }}>
                      {selected.pfp
                        ? <img src={selected.pfp} alt="" className="w-full h-full object-cover" />
                        : (selected.clientName || selected.name || selectedEmail)?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-lab text-white text-xl font-bold tracking-wide">
                          {selected.clientName || selected.name || "Unknown"}
                        </h2>
                        {(selected.happyClient || selectedProjects.some(p => p.reviewToken && p.delivered)) && (
                          <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg"
                            style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80" }}>
                            ✦ HAPPY CLIENT
                          </span>
                        )}
                      </div>
                      <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg"
                        style={{ background: selectedTheme.border, color: selectedTheme.color }}>
                        {selectedTheme.label}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)}
                    className="font-mono-lab text-gray-500 hover:text-white text-xs tracking-widest px-3 py-1.5 rounded-xl transition"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                    ✕
                  </button>
                </div>

                {/* Details */}
                {!editing ? (
                  <div className="rounded-2xl p-4 mb-4"
                    style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "EMAIL", value: selectedEmail },
                        { label: "PHONE", value: selected.phone || "—" },
                        { label: "COMPANY", value: selected.company || "—" },
                        { label: "ROLE", value: selected.role || "—" },
                        { label: "JOINED", value: selected.joinedAt ? new Date(selected.joinedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—" },
                      ].map((item, i) => (
                        <div key={i} className={i === 0 ? "col-span-2" : ""}>
                          <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-0.5">{item.label}</p>
                          <p className="font-lab text-white text-sm">{item.value}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col gap-2 mt-3">
                      <button onClick={() => setEditing(true)}
                        className="font-mono-lab text-xs tracking-widest text-gray-600 hover:text-[#6366f1] transition text-left">
                        // edit details →
                      </button>
                      <button
                        onClick={async () => {
                          const { updateDoc: ud, doc: fd } = await import("firebase/firestore")
                          await ud(fd(db, "clients", selected.id), { happyClient: !selected.happyClient })
                          setSelected(prev => ({ ...prev, happyClient: !prev.happyClient }))
                          fetchAll()
                        }}
                        className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition w-fit"
                        style={{
                          background: selected.happyClient ? "rgba(74,222,128,0.12)" : "rgba(255,255,255,0.04)",
                          border: `1px solid ${selected.happyClient ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.08)"}`,
                          color: selected.happyClient ? "#4ade80" : "#6b7280",
                        }}>
                        {selected.happyClient ? "✦ MARKED AS HAPPY CLIENT" : "// MARK AS HAPPY CLIENT"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl p-4 mb-4"
                    style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(99,102,241,0.2)" }}>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// EDIT CLIENT</p>
                    <div className="flex flex-col gap-2">
                      {[
                        { placeholder: "Full Name", value: editName, set: setEditName },
                        { placeholder: "Company", value: editCompany, set: setEditCompany },
                        { placeholder: "Role", value: editRole, set: setEditRole },
                        { placeholder: "Phone", value: editPhone, set: setEditPhone },
                      ].map((f, i) => (
                        <input key={i} placeholder={f.placeholder} value={f.value}
                          onChange={e => f.set(e.target.value)}
                          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#6366f1] transition" />
                      ))}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => setEditing(false)}
                        className="flex-1 font-mono-lab text-xs py-2 rounded-xl text-gray-500 transition"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                        CANCEL
                      </button>
                      <button onClick={saveClient} disabled={saving}
                        className="flex-1 font-mono-lab text-xs py-2 rounded-xl text-white transition disabled:opacity-40"
                        style={{ background: "rgba(99,102,241,0.85)", border: "1px solid rgba(99,102,241,0.5)" }}>
                        {saving ? "SAVING..." : "SAVE"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Projects */}
              <div className="px-6 pb-6">
                <p className="font-mono-lab text-xs tracking-widest mb-3"
                  style={{ color: selectedTheme.color }}>
                  // PROJECTS ({selectedProjects.length})
                </p>
                {selectedProjects.length === 0 ? (
                  <p className="font-mono-lab text-gray-700 text-xs tracking-widest">// NO PROJECTS YET</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {selectedProjects.map(p => {
                      const review = reviews.find(rv => rv.projectId === p.id)
                      return (
                        <div key={p.id} className="rounded-2xl p-4"
                          style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${selectedTheme.border}` }}>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-mono-lab text-xs mb-0.5"
                                style={{ color: selectedTheme.color }}>
                                #{String(p.tag).padStart(3, "0")}
                              </p>
                              <p className="font-lab text-white font-bold text-sm tracking-wide truncate">{p.title}</p>
                              <p className="text-gray-600 text-xs">{p.type}</p>
                            </div>
                            <span className={`font-mono-lab text-xs px-2 py-1 rounded-lg flex-shrink-0 ${
                              p.delivered ? "text-green-400" :
                              p.status === "Completed" ? "text-purple-400" :
                              p.status === "In Progress" ? "text-[#6366f1]" : "text-gray-500"
                            }`} style={{
                              background: p.delivered ? "rgba(74,222,128,0.08)" :
                                p.status === "Completed" ? "rgba(167,139,250,0.08)" :
                                p.status === "In Progress" ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.04)",
                              border: `1px solid ${p.delivered ? "rgba(74,222,128,0.2)" :
                                p.status === "Completed" ? "rgba(167,139,250,0.2)" :
                                p.status === "In Progress" ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.08)"}`,
                            }}>
                              {p.delivered ? "DELIVERED" : p.status?.toUpperCase()}
                            </span>
                          </div>

                          {/* Price + review link */}
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            {p.price && (
                              <p className="font-mono-lab text-green-400 text-xs">{p.price}</p>
                            )}
                            {p.delivered && (
                              <button onClick={() => copyReviewLink(p)}
                                className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                                style={{
                                  background: copiedReview === p.id ? "rgba(74,222,128,0.1)" : "rgba(99,102,241,0.08)",
                                  border: `1px solid ${copiedReview === p.id ? "rgba(74,222,128,0.3)" : "rgba(99,102,241,0.2)"}`,
                                  color: copiedReview === p.id ? "#4ade80" : "#6366f1",
                                }}>
                                {copiedReview === p.id ? "✓ COPIED" : "⟡ COPY REVIEW LINK"}
                              </button>
                            )}
                          </div>

                          {/* Show review if exists */}
                          {review && (
                            <div className="mt-3 p-3 rounded-xl"
                              style={{ background: "rgba(234,179,8,0.05)", border: "1px solid rgba(234,179,8,0.15)" }}>
                              <div className="flex items-center gap-1 mb-1">
                                {[1,2,3,4,5].map(s => (
                                  <span key={s} className="text-sm"
                                    style={{ color: s <= review.rating ? "#eab308" : "#374151" }}>★</span>
                                ))}
                              </div>
                              <p className="text-gray-400 text-xs italic">"{review.review}"</p>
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