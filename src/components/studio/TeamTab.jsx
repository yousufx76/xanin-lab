import { useState, useEffect } from "react"
import { db } from "../../firebase"
import { collection, addDoc, getDocs, deleteDoc, doc, getDoc, setDoc } from "firebase/firestore"
import { motion } from "framer-motion"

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
  
  // Founder states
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
      setFields(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.error("Error fetching fields:", err)
    }
  }

  async function fetchFounder() {
    try {
      const snap = await getDoc(doc(db, "team", "kaizo"))
      if (snap.exists()) {
        const data = snap.data()
        setFounder(data)
        setFBio(data.bio || "")
      }
    } catch (err) { 
      console.error(err) 
    }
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
    } catch (err) {
      console.error("Image upload failed", err)
      return ""
    }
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
      setFPfp(null); 
      setFCover(null)
    } catch (err) { 
      console.error(err) 
    }
    finally { 
      setFSaving(false) 
    }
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

      // Reset form
      setMName(""); setMEmail(""); setMRole(""); setMField("")
      setMBio(""); setMActive(true); setMPfp(null); setMCover(null)

      if (fetchAll) fetchAll()
    } catch (err) {
      console.error("Error adding member:", err)
    } finally {
      setUploading(false)
    }
  }

  async function deleteMember(id) {
    try {
      await deleteDoc(doc(db, "team", id))
      if (fetchAll) fetchAll()
    } catch (err) {
      console.error("Error deleting member:", err)
    }
  }

  return (
    <div>
      {/* Founder Profile Edit */}
      <div className="rounded-2xl p-6 mb-8"
        style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(234,179,8,0.2)" }}>
        <p className="font-mono-lab text-xs tracking-widest mb-6" style={{ color: "#eab308" }}>// FOUNDER PROFILE</p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-2">// PROFILE PICTURE</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition hover:bg-yellow-500/10"
              style={{ background: "rgba(234,179,8,0.05)", border: "2px dashed rgba(234,179,8,0.25)" }}>
              <input type="file" accept="image/*" className="hidden"
                onChange={(e) => setFPfp(e.target.files[0])} />
              {founder?.pfp && !fPfp
                ? <img src={founder.pfp} alt="pfp" className="w-full h-full object-cover rounded-xl" />
                : fPfp
                  ? <p className="font-mono-lab text-yellow-500 text-[10px] px-2 text-center truncate">{fPfp.name}</p>
                  : <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// UPLOAD PFP</p>}
            </label>
          </div>
          <div>
            <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-2">// COVER IMAGE</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition hover:bg-yellow-500/10"
              style={{ background: "rgba(234,179,8,0.05)", border: "2px dashed rgba(234,179,8,0.25)" }}>
              <input type="file" accept="image/*" className="hidden"
                onChange={(e) => setFCover(e.target.files[0])} />
              {founder?.cover && !fCover
                ? <img src={founder.cover} alt="cover" className="w-full h-full object-cover rounded-xl" />
                : fCover
                  ? <p className="font-mono-lab text-yellow-500 text-[10px] px-2 text-center truncate">{fCover.name}</p>
                  : <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// UPLOAD COVER</p>}
            </label>
          </div>
        </div>

        <textarea
          placeholder="Bio — short description about Master Kaizo..."
          value={fBio}
          onChange={(e) => setFBio(e.target.value)}
          rows={3}
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-4 resize-none focus:outline-none"
          style={{ borderColor: "rgba(234,179,8,0.2)" }}
        />

        <button onClick={saveFounder} disabled={fSaving}
          className="font-bold tracking-widest text-sm px-6 py-3 rounded-xl transition disabled:opacity-40"
          style={{ background: "rgba(234,179,8,0.15)", border: "1px solid rgba(234,179,8,0.35)", color: "#eab308" }}>
          {fSaving ? "// SAVING..." : "★ SAVE FOUNDER PROFILE"}
        </button>
      </div>

      {/* Add Member Form */}
      <div className="rounded-2xl p-6 mb-8 glow-border" style={{ background: "rgba(10,10,20,0.8)" }}>
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-6">// ADD TEAM MEMBER</p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          {/* PFP Upload */}
          <div>
            <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-2">// PROFILE PICTURE</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition hover:bg-indigo-500/10"
              style={{ background: "rgba(99,102,241,0.05)", border: "2px dashed rgba(99,102,241,0.3)" }}>
              <input type="file" accept="image/*" className="hidden"
                onChange={(e) => setMPfp(e.target.files[0])} />
              {mPfp ? (
                <div className="text-center px-2">
                  <p className="font-mono-lab text-[#6366f1] text-[10px] mb-1">// SELECTED</p>
                  <p className="text-white text-xs truncate w-full">{mPfp.name}</p>
                </div>
              ) : (
                <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// UPLOAD PFP</p>
              )}
            </label>
          </div>

          {/* Cover Upload */}
          <div>
            <p className="font-mono-lab text-gray-500 text-xs tracking-widest mb-2">// COVER IMAGE</p>
            <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer transition hover:bg-indigo-500/10"
              style={{ background: "rgba(99,102,241,0.05)", border: "2px dashed rgba(99,102,241,0.3)" }}>
              <input type="file" accept="image/*" className="hidden"
                onChange={(e) => setMCover(e.target.files[0])} />
              {mCover ? (
                <div className="text-center px-2">
                  <p className="font-mono-lab text-[#6366f1] text-[10px] mb-1">// SELECTED</p>
                  <p className="text-white text-xs truncate w-full">{mCover.name}</p>
                </div>
              ) : (
                <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// UPLOAD COVER</p>
              )}
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <input placeholder="Full Name" value={mName} onChange={(e) => setMName(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1]" />
          <input placeholder="Email Address" value={mEmail} onChange={(e) => setMEmail(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1]" />
          <input placeholder="Role Title (e.g. Lead Developer)" value={mRole} onChange={(e) => setMRole(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1]" />
          
          <select value={mField} onChange={(e) => setMField(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1]">
            <option value="">Select Field Tag</option>
            {fields.map((f) => (
              <option key={f.id} value={f.name}>{f.name}</option>
            ))}
          </select>
          
          <select value={String(mActive)} onChange={(e) => setMActive(e.target.value === "true")}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#6366f1]">
            <option value="true">Active</option>
            <option value="false">Away</option>
          </select>
        </div>

        <textarea
          placeholder="Bio — short description about this member..."
          value={mBio}
          onChange={(e) => setMBio(e.target.value)}
          rows={3}
          className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white mb-4 resize-none focus:outline-none focus:border-[#6366f1]"
        />

        <button onClick={addMember} disabled={uploading || !mName || !mEmail || !mField}
          className="bg-[#6366f1] hover:bg-indigo-500 text-white font-bold tracking-widest text-sm px-6 py-3 rounded-xl transition disabled:opacity-40">
          {uploading ? "// UPLOADING..." : "+ ADD MEMBER"}
        </button>
      </div>

      {/* Roster List */}
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// TEAM ROSTER</p>
      {members.length === 0 ? (
        <div className="rounded-2xl p-10 text-center" style={{ background: "rgba(99,102,241,0.03)", border: "1px solid rgba(99,102,241,0.1)" }}>
          <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO TEAM MEMBERS YET</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {members.map((m, i) => (
            <motion.div key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl overflow-hidden border border-gray-800 bg-[#0a0a14]">
              
              <div className="h-20 w-full relative"
                style={{
                  background: m.cover
                    ? `url(${m.cover}) center/cover`
                    : "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(99,102,241,0.05))"
                }}>
                <div className="absolute inset-0 bg-black/30" />
              </div>

              <div className="p-5 flex items-start gap-4 -mt-8 relative">
                <div className="w-16 h-16 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center bg-gray-900"
                  style={{ border: "3px solid #0a0a14", boxShadow: "0 0 15px rgba(99,102,241,0.3)" }}>
                  {m.pfp ? (
                    <img src={m.pfp} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-2xl font-bold uppercase">{m.name?.[0]}</span>
                  )}
                </div>

                <div className="flex-1 pt-8">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="text-white font-bold text-lg tracking-wide">{m.name}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-lg text-[#6366f1] bg-[#6366f1]/10 border border-[#6366f1]/20">
                      {m.field}
                    </span>
                  </div>
                  <p className="text-gray-500 text-sm">{m.role}</p>
                  {m.bio && <p className="text-gray-400 text-xs mt-2 leading-relaxed italic">"{m.bio}"</p>}
                </div>

                <div className="flex flex-col items-end gap-2 pt-8">
                  <button onClick={() => deleteMember(m.id)}
                    className="text-gray-600 hover:text-red-400 text-[11px] transition">
                    Remove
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