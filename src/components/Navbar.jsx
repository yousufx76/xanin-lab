import { useEffect, useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { auth, db } from "../firebase"
import { signOut, onAuthStateChanged } from "firebase/auth"
import { collection, getDocs, query, where } from "firebase/firestore"
import { motion } from "framer-motion"
import xena from "../assets/xena.png"

const ADMIN_EMAIL = "xaninstudio@gmail.com"

const CLIENT_LINKS = [
  { label: "Dashboard", path: "/dashboard"       },
  { label: "Projects",  path: "/projects"        },
  { label: "Showcase",  path: "/showcase"        },
  { label: "Team",      path: "/team"            },
  { label: "Profile",   path: "/profile"         },
]

const MEMBER_LINKS = [
  { label: "Projects",  path: "/member/projects" },
  { label: "Profile",   path: "/member/edit"     },
  { label: "Showcase",  path: "/showcase"        },
  { label: "Team",      path: "/team"            },
]

const ADMIN_LINKS = [
  { label: "Dashboard", path: "/dashboard"       },
  { label: "Projects",  path: "/projects"        },
  { label: "Showcase",  path: "/showcase"        },
  { label: "Team",      path: "/team"            },
  { label: "Studio",    path: "/studio"          },
]

export default function Navbar() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const [user, setUser]       = useState(null)
  const [isMember, setIsMember] = useState(false)
  const [isAdmin, setIsAdmin]   = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      setIsAdmin(false)
      setIsMember(false)
      if (!u) return
      if (u.email === ADMIN_EMAIL) { setIsAdmin(true); return }
      const snap = await getDocs(query(collection(db, "team"), where("email", "==", u.email)))
      if (!snap.empty) setIsMember(true)
    })
    return () => unsub()
  }, [])

  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  const hideOn = ["/", "/login", "/member-login"]
  if (hideOn.includes(location.pathname) || location.pathname.startsWith("/invite") || location.pathname.startsWith("/review")) return null

  async function handleLogout() {
    await signOut(auth)
    navigate("/login")
  }

  const links    = isAdmin ? ADMIN_LINKS : isMember ? MEMBER_LINKS : CLIENT_LINKS
  const isActive = (path) => location.pathname === path

  return (
    <>
      <nav
        className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 h-14 flex items-center justify-between"
        style={{
          background: "rgba(10,10,20,0.9)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(99,102,241,0.1)",
        }}
      >
        {/* Logo */}
        <button
          onClick={() => navigate(isMember ? "/member/edit" : "/dashboard")}
          className="flex items-center gap-2.5 group"
        >
          <div className="relative">
            <img src={xena} alt="XENA" className="w-7 h-7 rounded-full"
              style={{ border: "1.5px solid rgba(99,102,241,0.4)" }} />
            <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full pulse-dot bg-[#6366f1]" />
          </div>
          <span className="font-lab text-white text-sm font-bold tracking-widest group-hover:text-[#6366f1] transition-colors">
            XANIN LAB
          </span>
        </button>

        {/* Desktop links */}
        <div className="hidden sm:flex items-center gap-1">
          {links.map(link => (
            <button
              key={link.path}
              onClick={() => navigate(link.path)}
              className="relative px-4 py-1.5 rounded-lg text-xs font-lab tracking-wide transition-colors"
              style={{ color: isActive(link.path) ? "#fff" : "#6b7280" }}
            >
              {isActive(link.path) && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-lg"
                  style={{
                    background: "rgba(99,102,241,0.15)",
                    border: "1px solid rgba(99,102,241,0.3)",
                  }}
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <span className="relative z-10">{link.label}</span>
            </button>
          ))}
        </div>

        {/* Desktop right */}
        <div className="hidden sm:flex items-center gap-3">
          <p className="font-mono-lab text-gray-700 text-xs truncate max-w-[140px]">
            {user?.email}
          </p>
          <button
            onClick={handleLogout}
            className="font-mono-lab text-gray-700 hover:text-red-400 text-xs tracking-widest transition-colors"
          >
            EXIT
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen(p => !p)}
          className="sm:hidden flex flex-col gap-1.5 w-8 h-8 items-center justify-center rounded-lg transition"
          style={{ background: menuOpen ? "rgba(99,102,241,0.1)" : "transparent" }}
        >
          <motion.span
            animate={menuOpen ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }}
            transition={{ duration: 0.2 }}
            className="block w-4 h-px bg-gray-400 origin-center"
          />
          <motion.span
            animate={menuOpen ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: 0.15 }}
            className="block w-4 h-px bg-gray-400"
          />
          <motion.span
            animate={menuOpen ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }}
            transition={{ duration: 0.2 }}
            className="block w-4 h-px bg-gray-400 origin-center"
          />
        </button>
      </nav>

      {/* Mobile dropdown */}
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="fixed top-14 left-0 right-0 z-40 sm:hidden px-4 pb-4 pt-2"
          style={{
            background: "rgba(10,10,20,0.97)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(99,102,241,0.1)",
          }}
        >
          <div className="flex flex-col gap-1 mb-3">
            {links.map(link => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-lab tracking-wide transition-colors"
                style={{
                  background: isActive(link.path) ? "rgba(99,102,241,0.12)" : "transparent",
                  color: isActive(link.path) ? "#fff" : "#6b7280",
                  border: `1px solid ${isActive(link.path) ? "rgba(99,102,241,0.25)" : "transparent"}`,
                }}
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="h-px mb-3" style={{ background: "rgba(99,102,241,0.08)" }} />

          <div className="flex items-center justify-between px-1">
            <p className="font-mono-lab text-gray-700 text-xs truncate flex-1 mr-3">
              {user?.email}
            </p>
            <button
              onClick={handleLogout}
              className="font-mono-lab text-gray-600 hover:text-red-400 text-xs tracking-widest transition-colors flex-shrink-0"
            >
              EXIT
            </button>
          </div>
        </motion.div>
      )}

      {/* Backdrop */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 sm:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Top spacer */}
      <div className="h-14" />
    </>
  )
}