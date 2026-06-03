import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, getDocs, onSnapshot } from "firebase/firestore"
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
import EventsTab from "../components/studio/EventsTab"
import GuardTab from "../components/studio/GuardTab"
import PendingNotifsPanel from "../components/studio/PendingNotifsPanel"
import PaymentsTab from "../components/studio/PaymentsTab"
import PremadeTab from "../components/studio/PremadeTab"
import OrdersTab from "../components/studio/OrdersTab"

import {
  Mail, FolderOpen, Users, Tag, FileText,
  BarChart2, UserCircle, Star, Calendar,
  Shield, Settings, Bell, CreditCard, Globe, Package
} from "lucide-react"

const ADMIN_EMAIL = "xaninstudio@gmail.com"

const TAB_CONFIG = [
  { key: "invites",    label: "Invites",    icon: Mail,        desc: "Client invite links"      },
  { key: "projects",   label: "Projects",   icon: FolderOpen,  desc: "Manage all projects"      },
  { key: "team",       label: "Team",       icon: Users,       desc: "Team members"             },
  { key: "fields",     label: "Fields",     icon: Tag,         desc: "Role & field tags"        },
  { key: "agreements", label: "Agreements", icon: FileText,    desc: "Signed agreements"        },
  { key: "analytics",  label: "Analytics",  icon: BarChart2,   desc: "Charts & insights"        },
  { key: "clients",    label: "Clients",    icon: UserCircle,  desc: "All registered clients"   },
  { key: "reviews",    label: "Reviews",    icon: Star,        desc: "Manage client reviews"    },
  { key: "events",     label: "Events",     icon: Calendar,    desc: "Manage studio events"     },
  { key: "guard",      label: "Guard",      icon: Shield,      desc: "Client guard plans"       },
  { key: "payments",   label: "Payments",   icon: CreditCard,  desc: "Client payment submissions" },
  { key: "premade",    label: "Premade",    icon: Globe,       desc: "Premade project templates" },
  { key: "orders",     label: "Orders",     icon: Package,     desc: "Client package orders"     },
  { key: "notifications", label: "Notifs",  icon: Bell,        desc: "Pending client notifications" },
  { key: "settings",   label: "Settings",   icon: Settings,    desc: "Codes & configuration"    },
]

export default function Studio() {
  const [projects, setProjects] = useState([])
  const [members, setMembers] = useState([])
  const [invites, setInvites] = useState([])
  const [clients, setClients] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [authChecked, setAuthChecked] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [tab, setTab] = useState("invites")
  const [pendingNotifsCount, setPendingNotifsCount] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u && u.email === ADMIN_EMAIL) { setIsAdmin(true); fetchAll() }
      else { setIsAdmin(false); setLoading(false) }
      setAuthChecked(true)
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "pendingNotifs"), snap => {
      setPendingNotifsCount(snap.size)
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

  if (!authChecked || loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">
          {!authChecked ? "Checking access..." : "Loading Studio..."}
        </p>
      </div>
    </div>
  )

  if (!isAdmin) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex flex-col items-center justify-center text-center px-6">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-sm">
        <img src={xenaStrict} className="w-16 h-16 rounded-full mx-auto mb-6"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <h2 className="text-2xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Restricted Area</h2>
        <p className="text-lab-muted text-sm mb-8">This area is for Master Kaizo only. 🐾</p>
        <button onClick={() => navigate("/dashboard")}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#6366f1] hover:bg-[#5254cc] transition">
          Go to Dashboard
        </button>
      </motion.div>
    </div>
  )

  const activeTab = TAB_CONFIG.find(t => t.key === tab)
  const pendingCount = projects.filter(p => !p.approved).length
  const activeCount = projects.filter(p => p.approved).length

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg">

      {/* Sticky header */}
      <div className="sticky top-0 z-30 bg-white dark:bg-lab-dark-sidebar border-b border-lab-border dark:border-lab-dark-border md:top-0">
        <div className="max-w-5xl mx-auto px-6 py-4">

          {/* Title row */}
          <div className="flex items-center gap-4 mb-4">
            <img src={xenaStrict} className="w-9 h-9 rounded-full flex-shrink-0"
              style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-lab-muted mb-0.5">Master Kaizo · Studio</p>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{activeTab?.label}</h1>
                <span className="text-xs text-lab-muted hidden sm:block">— {activeTab?.desc}</span>
              </div>
            </div>

            {/* Quick stats */}
            <div className="hidden sm:flex items-center gap-3 flex-shrink-0">
              {[
                { label: "Pending", value: pendingCount, color: pendingCount > 0 ? "text-amber-500" : "text-lab-muted" },
                { label: "Active", value: activeCount, color: "text-green-600 dark:text-green-400" },
                { label: "Members", value: members.length, color: "text-[#6366f1]" },
              ].map((s, i) => (
                <div key={i} className="text-center px-3 py-1.5 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-[10px] text-lab-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tab bar - now wraps instead of scrolling */}
          <div className="flex gap-1 flex-wrap -mx-1 px-1">
            {TAB_CONFIG.map(t => {
              const Icon = t.icon
              const active = tab === t.key
              return (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                    active
                      ? 'bg-[#6366f1] text-white'
                      : 'text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text hover:bg-lab-border dark:hover:bg-lab-dark-border'
                  }`}>
                  <Icon size={13} className="flex-shrink-0" />
                  {t.label}
                  {t.key === "invites" && pendingCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400'
                    }`}>
                      {pendingCount}
                    </span>
                  )}
                  {t.key === "notifications" && pendingNotifsCount > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                      active ? 'bg-white/20 text-white' : 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400'
                    }`}>
                      {pendingNotifsCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}>
            {tab === "invites"    && <InvitesTab    invites={invites}   fetchAll={fetchAll} />}
            {tab === "projects"   && <ProjectsTab   projects={projects} members={members}   fetchAll={fetchAll} />}
            {tab === "team"       && <TeamTab        members={members}   fetchAll={fetchAll} />}
            {tab === "fields"     && <FieldsTab />}
            {tab === "agreements" && <AgreementsTab />}
            {tab === "analytics"  && <AnalyticsTab  projects={projects} invites={invites} members={members} clients={clients} reviews={reviews} />}
            {tab === "clients"    && <ClientsTab    clients={clients}   projects={projects} reviews={reviews} fetchAll={fetchAll} />}
            {tab === "reviews"    && <ReviewsTab />}
            {tab === "events"     && <EventsTab />}
            {tab === "guard"      && <GuardTab />}
            {tab === "payments"   && <PaymentsTab />}
            {tab === "premade"    && <PremadeTab />}
            {tab === "orders"     && <OrdersTab />}
            {tab === "notifications" && (
              <PendingNotifsPanel
                currentUserName="XANIN LAB"
                isAdmin={true}
              />
            )}
            {tab === "settings"   && <SettingsTab    members={members}   fetchAll={fetchAll} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}