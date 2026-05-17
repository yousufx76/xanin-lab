import { useEffect, useState } from "react"
import { db } from "../firebase"
import { doc, getDoc, collection, getDocs } from "firebase/firestore"
import { useParams, useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from "recharts"
import xenaHappy from "../assets/welcome.png"
import xenaParty from "../assets/party.png"
import xenaFocused from "../assets/focused.png"
import xenaCelebrate from "../assets/celebrate.png"
import XenaGuide from "../components/XenaGuide"

export default function MemberProfile() {
  const { memberId } = useParams()
  const navigate = useNavigate()
  const [member, setMember] = useState(null)
  const [projects, setProjects] = useState([])
  const [allProjects, setAllProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showStats, setShowStats] = useState(false)
  const isXena = memberId === "xena"

  useEffect(() => {
    if (isXena) { setLoading(false); return }
    fetchMember()
  }, [memberId])

  async function fetchMember() {
    try {
      const snap = await getDoc(doc(db, "team", memberId))
      if (!snap.exists()) { setLoading(false); return }
      const data = { id: snap.id, ...snap.data() }
      setMember(data)
      const pSnap = await getDocs(collection(db, "projects"))
      const all = pSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(p => p.approved)
      setAllProjects(all)
      const assigned = all.filter((p) =>
        Array.isArray(p.assignedTo) && p.assignedTo.includes(data.name)
      )
      setProjects(assigned)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function calcScore(memberName, projectList) {
    const assigned = projectList.filter(p =>
      Array.isArray(p.assignedTo) && p.assignedTo.includes(memberName)
    )
    const completed = assigned.filter(p => p.status === "Completed").length
    const inProgress = assigned.filter(p => p.status === "In Progress").length
    const rate = assigned.length > 0 ? (completed / assigned.length) * 5 : 0
    return (completed * 10) + (inProgress * 3) + Math.round(rate)
  }

  const score = member ? calcScore(member.name, allProjects) : 0
  const completed = projects.filter(p => p.status === "Completed").length
  const inProgress = projects.filter(p => p.status === "In Progress").length
  const queued = projects.filter(p => p.status === "Queued").length

  const statsData = [
    { name: "Completed", value: completed },
    { name: "In Progress", value: inProgress },
    { name: "Queued", value: queued },
    { name: "Total", value: projects.length },
  ]

  const radarData = [
    { subject: "Output", value: Math.min(completed * 20, 100) },
    { subject: "Activity", value: Math.min(projects.length * 15, 100) },
    { subject: "Progress", value: Math.min(inProgress * 25, 100) },
    { subject: "Score", value: Math.min(score * 2, 100) },
    { subject: "Rate", value: projects.length > 0 ? Math.round((completed / projects.length) * 100) : 0 },
  ]

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: "#0a0a14",
      border: "1px solid rgba(99,102,241,0.3)",
      borderRadius: "12px",
      color: "#fff",
      fontFamily: "Share Tech Mono"
    },
    cursor: { fill: "rgba(99,102,241,0.05)" }
  }

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <p className="font-mono-lab text-[#6366f1] text-sm tracking-widest">// LOADING...</p>
    </div>
  )

  // XENA special profile
  if (isXena) return (
    <div className="min-h-screen grid-bg relative pt-16">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Cover */}
      <div className="h-36 w-full relative"
        style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.4), rgba(99,102,241,0.1))" }}>
        <div className="absolute inset-0 grid-bg opacity-30" />
        <button onClick={() => navigate("/team")}
          className="absolute top-4 left-4 font-mono-lab text-gray-400 hover:text-white text-xs tracking-widest transition z-10">
          ← BACK
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pb-20">
        {/* PFP */}
        <div className="relative z-10 -mt-10 mb-3 px-1">
          <img src={xenaHappy} alt="XENA"
            className="w-20 h-20 rounded-full float"
            style={{ border: "4px solid #0a0a14", boxShadow: "0 0 30px rgba(99,102,241,0.4)" }} />
        </div>

        {/* Name — fully below cover */}
        <div className="mb-8 px-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h1 className="font-lab text-3xl font-bold text-white tracking-wide">XENA</h1>
            <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1]"
              style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
              AI UNIT
            </span>
          </div>
          <p className="text-gray-500 text-sm">Lab Guide & Client Onboarding</p>
        </div>

        <div className="rounded-2xl p-6 mb-4 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// ABOUT</p>
          <p className="text-gray-300 leading-relaxed">
            Hi~ I'm XENA! 🐾 I'm the AI guide of XANIN LAB. My job is to help clients navigate the agreement flow, understand their projects, and feel at home inside the lab. I'm always active and always happy to help!
          </p>
        </div>

        <div className="rounded-2xl p-6 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// STATUS</p>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-400 pulse-dot" />
            <p className="font-lab text-white tracking-wide">Always Active · Never offline</p>
          </div>
        </div>
      </div>

      <XenaGuide mood="celebrate"
        message="That's me~ 🐾 Welcome to my profile!"
        detail="Hi! I'm XENA, the AI guide of XANIN LAB. I help clients through the agreement flow and make sure everything runs smoothly!" />
    </div>
  )

  if (!member) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <p className="font-mono-lab text-gray-500 tracking-widest">// MEMBER NOT FOUND</p>
    </div>
  )

  return (
    <div className="min-h-screen grid-bg relative pt-16">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Cover */}
      <div className="h-36 sm:h-44 w-full relative"
        style={{
          background: member.cover
            ? `url(${member.cover}) center/cover no-repeat`
            : "linear-gradient(135deg, rgba(99,102,241,0.3), rgba(99,102,241,0.05))"
        }}>
        <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.5)" }} />
        <button onClick={() => navigate("/team")}
          className="absolute top-4 left-4 font-mono-lab text-gray-300 hover:text-white text-xs tracking-widest transition z-10">
          ← BACK
        </button>
        {/* Score badge */}
        <div className="absolute top-4 right-4 z-10 text-center px-4 py-2 rounded-xl"
          style={{ background: "rgba(99,102,241,0.3)", border: "1px solid rgba(99,102,241,0.5)", backdropFilter: "blur(10px)" }}>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">SCORE</p>
          <p className="font-lab text-white text-2xl font-bold">{score}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pb-20">
        {/* PFP — overlaps cover bottom edge */}
        <div className="relative z-10 -mt-10 mb-3 px-1">
          <div className="w-20 h-20 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center font-lab text-white text-3xl font-bold"
            style={{
              background: member.pfp ? "transparent" : "rgba(99,102,241,0.3)",
              border: "4px solid #0a0a14",
              boxShadow: "0 0 20px rgba(99,102,241,0.3)"
            }}>
            {member.pfp
              ? <img src={member.pfp} alt={member.name} className="w-full h-full object-cover" />
              : member.name?.[0]
            }
          </div>
        </div>

        {/* Name + role — fully below cover, no overlap */}
        <div className="mb-6 px-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h1 className="font-lab text-2xl sm:text-3xl font-bold text-white tracking-wide">{member.name}</h1>
            <div className={`w-3 h-3 rounded-full ${member.active ? "bg-green-400 pulse-dot" : "bg-gray-600"}`} />
          </div>
          <p className="text-gray-500 text-sm">{member.role}</p>
          <span className="font-mono-lab text-xs px-2 py-0.5 rounded-lg text-[#6366f1] mt-1 inline-block"
            style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)" }}>
            {member.field}
          </span>
        </div>

        {/* Quick stats row */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          {[
            { label: "COMPLETED", value: completed, color: "text-green-400" },
            { label: "IN PROGRESS", value: inProgress, color: "text-[#6366f1]" },
            { label: "TOTAL", value: projects.length, color: "text-white" },
          ].map((s, i) => (
            <div key={i} className="rounded-2xl p-4 text-center glow-border"
              style={{ background: "rgba(10,10,20,0.8)" }}>
              <p className={`font-lab text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Stats button */}
        <button
          onClick={() => setShowStats(true)}
          className="w-full font-lab tracking-widest text-sm font-semibold py-3 rounded-xl transition text-white mb-4"
          style={{
            background: "rgba(99,102,241,0.15)",
            border: "1px solid rgba(99,102,241,0.3)",
            boxShadow: "0 0 20px rgba(99,102,241,0.1)"
          }}>
          ⟡ VIEW PERFORMANCE STATS
        </button>

        {/* Bio */}
        {member.bio && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-6 mb-4 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// ABOUT</p>
            <p className="text-gray-300 leading-relaxed">{member.bio}</p>
          </motion.div>
        )}

        {/* Status */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl p-6 mb-4 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// STATUS</p>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${member.active ? "bg-green-400 pulse-dot" : "bg-gray-600"}`} />
            <p className="font-lab text-white tracking-wide">{member.active ? "Currently Active" : "Away"}</p>
          </div>
        </motion.div>

        {/* Active Projects */}
        {projects.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl p-6 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROJECTS</p>
            <div className="flex flex-col gap-3">
              {projects.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.1)" }}>
                  <span className="font-mono-lab text-[#6366f1] text-sm">#{p.tag}</span>
                  <div className="flex-1">
                    <p className="font-lab text-white text-sm tracking-wide">{p.title}</p>
                    <p className="text-gray-500 text-xs">{p.type}</p>
                  </div>
                  <span className={`font-mono-lab text-xs px-2 py-1 rounded-lg ${
                    p.status === "Completed" ? "text-green-400" :
                    p.status === "In Progress" ? "text-[#6366f1]" : "text-gray-500"
                  }`} style={{
                    background: p.status === "Completed" ? "rgba(74,222,128,0.08)" :
                      p.status === "In Progress" ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${p.status === "Completed" ? "rgba(74,222,128,0.2)" :
                      p.status === "In Progress" ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.08)"}`
                  }}>
                    {p.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Stats Popup */}
      <AnimatePresence>
        {showStats && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(10px)" }}
            onClick={() => setShowStats(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-lg rounded-3xl p-6"
              style={{
                background: "rgba(10,10,20,0.98)",
                border: "1px solid rgba(99,102,241,0.3)",
                boxShadow: "0 0 60px rgba(99,102,241,0.2)"
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <img src={xenaParty} alt="XENA" className="w-10 h-10 rounded-full"
                    style={{ border: "1px solid rgba(99,102,241,0.4)" }} />
                  <div>
                    <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// PERFORMANCE</p>
                    <p className="font-lab text-white font-bold tracking-wide">{member.name}</p>
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-mono-lab text-gray-500 text-xs tracking-widest">TOTAL SCORE</p>
                  <p className="font-lab text-3xl font-bold text-white glow-text">{score}</p>
                </div>
              </div>

              <div className="mb-6">
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// PROJECT BREAKDOWN</p>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={statsData} barSize={36}>
                    <XAxis dataKey="name" stroke="#1f2937"
                      tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
                    <YAxis stroke="#1f2937"
                      tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }}
                      allowDecimals={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {statsData.map((entry, index) => (
                        <rect key={index} fill={
                          index === 0 ? "#4ade80" :
                          index === 1 ? "#6366f1" :
                          index === 2 ? "#818cf8" : "#4b5563"
                        } />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mb-6">
                <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-4">// SKILL RADAR</p>
                <ResponsiveContainer width="100%" height={200}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(99,102,241,0.2)" />
                    <PolarAngleAxis dataKey="subject"
                      tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
                    <Radar dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2}
                      dot={{ fill: "#6366f1", r: 3 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { label: "COMPLETED ×10", value: completed * 10, color: "text-green-400" },
                  { label: "ACTIVE ×3", value: inProgress * 3, color: "text-[#6366f1]" },
                  { label: "RATE BONUS", value: score - (completed * 10) - (inProgress * 3), color: "text-indigo-300" },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl p-3 text-center"
                    style={{ background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.1)" }}>
                    <p className={`font-lab text-xl font-bold ${s.color}`}>+{s.value}</p>
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              <button onClick={() => setShowStats(false)}
                className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-gray-400 hover:text-white"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                CLOSE
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <XenaGuide
        mood="curious"
        message={`This is ${member.name}'s profile~ 🐾`}
        detail={`${member.name} is a ${member.field} at XANIN LAB. Score: ${score} points. ${member.bio || ""}`}
      />
    </div>
  )
}