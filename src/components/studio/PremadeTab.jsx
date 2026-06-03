import { useState, useEffect } from 'react'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore'
import { db } from '../../firebase'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash2, Edit2, Eye, ShoppingBag, X, Check, Upload, Globe, ChevronDown, ChevronUp } from 'lucide-react'

const CLOUD_NAME = 'dw0oqo2eu'
const UPLOAD_PRESET = 'xaninxz_uploads'
const CATEGORIES = ['Portfolio', 'Business', 'E-commerce', 'Other']

async function uploadToCloudinary(file) {
  const form = new FormData()
  form.append('file', file)
  form.append('upload_preset', UPLOAD_PRESET)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: form })
  const data = await res.json()
  return data.secure_url
}

const emptyForm = {
  title: '',
  description: '',
  category: 'Portfolio',
  price: '',
  features: '',
  stack: '',
  thumbnail: '',
  images: [],
  liveUrl: '',
}

export default function PremadeTab() {
  const [works, setWorks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [uploadingThumb, setUploadingThumb] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [expandedId, setExpandedId] = useState(null)

  const fetch = async () => {
    setLoading(true)
    try {
      const snap = await getDocs(query(collection(db, 'premade'), orderBy('createdAt', 'desc')))
      setWorks(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  useEffect(() => { fetch() }, [])

  const openAdd = () => {
    setEditId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (work) => {
    setEditId(work.id)
    setForm({
      title: work.title || '',
      description: work.description || '',
      category: work.category || 'Portfolio',
      price: work.price?.toString() || '',
      features: (work.features || []).join('\n'),
      stack: (work.stack || []).join(', '),
      thumbnail: work.thumbnail || '',
      images: work.images || [],
      liveUrl: work.liveUrl || '',
    })
    setShowForm(true)
  }

  const handleThumbUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadingThumb(true)
    try {
      const url = await uploadToCloudinary(file)
      setForm(f => ({ ...f, thumbnail: url }))
    } catch { }
    setUploadingThumb(false)
  }

  const handleImagesUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploadingImages(true)
    try {
      const urls = await Promise.all(files.map(uploadToCloudinary))
      setForm(f => ({ ...f, images: [...f.images, ...urls] }))
    } catch { }
    setUploadingImages(false)
  }

  const removeImage = (idx) => {
    setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))
  }

  const handleSave = async () => {
    if (!form.title.trim() || !form.price) return
    setSaving(true)
    try {
      const data = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        price: parseInt(form.price),
        features: form.features.split('\n').map(f => f.trim()).filter(Boolean),
        stack: form.stack.split(',').map(s => s.trim()).filter(Boolean),
        thumbnail: form.thumbnail,
        images: form.images,
        liveUrl: form.liveUrl.trim(),
      }

      if (editId) {
        await updateDoc(doc(db, 'premade', editId), data)
      } else {
        await addDoc(collection(db, 'premade'), {
          ...data,
          clickCount: 0,
          purchaseCount: 0,
          createdAt: serverTimestamp(),
        })
      }
      setShowForm(false)
      setEditId(null)
      setForm(emptyForm)
      await fetch()
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'premade', id))
      setDeleteConfirm(null)
      await fetch()
    } catch (e) { console.error(e) }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-lab-text dark:text-lab-dark-text">Premade Sites</h2>
          <p className="text-sm text-lab-muted">{works.length} site{works.length !== 1 ? 's' : ''} listed</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white transition-colors"
          style={{ background: '#6366f1' }}
        >
          <Plus size={16} /> Add Site
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl animate-pulse bg-lab-border dark:bg-lab-dark-border" />
          ))}
        </div>
      ) : works.length === 0 ? (
        <div className="rounded-xl p-12 text-center border border-lab-border dark:border-lab-dark-border">
          <Globe size={32} className="text-lab-muted mx-auto mb-3 opacity-30" />
          <p className="text-lab-muted text-sm">No premade sites yet. Add your first one.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {works.map(work => (
            <div key={work.id} className="rounded-xl border border-lab-border dark:border-lab-dark-border bg-white dark:bg-lab-dark-card overflow-hidden">

              {/* Main row */}
              <div className="flex items-center gap-4 p-4">
                {/* Thumbnail */}
                <div className="w-16 h-12 rounded-lg overflow-hidden flex-shrink-0"
                  style={{ background: 'rgba(99,102,241,0.08)' }}>
                  {work.thumbnail
                    ? <img src={work.thumbnail} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center">
                        <Globe size={18} className="text-[#6366f1] opacity-40" />
                      </div>
                  }
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text truncate">{work.title}</p>
                    <span className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}>
                      {work.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-bold text-[#6366f1]">৳{work.price?.toLocaleString()}</p>
                    <span className="text-lab-muted text-xs flex items-center gap-1">
                      <Eye size={10} /> {work.clickCount || 0}
                    </span>
                    <span className="text-lab-muted text-xs flex items-center gap-1">
                      <ShoppingBag size={10} /> {work.purchaseCount || 0}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => setExpandedId(expandedId === work.id ? null : work.id)}
                    className="p-2 rounded-lg text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition-colors hover:bg-lab-border dark:hover:bg-lab-dark-border"
                  >
                    {expandedId === work.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  <button
                    onClick={() => openEdit(work)}
                    className="p-2 rounded-lg text-lab-muted hover:text-[#6366f1] transition-colors hover:bg-lab-border dark:hover:bg-lab-dark-border"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(work.id)}
                    className="p-2 rounded-lg text-lab-muted hover:text-red-500 transition-colors hover:bg-lab-border dark:hover:bg-lab-dark-border"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Expanded details */}
              <AnimatePresence>
                {expandedId === work.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 border-t border-lab-border dark:border-lab-dark-border pt-4">
                      <p className="text-sm text-lab-muted mb-3">{work.description}</p>

                      {/* Live Preview Link */}
                      {work.liveUrl && (
                        <a
                          href={work.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-[#6366f1] hover:underline mb-3"
                        >
                          <Globe size={14} /> Visit Live Site →
                        </a>
                      )}

                      {/* Images */}
                      {work.images?.length > 0 && (
                        <div className="flex gap-2 flex-wrap mb-3">
                          {work.images.map((img, i) => (
                            <img key={i} src={img} alt="" className="w-20 h-14 object-cover rounded-lg" />
                          ))}
                        </div>
                      )}

                      {/* Features */}
                      {work.features?.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs text-lab-muted uppercase tracking-wider mb-2">Features</p>
                          <div className="grid grid-cols-2 gap-1">
                            {work.features.map((f, i) => (
                              <div key={i} className="flex items-center gap-1.5">
                                <Check size={10} className="text-[#6366f1]" />
                                <p className="text-xs text-lab-muted">{f}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Stack */}
                      {work.stack?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {work.stack.map((s, i) => (
                            <span key={i} className="text-[10px] px-2 py-1 rounded-full"
                              style={{ background: 'rgba(99,102,241,0.08)', color: '#6366f1' }}>
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}

      {/* ── ADD/EDIT FORM MODAL ── */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4 py-8 overflow-y-auto"
            onClick={() => setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-semibold text-lab-text dark:text-lab-dark-text">
                  {editId ? 'Edit Site' : 'Add Premade Site'}
                </h3>
                <button onClick={() => setShowForm(false)} className="text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Modern Portfolio Site"
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Description</label>
                  <textarea
                    placeholder="Short description of the site..."
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    rows={2}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors resize-none"
                  />
                </div>

                {/* Category + Price */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Category</label>
                    <select
                      value={form.category}
                      onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Price (৳)</label>
                    <input
                      type="number"
                      placeholder="e.g. 5000"
                      value={form.price}
                      onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors"
                    />
                  </div>
                </div>

                {/* Features */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Features (one per line)</label>
                  <textarea
                    placeholder={"Mobile Responsive\nFirebase Backend\nAdmin Panel"}
                    value={form.features}
                    onChange={e => setForm(f => ({ ...f, features: e.target.value }))}
                    rows={4}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors resize-none font-mono"
                  />
                </div>

                {/* Stack */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Tech Stack (comma separated)</label>
                  <input
                    type="text"
                    placeholder="React, Firebase, Tailwind CSS, Framer Motion"
                    value={form.stack}
                    onChange={e => setForm(f => ({ ...f, stack: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors"
                  />
                </div>

                {/* Live URL */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Live Preview URL</label>
                  <input
                    type="text"
                    placeholder="https://example.vercel.app"
                    value={form.liveUrl}
                    onChange={e => setForm(f => ({ ...f, liveUrl: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border outline-none focus:border-[#6366f1] transition-colors"
                  />
                </div>

                {/* Thumbnail */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Thumbnail</label>
                  {form.thumbnail && (
                    <img src={form.thumbnail} alt="" className="w-full h-32 object-cover rounded-lg mb-2" />
                  )}
                  <label className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-lab-border dark:border-lab-dark-border cursor-pointer hover:border-[#6366f1] transition-colors">
                    <Upload size={14} className="text-lab-muted" />
                    <span className="text-sm text-lab-muted">{uploadingThumb ? 'Uploading...' : 'Upload thumbnail'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleThumbUpload} disabled={uploadingThumb} />
                  </label>
                </div>

                {/* Gallery Images */}
                <div>
                  <label className="text-xs text-lab-muted uppercase tracking-wider mb-1.5 block">Gallery Images</label>
                  {form.images.length > 0 && (
                    <div className="flex gap-2 flex-wrap mb-2">
                      {form.images.map((img, i) => (
                        <div key={i} className="relative">
                          <img src={img} alt="" className="w-20 h-14 object-cover rounded-lg" />
                          <button
                            onClick={() => removeImage(i)}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white"
                            style={{ background: '#ef4444' }}
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <label className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-lab-border dark:border-lab-dark-border cursor-pointer hover:border-[#6366f1] transition-colors">
                    <Upload size={14} className="text-lab-muted" />
                    <span className="text-sm text-lab-muted">{uploadingImages ? 'Uploading...' : 'Upload images (multi-select ok)'}</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleImagesUpload} disabled={uploadingImages} />
                  </label>
                </div>
              </div>

              {/* Save button */}
              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={handleSave}
                  disabled={saving || !form.title.trim() || !form.price}
                  className="flex-1 py-2.5 rounded-lg text-sm text-white font-medium transition-all disabled:opacity-40"
                  style={{ background: '#6366f1' }}
                >
                  {saving ? 'Saving...' : editId ? 'Save Changes' : 'Add Site'}
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 rounded-lg text-sm text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── DELETE CONFIRM ── */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border"
            >
              <h3 className="text-base font-semibold text-lab-text dark:text-lab-dark-text mb-2">Delete this site?</h3>
              <p className="text-sm text-lab-muted mb-5">This action cannot be undone.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="flex-1 py-2.5 rounded-lg text-sm text-white font-medium bg-red-500 hover:bg-red-600 transition"
                >
                  Delete
                </button>
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-2.5 rounded-lg text-sm text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition"
                >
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