import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from "recharts"
import { useState } from "react"

// ─── Colors ──────────────────────────────────────────────────────────────────
const C = {
  indigo:  "#6366f1",
  purple:  "#a78bfa",
  green:   "#4ade80",
  yellow:  "#eab308",
  gold:    "#f59e0b",
  blue:    "#38bdf8",
  orange:  "#fb923c",
  red:     "#f87171",
}

const tooltipStyle = {
  contentStyle: {
    backgroundColor: "#0a0a14",
    border: "1px solid rgba(99,102,241,0.3)",
    borderRadius: "12px",
    color: "#fff",
    fontFamily: "Share Tech Mono",
    fontSize: "11px",
  },
  cursor: { fill: "rgba(99,102,241,0.05)" },
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, color, sub }) {
  return (
    <div className="rounded-2xl p-5 text-center"
      style={{ background: "rgba(10,10,20,0.8)", border: `1px solid ${color}20` }}>
      <p className="font-lab text-3xl font-bold" style={{ color }}>{value}</p>
      <p className="font-mono-lab text-gray-600 text-xs tracking-widest mt-1">{label}</p>
      {sub && <p className="font-mono-lab text-xs mt-1" style={{ color }}>{sub}</p>}
    </div>
  )
}

// ─── Section Card ─────────────────────────────────────────────────────────────
function Section({ title, color = C.indigo, children }) {
  return (
    <div className="rounded-2xl p-6"
      style={{ background: "rgba(10,10,20,0.8)", border: `1px solid ${color}18` }}>
      <p className="font-mono-lab text-xs tracking-widest mb-6" style={{ color }}>
        {title}
      </p>
      {children}
    </div>
  )
}

// ─── Get last N months labels + data ─────────────────────────────────────────
function getMonthlyData(items, months, dateField = "createdAt") {
  const now = new Date()
  const result = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
    const count = items.filter(item => {
      if (!item[dateField]) return false
      const itemDate = new Date(item[dateField])
      return itemDate.getMonth() === d.getMonth() && itemDate.getFullYear() === d.getFullYear()
    }).length
    result.push({ name: label, value: count })
  }
  return result
}

function getMonthlyRevenue(projects, months) {
  const now = new Date()
  const result = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
    const total = projects
      .filter(p => {
        if (!p.deliveredAt) return false
        const itemDate = new Date(p.deliveredAt)
        return itemDate.getMonth() === d.getMonth() && itemDate.getFullYear() === d.getFullYear()
      })
      .reduce((sum, p) => {
        const num = parseFloat((p.price || "0").toString().replace(/[^0-9.]/g, ""))
        return sum + (isNaN(num) ? 0 : num)
      }, 0)
    result.push({ name: label, value: total })
  }
  return result
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AnalyticsTab({ projects = [], invites = [], members = [], clients = [], reviews = [] }) {
  const [showFullMonths, setShowFullMonths] = useState(false)
  const [showFullRevenue, setShowFullRevenue] = useState(false)
  const months = showFullMonths ? 12 : 6
  const revenueMonths = showFullRevenue ? 12 : 6

  // ── Derived stats ──
  const delivered     = projects.filter(p => p.delivered)
  const completed     = projects.filter(p => p.status === "Completed")
  const inProgress    = projects.filter(p => p.status === "In Progress")
  const approved      = projects.filter(p => p.approved)

  const totalRevenue  = delivered.reduce((sum, p) => {
    const num = parseFloat((p.price || "0").toString().replace(/[^0-9.]/g, ""))
    return sum + (isNaN(num) ? 0 : num)
  }, 0)

  const currency = delivered[0]?.price?.replace(/[0-9.,\s]/g, "").trim() || "BDT"

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length).toFixed(1)
    : "—"

  const satisfactionRate = reviews.length > 0
    ? Math.round((reviews.filter(r => r.rating >= 4).length / reviews.length) * 100)
    : 0

  const deliveryRate = completed.length > 0
    ? Math.round((delivered.length / completed.length) * 100)
    : 0

  // ── Chart data ──
  const statusData = [
    { name: "Queued",      value: projects.filter(p => p.status === "Queued").length },
    { name: "In Progress", value: inProgress.length },
    { name: "Completed",   value: completed.length },
    { name: "Delivered",   value: delivered.length },
  ]

  const inviteData = [
    { name: "Pending",   value: invites.filter(i => i.status === "pending").length },
    { name: "Confirmed", value: invites.filter(i => i.status === "confirmed").length },
    { name: "Declined",  value: invites.filter(i => i.status === "declined").length },
  ]

  const typeMap = {}
  projects.forEach(p => {
    const t = p.type || "Other"
    typeMap[t] = (typeMap[t] || 0) + 1
  })
  const typeData = Object.entries(typeMap).map(([name, value]) => ({ name, value }))

  const progressData = approved
    .filter(p => !p.delivered)
    .map(p => ({
      name: p.title?.length > 12 ? p.title.slice(0, 12) + "..." : p.title,
      progress: p.progress || 0,
    }))

  const starBreakdown = [1, 2, 3, 4, 5].map(star => ({
    name: `${star}★`,
    value: reviews.filter(r => r.rating === star).length,
  }))

  const starColors = [C.red, C.orange, C.yellow, C.blue, C.green]

  const topMembers = [...members]
    .filter(m => m.id !== "kaizo")
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 5)
    .map(m => ({
      name: m.name?.length > 10 ? m.name.slice(0, 10) + "..." : m.name,
      score: m.score || 0,
    }))

  const monthlyProjects = getMonthlyData(projects, months)
  const monthlyRevenue  = getMonthlyRevenue(projects, revenueMonths)

  const noData = (arr) => arr.every(d => d.value === 0)

  return (
    <div className="flex flex-col gap-6">

      {/* ── Stat cards row 1 ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="TOTAL PROJECTS" value={projects.length}   color={C.indigo} />
        <StatCard label="IN PROGRESS"    value={inProgress.length} color={C.purple} />
        <StatCard label="COMPLETED"      value={completed.length}  color={C.green}  />
        <StatCard label="DELIVERED"      value={delivered.length}  color={C.gold}   />
      </div>

      {/* ── Stat cards row 2 ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="TOTAL REVENUE"
          value={totalRevenue > 0 ? `${totalRevenue.toLocaleString()}` : "0"}
          color={C.yellow}
          sub={currency}
        />
        <StatCard label="TOTAL CLIENTS"   value={clients.length}      color={C.blue}   />
        <StatCard
          label="SATISFACTION"
          value={avgRating === "—" ? "—" : `${avgRating}★`}
          color={C.orange}
          sub={reviews.length > 0 ? `${satisfactionRate}% happy` : "no reviews yet"}
        />
        <StatCard
          label="DELIVERY RATE"
          value={`${deliveryRate}%`}
          color={C.green}
          sub={`${delivered.length} of ${completed.length} delivered`}
        />
      </div>

      {/* ── Monthly overview ── */}
      <Section title="// MONTHLY PROJECT OVERVIEW" color={C.indigo}>
        <div className="flex items-center justify-between mb-4">
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">
            {showFullMonths ? "LAST 12 MONTHS" : "LAST 6 MONTHS"}
          </p>
          <button
            onClick={() => setShowFullMonths(p => !p)}
            className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
            style={{
              background: "rgba(99,102,241,0.1)",
              border: "1px solid rgba(99,102,241,0.25)",
              color: C.indigo,
            }}>
            {showFullMonths ? "SHOW 6 MONTHS" : "SEE 12 MONTHS →"}
          </button>
        </div>
        {noData(monthlyProjects) ? (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO DATA YET</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyProjects} barSize={28}>
              <defs>
                <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke="#1f2937" tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
              <YAxis stroke="#1f2937" tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} allowDecimals={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="value" fill="url(#indigoGrad)" radius={[6, 6, 0, 0]} name="Projects" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Section>

      {/* ── Monthly revenue ── */}
      <Section title="// MONTHLY REVENUE" color={C.gold}>
        <div className="flex items-center justify-between mb-4">
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">
            {showFullRevenue ? "LAST 12 MONTHS" : "LAST 6 MONTHS"} · {currency}
          </p>
          <button
            onClick={() => setShowFullRevenue(p => !p)}
            className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
            style={{
              background: "rgba(245,158,11,0.1)",
              border: "1px solid rgba(245,158,11,0.25)",
              color: C.gold,
            }}>
            {showFullRevenue ? "SHOW 6 MONTHS" : "SEE 12 MONTHS →"}
          </button>
        </div>
        {noData(monthlyRevenue) ? (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO REVENUE YET</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyRevenue} barSize={28}>
              <defs>
                <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fcd34d" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke="#1f2937" tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} />
              <YAxis stroke="#1f2937" tick={{ fill: "#4b5563", fontSize: 10, fontFamily: "Share Tech Mono" }} allowDecimals={false} />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v} ${currency}`, "Revenue"]} />
              <Bar dataKey="value" fill="url(#goldGrad)" radius={[6, 6, 0, 0]} name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Section>

      {/* ── Project progress ── */}
      <Section title="// ACTIVE PROJECT PROGRESS" color={C.purple}>
        {progressData.length === 0 ? (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO ACTIVE PROJECTS</p>
        ) : (
          <div className="flex flex-col gap-4">
            {progressData.map((p, i) => (
              <div key={i}>
                <div className="flex justify-between mb-1.5">
                  <span className="font-lab text-white text-sm tracking-wide">{p.name}</span>
                  <span className="font-mono-lab text-xs" style={{ color: C.purple }}>{p.progress}%</span>
                </div>
                <div className="w-full rounded-full h-2" style={{ background: "rgba(167,139,250,0.1)" }}>
                  <div className="h-2 rounded-full transition-all duration-700"
                    style={{
                      width: `${p.progress}%`,
                      background: `linear-gradient(90deg, ${C.indigo}, ${C.purple})`,
                      boxShadow: `0 0 8px ${C.purple}60`,
                    }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* ── Two col: status + invite ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

        {/* Project status donut */}
        <Section title="// PROJECT STATUS" color={C.indigo}>
          {projects.length === 0 ? (
            <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO DATA</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={[C.indigo, C.purple, C.green, C.gold][i]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {statusData.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: [C.indigo, C.purple, C.green, C.gold][i] }} />
                    <span className="font-mono-lab text-gray-500 text-xs">{s.name} ({s.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Section>

        {/* Invite status donut */}
        <Section title="// INVITE STATUS" color={C.blue}>
          {invites.length === 0 ? (
            <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO DATA</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={inviteData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {inviteData.map((_, i) => (
                      <Cell key={i} fill={[C.yellow, C.green, C.red][i]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {inviteData.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: [C.yellow, C.green, C.red][i] }} />
                    <span className="font-mono-lab text-gray-500 text-xs">{s.name} ({s.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Section>
      </div>

      {/* ── Work type ── */}
      <Section title="// WORK TYPE BREAKDOWN" color={C.blue}>
        {typeData.length === 0 ? (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO DATA YET</p>
        ) : (
          <div className="flex flex-col gap-3">
            {typeData.sort((a, b) => b.value - a.value).map((t, i) => (
              <div key={t.name}>
                <div className="flex justify-between mb-1">
                  <span className="font-lab text-white text-sm tracking-wide">{t.name}</span>
                  <span className="font-mono-lab text-xs" style={{ color: C.blue }}>{t.value} project{t.value !== 1 ? "s" : ""}</span>
                </div>
                <div className="w-full rounded-full h-2" style={{ background: "rgba(56,189,248,0.08)" }}>
                  <div className="h-2 rounded-full"
                    style={{
                      width: `${Math.round((t.value / projects.length) * 100)}%`,
                      background: `linear-gradient(90deg, ${C.blue}, ${C.indigo})`,
                      boxShadow: `0 0 6px ${C.blue}40`,
                    }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* ── Star breakdown ── */}
      <Section title="// CLIENT SATISFACTION" color={C.yellow}>
        {reviews.length === 0 ? (
          <p className="font-mono-lab text-gray-600 text-xs text-center py-10 tracking-widest">// NO REVIEWS YET</p>
        ) : (
          <>
            {/* Average big display */}
            <div className="flex items-center justify-center gap-4 mb-6">
              <p className="font-lab text-6xl font-bold" style={{ color: C.yellow }}>{avgRating}</p>
              <div>
                <div className="flex gap-1 mb-1">
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className="text-xl"
                      style={{ color: s <= Math.round(parseFloat(avgRating)) ? C.yellow : "#1f2937" }}>★</span>
                  ))}
                </div>
                <p className="font-mono-lab text-gray-500 text-xs tracking-widest">{reviews.length} REVIEW{reviews.length !== 1 ? "S" : ""}</p>
                <p className="font-mono-lab text-xs mt-0.5" style={{ color: C.green }}>{satisfactionRate}% SATISFACTION</p>
              </div>
            </div>

            {/* Star bars */}
            <div className="flex flex-col gap-2">
              {[5,4,3,2,1].map((star, i) => {
                const count = reviews.filter(r => r.rating === star).length
                const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0
                const color = [C.green, C.blue, C.yellow, C.orange, C.red][i]
                return (
                  <div key={star} className="flex items-center gap-3">
                    <span className="font-mono-lab text-xs w-4 flex-shrink-0" style={{ color }}>{star}★</span>
                    <div className="flex-1 rounded-full h-2" style={{ background: `${color}15` }}>
                      <div className="h-2 rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: color, boxShadow: `0 0 6px ${color}50` }} />
                    </div>
                    <span className="font-mono-lab text-xs text-gray-600 w-6 flex-shrink-0">{count}</span>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </Section>

      {/* ── Member performance ── */}
      {topMembers.length > 0 && (
        <Section title="// MEMBER PERFORMANCE" color={C.purple}>
          <div className="flex flex-col gap-4">
            {topMembers.map((m, i) => {
              const maxScore = topMembers[0]?.score || 1
              const pct = Math.round((m.score / maxScore) * 100)
              const colors = [C.gold, C.purple, C.blue, C.green, C.orange]
              return (
                <div key={m.name}>
                  <div className="flex justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-lab text-xs" style={{ color: colors[i] }}>#{i + 1}</span>
                      <span className="font-lab text-white text-sm tracking-wide">{m.name}</span>
                    </div>
                    <span className="font-mono-lab text-xs" style={{ color: colors[i] }}>{m.score} PTS</span>
                  </div>
                  <div className="w-full rounded-full h-2" style={{ background: `${colors[i]}15` }}>
                    <div className="h-2 rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: colors[i],
                        boxShadow: `0 0 6px ${colors[i]}50`,
                      }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {/* ── Total invites stat ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="TOTAL INVITES"   value={invites.length}                                          color={C.indigo} />
        <StatCard label="CONFIRMED"       value={invites.filter(i => i.status === "confirmed").length}    color={C.green}  />
        <StatCard label="TOTAL REVIEWS"   value={reviews.length}                                          color={C.orange} />
      </div>

    </div>
  )
}