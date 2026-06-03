import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Check, X } from "lucide-react"
import xenaStrict from "../../assets/strict.png"
import { createPendingNotif } from "../../utils/sendNotification"

export default function ApproveModal({ project, members, onApprove, onClose, currentUserName }) {
  const [selected, setSelected] = useState([])

  function toggleMember(name) {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name]
    )
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 22, stiffness: 280 }}
          className="w-full max-w-md rounded-2xl p-6 sm:p-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
          onClick={(e) => e.stopPropagation()}>

          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <img
                src={xenaStrict}
                alt="XENA"
                className="w-12 h-12 rounded-full flex-shrink-0 ring-2 ring-[#6366f1]/40" />
              <div>
                <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">
                  Approval Required
                </p>
                <p className="text-sm text-lab-text dark:text-lab-dark-text font-medium mt-0.5">
                  Assign team before approving
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all">
              <X size={14} />
            </button>
          </div>

          {/* Project Info */}
          <div className="rounded-2xl p-4 mb-6 bg-[#6366f1]/5 dark:bg-[#6366f1]/10 border border-[#6366f1]/15 dark:border-[#6366f1]/20">
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">Project</p>
            <h3 className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{project.title}</h3>
            <p className="text-sm text-lab-muted mt-0.5">{project.clientName} · {project.price}</p>
          </div>

          {/* Member Selection */}
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">
            Assign Members
          </p>

          {members.length === 0 ? (
            <div className="rounded-2xl p-6 text-center bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border mb-6">
              <p className="text-sm text-lab-muted">No team members yet — add some first.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 mb-6">
              {members.map((m) => {
                const isSelected = selected.includes(m.name)
                return (
                  <button
                    key={m.id}
                    onClick={() => toggleMember(m.name)}
                    className={`flex items-center gap-3 p-3 rounded-xl text-left transition-all duration-200 ${
                      isSelected
                        ? "bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/25"
                        : "bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/20 dark:hover:border-[#6366f1]/20"
                    }`}>

                    {/* Avatar */}
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 bg-[#6366f1]/10 text-[#6366f1]">
                      {m.pfp
                        ? <img src={m.pfp} alt="" className="w-full h-full object-cover rounded-full" />
                        : m.name?.[0]?.toUpperCase()
                      }
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text truncate">
                        {m.name}
                      </p>
                      <p className="text-xs text-lab-muted">{m.role}</p>
                    </div>

                    {/* Checkbox */}
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      isSelected
                        ? "border-[#6366f1] bg-[#6366f1]"
                        : "border-lab-border dark:border-lab-dark-border"
                    }`}>
                      {isSelected && <Check size={11} className="text-white" strokeWidth={3} />}
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {/* Selected count */}
          {selected.length > 0 && (
            <p className="text-xs font-medium text-[#6366f1] text-center mb-4">
              {selected.length} member{selected.length > 1 ? "s" : ""} selected
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 text-sm font-medium py-3 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border transition-all">
              Cancel
            </button>
            <button
              onClick={async () => {
                await createPendingNotif({
                  clientId: project.clientEmail,
                  clientName: project.clientName,
                  projectId: project.id,
                  projectTitle: project.title,
                  type: "project_approved",
                  createdBy: currentUserName || "Admin",
                })
                onApprove(project.id, selected)
              }}
              disabled={selected.length === 0}
              className="flex-1 flex items-center justify-center gap-2 text-sm font-medium py-3 rounded-xl text-white bg-[#6366f1] hover:bg-[#5254cc] transition-all disabled:opacity-40">
              <Check size={15} strokeWidth={2.5} />
              Approve
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}