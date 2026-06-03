import { useState, useEffect } from 'react'
import {
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc
} from 'firebase/firestore'
import { db } from '../../firebase'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2, RefreshCw, Shield, X } from 'lucide-react'

export default function GuardTab() {
  const [clients, setClients] = useState([])
  const [guards, setGuards] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedClient, setSelectedClient] = useState(null)
  const [saving, setSaving] = useState(false)

  const emptyGuard = {
    plan: 'none',
    duration: 'yearly',
    startDate: '',
    projectId: '',
    revisionsTotal: 1,
    revisionsUsed: 0,
    domain: { name: '', price: '', renewalDate: '', cycle: 'yearly' },
    hosting: { name: '', price: '', renewalDate: '', cycle: 'yearly', includes: [''] },
    otherSubs: [],
  }

  const [form, setForm] = useState(emptyGuard)

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [cSnap, gSnap, pSnap] = await Promise.all([
        getDocs(collection(db, 'clients')),
        getDocs(collection(db, 'guards')),
        getDocs(collection(db, 'projects')),
      ])
      setClients(cSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setGuards(gSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setProjects(pSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const getGuard = (clientId) => guards.find(g => g.clientId === clientId)

  const getExpiryDate = (startDate, duration) => {
    if (!startDate) return null
    const d = new Date(startDate)
    if (duration === '6months') d.setMonth(d.getMonth() + 6)
    else d.setFullYear(d.getFullYear() + 1)
    return d
  }

  const getDaysLeft = (date) => {
    if (!date) return null
    const diff = new Date(date) - new Date()
    return Math.ceil(diff / 86400000)
  }

  const openClient = (client) => {
    setSelectedClient(client)
    const existing = getGuard(client.id)
    if (existing) {
      setForm({
        plan: existing.plan || 'none',
        duration: existing.duration || 'yearly',
        startDate: existing.startDate || '',
        projectId: existing.projectId || '',
        revisionsTotal: existing.revisionsTotal ?? 1,
        revisionsUsed: existing.revisionsUsed ?? 0,
        domain: existing.domain || { name: '', price: '', renewalDate: '', cycle: 'yearly' },
        hosting: existing.hosting || { name: '', price: '', renewalDate: '', cycle: 'yearly', includes: [''] },
        otherSubs: existing.otherSubs || [],
      })
    } else {
      setForm(emptyGuard)
    }
  }

  const handleSave = async () => {
    if (!selectedClient) return
    setSaving(true)
    try {
      const existing = getGuard(selectedClient.id)
      const data = { ...form, clientId: selectedClient.id, updatedAt: new Date().toISOString() }
      if (existing) {
        await updateDoc(doc(db, 'guards', existing.id), data)
      } else {
        await addDoc(collection(db, 'guards'), { ...data, createdAt: new Date().toISOString() })
      }
      await fetchAll()
      setSelectedClient(null)
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }

  const handleDeleteGuard = async (clientId) => {
    const existing = getGuard(clientId)
    if (!existing) return
    await deleteDoc(doc(db, 'guards', existing.id))
    await fetchAll()
  }

  const updateHostingInclude = (i, val) => {
    const arr = [...form.hosting.includes]
    arr[i] = val
    setForm(p => ({ ...p, hosting: { ...p.hosting, includes: arr } }))
  }
  const addHostingInclude = () => setForm(p => ({ ...p, hosting: { ...p.hosting, includes: [...p.hosting.includes, ''] } }))
  const removeHostingInclude = (i) => setForm(p => ({ ...p, hosting: { ...p.hosting, includes: p.hosting.includes.filter((_, idx) => idx !== i) } }))

  const addSub = () => setForm(p => ({ ...p, otherSubs: [...p.otherSubs, { name: '', price: '', cycle: 'yearly', offers: [''] }] }))
  const removeSub = (i) => setForm(p => ({ ...p, otherSubs: p.otherSubs.filter((_, idx) => idx !== i) }))
  const updateSub = (i, key, val) => {
    const arr = [...form.otherSubs]
    arr[i] = { ...arr[i], [key]: val }
    setForm(p => ({ ...p, otherSubs: arr }))
  }
  const addSubOffer = (i) => {
    const arr = [...form.otherSubs]
    arr[i].offers = [...arr[i].offers, '']
    setForm(p => ({ ...p, otherSubs: arr }))
  }
  const updateSubOffer = (si, oi, val) => {
    const arr = [...form.otherSubs]
    arr[si].offers[oi] = val
    setForm(p => ({ ...p, otherSubs: arr }))
  }
  const removeSubOffer = (si, oi) => {
    const arr = [...form.otherSubs]
    arr[si].offers = arr[si].offers.filter((_, idx) => idx !== oi)
    setForm(p => ({ ...p, otherSubs: arr }))
  }

  const getPlanBadgeClass = (plan) => {
    if (plan === 'starter' || plan === 'solo') return 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-400/10 border border-slate-300 dark:border-slate-400/30'
    if (plan === 'pro' || plan === 'full') return 'text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-400/10 border border-amber-300 dark:border-amber-400/30'
    if (plan === 'elite') return 'text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-400/10 border border-purple-300 dark:border-purple-400/30'
    return 'text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border'
  }

  const getPlanLabel = (plan) => {
    if (plan === 'starter' || plan === 'solo') return 'Partnership Starter'
    if (plan === 'pro' || plan === 'full') return 'Partnership Pro'
    if (plan === 'elite') return 'Partnership Elite'
    return 'No Plan'
  }

  // Reusable input class for modal
  const inputCls = "w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all"

  const cycleBtnCls = (active) => `flex-1 py-2 rounded-xl border text-xs font-medium transition-all ${
    active
      ? 'border-[#6366f1]/50 bg-[#6366f1]/10 dark:bg-[#6366f1]/20 text-[#6366f1]'
      : 'border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
  }`

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <div className="w-5 h-5 border-2 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">Guard Plans</h2>
          <p className="text-sm text-lab-muted mt-0.5">
            {guards.filter(g => g.plan !== 'none').length} active plans
          </p>
        </div>
        <button
          onClick={fetchAll}
          className="p-2 rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition-all">
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Client List */}
      <div className="space-y-3">
        {clients.length === 0 && (
          <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className="text-sm text-lab-muted">No clients yet.</p>
          </div>
        )}
        {clients.map(client => {
          const guard = getGuard(client.id)
          const plan = guard?.plan || 'none'
          const expiry = guard ? getExpiryDate(guard.startDate, guard.duration) : null
          const daysLeft = getDaysLeft(expiry)
          const isExpired = daysLeft !== null && daysLeft <= 0
          const isWarning = daysLeft !== null && daysLeft > 0 && daysLeft <= 30

          return (
            <div key={client.id}
              className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {client.pfp
                    ? <img src={client.pfp} className="w-9 h-9 rounded-full object-cover" alt="" />
                    : <div className="w-9 h-9 rounded-full bg-[#6366f1]/10 flex items-center justify-center text-sm font-semibold text-[#6366f1]">
                        {(client.name || client.email)?.[0]?.toUpperCase()}
                      </div>
                  }
                  <div>
                    <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">
                      {client.name || client.email}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getPlanBadgeClass(plan)}`}>
                        {getPlanLabel(plan)}
                      </span>
                      {expiry && !isExpired && (
                        <span className={`text-xs font-medium ${isWarning ? 'text-amber-500' : 'text-lab-muted'}`}>
                          {daysLeft}d left
                        </span>
                      )}
                      {isExpired && (
                        <span className="text-xs font-medium text-red-500 dark:text-red-400">Expired</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => openClient(client)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 dark:hover:bg-[#6366f1]/25 transition-all">
                    <Shield size={12} /> Setup
                  </button>
                  {guard && guard.plan !== 'none' && (
                    <button
                      onClick={() => handleDeleteGuard(client.id)}
                      className="p-1.5 rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-red-500 hover:border-red-200 dark:hover:border-red-500/30 transition-all">
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Setup Modal */}
      <AnimatePresence>
        {selectedClient && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center px-4 py-8 overflow-y-auto"
            onClick={() => setSelectedClient(null)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-2xl p-6 w-full max-w-2xl space-y-6 my-auto">

              {/* Modal Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-lab-text dark:text-lab-dark-text">
                    Guard Setup — {selectedClient.name || selectedClient.email}
                  </h3>
                  <p className="text-sm text-lab-muted mt-0.5">Configure plans and subscriptions manually.</p>
                </div>
                <button
                  onClick={() => setSelectedClient(null)}
                  className="p-2 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all">
                  <X size={14} />
                </button>
              </div>

              {/* Plan Selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Partnership Plan</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { key: 'none',    label: 'No Plan' },
                    { key: 'starter', label: 'Starter' },
                    { key: 'pro',     label: 'Pro' },
                    { key: 'elite',   label: 'Elite' },
                  ].map(p => (
                    <button
                      key={p.key}
                      onClick={() => setForm(prev => ({ ...prev, plan: p.key }))}
                      className={`py-2 rounded-xl border text-xs font-medium transition-all ${
                        form.plan === p.key
                          ? p.key === 'starter'
                            ? 'border-slate-400/50 bg-slate-100 dark:bg-slate-400/20 text-slate-600 dark:text-slate-300'
                            : p.key === 'pro'
                            ? 'border-amber-400/50 bg-amber-50 dark:bg-amber-400/20 text-amber-600 dark:text-amber-300'
                            : p.key === 'elite'
                            ? 'border-purple-400/50 bg-purple-50 dark:bg-purple-400/20 text-purple-600 dark:text-purple-300'
                            : 'border-[#6366f1]/30 bg-[#6366f1]/8 dark:bg-[#6366f1]/15 text-[#6366f1]'
                          : 'border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
                      }`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.plan !== 'none' && (
                <>
                  {/* Duration */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Duration</label>
                    <div className="flex gap-2">
                      {[
                        { key: '6months', label: '6 Months' },
                        { key: 'yearly',  label: 'Yearly' },
                      ].map(d => (
                        <button
                          key={d.key}
                          onClick={() => setForm(prev => ({ ...prev, duration: d.key }))}
                          className={cycleBtnCls(form.duration === d.key)}>
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Start Date */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Plan Start Date</label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))}
                      className={inputCls} />
                  </div>

                  {/* Revisions */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Revisions per Month</label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="number"
                        min="0"
                        value={form.revisionsTotal}
                        onChange={e => setForm(p => ({ ...p, revisionsTotal: parseInt(e.target.value) || 0 }))}
                        className="w-24 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text focus:outline-none focus:border-[#6366f1] transition-all" />
                      <span className="text-xs text-lab-muted">total /</span>
                      <input
                        type="number"
                        min="0"
                        value={form.revisionsUsed}
                        onChange={e => setForm(p => ({ ...p, revisionsUsed: parseInt(e.target.value) || 0 }))}
                        className="w-24 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text focus:outline-none focus:border-[#6366f1] transition-all" />
                      <span className="text-xs text-lab-muted">used</span>
                    </div>
                  </div>

                  {/* Solo project - only for starter plan */}
                  {form.plan === 'starter' && (
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Covered Project (Starter Plan)</label>
                      <select
                        value={form.projectId}
                        onChange={e => setForm(p => ({ ...p, projectId: e.target.value }))}
                        className={inputCls}>
                        <option value="">Select a project</option>
                        {projects.map(p => (
                          <option key={p.id} value={p.id}>{p.title || p.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {/* Domain */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Domain</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'name',        placeholder: 'Domain name (e.g. xaninxz.com)' },
                    { key: 'price',       placeholder: 'Price (e.g. 1200 BDT/yr)' },
                    { key: 'renewalDate', placeholder: 'Renewal date', type: 'date' },
                  ].map(f => (
                    <input
                      key={f.key}
                      type={f.type || 'text'}
                      placeholder={f.placeholder}
                      value={form.domain[f.key]}
                      onChange={e => setForm(p => ({ ...p, domain: { ...p.domain, [f.key]: e.target.value } }))}
                      className="bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
                  ))}
                  <div className="flex gap-2">
                    {['monthly', 'yearly'].map(c => (
                      <button key={c}
                        onClick={() => setForm(p => ({ ...p, domain: { ...p.domain, cycle: c } }))}
                        className={cycleBtnCls(form.domain.cycle === c)}>
                        {c === 'monthly' ? 'Monthly' : 'Yearly'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hosting */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Hosting</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'name',        placeholder: 'Hosting name (e.g. Vercel Pro)' },
                    { key: 'price',       placeholder: 'Price (e.g. 700 BDT/yr)' },
                    { key: 'renewalDate', placeholder: 'Renewal date', type: 'date' },
                  ].map(f => (
                    <input
                      key={f.key}
                      type={f.type || 'text'}
                      placeholder={f.placeholder}
                      value={form.hosting[f.key]}
                      onChange={e => setForm(p => ({ ...p, hosting: { ...p.hosting, [f.key]: e.target.value } }))}
                      className="bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
                  ))}
                  <div className="flex gap-2">
                    {['monthly', 'yearly'].map(c => (
                      <button key={c}
                        onClick={() => setForm(p => ({ ...p, hosting: { ...p.hosting, cycle: c } }))}
                        className={cycleBtnCls(form.hosting.cycle === c)}>
                        {c === 'monthly' ? 'Monthly' : 'Yearly'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hosting includes */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">What's included</label>
                  {form.hosting.includes.map((inc, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        placeholder={`Feature ${i + 1}`}
                        value={inc}
                        onChange={e => updateHostingInclude(i, e.target.value)}
                        className="flex-1 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
                      <button
                        onClick={() => removeHostingInclude(i)}
                        className="p-2 rounded-xl text-lab-muted hover:text-red-500 transition-all">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addHostingInclude}
                    className="flex items-center gap-1.5 text-xs font-medium text-[#6366f1] hover:text-[#5254cc] transition-all">
                    <Plus size={12} /> Add feature
                  </button>
                </div>
              </div>

              {/* Other Subscriptions */}
              <div className="space-y-3">
                <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Other Subscriptions</label>
                {form.otherSubs.map((sub, si) => (
                  <div key={si}
                    className="rounded-xl p-4 space-y-3 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Service name (e.g. Cloudinary)"
                        value={sub.name}
                        onChange={e => updateSub(si, 'name', e.target.value)}
                        className="flex-1 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
                      <button
                        onClick={() => removeSub(si)}
                        className="p-2 rounded-xl text-lab-muted hover:text-red-500 transition-all">
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Price"
                        value={sub.price}
                        onChange={e => updateSub(si, 'price', e.target.value)}
                        className="flex-1 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
                      <div className="flex gap-1">
                        {['monthly', 'yearly'].map(c => (
                          <button key={c}
                            onClick={() => updateSub(si, 'cycle', c)}
                            className={`px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                              sub.cycle === c
                                ? 'border-[#6366f1]/50 bg-[#6366f1]/10 dark:bg-[#6366f1]/20 text-[#6366f1]'
                                : 'border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
                            }`}>
                            {c === 'monthly' ? 'Mo' : 'Yr'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Sub offers */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">What's offered</label>
                      {sub.offers.map((offer, oi) => (
                        <div key={oi} className="flex gap-2">
                          <input
                            type="text"
                            placeholder={`Offer ${oi + 1}`}
                            value={offer}
                            onChange={e => updateSubOffer(si, oi, e.target.value)}
                            className="flex-1 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
                          <button
                            onClick={() => removeSubOffer(si, oi)}
                            className="p-2 rounded-xl text-lab-muted hover:text-red-500 transition-all">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => addSubOffer(si)}
                        className="flex items-center gap-1.5 text-xs font-medium text-[#6366f1] hover:text-[#5254cc] transition-all">
                        <Plus size={12} /> Add offer
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={addSub}
                  className="flex items-center gap-1.5 text-xs font-medium text-[#6366f1] hover:text-[#5254cc] transition-all">
                  <Plus size={12} /> Add subscription
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white text-xs font-medium transition-all disabled:opacity-40">
                  {saving ? 'Saving...' : 'Save Guard Setup'}
                </button>
                <button
                  onClick={() => setSelectedClient(null)}
                  className="px-4 py-2.5 rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted text-xs font-medium hover:text-lab-text dark:hover:text-lab-dark-text transition-all">
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}