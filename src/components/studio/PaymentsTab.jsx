import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, onSnapshot, orderBy, query, doc, updateDoc, deleteDoc } from "firebase/firestore"
import { addDoc, serverTimestamp } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { Check, X, Clock, CreditCard, TrendingUp, ChevronDown, ChevronUp, Trash2 } from "lucide-react"

function parseAmount(str) {
  if (!str) return 0
  const n = parseFloat(str.toString().replace(/[^0-9.]/g, ""))
  return isNaN(n) ? 0 : n
}

const METHOD_COLORS = {
  bkash:  "text-pink-500 bg-pink-50 dark:bg-pink-950/30 border-pink-200 dark:border-pink-800",
  rocket: "text-purple-500 bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800",
  nagad:  "text-orange-500 bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800",
}

const STATUS_COLORS = {
  pending:  "text-amber-500 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20",
  verified: "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20",
  rejected: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20",
}

export default function PaymentsTab() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("all")
  const [actionLoading, setActionLoading] = useState({})
  const [expandedId, setExpandedId] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    const q = query(collection(db, "payments"), orderBy("createdAt", "desc"))
    const unsub = onSnapshot(q, (snap) => {
      setPayments(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return () => unsub()
  }, [])

  async function handleVerify(payment) {
    setActionLoading(prev => ({ ...prev, [payment.id]: "verify" }))
    try {
      await updateDoc(doc(db, "payments", payment.id), {
        status: "verified",
        verifiedAt: new Date().toISOString(),
      })
      await addDoc(
        collection(db, "clients", payment.clientEmail, "notifications"), {
          type: "custom",
          projectId: null,
          projectTitle: null,
          message: `Your payment of ${payment.amount} (Receipt: ${payment.receiptNumber}) has been verified and confirmed. Thank you!`,
          senderName: "XANIN Studio",
          docUrl: null,
          docTitle: null,
          read: false,
          createdAt: serverTimestamp(),
        }
      )
      setExpandedId(null)
    } catch (err) { console.error(err) }
    finally { setActionLoading(prev => ({ ...prev, [payment.id]: null })) }
  }

  async function handleReject(payment) {
    setActionLoading(prev => ({ ...prev, [payment.id]: "reject" }))
    try {
      await updateDoc(doc(db, "payments", payment.id), {
        status: "rejected",
        rejectedAt: new Date().toISOString(),
      })
      await addDoc(
        collection(db, "clients", payment.clientEmail, "notifications"), {
          type: "custom",
          projectId: null,
          projectTitle: null,
          message: `There was an issue verifying your payment (Receipt: ${payment.receiptNumber}). Please contact us directly to resolve this.`,
          senderName: "XANIN Studio",
          docUrl: null,
          docTitle: null,
          read: false,
          createdAt: serverTimestamp(),
        }
      )
      setExpandedId(null)
    } catch (err) { console.error(err) }
    finally { setActionLoading(prev => ({ ...prev, [payment.id]: null })) }
  }

  async function handleDelete(id) {
    try {
      await deleteDoc(doc(db, "payments", id))
      setDeleteConfirm(null)
    } catch (err) { console.error(err) }
  }

  function formatDate(ts) {
    if (!ts) return ""
    const date = ts.toDate ? ts.toDate() : new Date(ts)
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
  }

  const filtered = filter === "all" ? payments : payments.filter(p => p.status === filter)
  const pending = payments.filter(p => p.status === "pending")
  const verified = payments.filter(p => p.status === "verified")
  const totalVerified = verified.reduce((sum, p) => sum + parseAmount(p.amount), 0)

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <p className="text-sm text-lab-muted animate-pulse">Loading payments...</p>
    </div>
  )

  return (
    <div>
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "Total Submitted", value: payments.length, color: "text-lab-text dark:text-lab-dark-text", icon: CreditCard },
          { label: "Pending", value: pending.length, color: "text-amber-500", icon: Clock },
          { label: "Verified Revenue", value: `${totalVerified} BDT`, color: "text-green-600 dark:text-green-400", icon: TrendingUp },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-lab-muted">{s.label}</p>
              <s.icon size={13} className="text-lab-muted" />
            </div>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-6">
        {[
          { key: "all",      label: "All",      count: payments.length },
          { key: "pending",  label: "Pending",  count: pending.length },
          { key: "verified", label: "Verified", count: verified.length },
          { key: "rejected", label: "Rejected", count: payments.filter(p => p.status === "rejected").length },
        ].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
              filter === f.key
                ? "bg-[#6366f1] text-white"
                : "bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text"
            }`}>
            {f.label}
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              filter === f.key ? "bg-white/20" : "bg-lab-border dark:bg-lab-dark-border"
            }`}>{f.count}</span>
          </button>
        ))}
      </div>

      {/* Empty */}
      {filtered.length === 0 && (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <CreditCard size={28} className="text-lab-border dark:text-lab-dark-border mx-auto mb-3" />
          <p className="text-sm text-lab-muted">No payments found.</p>
        </div>
      )}

      {/* Payment cards */}
      <div className="flex flex-col gap-3">
        {filtered.map((payment, i) => {
          const isPending = payment.status === "pending"
          const isVerified = payment.status === "verified"
          const isRejected = payment.status === "rejected"
          const isExpanded = expandedId === payment.id

          return (
            <motion.div key={payment.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden"
            >
              {/* ── PENDING: full card always visible ── */}
              {isPending && (
                <div className="p-5">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-sm text-lab-text dark:text-lab-dark-text">{payment.clientName}</p>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${METHOD_COLORS[payment.method] || "text-lab-muted border-lab-border"}`}>
                          {payment.method?.toUpperCase()}
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${STATUS_COLORS.pending}`}>
                          Pending
                        </span>
                      </div>
                      <p className="text-xs text-lab-muted">{payment.clientEmail}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-bold text-lab-text dark:text-lab-dark-text">{payment.amount}</p>
                      <p className="text-xs text-lab-muted">{formatDate(payment.createdAt)}</p>
                    </div>
                  </div>

                  {/* Details grid */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      { label: "Receipt", value: payment.receiptNumber },
                      { label: "Sender Number", value: payment.number },
                      { label: "TrxID", value: payment.trxId },
                      { label: "Send To", value: payment.method?.toUpperCase() },
                    ].map((r, idx) => (
                      <div key={idx} className="rounded-xl px-3 py-2.5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                        <p className="text-[10px] text-lab-muted uppercase tracking-wider mb-0.5">{r.label}</p>
                        <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text font-mono truncate">{r.value || "—"}</p>
                      </div>
                    ))}
                  </div>

                  {/* Items */}
                  {payment.items?.length > 0 && (
                    <div className="rounded-xl px-4 py-3 mb-4 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                      <p className="text-[10px] text-lab-muted uppercase tracking-wider mb-2">Paid For</p>
                      <div className="flex flex-col gap-1">
                        {payment.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <p className="text-xs text-lab-text dark:text-lab-dark-text">{item.title}</p>
                            <p className="text-xs font-medium text-[#6366f1]">{item.price}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleVerify(payment)}
                      disabled={!!actionLoading[payment.id]}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:bg-green-100 dark:hover:bg-green-500/20 disabled:opacity-50 transition">
                      {actionLoading[payment.id] === "verify"
                        ? <div className="w-3 h-3 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                        : <Check size={13} />}
                      Verify
                    </button>
                    <button
                      onClick={() => handleReject(payment)}
                      disabled={!!actionLoading[payment.id]}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 disabled:opacity-50 transition">
                      {actionLoading[payment.id] === "reject"
                        ? <div className="w-3 h-3 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                        : <X size={13} />}
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {/* ── VERIFIED: compact, expandable ── */}
              {isVerified && (
                <>
                  {/* Compact row */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : payment.id)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
                      <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text truncate">{payment.clientName}</p>
                      <p className="text-xs text-lab-muted truncate hidden sm:block">{payment.clientEmail}</p>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 ${METHOD_COLORS[payment.method] || "text-lab-muted border-lab-border"}`}>
                        {payment.method?.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                      <p className="text-sm font-bold text-green-600 dark:text-green-400">{payment.amount}</p>
                      {isExpanded ? <ChevronUp size={14} className="text-lab-muted" /> : <ChevronDown size={14} className="text-lab-muted" />}
                    </div>
                  </button>

                  {/* Expanded details */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 border-t border-lab-border dark:border-lab-dark-border pt-4">
                          <div className="grid grid-cols-2 gap-3 mb-3">
                            {[
                              { label: "Receipt", value: payment.receiptNumber },
                              { label: "Sender Number", value: payment.number },
                              { label: "TrxID", value: payment.trxId },
                              { label: "Date", value: formatDate(payment.createdAt) },
                            ].map((r, idx) => (
                              <div key={idx} className="rounded-xl px-3 py-2.5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                                <p className="text-[10px] text-lab-muted uppercase tracking-wider mb-0.5">{r.label}</p>
                                <p className="text-xs font-medium text-lab-text dark:text-lab-dark-text font-mono truncate">{r.value || "—"}</p>
                              </div>
                            ))}
                          </div>

                          {payment.items?.length > 0 && (
                            <div className="rounded-xl px-4 py-3 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                              <p className="text-[10px] text-lab-muted uppercase tracking-wider mb-2">Paid For</p>
                              <div className="flex flex-col gap-1">
                                {payment.items.map((item, idx) => (
                                  <div key={idx} className="flex items-center justify-between">
                                    <p className="text-xs text-lab-text dark:text-lab-dark-text">{item.title}</p>
                                    <p className="text-xs font-medium text-[#6366f1]">{item.price}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {payment.verifiedAt && (
                            <p className="text-xs text-green-600 dark:text-green-400 mt-3">
                              Verified on {new Date(payment.verifiedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}

              {/* ── REJECTED: compact with delete button ── */}
              {isRejected && (
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                    <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text truncate">{payment.clientName}</p>
                    <p className="text-xs text-lab-muted truncate hidden sm:block">{payment.clientEmail}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 ${METHOD_COLORS[payment.method] || "text-lab-muted border-lab-border"}`}>
                      {payment.method?.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                    <p className="text-sm font-bold text-lab-muted">{payment.amount}</p>
                    {deleteConfirm === payment.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleDelete(payment.id)}
                          className="text-[10px] px-2.5 py-1.5 rounded-lg text-white bg-red-500 hover:bg-red-600 transition font-medium"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="text-[10px] px-2.5 py-1.5 rounded-lg text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(payment.id)}
                        className="p-1.5 rounded-lg text-lab-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}