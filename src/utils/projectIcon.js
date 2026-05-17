export function getProjectIcon(type) {
  if (!type) return "◈"
  const t = type.toLowerCase()
  if (t.includes("web")) return "</>"
  if (t.includes("graphic") || t.includes("design")) return "□◈"
  if (t.includes("video") || t.includes("edit")) return "▶︎"
  if (t.includes("full") || t.includes("package")) return "⟡"
  return "◈"
}