import { useState, useEffect } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { auth, db } from "../firebase"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { doc, getDoc, collection, getDocs, query, where, onSnapshot } from "firebase/firestore"
import { useTheme } from "../context/ThemeContext"
import {
  LayoutDashboard, FolderOpen, Users, Image,
  FlaskConical, Shield, User, LogOut,
  Sun, Moon, Menu, X, ChevronRight,
  Briefcase, Bell, FileText
} from "lucide-react"
import xenaImg from "../assets/xena.png"
import NotificationsPanel from "./client/NotificationsPanel"
import PendingNotifsPanel from "./studio/PendingNotifsPanel"
import { CreditCard } from "lucide-react"


const ADMIN_EMAIL = "xaninstudio@gmail.com"

export default function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [user, setUser] = useState(null)
  const [userType, setUserType] = useState(null) // 'admin' | 'member' | 'client'
  const [profile, setProfile] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { setUser(null); setUserType(null); return }
      setUser(u)

      if (u.email === ADMIN_EMAIL) {
        setUserType('admin')
        setProfile({ name: 'Master Kaizo', email: u.email })
        onSnapshot(collection(db, 'pendingNotifs'), (snap) => setUnreadCount(snap.size))
        return
      }

      // Check if member
      const memberSnap = await getDocs(
        query(collection(db, 'team'), where('email', '==', u.email))
      )
      if (!memberSnap.empty) {
        const memberData = memberSnap.docs[0].data()
        setUserType('member')
        setProfile({ name: memberData.name, pfp: memberData.pfp, email: u.email })
        onSnapshot(collection(db, 'pendingNotifs'), (snap) => setUnreadCount(snap.size))
        return
      }

      // Default: client
      const clientSnap = await getDoc(doc(db, 'clients', u.email))
      if (clientSnap.exists()) {
        const d = clientSnap.data()
        setUserType('client')
        setProfile({ name: d.clientName || d.name || u.email, pfp: d.pfp, email: u.email })
        // Listen for unread notifications
        onSnapshot(
          query(collection(db, 'clients', u.email, 'notifications'), where('read', '==', false)),
          (snap) => setUnreadCount(snap.size)
        )
      } else {
        setUserType('client')
        setProfile({ name: u.email, email: u.email })
      }
    })
    return () => unsub()
  }, [])

  const handleSignOut = async () => {
    await signOut(auth)
    navigate('/login')
  }

  // Nav items per user type
  const getNavItems = () => {
    if (userType === 'admin') return [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { label: 'Projects', icon: FolderOpen, path: '/projects' },
      { label: 'Team', icon: Users, path: '/team' },
      { label: 'Showcase', icon: Image, path: '/showcase' },
      { label: 'Partnership', icon: Shield, path: '/guard-plan' },
      { label: 'Studio', icon: FlaskConical, path: '/studio' },
    ]
    if (userType === 'member') return [
      { label: 'My Projects', icon: Briefcase, path: '/member/projects' },
      { label: 'Team', icon: Users, path: '/team' },
      { label: 'Showcase', icon: Image, path: '/showcase' },
    ]
    // client
    return [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { label: 'Projects', icon: FolderOpen, path: '/projects' },
      { label: 'Documents', icon: FileText, path: '/documents' },
      { label: 'Showcase', icon: Image, path: '/showcase' },
      { label: 'Partnership', icon: Shield, path: '/guard-plan' },
      { label: 'Payments', icon: CreditCard, path: '/payments' },

    ]
  }

  const navItems = getNavItems()
  const isActive = (path) => location.pathname === path

  const SidebarContent = () => (
    <div className="flex flex-col h-full">

      {/* Logo */}
      <div className="px-5 py-5 border-b border-lab-border dark:border-lab-dark-border">
        <div className="flex items-center gap-3">
          <img src={xenaImg} alt="XENA"
            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
            style={{ border: '2px solid rgba(99,102,241,0.3)' }} />
          <div>
            <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text tracking-wide">XANIN LAB</p>
            <p className="text-[10px] text-lab-muted">Client Portal</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                active
                  ? 'bg-[#6366f1] text-white shadow-sm'
                  : 'text-lab-muted dark:text-gray-400 hover:bg-lab-border dark:hover:bg-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text'
              }`}
            >
              <Icon size={17} className="flex-shrink-0" />
              <span>{item.label}</span>
              {active && <ChevronRight size={13} className="ml-auto opacity-60" />}
            </Link>
          )
        })}
      </nav>

      {/* Bottom section */}
      <div className="px-3 py-4 border-t border-lab-border dark:border-lab-dark-border space-y-1">

        {/* Notifications bell — all users */}
        {user && (
          <button
            onClick={() => setShowNotifs(true)}
            className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-lab-muted dark:text-gray-400 hover:bg-lab-border dark:hover:bg-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition-all duration-200"
          >
            <div className="relative flex-shrink-0">
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="ml-auto text-[10px] font-semibold text-red-500">
                {unreadCount} new
              </span>
            )}
          </button>
        )}

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-lab-muted dark:text-gray-400 hover:bg-lab-border dark:hover:bg-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition-all duration-200"
        >
          {theme === 'dark'
            ? <Sun size={17} className="flex-shrink-0" />
            : <Moon size={17} className="flex-shrink-0" />
          }
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {/* Profile */}
        {user && (
          <Link
            to={userType === 'member' ? '/member/edit' : '/profile'}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              isActive('/profile') || isActive('/member/edit')
                ? 'bg-[#6366f1] text-white'
                : 'text-lab-muted dark:text-gray-400 hover:bg-lab-border dark:hover:bg-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text'
            }`}
          >
            <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white"
              style={{ background: profile?.pfp ? 'transparent' : 'rgba(99,102,241,0.5)' }}>
              {profile?.pfp
                ? <img src={profile.pfp} alt="" className="w-full h-full object-cover" />
                : profile?.name?.[0]?.toUpperCase()
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-xs font-semibold leading-tight">{profile?.name || 'Profile'}</p>
              <p className="truncate text-[10px] opacity-50 leading-tight">{profile?.email}</p>
            </div>
          </Link>
        )}

        {/* Sign out */}
        {user && (
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-lab-muted dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 transition-all duration-200"
          >
            <LogOut size={17} className="flex-shrink-0" />
            <span>Sign Out</span>
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full w-[220px] flex-col z-40 transition-colors duration-300"
        style={{
          background: theme === 'dark' ? '#16161f' : '#ffffff',
          borderRight: theme === 'dark' ? '1px solid #2a2a3a' : '1px solid #e8e8f0',
        }}>
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3 transition-colors duration-300"
        style={{
          background: theme === 'dark' ? '#16161f' : '#ffffff',
          borderBottom: theme === 'dark' ? '1px solid #2a2a3a' : '1px solid #e8e8f0',
        }}>
        <div className="flex items-center gap-2">
          <img src={xenaImg} alt="XENA" className="w-7 h-7 rounded-full object-cover"
            style={{ border: '2px solid rgba(99,102,241,0.3)' }} />
          <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">XANIN LAB</p>
        </div>
        <button onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[260px] h-full flex flex-col transition-colors duration-300"
            style={{
              background: theme === 'dark' ? '#16161f' : '#ffffff',
              borderRight: theme === 'dark' ? '1px solid #2a2a3a' : '1px solid #e8e8f0',
            }}>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Notifications slide-in panel */}
      {showNotifs && user && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowNotifs(false)} />
          <div className="relative w-full max-w-sm h-full flex flex-col transition-colors duration-300"
            style={{
              background: theme === 'dark' ? '#16161f' : '#ffffff',
              borderLeft: theme === 'dark' ? '1px solid #2a2a3a' : '1px solid #e8e8f0',
            }}>
            {userType === 'client' && (
              <NotificationsPanel clientId={user?.email} onClose={() => setShowNotifs(false)} />
            )}
            {userType === 'member' && (
              <PendingNotifsPanel currentUserName={profile?.name} isAdmin={false} onClose={() => setShowNotifs(false)} />
            )}
            {userType === 'admin' && (
              <PendingNotifsPanel currentUserName="XANIN Studio" isAdmin={true} onClose={() => setShowNotifs(false)} />
            )}
          </div>
        </div>
      )}
    </>
  )
}