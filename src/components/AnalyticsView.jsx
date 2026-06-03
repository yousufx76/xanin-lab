import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts"

const COLORS = ["#6366f1", "#818cf8", "#4ade80", "#f87171"]

const tooltipStyle = {
  contentStyle: {
    backgroundColor: "var(--tooltip-bg, #ffffff)",
    border: "1px solid var(--tooltip-border, #e8e8f0)",
    borderRadius: "12px",
    color: "var(--tooltip-text, #0f0f1a)",
    fontSize: "12px",
    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
  },
}

export default function AnalyticsView({ projects, invites }) {

  // Status breakdown
  const statusData = [
    { name: "Queued",      value: projects.filter((p) => p.status === "Queued").length },
    { name: "In Progress", value: projects.filter((p) => p.status === "In Progress").length },
    { name: "Completed",   value: projects.filter((p) => p.status === "Completed").length },
  ]

  // Work type breakdown
  const typeMap = {}
  projects.forEach((p) => {
    const t = p.type || "Other"
    typeMap[t] = (typeMap[t] || 0) + 1
  })
  const typeData = Object.entries(typeMap).map(([name, value]) => ({ name, value }))

  // Invite status
  const inviteData = [
    { name: "Pending",   value: invites.filter((i) => i.status === "pending").length },
    { name: "Confirmed", value: invites.filter((i) => i.status === "confirmed").length },
    { name: "Declined",  value: invites.filter((i) => i.status === "declined").length },
  ]

  // Progress overview
  const progressData = projects.map((p) => ({
    name:      p.title?.length > 12 ? p.title.slice(0, 12) + "..." : p.title,
    shortName: p.title?.length > 8  ? p.title.slice(0, 8)  + "…"  : p.title,
    progress:  p.progress,
  }))

  // Recharts axis tick colors — these need inline style since recharts doesn't read Tailwind
  const axisTickLight = "#6b7280"
  const axisStroke   = "#e8e8f0"
  const cursorFill   = "#f3f4f6"

  return (
    <div className="flex flex-col gap-6 sm:gap-8">

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: "Total Projects", value: projects.length,                                              color: "text-lab-text dark:text-lab-dark-text" },
          { label: "In Progress",    value: projects.filter((p) => p.status === "In Progress").length,    color: "text-[#6366f1]" },
          { label: "Completed",      value: projects.filter((p) => p.status === "Completed").length,      color: "text-green-600 dark:text-green-400" },
          { label: "Total Invites",  value: invites.length,                                               color: "text-[#818cf8]" },
        ].map((s) => (
          <div key={s.label}
            className="rounded-2xl p-4 sm:p-5 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className={`text-2xl sm:text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs sm:text-sm text-lab-muted mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Progress Bar Chart */}
      <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <h3 className="text-sm sm:text-base font-bold text-lab-text dark:text-lab-dark-text mb-4 sm:mb-6">
          Project Progress Overview
        </h3>
        {progressData.length === 0 ? (
          <p className="text-sm text-lab-muted text-center py-10">No projects yet.</p>
        ) : (
          <>
            {/* Desktop chart */}
            <div className="hidden sm:block">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={progressData} barSize={32}>
                  <XAxis dataKey="name"     stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 12 }} />
                  <YAxis                    stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: cursorFill }} />
                  <Bar dataKey="progress" fill="#6366f1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Mobile chart */}
            <div className="block sm:hidden">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={progressData} barSize={20} margin={{ left: -20, right: 4 }}>
                  <XAxis dataKey="shortName" stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 10 }} interval={0} />
                  <YAxis                     stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 10 }} domain={[0, 100]} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: cursorFill }} />
                  <Bar dataKey="progress" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* Pie Charts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">

        {/* Project Status Pie */}
        <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <h3 className="text-sm sm:text-base font-bold text-lab-text dark:text-lab-dark-text mb-4 sm:mb-6">
            Project Status
          </h3>
          {projects.length === 0 ? (
            <p className="text-sm text-lab-muted text-center py-10">No data yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%" cy="50%"
                    innerRadius={42} outerRadius={68}
                    paddingAngle={4}
                    dataKey="value">
                    {statusData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-3">
                {statusData.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-xs text-lab-muted">{s.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Invite Status Pie */}
        <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <h3 className="text-sm sm:text-base font-bold text-lab-text dark:text-lab-dark-text mb-4 sm:mb-6">
            Invite Status
          </h3>
          {invites.length === 0 ? (
            <p className="text-sm text-lab-muted text-center py-10">No invites yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={inviteData}
                    cx="50%" cy="50%"
                    innerRadius={42} outerRadius={68}
                    paddingAngle={4}
                    dataKey="value">
                    {inviteData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-3">
                {inviteData.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-xs text-lab-muted">{s.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Work Type Breakdown */}
      <div className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <h3 className="text-sm sm:text-base font-bold text-lab-text dark:text-lab-dark-text mb-4 sm:mb-6">
          Work Type Breakdown
        </h3>
        {typeData.length === 0 ? (
          <p className="text-sm text-lab-muted text-center py-10">No data yet.</p>
        ) : (
          <>
            {/* Desktop chart */}
            <div className="hidden sm:block">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={typeData} barSize={40}>
                  <XAxis dataKey="name" stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 12 }} />
                  <YAxis               stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 12 }} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: cursorFill }} />
                  <Bar dataKey="value" fill="#818cf8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Mobile chart */}
            <div className="block sm:hidden">
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={typeData} barSize={24} margin={{ left: -20, right: 4 }}>
                  <XAxis dataKey="name" stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 10 }} interval={0} />
                  <YAxis               stroke={axisStroke} tick={{ fill: axisTickLight, fontSize: 10 }} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: cursorFill }} />
                  <Bar dataKey="value" fill="#818cf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

    </div>
  )
}