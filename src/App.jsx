import { BrowserRouter, Routes, Route } from "react-router-dom"
import XenaFlow from "./components/XenaFlow"
import Login from "./pages/Login"
import ClientDashboard from "./pages/ClientDashboard"
import AllProjects from "./pages/AllProjects"
import TeamMembers from "./pages/TeamMembers"
import Studio from "./pages/Studio"
import Invite from "./pages/Invite"
import Navbar from "./components/Navbar"
import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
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


function ShiftA() {
  const navigate = useNavigate()
  useEffect(() => {
    function handleKey(e) {
      if (e.shiftKey && e.key === "A") {
        navigate("/studio")
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [navigate])
  return null
}

function App() {
  return (
    <BrowserRouter>
      <ShiftA />
      <div className="min-h-screen bg-gray-950 text-white">
        <Navbar />
        <div className="pt-16">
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
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App