import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, getDocs } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import xenaStrict from "../assets/strict.png"
import xenaLoading from "../assets/loading.png"

import InvitesTab from "../components/studio/InvitesTab"
import ProjectsTab from "../components/studio/ProjectsTab"
import TeamTab from "../components/studio/TeamTab"
import AnalyticsTab from "../components/studio/AnalyticsTab"
import AgreementsTab from "../components/studio/AgreementsTab"
import FieldsTab from "../components/studio/FieldsTab"
import SettingsTab from "../components/studio/SettingsTab"
import ClientsTab from "../components/studio/ClientsTab"
import ReviewsTab from "../components/studio/ReviewsTab"
import XenaGuide from "../components/XenaGuide"

const ADMIN_EMAIL = "xaninstudio@gmail.com"

const TAB_CONFIG = [
  { key: "invites",    label: "Invites",    icon: "✉",  desc: "Client invite links"         },
  { key: "projects",   label: "Projects",   icon: "◈",  desc: "Manage all projects"          },
  { key: "team",       label: "Team",       icon: "◎",  desc: "Team members"                 },
  { key: "fields",     label: "Fields",     icon: "⊞",  desc: "Role & field tags"            },
  { key: "agreements", label: "Agreements", icon: "📄", desc: "Signed agreements"            },
  { key: "analytics",  label: "Analytics",  icon: "⟡",  desc: "Charts & insights"            },
  { key: "clients",    label: "Clients",    icon: "👤", desc: "All registered clients"       },
  { key: "reviews",    label: "Reviews",    icon: "★",  desc: "Manage client reviews"        },
  { key: "settings",   label: "Settings",   icon: "⚙",  desc: "Codes & configuration"       },
]

export default function Studio() {
  const [projects, setProjects] = useState([])
  const [members, setMembers]   = useState([])
  const [invites, setInvites]   = useState([])
  const [clients, setClients]   = useState([])
  const [reviews, setReviews]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [authChecked, setAuthChecked] = useState(false)
  const [isAdmin, setIsAdmin]   = useState(false)
  const [tab, setTab]           = useState("invites")
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u && u.email === ADMIN_EMAIL) { setIsAdmin(true); fetchAll() }
      else { setIsAdmin(false); setLoading(false) }
      setAuthChecked(true)
    })
    return () => unsub()
  }, [])

  async function fetchAll() {
    try {
      const [pSnap, mSnap, iSnap, cSnap, rSnap] = await Promise.all([
        getDocs(collection(db, "projects")),
        getDocs(collection(db, "team")),
        getDocs(collection(db, "invites")),
        getDocs(collection(db, "clients")),
        getDocs(collection(db, "reviews")),
      ])
      setProjects(pSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setMembers(mSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setInvites(iSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setClients(cSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setReviews(rSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  if (!authChecked) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// CHECKING ACCESS...</p>
    </div>
  )

  if (!isAdmin) return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center text-center px-6">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaStrict} alt="XENA" className="w-20 h-20 rounded-full mx-auto mb-6 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 30px rgba(99,102,241,0.2)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// ACCESS DENIED</p>
        <h2 className="font-lab text-3xl font-bold text-white mb-2 tracking-wide">Restricted Area</h2>
        <p className="text-gray-600 text-sm max-w-sm mx-auto mb-8">
          This area is for Master Kaizo only. 🐾
        </p>
        <button onClick={() => navigate("/dashboard")}
          className="font-lab tracking-widest text-sm px-6 py-3 rounded-xl text-white transition"
          style={{ background: "rgba(99,102,241,0.85)", boxShadow: "0 0 16px rgba(99,102,241,0.2)" }}>
          GO TO DASHBOARD
        </button>
      </motion.div>
    </div>
  )

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING STUDIO...</p>
      </div>
    </div>
  )

  const activeTab = TAB_CONFIG.find(t => t.key === tab)

  // Quick stats for header
  const pendingCount   = projects.filter(p => !p.approved).length
  const activeCount    = projects.filter(p => p.approved).length

  return (
    <div className="min-h-screen grid-bg relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Top header bar */}
      <div className="sticky top-16 z-30 px-4 sm:px-6 py-4"
        style={{
          background: "rgba(10,10,20,0.95)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(99,102,241,0.1)",
        }}>
        <div className="max-w-5xl mx-auto">

          {/* Title row */}
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-4 mb-4">
            <div className="relative flex-shrink-0">
              <img src={xenaStrict} alt="XENA" className="w-10 h-10 rounded-full"
                style={{ border: "2px solid rgba(99,102,241,0.4)", boxShadow: "0 0 12px rgba(99,102,241,0.2)" }} />
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-yellow-400 pulse-dot" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// MASTER KAIZO · STUDIO</p>
              <h1 className="font-lab text-xl sm:text-2xl font-bold text-white tracking-wide">
                {activeTab?.label}
                <span className="font-mono-lab text-gray-600 text-sm font-normal ml-3">
                  {activeTab?.desc}
                </span>
              </h1>
            </div>

            {/* Quick stats */}
            <div className="hidden sm:flex items-center gap-3 flex-shrink-0">
              {[
                { label: "PENDING", value: pendingCount,    color: "text-yellow-400" },
                { label: "ACTIVE",  value: activeCount,     color: "text-green-400"  },
                { label: "MEMBERS", value: members.length,  color: "text-[#6366f1]" },
              ].map((s, i) => (
                <div key={i} className="text-center px-3 py-1.5 rounded-xl"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <p className={`font-lab text-lg font-bold ${s.color}`}>{s.value}</p>
                  <p className="font-mono-lab text-gray-700 text-xs tracking-widest">{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Tab bar */}
          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {TAB_CONFIG.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-lab tracking-widest transition whitespace-nowrap flex-shrink-0"
                style={{
                  background: tab === t.key ? "rgba(99,102,241,0.2)" : "transparent",
                  color: tab === t.key ? "#fff" : "#6b7280",
                  border: `1px solid ${tab === t.key ? "rgba(99,102,241,0.4)" : "transparent"}`,
                  boxShadow: tab === t.key ? "0 0 12px rgba(99,102,241,0.15)" : "none",
                }}>
                <span className="opacity-70 text-sm">{t.icon}</span>
                {t.label}
                {/* Badge for pending */}
                {t.key === "invites" && pendingCount > 0 && (
                  <span className="font-mono-lab text-xs px-1.5 py-0.5 rounded-md text-yellow-400 ml-0.5"
                    style={{ background: "rgba(234,179,8,0.15)", border: "1px solid rgba(234,179,8,0.25)" }}>
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {tab === "invites"    && <InvitesTab    invites={invites}   fetchAll={fetchAll} />}
            {tab === "projects"   && <ProjectsTab   projects={projects} members={members}   fetchAll={fetchAll} />}
            {tab === "team"       && <TeamTab        members={members}   fetchAll={fetchAll} />}
            {tab === "fields"     && <FieldsTab />}
            {tab === "agreements" && <AgreementsTab />}
            {tab === "analytics"  && <AnalyticsTab  projects={projects} invites={invites} members={members} clients={clients} reviews={reviews} />}
            {tab === "clients"    && <ClientsTab    clients={clients}   projects={projects} reviews={reviews} fetchAll={fetchAll} />}
            {tab === "reviews"    && <ReviewsTab />}
            {tab === "settings"   && <SettingsTab    members={members}   fetchAll={fetchAll} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <XenaGuide
        mood="strict"
        message="Welcome to the Studio, Master Kaizo. 🐾"
        detail="Manage all client invites, approve projects, assign team members, and track analytics. Only you can access this area."
      />
    </div>
  )
}