import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts"
import { useState } from "react"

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
    backgroundColor: "#ffffff",
    border: "1px solid #e8e8f0",
    borderRadius: "12px",
    color: "#0f0f1a",
    fontSize: "11px",
  },
  cursor: { fill: "rgba(99,102,241,0.04)" },
}

function StatCard({ label, value, color, sub }) {
  return (
    <div className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-center">
      <p className="text-2xl font-bold mb-1" style={{ color }}>{value}</p>
      <p className="text-xs text-lab-muted uppercase tracking-wider">{label}</p>
      {sub && <p className="text-xs mt-1 font-medium" style={{ color }}>{sub}</p>}
    </div>
  )
}

function Section({ title, color = C.indigo, children }) {
  return (
    <div className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-5">{title}</p>
      {children}
    </div>
  )
}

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

export default function AnalyticsTab({ projects = [], invites = [], members = [], clients = [], reviews = [] }) {
  const [showFullMonths, setShowFullMonths] = useState(false)
  const [showFullRevenue, setShowFullRevenue] = useState(false)
  const months = showFullMonths ? 12 : 6
  const revenueMonths = showFullRevenue ? 12 : 6

  const delivered     = projects.filter(p => p.delivered)
  const completed     = projects.filter(p => p.status === "Completed")
  const inProgress    = projects.filter(p => p.status === "In Progress")
  const approved      = projects.filter(p => p.approved)

  const totalRevenue = delivered.reduce((sum, p) => {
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

  // Shared axis tick style
  const tickStyle = { fill: "#6b7280", fontSize: 10 }

  return (
    <div className="flex flex-col gap-6">

      {/* Stat row 1 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Projects" value={projects.length}   color={C.indigo} />
        <StatCard label="In Progress"    value={inProgress.length} color={C.purple} />
        <StatCard label="Completed"      value={completed.length}  color={C.green}  />
        <StatCard label="Delivered"      value={delivered.length}  color={C.gold}   />
      </div>

      {/* Stat row 2 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={totalRevenue > 0 ? totalRevenue.toLocaleString() : "0"}
          color={C.yellow}
          sub={currency}
        />
        <StatCard label="Total Clients"   value={clients.length}      color={C.blue}   />
        <StatCard
          label="Satisfaction"
          value={avgRating === "—" ? "—" : `${avgRating}★`}
          color={C.orange}
          sub={reviews.length > 0 ? `${satisfactionRate}% happy` : "no reviews yet"}
        />
        <StatCard
          label="Delivery Rate"
          value={`${deliveryRate}%`}
          color={C.green}
          sub={`${delivered.length} of ${completed.length} delivered`}
        />
      </div>

      {/* Monthly project overview */}
      <Section title="Monthly Project Overview" color={C.indigo}>
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-lab-muted">
            {showFullMonths ? "Last 12 months" : "Last 6 months"}
          </p>
          <button
            onClick={() => setShowFullMonths(p => !p)}
            className="text-xs font-medium px-3 py-1.5 rounded-xl transition text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:border-[#6366f1]/40">
            {showFullMonths ? "Show 6 months" : "See 12 months"}
          </button>
        </div>
        {noData(monthlyProjects) ? (
          <p className="text-xs text-lab-muted text-center py-10">No data yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyProjects} barSize={28}>
              <defs>
                <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke="#e8e8f0" tick={tickStyle} />
              <YAxis stroke="#e8e8f0" tick={tickStyle} allowDecimals={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="value" fill="url(#indigoGrad)" radius={[6, 6, 0, 0]} name="Projects" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Section>

      {/* Monthly revenue */}
      <Section title="Monthly Revenue" color={C.gold}>
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-lab-muted">
            {showFullRevenue ? "Last 12 months" : "Last 6 months"} · {currency}
          </p>
          <button
            onClick={() => setShowFullRevenue(p => !p)}
            className="text-xs font-medium px-3 py-1.5 rounded-xl transition text-amber-500 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 hover:border-amber-300">
            {showFullRevenue ? "Show 6 months" : "See 12 months"}
          </button>
        </div>
        {noData(monthlyRevenue) ? (
          <p className="text-xs text-lab-muted text-center py-10">No revenue yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyRevenue} barSize={28}>
              <defs>
                <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fcd34d" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke="#e8e8f0" tick={tickStyle} />
              <YAxis stroke="#e8e8f0" tick={tickStyle} allowDecimals={false} />
              <Tooltip {...tooltipStyle} formatter={v => [`${v} ${currency}`, "Revenue"]} />
              <Bar dataKey="value" fill="url(#goldGrad)" radius={[6, 6, 0, 0]} name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Section>

      {/* Active project progress */}
      <Section title="Active Project Progress" color={C.purple}>
        {progressData.length === 0 ? (
          <p className="text-xs text-lab-muted text-center py-10">No active projects.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {progressData.map((p, i) => (
              <div key={i}>
                <div className="flex justify-between mb-1.5">
                  <span className="text-sm font-medium text-lab-text dark:text-lab-dark-text">{p.name}</span>
                  <span className="text-xs font-medium" style={{ color: C.purple }}>{p.progress}%</span>
                </div>
                <div className="w-full rounded-full h-2 bg-lab-bg dark:bg-lab-dark-bg">
                  <div className="h-2 rounded-full transition-all duration-700"
                    style={{
                      width: `${p.progress}%`,
                      background: `linear-gradient(90deg, ${C.indigo}, ${C.purple})`,
                    }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Status + Invite donuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Section title="Project Status" color={C.indigo}>
          {projects.length === 0 ? (
            <p className="text-xs text-lab-muted text-center py-10">No data.</p>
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
                    <span className="text-xs text-lab-muted">{s.name} ({s.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Section>

        <Section title="Invite Status" color={C.blue}>
          {invites.length === 0 ? (
            <p className="text-xs text-lab-muted text-center py-10">No data.</p>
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
                    <span className="text-xs text-lab-muted">{s.name} ({s.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Section>
      </div>

      {/* Work type breakdown */}
      <Section title="Work Type Breakdown" color={C.blue}>
        {typeData.length === 0 ? (
          <p className="text-xs text-lab-muted text-center py-10">No data yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {typeData.sort((a, b) => b.value - a.value).map((t, i) => (
              <div key={t.name}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium text-lab-text dark:text-lab-dark-text">{t.name}</span>
                  <span className="text-xs text-lab-muted">{t.value} project{t.value !== 1 ? "s" : ""}</span>
                </div>
                <div className="w-full rounded-full h-2 bg-lab-bg dark:bg-lab-dark-bg">
                  <div className="h-2 rounded-full"
                    style={{
                      width: `${Math.round((t.value / projects.length) * 100)}%`,
                      background: `linear-gradient(90deg, ${C.blue}, ${C.indigo})`,
                    }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Client satisfaction */}
      <Section title="Client Satisfaction" color={C.yellow}>
        {reviews.length === 0 ? (
          <p className="text-xs text-lab-muted text-center py-10">No reviews yet.</p>
        ) : (
          <>
            <div className="flex items-center justify-center gap-4 mb-6">
              <p className="text-6xl font-bold" style={{ color: C.yellow }}>{avgRating}</p>
              <div>
                <div className="flex gap-1 mb-1">
                  {[1,2,3,4,5].map(s => (
                    <span key={s} className="text-xl"
                      style={{ color: s <= Math.round(parseFloat(avgRating)) ? C.yellow : "#e8e8f0" }}>★</span>
                  ))}
                </div>
                <p className="text-xs text-lab-muted uppercase tracking-wider">{reviews.length} review{reviews.length !== 1 ? "s" : ""}</p>
                <p className="text-xs font-medium mt-0.5" style={{ color: C.green }}>{satisfactionRate}% satisfaction</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {[5,4,3,2,1].map((star, i) => {
                const count = reviews.filter(r => r.rating === star).length
                const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0
                const color = [C.green, C.blue, C.yellow, C.orange, C.red][i]
                return (
                  <div key={star} className="flex items-center gap-3">
                    <span className="text-xs w-4 flex-shrink-0 font-medium" style={{ color }}>{star}★</span>
                    <div className="flex-1 rounded-full h-2 bg-lab-bg dark:bg-lab-dark-bg">
                      <div className="h-2 rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: color }} />
                    </div>
                    <span className="text-xs text-lab-muted w-6 flex-shrink-0">{count}</span>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </Section>

      {/* Member performance */}
      {topMembers.length > 0 && (
        <Section title="Member Performance" color={C.purple}>
          <div className="flex flex-col gap-4">
            {topMembers.map((m, i) => {
              const maxScore = topMembers[0]?.score || 1
              const pct = Math.round((m.score / maxScore) * 100)
              const colors = [C.gold, C.purple, C.blue, C.green, C.orange]
              return (
                <div key={m.name}>
                  <div className="flex justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold" style={{ color: colors[i] }}>#{i + 1}</span>
                      <span className="text-sm font-medium text-lab-text dark:text-lab-dark-text">{m.name}</span>
                    </div>
                    <span className="text-xs font-medium" style={{ color: colors[i] }}>{m.score} pts</span>
                  </div>
                  <div className="w-full rounded-full h-2 bg-lab-bg dark:bg-lab-dark-bg">
                    <div className="h-2 rounded-full"
                      style={{ width: `${pct}%`, background: colors[i] }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {/* Bottom stat row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Total Invites" value={invites.length}                                       color={C.indigo} />
        <StatCard label="Confirmed"     value={invites.filter(i => i.status === "confirmed").length} color={C.green}  />
        <StatCard label="Total Reviews" value={reviews.length}                                       color={C.orange} />
      </div>

    </div>
  )
}