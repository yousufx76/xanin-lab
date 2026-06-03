import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom"
import { useEffect } from "react"
import { useNavigate } from "react-router-dom"

// Pages
import XenaFlow from "./components/XenaFlow"
import Login from "./pages/Login"
import ClientDashboard from "./pages/ClientDashboard"
import AllProjects from "./pages/AllProjects"
import TeamMembers from "./pages/TeamMembers"
import Studio from "./pages/Studio"
import Invite from "./pages/Invite"
import MemberProfile from "./pages/MemberProfile"
import MemberLogin from "./pages/MemberLogin"
import MemberEdit from "./pages/MemberEdit"
import MemberProjects from "./pages/MemberProjects"
import Showcase from "./pages/Showcase"
import ProjectPresentation from "./pages/ProjectPresentation"
import ClientProfile from "./pages/ClientProfile"
import ServiceCatalog from "./pages/ServiceCatalog"
import CatalogCategory from "./pages/CatalogCategory"
import ReviewPage from "./pages/ReviewPage"
import GuardPlanPage from "./pages/GuardPlanPage"
import Documents from "./pages/Documents"
import Payments from "./pages/Payments"
import NotFound from "./pages/NotFound"
import OpenReviewPage from "./pages/OpenReviewPage"

// New Sidebar
import Sidebar from "./components/Sidebar"

// These routes show NO sidebar (public/auth pages)
const NO_SIDEBAR_ROUTES = [
  '/',
  '/login',
  '/member-login',
]

const NO_SIDEBAR_PREFIXES = [
  '/invite/',
  '/review/',
]

// Valid routes that should show sidebar (for 404 detection)
const VALID_SIDEBAR_ROUTES = [
  '/dashboard',
  '/projects',
  '/team',
  '/studio',
  '/member/edit',
  '/member/projects',
  '/showcase',
  '/profile',
  '/guard-plan',
  '/documents',
  '/payments',
]

function ShiftA() {
  const navigate = useNavigate()
  useEffect(() => {
    function handleKey(e) {
      if (e.shiftKey && e.key === "A") navigate("/studio")
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [navigate])
  return null
}

function Layout() {
  const location = useLocation()
  const path = location.pathname

  // Check if it's a valid route that should show sidebar
  const isValidRoute = 
    VALID_SIDEBAR_ROUTES.includes(path) ||
    path.startsWith('/project/') ||
    path.startsWith('/team/') ||
    path.startsWith('/catalog') ||
    path.startsWith('/review/')

  const hideSidebar =
    NO_SIDEBAR_ROUTES.includes(path) ||
    NO_SIDEBAR_PREFIXES.some(prefix => path.startsWith(prefix)) ||
    !isValidRoute

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg text-lab-text dark:text-lab-dark-text transition-colors duration-300 overflow-x-hidden">
      {!hideSidebar && <Sidebar />}

      {/* Main content */}
      <div className={`flex-1 min-h-screen transition-all duration-300 ${!hideSidebar ? 'md:ml-[220px]' : ''}`}>
        {/* Mobile header spacer */}
        {!hideSidebar && <div className="md:hidden h-[56px]" />}
        
        <Routes>
          <Route path="/" element={<XenaFlow />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ClientDashboard />} />
          <Route path="/projects" element={<AllProjects />} />
          <Route path="/team" element={<TeamMembers />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/invite/:inviteId" element={<Invite />} />
          <Route path="/team/:memberId" element={<MemberProfile />} />
          <Route path="/member-login" element={<MemberLogin />} />
          <Route path="/member/edit" element={<MemberEdit />} />
          <Route path="/member/projects" element={<MemberProjects />} />
          <Route path="/showcase" element={<Showcase />} />
          <Route path="/project/:id" element={<ProjectPresentation />} />
          <Route path="/profile" element={<ClientProfile />} />
          <Route path="/catalog" element={<ServiceCatalog />} />
          <Route path="/catalog/:tier" element={<CatalogCategory />} />
          <Route path="/review/:projectId/:token" element={<ReviewPage />} />
          <Route path="/review/open/:token" element={<OpenReviewPage />} />  
          <Route path="/guard-plan" element={<GuardPlanPage />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ShiftA />
      <Layout />
    </BrowserRouter>
  )
}

export default App