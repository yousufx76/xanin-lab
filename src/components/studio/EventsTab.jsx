import { useState, useEffect } from 'react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore'
import { db } from '../../firebase'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2, CheckCircle, XCircle, Search, RefreshCw, X, Ticket, Users, Calendar } from 'lucide-react'

const ADMIN_EMAIL = 'xaninstudio@gmail.com'

export default function EventsTab() {
  const [events, setEvents] = useState([])
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('events')
  const [showCreate, setShowCreate] = useState(false)
  const [verifyCode, setVerifyCode] = useState('')
  const [verifyResult, setVerifyResult] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const [form, setForm] = useState({
    title: '',
    description: '',
    discount: '',
    limit: '',
    expiresAt: '',
    templateUrl: '',
  })

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [evSnap, cpSnap] = await Promise.all([
        getDocs(collection(db, 'events')),
        getDocs(collection(db, 'coupons')),
      ])
      setEvents(evSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setCoupons(cpSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const isExpired = (event) => {
    const limitHit = event.limit && getClaimedCount(event.id) >= event.limit
    const dateExpired = event.expiresAt && new Date(event.expiresAt) < new Date()
    return limitHit || dateExpired
  }

  const getClaimedCount = (eventId) => coupons.filter(c => c.eventId === eventId).length

  const handleCreate = async () => {
    if (!form.title || !form.discount) return
    setCreating(true)
    try {
      await addDoc(collection(db, 'events'), {
        title: form.title.trim(),
        description: form.description.trim(),
        discount: form.discount.trim(),
        limit: form.limit ? parseInt(form.limit) : null,
        expiresAt: form.expiresAt || null,
        templateUrl: form.templateUrl.trim() || null,
        createdAt: new Date().toISOString(),
        active: true,
      })
      setForm({ title: '', description: '', discount: '', limit: '', expiresAt: '', templateUrl: '' })
      setShowCreate(false)
      await fetchAll()
    } catch (e) {
      console.error(e)
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'events', id))
      setDeleteConfirm(null)
      await fetchAll()
    } catch (e) {
      console.error(e)
    }
  }

  const handleVerify = async () => {
    if (!verifyCode.trim()) return
    setVerifying(true)
    setVerifyResult(null)
    try {
      const snap = await getDocs(query(collection(db, 'coupons'), where('code', '==', verifyCode.trim().toUpperCase())))
      if (snap.empty) {
        setVerifyResult({ valid: false, message: 'Code not found. Invalid or never generated.' })
      } else {
        const coupon = { id: snap.docs[0].id, ...snap.docs[0].data() }
        if (coupon.redeemed) {
          setVerifyResult({ valid: false, message: 'This code has already been redeemed.', coupon })
        } else {
          setVerifyResult({ valid: true, message: 'Code is valid and ready to redeem.', coupon })
        }
      }
    } catch (e) {
      setVerifyResult({ valid: false, message: 'Error checking code. Try again.' })
    } finally {
      setVerifying(false)
    }
  }

  const handleRedeem = async () => {
    if (!verifyResult?.coupon) return
    try {
      await updateDoc(doc(db, 'coupons', verifyResult.coupon.id), {
        redeemed: true,
        redeemedAt: new Date().toISOString()
      })
      setVerifyResult(prev => ({
        ...prev,
        valid: false,
        message: 'Code marked as redeemed successfully.',
        redeemed: true
      }))
    } catch (e) {
      console.error(e)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <div className="w-5 h-5 border-2 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">Events & Coupons</h2>
          <p className="text-sm text-lab-muted mt-0.5">
            {events.length} events · {coupons.length} total claims
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchAll}
            className="p-2 rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition-all">
            <RefreshCw size={14} />
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white text-xs font-medium transition-all">
            <Plus size={14} /> New Event
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'events',  label: 'Events' },
          { key: 'claims',  label: 'Claims' },
          { key: 'verify',  label: 'Verify Code' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
              tab === t.key
                ? 'bg-[#6366f1] text-white'
                : 'bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={() => setShowCreate(false)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-2xl p-6 w-full max-w-lg space-y-4">

              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-lab-text dark:text-lab-dark-text">Create New Event</h3>
                <button
                  onClick={() => setShowCreate(false)}
                  className="p-2 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all">
                  <X size={14} />
                </button>
              </div>

              {[
                { key: 'title',       placeholder: 'Event title *',                          type: 'text' },
                { key: 'description', placeholder: 'Short description',                       type: 'text' },
                { key: 'discount',    placeholder: 'Discount label (e.g. 20% OFF) *',         type: 'text' },
                { key: 'limit',       placeholder: 'Claim limit (leave empty = unlimited)',    type: 'number' },
                { key: 'templateUrl', placeholder: 'Coupon template image URL (optional)',     type: 'text' },
              ].map(field => (
                <input
                  key={field.key}
                  type={field.type}
                  placeholder={field.placeholder}
                  value={form[field.key]}
                  onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                  className="w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
              ))}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider">
                  Expiry Date (optional)
                </label>
                <input
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={e => setForm(prev => ({ ...prev, expiresAt: e.target.value }))}
                  className="w-full bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text focus:outline-none focus:border-[#6366f1] transition-all" />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleCreate}
                  disabled={creating || !form.title || !form.discount}
                  className="flex-1 py-2.5 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white text-xs font-medium transition-all disabled:opacity-40">
                  {creating ? 'Creating...' : 'Create Event'}
                </button>
                <button
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2.5 rounded-xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-lab-muted text-xs font-medium hover:text-lab-text dark:hover:text-lab-dark-text transition-all">
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Events Tab */}
      {tab === 'events' && (
        <div className="space-y-4">
          {events.length === 0 && (
            <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <p className="text-sm text-lab-muted">No events yet.</p>
            </div>
          )}
          {events.map(event => {
            const expired = isExpired(event)
            const claimed = getClaimedCount(event.id)
            return (
              <div key={event.id}
                className={`rounded-2xl p-5 bg-white dark:bg-lab-dark-card border transition-all ${
                  expired
                    ? 'border-lab-border dark:border-lab-dark-border opacity-60'
                    : 'border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30'
                }`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        expired
                          ? 'text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border'
                          : 'text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20'
                      }`}>
                        {expired ? 'Expired' : 'Active'}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-lab-muted">
                        <Users size={11} />
                        {claimed}{event.limit ? `/${event.limit}` : ''} claimed
                      </span>
                    </div>

                    <h3 className="font-semibold text-lab-text dark:text-lab-dark-text mb-0.5">{event.title}</h3>
                    {event.description && (
                      <p className="text-xs text-lab-muted mb-2">{event.description}</p>
                    )}
                    <p className={`text-lg font-bold ${expired ? 'text-lab-muted' : 'text-[#6366f1]'}`}>
                      {event.discount}
                    </p>
                    {event.expiresAt && (
                      <div className="flex items-center gap-1 mt-1.5 text-xs text-lab-muted">
                        <Calendar size={11} />
                        Expires: {new Date(event.expiresAt).toLocaleDateString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setDeleteConfirm(event.id)}
                    className="p-2 rounded-xl bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-red-500 hover:border-red-200 dark:hover:border-red-500/30 transition-all">
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Delete confirm */}
                <AnimatePresence>
                  {deleteConfirm === event.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4 pt-4 border-t border-lab-border dark:border-lab-dark-border flex items-center gap-3">
                      <p className="text-xs text-lab-muted flex-1">
                        Delete this event? Claims will remain in Firestore.
                      </p>
                      <button
                        onClick={() => handleDelete(event.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all">
                        Delete
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-lab-muted bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition-all">
                        Cancel
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      )}

      {/* Claims Tab */}
      {tab === 'claims' && (
        <div className="space-y-3">
          {coupons.length === 0 && (
            <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              <p className="text-sm text-lab-muted">No claims yet.</p>
            </div>
          )}
          {[...coupons]
            .sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt))
            .map(coupon => (
              <div key={coupon.id}
                className="rounded-2xl p-4 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="flex items-center gap-1.5 text-sm font-mono font-semibold text-lab-text dark:text-lab-dark-text tracking-widest">
                        <Ticket size={13} className="text-[#6366f1]" />
                        {coupon.code}
                      </span>
                      {coupon.redeemed && (
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20">
                          Redeemed
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-lab-muted">{coupon.eventTitle}</p>
                    {coupon.usernames && (
                      <div className="flex gap-3 mt-1 flex-wrap">
                        {Object.entries(coupon.usernames).map(([platform, username]) =>
                          username && (
                            <span key={platform} className="text-xs text-lab-muted">
                              {platform}: {username}
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-lab-muted">
                    {new Date(coupon.claimedAt).toLocaleDateString('en-GB', {
                      day: '2-digit', month: 'short', year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Verify Tab */}
      {tab === 'verify' && (
        <div className="max-w-md space-y-4">
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">
            Enter a coupon code to verify
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter code (e.g. XK7R2A)"
              value={verifyCode}
              onChange={e => setVerifyCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleVerify()}
              className="flex-1 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 text-sm font-mono tracking-widest text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
            <button
              onClick={handleVerify}
              disabled={verifying || !verifyCode.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white transition-all disabled:opacity-40">
              <Search size={16} />
            </button>
          </div>

          <AnimatePresence>
            {verifyResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`rounded-2xl border p-5 space-y-3 ${
                  verifyResult.valid
                    ? 'border-green-200 dark:border-green-500/20 bg-green-50 dark:bg-green-500/5'
                    : 'border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/5'
                }`}>
                <div className="flex items-center gap-2">
                  {verifyResult.valid
                    ? <CheckCircle size={16} className="text-green-600 dark:text-green-400" />
                    : <XCircle size={16} className="text-red-600 dark:text-red-400" />
                  }
                  <p className={`text-sm font-medium ${
                    verifyResult.valid
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}>
                    {verifyResult.message}
                  </p>
                </div>

                {verifyResult.coupon && (
                  <div className="space-y-1 text-xs text-lab-muted">
                    <p>Event: {verifyResult.coupon.eventTitle}</p>
                    <p>Claimed: {new Date(verifyResult.coupon.claimedAt).toLocaleDateString('en-GB', {
                      day: '2-digit', month: 'short', year: 'numeric'
                    })}</p>
                    {verifyResult.coupon.usernames && Object.entries(verifyResult.coupon.usernames).map(([p, u]) =>
                      u && <p key={p}>{p}: {u}</p>
                    )}
                  </div>
                )}

                {verifyResult.valid && !verifyResult.redeemed && (
                  <button
                    onClick={handleRedeem}
                    className="w-full py-2.5 rounded-xl text-xs font-medium text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:bg-green-100 dark:hover:bg-green-500/20 transition-all">
                    Mark as Redeemed
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

    </div>
  )
}