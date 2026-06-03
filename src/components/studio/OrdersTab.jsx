import { useState, useEffect } from 'react'
import { collection, getDocs, query, orderBy, doc, updateDoc, addDoc } from 'firebase/firestore'
import { db } from '../../firebase'
import { motion, AnimatePresence } from 'framer-motion'
import { Package, Globe, Eye, X, Edit2, Link, Check, Copy, ChevronDown, ChevronUp, Filter } from 'lucide-react'

export default function OrdersTab() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // detail popup
  const [activeOrder, setActiveOrder] = useState(null)

  // generate invite popup
  const [generating, setGenerating] = useState(false)
  const [genForm, setGenForm] = useState({
    clientName: '',
    workType: '',
    title: '',
    description: '',
    deliverables: '',
    timeline: '',
    price: '',
    paymentTerms: '50% upfront payment required to begin. Remaining 50% due upon project delivery.',
    revisionPolicy: '2 rounds of revisions included. Additional revisions will be billed separately.',
    fileOwnership: 'All final files and assets transfer fully to the client upon receipt of complete payment.',
    cancellationPolicy: 'If the project is cancelled after work has begun, the upfront payment is non-refundable.',
  })
  const [showContract, setShowContract] = useState(false)
  const [generatedLink, setGeneratedLink] = useState(null)
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc')))
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => { fetchOrders() }, [])

  const openOrder = (order) => {
    setActiveOrder(order)
    setGeneratedLink(null)
    setGenerating(false)
    // pre-fill gen form from order
    setGenForm({
      clientName: order.name || '',
      workType: order.packageId === 'ecommerce' ? 'E-commerce Website' : order.packageId === 'business' ? 'Business Website' : order.packageId === 'portfolio' ? 'Portfolio Website' : order.siteTitle || '',
      title: order.packageLabel ? `${order.packageLabel} — ${order.tierLabel || order.siteTitle}` : order.siteTitle || '',
      description: order.features?.slice(0, 3).join(', ') || '',
      deliverables: order.features?.join(', ') || '',
      timeline: order.delivery || '',
      price: order.price ? `BDT ${order.price.toLocaleString()}` : '',
      paymentTerms: '50% upfront payment required to begin. Remaining 50% due upon project delivery.',
      revisionPolicy: order.revisions ? `${order.revisions} round(s) of revisions included. Additional revisions will be billed separately.` : '2 rounds of revisions included. Additional revisions will be billed separately.',
      fileOwnership: 'All final files and assets transfer fully to the client upon receipt of complete payment.',
      cancellationPolicy: 'If the project is cancelled after work has begun, the upfront payment is non-refundable.',
    })
  }

  const handleGenerate = async () => {
    if (!genForm.clientName || !genForm.workType || !genForm.price) return
    setSaving(true)
    try {
      const ref = await addDoc(collection(db, 'invites'), {
        clientName: genForm.clientName,
        workType: genForm.workType,
        title: genForm.title,
        description: genForm.description,
        tools: [],
        deliverables: genForm.deliverables.split(',').map(d => d.trim()).filter(Boolean),
        timeline: genForm.timeline,
        price: genForm.price,
        paymentTerms: genForm.paymentTerms,
        revisionPolicy: genForm.revisionPolicy,
        fileOwnership: genForm.fileOwnership,
        cancellationPolicy: genForm.cancellationPolicy,
        status: 'pending',
        fromOrder: activeOrder.id,
        orderCode: activeOrder.code,
        createdAt: new Date().toISOString(),
      })

      // update order status to invited
      await updateDoc(doc(db, 'orders', activeOrder.id), { status: 'invited', inviteId: ref.id })

      const link = `${window.location.origin}/invite/${ref.id}`
      setGeneratedLink(link)
      await fetchOrders()
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  const copyLink = () => {
    navigator.clipboard.writeText(generatedLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const filtered = orders
    .filter(o => filter === 'all' ? true : o.type === filter || (!o.type && filter === 'package'))
    .filter(o => statusFilter === 'all' ? true : o.status === statusFilter)

  const inputClass = "w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted focus:outline-none focus:border-[#6366f1] transition"

  const statusColor = (status) => {
    if (status === 'invited') return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20'
    if (status === 'confirmed') return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20'
    if (status === 'rejected') return 'text-red-500 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'
    return 'text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border-lab-border dark:border-lab-dark-border'
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-lab-text dark:text-lab-dark-text">Orders</h2>
          <p className="text-sm text-lab-muted">{orders.length} total order{orders.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={fetchOrders} className="text-xs text-lab-muted hover:text-[#6366f1] transition-colors">Refresh</button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap mb-5">
        <Filter size={12} className="text-lab-muted" />
        {['all', 'package', 'premade'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-full text-xs font-medium transition-all capitalize"
            style={{
              background: filter === f ? '#6366f1' : undefined,
              color: filter === f ? '#fff' : undefined,
              border: filter === f ? '1px solid #6366f1' : '1px solid var(--lab-border)',
            }}
          >{f === 'all' ? 'All Types' : f === 'package' ? 'Packages' : 'Premade'}</button>
        ))}
        <div className="w-px h-4 bg-lab-border dark:bg-lab-dark-border mx-1" />
        {['all', 'pending', 'invited', 'confirmed'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className="px-3 py-1.5 rounded-full text-xs font-medium transition-all capitalize"
            style={{
              background: statusFilter === s ? '#6366f1' : undefined,
              color: statusFilter === s ? '#fff' : undefined,
              border: statusFilter === s ? '1px solid #6366f1' : '1px solid var(--lab-border)',
            }}
          >{s === 'all' ? 'All Status' : s}</button>
        ))}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl animate-pulse bg-lab-border dark:bg-lab-dark-border" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl p-12 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <Package size={28} className="text-lab-muted mx-auto mb-3 opacity-30" />
          <p className="text-sm text-lab-muted">No orders found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => (
            <div key={order.id}
              className="rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border p-4 flex items-center gap-4">

              {/* Type icon */}
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(99,102,241,0.08)' }}>
                {order.type === 'premade'
                  ? <Globe size={16} className="text-[#6366f1]" />
                  : <Package size={16} className="text-[#6366f1]" />
                }
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text truncate">{order.name}</p>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border flex-shrink-0 ${statusColor(order.status)}`}>
                    {order.status || 'pending'}
                  </span>
                </div>
                <p className="text-xs text-lab-muted truncate">
                  {order.type === 'premade' ? order.siteTitle : `${order.packageLabel} — ${order.tierLabel}`}
                  {order.price ? ` · BDT ${order.price.toLocaleString()}` : ''}
                </p>
                <p className="text-[10px] text-lab-muted font-mono mt-0.5">{order.code}</p>
              </div>

              {/* View button */}
              <button
                onClick={() => openOrder(order)}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl text-[#6366f1] border border-[#6366f1]/20 hover:bg-[#6366f1]/8 transition flex-shrink-0"
              >
                <Eye size={13} /> View
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ═══════════════════════════════════════════ */}
      {/* ORDER DETAIL + GENERATE INVITE POPUP */}
      {/* ═══════════════════════════════════════════ */}
      <AnimatePresence>
        {activeOrder && !generatedLink && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4 py-8 overflow-y-auto"
            onClick={() => { setActiveOrder(null); setGenerating(false) }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-lab-border dark:border-lab-dark-border">
                <div>
                  <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">{activeOrder.name}</p>
                  <p className="text-xs text-lab-muted font-mono">{activeOrder.code}</p>
                </div>
                <button onClick={() => { setActiveOrder(null); setGenerating(false) }}
                  className="text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                  <X size={18} />
                </button>
              </div>

              <div className="p-6">
                {!generating ? (
                  <>
                    {/* Order details */}
                    <div className="space-y-3 mb-5">
                      {[
                        { label: 'Type', value: activeOrder.type === 'premade' ? 'Premade Site' : 'Website Package' },
                        { label: activeOrder.type === 'premade' ? 'Site' : 'Package', value: activeOrder.type === 'premade' ? activeOrder.siteTitle : `${activeOrder.packageLabel} — ${activeOrder.tierLabel}` },
                        { label: 'Price', value: `BDT ${activeOrder.price?.toLocaleString()}` },
                        { label: 'Phone', value: activeOrder.phone },
                        { label: 'WhatsApp', value: activeOrder.whatsapp || activeOrder.phone },
                        { label: 'Delivery', value: activeOrder.delivery || '—' },
                        { label: 'Event Code', value: activeOrder.couponCode || 'None' },
                        { label: 'Status', value: activeOrder.status || 'pending' },
                        { label: 'Date', value: activeOrder.createdAt?.toDate ? activeOrder.createdAt.toDate().toLocaleDateString('en-GB') : new Date(activeOrder.createdAt?.seconds * 1000 || Date.now()).toLocaleDateString('en-GB') },
                      ].map(row => (
                        <div key={row.label} className="flex items-start gap-3">
                          <p className="text-xs text-lab-muted w-24 flex-shrink-0 pt-0.5">{row.label}</p>
                          <p className="text-sm text-lab-text dark:text-lab-dark-text flex-1">{row.value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Features */}
                    {activeOrder.features?.length > 0 && (
                      <div className="rounded-xl p-4 mb-5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                        <p className="text-xs text-lab-muted uppercase tracking-wider mb-3">Included Features</p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {activeOrder.features.map((f, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <Check size={10} className="text-[#6366f1] flex-shrink-0" />
                              <p className="text-xs text-lab-muted">{f}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => setGenerating(true)}
                      className="w-full py-3 rounded-xl text-sm font-medium text-white transition-all"
                      style={{ background: '#6366f1' }}
                    >
                      Generate Invite Link →
                    </button>
                  </>
                ) : (
                  <>
                    {/* Generate invite form */}
                    <p className="text-xs text-lab-muted uppercase tracking-wider mb-4">Invite Details — Edit if needed</p>
                    <div className="space-y-3 mb-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-lab-muted mb-1 block">Client Name *</label>
                          <input value={genForm.clientName} onChange={e => setGenForm(f => ({ ...f, clientName: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                          <label className="text-xs text-lab-muted mb-1 block">Work Type *</label>
                          <input value={genForm.workType} onChange={e => setGenForm(f => ({ ...f, workType: e.target.value }))} className={inputClass} />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-lab-muted mb-1 block">Project Title</label>
                        <input value={genForm.title} onChange={e => setGenForm(f => ({ ...f, title: e.target.value }))} className={inputClass} />
                      </div>
                      <div>
                        <label className="text-xs text-lab-muted mb-1 block">Description</label>
                        <input value={genForm.description} onChange={e => setGenForm(f => ({ ...f, description: e.target.value }))} className={inputClass} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-lab-muted mb-1 block">Timeline</label>
                          <input value={genForm.timeline} onChange={e => setGenForm(f => ({ ...f, timeline: e.target.value }))} className={inputClass} />
                        </div>
                        <div>
                          <label className="text-xs text-lab-muted mb-1 block">Price *</label>
                          <input value={genForm.price} onChange={e => setGenForm(f => ({ ...f, price: e.target.value }))} className={inputClass} />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-lab-muted mb-1 block">Deliverables (comma separated)</label>
                        <textarea value={genForm.deliverables} onChange={e => setGenForm(f => ({ ...f, deliverables: e.target.value }))} rows={2}
                          className={`${inputClass} resize-none`} />
                      </div>

                      {/* Contract details toggle */}
                      <button onClick={() => setShowContract(p => !p)}
                        className="flex items-center gap-1.5 text-xs font-medium text-lab-muted hover:text-[#6366f1] transition">
                        {showContract ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        {showContract ? 'Hide contract details' : 'Edit contract details'}
                      </button>

                      <AnimatePresence>
                        {showContract && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border p-4 space-y-3">
                              {[
                                { label: 'Payment Terms', key: 'paymentTerms' },
                                { label: 'Revision Policy', key: 'revisionPolicy' },
                                { label: 'File Ownership', key: 'fileOwnership' },
                                { label: 'Cancellation Policy', key: 'cancellationPolicy' },
                              ].map(f => (
                                <div key={f.key}>
                                  <p className="text-xs text-lab-muted mb-1">{f.label}</p>
                                  <textarea value={genForm[f.key]} onChange={e => setGenForm(p => ({ ...p, [f.key]: e.target.value }))} rows={2}
                                    className="w-full bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text focus:outline-none focus:border-[#6366f1] transition resize-none" />
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={handleGenerate}
                        disabled={saving || !genForm.clientName || !genForm.workType || !genForm.price}
                        className="flex-1 py-3 rounded-xl text-sm font-medium text-white transition-all disabled:opacity-40"
                        style={{ background: '#6366f1' }}
                      >
                        {saving ? 'Generating...' : 'Generate →'}
                      </button>
                      <button onClick={() => setGenerating(false)}
                        className="px-4 py-3 rounded-xl text-sm text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                        Back
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════ */}
      {/* GENERATED LINK POPUP */}
      {/* ═══════════════════════════════════════════ */}
      <AnimatePresence>
        {generatedLink && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-md rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-center"
            >
              <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <Link size={20} className="text-[#6366f1]" />
              </div>

              <h3 className="text-base font-semibold text-lab-text dark:text-lab-dark-text mb-1">Invite Link Generated!</h3>
              <p className="text-sm text-lab-muted mb-5">Send this link to {activeOrder?.name}</p>

              <div className="rounded-xl p-3 mb-4 text-left bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                <p className="text-xs font-mono text-lab-text dark:text-lab-dark-text break-all">{generatedLink}</p>
              </div>

              <button
                onClick={copyLink}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-medium mb-3 transition-all text-white"
                style={{ background: '#6366f1' }}
              >
                {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy Link</>}
              </button>

              <button
                onClick={() => { setGeneratedLink(null); setActiveOrder(null); setGenerating(false) }}
                className="text-xs text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition"
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}