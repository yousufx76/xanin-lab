import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, query, where, getDocs, doc, getDoc, setDoc } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import xenaCelebrate from "../assets/celebrate.png"
import xenaLoading from "../assets/loading.png"
import {
  Globe, Server, Package, ChevronRight, X,
  Camera, Layers, CheckCircle, Pencil, Handshake,
  Clock, ExternalLink
} from "lucide-react"

const CLOUD_NAME = "dw0oqo2eu"
const UPLOAD_PRESET = "xaninxz_uploads"

async function uploadImage(file) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("upload_preset", UPLOAD_PRESET)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: "POST", body: formData })
  const data = await res.json()
  return data.secure_url || ""
}

function parsePrice(str) {
  if (!str) return 0
  const num = parseFloat(str.toString().replace(/[^0-9.]/g, ""))
  return isNaN(num) ? 0 : num
}

function getDaysLeft(dateStr) {
  if (!dateStr) return null
  const diff = new Date(dateStr) - new Date()
  return Math.ceil(diff / 86400000)
}

function RenewalBadge({ days, label }) {
  const cls = days === null ? "text-lab-muted"
    : days <= 0 ? "text-red-500"
    : days <= 30 ? "text-amber-500"
    : "text-green-600 dark:text-green-400"
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-lab-muted">{label}</span>
      <span className={`text-xs font-semibold ${cls}`}>
        {days === null ? "—" : days <= 0 ? "Expired" : `${days}d left`}
      </span>
    </div>
  )
}

function getPlanInfo(plan) {
  const map = {
    elite:   { label: "Partnership Elite",   style: { border: "border-indigo-200 dark:border-indigo-500/30", bg: "bg-indigo-50 dark:bg-indigo-500/10", text: "text-indigo-600 dark:text-indigo-400", badge: "bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30" } },
    pro:     { label: "Partnership Pro",     style: { border: "border-amber-200 dark:border-amber-500/30",  bg: "bg-amber-50 dark:bg-amber-500/10",   text: "text-amber-600 dark:text-amber-400",   badge: "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30"   } },
    full:    { label: "Partnership Pro",     style: { border: "border-amber-200 dark:border-amber-500/30",  bg: "bg-amber-50 dark:bg-amber-500/10",   text: "text-amber-600 dark:text-amber-400",   badge: "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30"   } },
    starter: { label: "Partnership Starter", style: { border: "border-slate-200 dark:border-slate-500/30",  bg: "bg-slate-50 dark:bg-slate-500/10",   text: "text-slate-500 dark:text-slate-400",   badge: "bg-slate-100 dark:bg-slate-500/20 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-500/30"   } },
    solo:    { label: "Partnership Starter", style: { border: "border-slate-200 dark:border-slate-500/30",  bg: "bg-slate-50 dark:bg-slate-500/10",   text: "text-slate-500 dark:text-slate-400",   badge: "bg-slate-100 dark:bg-slate-500/20 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-500/30"   } },
  }
  return map[plan] || null
}

export default function ClientProfile() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [guard, setGuard] = useState(null)
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pfpFile, setPfpFile] = useState(null)
  const [pfpPreview, setPfpPreview] = useState(null)
  const [hostingPopup, setHostingPopup] = useState(false)
  const [subPopup, setSubPopup] = useState(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [company, setCompany] = useState("")
  const [role, setRole] = useState("")
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate("/login"); return }
      setUser(u)
      await fetchAll(u)
    })
    return () => unsub()
  }, [])

  async function fetchAll(u) {
    try {
      const [profileSnap, projectsSnap, guardsSnap] = await Promise.all([
        getDoc(doc(db, "clients", u.email)),
        getDocs(query(collection(db, "projects"), where("clientEmail", "==", u.email))),
        getDocs(query(collection(db, "guards"), where("clientId", "==", u.email))),
      ])
      const profileData = profileSnap.exists() ? profileSnap.data() : {}
      setProfile(profileData)
      setName(profileData.clientName || profileData.name || "")
      setPhone(profileData.phone || "")
      setCompany(profileData.company || "")
      setRole(profileData.role || "")
      setProjects(projectsSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      if (!guardsSnap.empty) setGuard({ id: guardsSnap.docs[0].id, ...guardsSnap.docs[0].data() })
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function handleSave() {
    if (!user) return
    setSaving(true)
    try {
      let pfpUrl = profile?.pfp || ""
      if (pfpFile) pfpUrl = (await uploadImage(pfpFile)) || pfpUrl
      await setDoc(doc(db, "clients", user.email), {
        ...profile, clientName: name, phone, company, role, pfp: pfpUrl,
      }, { merge: true })
      setProfile(prev => ({ ...prev, clientName: name, phone, company, role, pfp: pfpUrl }))
      setPfpFile(null)
      setPfpPreview(null)
      setEditing(false)
    } catch (err) { console.error(err) }
    finally { setSaving(false) }
  }

  function handlePfpChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setPfpFile(file)
    setPfpPreview(URL.createObjectURL(file))
  }

  const getGuardExpiry = () => {
    if (!guard?.startDate) return null
    const d = new Date(guard.startDate)
    if (guard.duration === '6months') d.setMonth(d.getMonth() + 6)
    else d.setFullYear(d.getFullYear() + 1)
    return d.toISOString()
  }

  const guardExpiry = getGuardExpiry()
  const guardDays = getDaysLeft(guardExpiry)
  const guardExpired = guardDays !== null && guardDays <= 0
  const hasPlan = guard?.plan && guard.plan !== 'none'
  const planInfo = getPlanInfo(guard?.plan)
  const planStyle = planInfo?.style || { border: 'border-lab-border dark:border-lab-dark-border', bg: 'bg-white dark:bg-lab-dark-card', text: 'text-[#6366f1]', badge: '' }

  const domainDays = getDaysLeft(guard?.domain?.renewalDate)
  const hostingDays = getDaysLeft(guard?.hosting?.renewalDate)
  const deliveredProjects = projects.filter(p => p.delivered)
  const activeProjects = projects.filter(p => p.approved && !p.delivered)
  const totalInvested = deliveredProjects.reduce((sum, p) => sum + parsePrice(p.price), 0)
  const currency = deliveredProjects[0]?.price?.replace(/[0-9.,\s]/g, "").trim() || "BDT"

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading profile...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-4 md:p-6">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-5">
          <h1 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">My Profile</h1>
          <p className="text-xs text-lab-muted mt-0.5">Manage your info and track your orders.</p>
        </motion.div>

        {/* Two column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* ── LEFT COLUMN ── */}
          <div className="space-y-4">

            {/* Profile Card */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">

              {/* Cover */}
              <div className="h-16 w-full relative"
                style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2) 0%, rgba(99,102,241,0.05) 100%)' }}>
                {hasPlan && (
                  <div className={`absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${planStyle.badge}`}>
                    <Handshake size={11} />
                    {planInfo?.label?.replace("Partnership ", "")}
                  </div>
                )}
              </div>

              <div className="px-4 pb-4">
                {/* PFP */}
                <div className="flex items-end justify-between -mt-8 mb-3">
                  <label className="cursor-pointer group relative flex-shrink-0">
                    <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center text-xl font-bold text-white"
                      style={{
                        background: (pfpPreview || profile?.pfp) ? 'transparent' : 'rgba(99,102,241,0.5)',
                        border: '3px solid white',
                        boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
                      }}>
                      {pfpPreview
                        ? <img src={pfpPreview} alt="pfp" className="w-full h-full object-cover" />
                        : profile?.pfp
                          ? <img src={profile.pfp} alt="pfp" className="w-full h-full object-cover" />
                          : user?.email?.[0]?.toUpperCase()}
                    </div>
                    <div className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-black/40">
                      <Camera size={14} className="text-white" />
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePfpChange} />
                  </label>
                </div>

                {/* Fields */}
                {!editing ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'Name', value: name },
                        { label: 'Email', value: user?.email },
                        { label: 'Phone', value: phone },
                        { label: 'Company', value: company },
                      ].map((f, i) => (
                        <div key={i} className="rounded-xl px-3 py-2 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                          <p className="text-[9px] text-lab-muted uppercase tracking-wider mb-0.5">{f.label}</p>
                          <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text truncate">
                            {f.value || <span className="text-lab-muted italic font-normal">Not set</span>}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl px-3 py-2 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                      <p className="text-[9px] text-lab-muted uppercase tracking-wider mb-0.5">Role</p>
                      <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text">
                        {role || <span className="text-lab-muted italic font-normal">Not set</span>}
                      </p>
                    </div>
                    <button onClick={() => setEditing(true)}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:border-[#6366f1]/30 transition">
                      <Pencil size={11} /> Edit Profile
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input value={name} onChange={e => setName(e.target.value)} placeholder="Name"
                        className="w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-3 py-2 text-xs text-lab-text dark:text-lab-dark-text placeholder-lab-muted focus:outline-none focus:border-[#6366f1] transition" />
                      <div className="bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-3 py-2 text-xs text-lab-muted truncate">
                        {user?.email}
                      </div>
                      <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone"
                        className="w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-3 py-2 text-xs text-lab-text dark:text-lab-dark-text placeholder-lab-muted focus:outline-none focus:border-[#6366f1] transition" />
                      <input value={company} onChange={e => setCompany(e.target.value)} placeholder="Company"
                        className="w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-3 py-2 text-xs text-lab-text dark:text-lab-dark-text placeholder-lab-muted focus:outline-none focus:border-[#6366f1] transition" />
                    </div>
                    <input value={role} onChange={e => setRole(e.target.value)} placeholder="Role"
                      className="w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-3 py-2 text-xs text-lab-text dark:text-lab-dark-text placeholder-lab-muted focus:outline-none focus:border-[#6366f1] transition" />
                    <div className="flex gap-2">
                      <button onClick={handleSave} disabled={saving}
                        className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#6366f1] hover:bg-[#5254cc] transition disabled:opacity-40">
                        {saving ? "Saving..." : "Save"}
                      </button>
                      <button onClick={() => setEditing(false)}
                        className="px-4 py-1.5 rounded-xl text-xs font-medium text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Stats */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="grid grid-cols-3 gap-3">
              {[
                { label: "Invested", value: `${totalInvested} ${currency}`, color: "text-green-600 dark:text-green-400" },
                { label: "Active", value: activeProjects.length, color: "text-[#6366f1]" },
                { label: "Delivered", value: deliveredProjects.length, color: "text-lab-text dark:text-lab-dark-text" },
              ].map((s, i) => (
                <div key={i} className="rounded-2xl p-3 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-center">
                  <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-lab-muted mt-0.5">{s.label}</p>
                </div>
              ))}
            </motion.div>

            {/* Partnership Plan */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}>
              <p className="text-[10px] font-semibold text-lab-muted uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Handshake size={11} /> Partnership Plan
              </p>
              <div className={`rounded-2xl p-4 border cursor-pointer group transition-all ${planStyle.border} ${planStyle.bg}`}
                onClick={() => navigate('/guard-plan')}>
                <div className="flex items-center justify-between">
                  <div>
                    {hasPlan ? (
                      <>
                        <p className={`font-bold text-sm ${planStyle.text}`}>{planInfo?.label}</p>
                        <p className="text-xs text-lab-muted mt-0.5">
                          {guard.duration === 'yearly' ? 'Yearly' : '6-Month'}
                          {guardExpired ? ' · Expired' : guardDays !== null ? ` · ${guardDays}d left` : ''}
                        </p>
                        {(guard.plan === 'starter' || guard.plan === 'solo') && guard.projectId && (
                          <p className="text-xs text-lab-muted mt-0.5">
                            Covers: {projects.find(p => p.id === guard.projectId)?.title || 'Assigned project'}
                          </p>
                        )}
                        <p className="text-xs text-lab-muted mt-0.5">
                          Revisions: {(guard.revisionsTotal || 0) - (guard.revisionsUsed || 0)} left
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-sm text-lab-text dark:text-lab-dark-text">No Active Plan</p>
                        <p className="text-xs text-lab-muted mt-0.5">Stay protected with XANIN Partnership</p>
                      </>
                    )}
                  </div>
                  <ChevronRight size={15} className="text-lab-muted group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            </motion.div>

            {/* Portfolio link */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}>
              <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between w-full rounded-2xl p-3.5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 transition-all group">
                <div className="flex items-center gap-3">
                  <img src={xenaCelebrate} className="w-8 h-8 rounded-full flex-shrink-0"
                    style={{ border: "1px solid rgba(99,102,241,0.3)" }} />
                  <div>
                    <p className="font-semibold text-xs text-lab-text dark:text-lab-dark-text">XANIN XZ</p>
                    <p className="text-[10px] text-lab-muted">View Portfolio</p>
                  </div>
                </div>
                <ExternalLink size={13} className="text-lab-muted group-hover:text-[#6366f1] transition" />
              </a>
            </motion.div>
          </div>

          {/* ── RIGHT COLUMN ── */}
          <div className="space-y-4">

            {/* Domain + Hosting */}
            {(guard?.domain?.name || guard?.hosting?.name) && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}>
                <p className="text-[10px] font-semibold text-lab-muted uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Globe size={11} /> Domain & Hosting
                </p>
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border divide-y divide-lab-border dark:divide-lab-dark-border">
                  {guard?.domain?.name && (
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Globe size={11} className="text-lab-muted" />
                        <span className="text-[10px] font-semibold text-lab-muted uppercase tracking-wider">Domain</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-xs text-lab-text dark:text-lab-dark-text">{guard.domain.name}</p>
                        <p className="text-[10px] text-lab-muted">{guard.domain.price} / {guard.domain.cycle}</p>
                      </div>
                      <RenewalBadge days={domainDays} label="Renewal" />
                    </div>
                  )}
                  {guard?.hosting?.name && (
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <Server size={11} className="text-lab-muted" />
                          <span className="text-[10px] font-semibold text-lab-muted uppercase tracking-wider">Hosting</span>
                        </div>
                        {guard?.hosting?.includes?.length > 0 && (
                          <button onClick={() => setHostingPopup(true)}
                            className="text-[10px] text-[#6366f1] hover:underline transition">
                            What's included →
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-xs text-lab-text dark:text-lab-dark-text">{guard.hosting.name}</p>
                        <p className="text-[10px] text-lab-muted">{guard.hosting.price} / {guard.hosting.cycle}</p>
                      </div>
                      <RenewalBadge days={hostingDays} label="Renewal" />
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Other Subscriptions */}
            {guard?.otherSubs?.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 }}>
                <p className="text-[10px] font-semibold text-lab-muted uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Package size={11} /> Subscriptions
                </p>
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border divide-y divide-lab-border dark:divide-lab-dark-border overflow-hidden">
                  {guard.otherSubs.map((sub, i) => (
                    <div key={i}
                      className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition group"
                      onClick={() => setSubPopup(sub)}>
                      <div>
                        <p className="font-medium text-xs text-lab-text dark:text-lab-dark-text">{sub.name}</p>
                        <p className="text-[10px] text-lab-muted mt-0.5">{sub.price} / {sub.cycle}</p>
                      </div>
                      <ChevronRight size={13} className="text-lab-muted group-hover:text-lab-text dark:group-hover:text-lab-dark-text transition" />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Active Orders */}
            {activeProjects.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}>
                <p className="text-[10px] font-semibold text-[#6366f1] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] animate-pulse" /> Active Orders
                </p>
                <div className="space-y-2">
                  {activeProjects.map((p, i) => (
                    <motion.div key={p.id}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      onClick={() => navigate(`/project/${p.id}`)}
                      className="rounded-2xl p-3.5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 cursor-pointer transition-all group">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="text-[10px] text-lab-muted">#{String(p.tag).padStart(3, "0")}</p>
                          <p className="font-semibold text-xs text-lab-text dark:text-lab-dark-text truncate">{p.title}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="text-[10px] font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 px-2 py-0.5 rounded-full">
                            {p.status}
                          </span>
                          <ChevronRight size={12} className="text-lab-muted group-hover:text-[#6366f1] transition" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-lab-muted">Progress</span>
                          <span className="font-medium text-[#6366f1]">{p.progress ?? 0}%</span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-lab-border dark:bg-lab-dark-border overflow-hidden">
                          <div className="h-full rounded-full bg-[#6366f1]" style={{ width: `${p.progress ?? 0}%` }} />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Order History */}
            {deliveredProjects.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 }}>
                <p className="text-[10px] font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <CheckCircle size={11} /> Order History
                </p>
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border divide-y divide-lab-border dark:divide-lab-dark-border overflow-hidden">
                  {deliveredProjects.map((p, i) => (
                    <div key={p.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] text-lab-muted">#{String(p.tag).padStart(3, "0")}</span>
                          <span className="text-[10px] font-medium text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-1.5 py-0.5 rounded-full border border-green-200 dark:border-green-500/20">
                            Delivered ✓
                          </span>
                        </div>
                        <p className="font-medium text-xs text-lab-text dark:text-lab-dark-text truncate">{p.title}</p>
                        <p className="text-[10px] text-lab-muted mt-0.5">
                          {p.deliveredAt ? new Date(p.deliveredAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""}
                          {p.price ? ` · ${p.price}` : ""}
                        </p>
                      </div>
                      <button onClick={() => navigate(`/project/${p.id}`)}
                        className="text-[10px] font-medium px-2.5 py-1.5 rounded-xl text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/10 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 transition flex-shrink-0">
                        View →
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Empty right column fallback */}
            {!guard?.domain?.name && !guard?.hosting?.name && !guard?.otherSubs?.length && activeProjects.length === 0 && deliveredProjects.length === 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="rounded-2xl p-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border flex flex-col items-center justify-center text-center">
                <Layers size={28} className="text-lab-border dark:text-lab-dark-border mb-3" />
                <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text mb-1">No activity yet</p>
                <p className="text-xs text-lab-muted">Your orders and subscriptions will appear here.</p>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Hosting Popup */}
      <AnimatePresence>
        {hostingPopup && guard?.hosting?.includes?.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={() => setHostingPopup(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="rounded-2xl p-5 w-full max-w-sm bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs text-lab-muted mb-0.5">Hosting Plan</p>
                  <p className="font-bold text-lab-text dark:text-lab-dark-text">{guard.hosting.name}</p>
                </div>
                <button onClick={() => setHostingPopup(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-lab-muted hover:bg-lab-border dark:hover:bg-lab-dark-border transition">
                  <X size={15} />
                </button>
              </div>
              <div className="space-y-2">
                {guard.hosting.includes.filter(Boolean).map((item, i) => (
                  <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] flex-shrink-0" />
                    <p className="text-sm text-lab-text dark:text-lab-dark-text">{item}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sub Popup */}
      <AnimatePresence>
        {subPopup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={() => setSubPopup(null)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="rounded-2xl p-5 w-full max-w-sm bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <div className="flex items-center justify-between mb-1">
                <p className="font-bold text-lab-text dark:text-lab-dark-text">{subPopup.name}</p>
                <button onClick={() => setSubPopup(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-lab-muted hover:bg-lab-border dark:hover:bg-lab-dark-border transition">
                  <X size={15} />
                </button>
              </div>
              <p className="text-xs text-lab-muted mb-4">{subPopup.price} / {subPopup.cycle}</p>
              <div className="space-y-2">
                {subPopup.offers?.filter(Boolean).map((offer, i) => (
                  <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#6366f1] flex-shrink-0" />
                    <p className="text-sm text-lab-text dark:text-lab-dark-text">{offer}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}