import { useState, useEffect } from "react"
import { db } from "../../firebase"
import { collection, addDoc, getDocs, deleteDoc, doc, getDoc, setDoc } from "firebase/firestore"
import { motion } from "framer-motion"
import { Star, Upload, X } from "lucide-react"

const CLOUD_NAME = "dw0oqo2eu"
const UPLOAD_PRESET = "xaninxz_uploads"

export default function TeamTab({ members = [], fetchAll }) {
  const [fields, setFields] = useState([])
  const [mName, setMName] = useState("")
  const [mEmail, setMEmail] = useState("")
  const [mRole, setMRole] = useState("")
  const [mField, setMField] = useState("")
  const [mBio, setMBio] = useState("")
  const [mActive, setMActive] = useState(true)
  const [mPfp, setMPfp] = useState(null)
  const [mCover, setMCover] = useState(null)
  const [uploading, setUploading] = useState(false)

  const [founder, setFounder] = useState(null)
  const [fBio, setFBio] = useState("")
  const [fPfp, setFPfp] = useState(null)
  const [fCover, setFCover] = useState(null)
  const [fSaving, setFSaving] = useState(false)

  useEffect(() => {
    fetchFields()
    fetchFounder()
  }, [])

  async function fetchFields() {
    try {
      const snap = await getDocs(collection(db, "fields"))
      setFields(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (err) { console.error("Error fetching fields:", err) }
  }

  async function fetchFounder() {
    try {
      const snap = await getDoc(doc(db, "team", "kaizo"))
      if (snap.exists()) {
        const data = snap.data()
        setFounder(data)
        setFBio(data.bio || "")
      }
    } catch (err) { console.error(err) }
  }

  async function uploadImage(file) {
    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("upload_preset", UPLOAD_PRESET)
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: "POST", body: formData }
      )
      const data = await res.json()
      if (data.secure_url) return data.secure_url
      return ""
    } catch (err) { console.error("Image upload failed", err); return "" }
  }

  async function saveFounder() {
    setFSaving(true)
    try {
      let pfpUrl = founder?.pfp || ""
      let coverUrl = founder?.cover || ""
      if (fPfp) pfpUrl = (await uploadImage(fPfp)) || pfpUrl
      if (fCover) coverUrl = (await uploadImage(fCover)) || coverUrl
      await setDoc(doc(db, "team", "kaizo"), {
        name: "Yousuf Hasan",
        displayName: "Master Kaizo",
        role: "founder",
        bio: fBio,
        pfp: pfpUrl,
        cover: coverUrl,
      }, { merge: true })
      await fetchFounder()
      setFPfp(null)
      setFCover(null)
    } catch (err) { console.error(err) }
    finally { setFSaving(false) }
  }

  async function addMember() {
    if (!mName || !mEmail || !mField) return
    setUploading(true)
    try {
      let pfpUrl = ""
      let coverUrl = ""
      if (mPfp) pfpUrl = (await uploadImage(mPfp)) || ""
      if (mCover) coverUrl = (await uploadImage(mCover)) || ""
      await addDoc(collection(db, "team"), {
        name: mName,
        email: mEmail,
        role: mRole || "",
        field: mField,
        bio: mBio || "",
        active: mActive,
        pfp: pfpUrl,
        cover: coverUrl,
        createdAt: new Date().toISOString(),
      })
      setMName(""); setMEmail(""); setMRole(""); setMField("")
      setMBio(""); setMActive(true); setMPfp(null); setMCover(null)
      if (fetchAll) fetchAll()
    } catch (err) { console.error("Error adding member:", err) }
    finally { setUploading(false) }
  }

  async function deleteMember(id) {
    try {
      await deleteDoc(doc(db, "team", id))
      if (fetchAll) fetchAll()
    } catch (err) { console.error("Error deleting member:", err) }
  }

  const inputClass = "w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text placeholder-lab-muted/50 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
  const selectClass = "w-full rounded-xl px-4 py-3 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"

  return (
    <div>

      {/* Founder Profile Edit */}
      <div className="rounded-2xl p-6 mb-8 bg-white dark:bg-lab-dark-card border border-amber-200 dark:border-amber-500/20">
        <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-5">Founder Profile</p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Founder PFP */}
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Profile Picture</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition bg-amber-50 dark:bg-amber-500/5 border-2 border-dashed border-amber-200 dark:border-amber-500/25 hover:border-amber-300 dark:hover:border-amber-500/40">
              <input type="file" accept="image/*" className="hidden"
                onChange={e => setFPfp(e.target.files[0])} />
              {founder?.pfp && !fPfp
                ? <img src={founder.pfp} alt="pfp" className="w-full h-full object-cover rounded-xl" />
                : fPfp
                  ? <p className="text-amber-500 text-xs px-2 text-center truncate">{fPfp.name}</p>
                  : <div className="flex flex-col items-center gap-1">
                      <Upload size={16} className="text-amber-400" />
                      <p className="text-xs text-lab-muted">Upload PFP</p>
                    </div>
              }
            </label>
          </div>

          {/* Founder Cover */}
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Cover Image</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition bg-amber-50 dark:bg-amber-500/5 border-2 border-dashed border-amber-200 dark:border-amber-500/25 hover:border-amber-300 dark:hover:border-amber-500/40">
              <input type="file" accept="image/*" className="hidden"
                onChange={e => setFCover(e.target.files[0])} />
              {founder?.cover && !fCover
                ? <img src={founder.cover} alt="cover" className="w-full h-full object-cover rounded-xl" />
                : fCover
                  ? <p className="text-amber-500 text-xs px-2 text-center truncate">{fCover.name}</p>
                  : <div className="flex flex-col items-center gap-1">
                      <Upload size={16} className="text-amber-400" />
                      <p className="text-xs text-lab-muted">Upload Cover</p>
                    </div>
              }
            </label>
          </div>
        </div>

        <textarea
          placeholder="Bio — short description about Master Kaizo..."
          value={fBio}
          onChange={e => setFBio(e.target.value)}
          rows={3}
          className={inputClass + " resize-none mb-4"}
        />

        <button onClick={saveFounder} disabled={fSaving}
          className="flex items-center gap-2 text-sm font-medium px-6 py-3 rounded-xl transition disabled:opacity-40 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 hover:border-amber-300 dark:hover:border-amber-500/50">
          <Star size={14} />
          {fSaving ? "Saving..." : "Save Founder Profile"}
        </button>
      </div>

      {/* Add Member Form */}
      <div className="rounded-2xl p-6 mb-8 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-5">Add Team Member</p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* Member PFP */}
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Profile Picture</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition bg-lab-bg dark:bg-lab-dark-bg border-2 border-dashed border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/40">
              <input type="file" accept="image/*" className="hidden"
                onChange={e => setMPfp(e.target.files[0])} />
              {mPfp
                ? <p className="text-[#6366f1] text-xs px-2 text-center truncate">{mPfp.name}</p>
                : <div className="flex flex-col items-center gap-1">
                    <Upload size={16} className="text-lab-muted" />
                    <p className="text-xs text-lab-muted">Upload PFP</p>
                  </div>
              }
            </label>
          </div>

          {/* Member Cover */}
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-2">Cover Image</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition bg-lab-bg dark:bg-lab-dark-bg border-2 border-dashed border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/40">
              <input type="file" accept="image/*" className="hidden"
                onChange={e => setMCover(e.target.files[0])} />
              {mCover
                ? <p className="text-[#6366f1] text-xs px-2 text-center truncate">{mCover.name}</p>
                : <div className="flex flex-col items-center gap-1">
                    <Upload size={16} className="text-lab-muted" />
                    <p className="text-xs text-lab-muted">Upload Cover</p>
                  </div>
              }
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <input placeholder="Full Name" value={mName} onChange={e => setMName(e.target.value)} className={inputClass} />
          <input placeholder="Email Address" value={mEmail} onChange={e => setMEmail(e.target.value)} className={inputClass} />
          <input placeholder="Role Title (e.g. Lead Developer)" value={mRole} onChange={e => setMRole(e.target.value)} className={inputClass} />
          <select value={mField} onChange={e => setMField(e.target.value)} className={selectClass}>
            <option value="">Select Field Tag</option>
            {fields.map(f => (
              <option key={f.id} value={f.name}>{f.name}</option>
            ))}
          </select>
          <select value={String(mActive)} onChange={e => setMActive(e.target.value === "true")} className={selectClass}>
            <option value="true">Active</option>
            <option value="false">Away</option>
          </select>
        </div>

        <textarea
          placeholder="Bio — short description about this member..."
          value={mBio}
          onChange={e => setMBio(e.target.value)}
          rows={3}
          className={inputClass + " resize-none mb-4"}
        />

        <button onClick={addMember} disabled={uploading || !mName || !mEmail || !mField}
          className="bg-[#6366f1] hover:bg-[#5254cc] text-white text-sm font-medium px-6 py-3 rounded-xl transition disabled:opacity-40">
          {uploading ? "Uploading..." : "+ Add Member"}
        </button>
      </div>

      {/* Team Roster */}
      <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">Team Roster</p>
      {members.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-sm text-lab-muted">No team members yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {members.map((m, i) => (
            <motion.div key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">

              {/* Cover */}
              <div className="h-20 w-full relative"
                style={{
                  background: m.cover
                    ? `url(${m.cover}) center/cover`
                    : "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(99,102,241,0.04))"
                }}>
                <div className="absolute inset-0 bg-black/10 dark:bg-black/30" />
              </div>

              <div className="p-5 flex items-start gap-4 -mt-8 relative">
                {/* Avatar */}
                <div className="w-16 h-16 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center bg-lab-bg dark:bg-lab-dark-bg border-4 border-white dark:border-lab-dark-card shadow-md">
                  {m.pfp
                    ? <img src={m.pfp} alt={m.name} className="w-full h-full object-cover" />
                    : <span className="text-lab-text dark:text-lab-dark-text text-2xl font-bold uppercase">{m.name?.[0]}</span>
                  }
                </div>

                <div className="flex-1 pt-8">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-bold text-lab-text dark:text-lab-dark-text">{m.name}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-lg text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20">
                      {m.field}
                    </span>
                  </div>
                  <p className="text-sm text-lab-muted">{m.role}</p>
                  {m.bio && <p className="text-xs text-lab-muted mt-2 leading-relaxed italic">"{m.bio}"</p>}
                </div>

                <div className="pt-8">
                  <button onClick={() => deleteMember(m.id)}
                    className="p-1.5 rounded-lg text-lab-muted hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition">
                    <X size={13} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}