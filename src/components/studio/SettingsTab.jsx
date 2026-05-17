import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, getDocs, doc, updateDoc, getDoc, setDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import xenaStrict from "../../assets/strict.png"
import xenaFocused from "../../assets/focused.png"

function generateCode() {
  return String(Math.floor(1000 + Math.random() * 9000))
}

function CodeField({ code, onChange, onSave, onToggle, enabled, label, sublabel }) {
  const [revealed, setRevealed] = useState(false)
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(code || "")
  const [saved, setSaved] = useState(false)

  function handleSave() {
    if (!val.trim()) return
    onSave(val.trim())
    setEditing(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="rounded-2xl p-5"
      style={{ background: "rgba(10,10,20,0.8)", border: "1px solid rgba(99,102,241,0.12)" }}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="font-lab text-white font-bold tracking-wide text-sm">{label}</p>
          {sublabel && <p className="font-mono-lab text-gray-600 text-xs mt-0.5">{sublabel}</p>}
        </div>
        {onToggle && (
          <button
            onClick={onToggle}
            className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
            style={{
              background: enabled ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)",
              border: `1px solid ${enabled ? "rgba(74,222,128,0.25)" : "rgba(248,113,113,0.25)"}`,
              color: enabled ? "#4ade80" : "#f87171",
            }}
          >
            {enabled ? "ACTIVE" : "DISABLED"}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {editing ? (
          <>
            <input
              value={val}
              onChange={(e) => setVal(e.target.value.replace(/\D/, "").slice(0, 4))}
              placeholder="0000"
              maxLength={4}
              className="flex-1 rounded-xl px-4 py-2.5 text-white text-center text-xl font-lab tracking-[0.4em] placeholder-gray-700 focus:outline-none transition"
              style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.25)" }}
            />
            <button onClick={handleSave}
              className="font-lab tracking-widest text-xs px-4 py-2.5 rounded-xl transition text-white"
              style={{ background: "rgba(99,102,241,0.8)" }}>
              SAVE
            </button>
            <button onClick={() => { setEditing(false); setVal(code || "") }}
              className="font-mono-lab text-gray-600 hover:text-white text-xs px-3 py-2.5 rounded-xl transition"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              ✕
            </button>
          </>
        ) : (
          <>
            <div className="flex-1 rounded-xl px-4 py-2.5 flex items-center justify-center"
              style={{ background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.12)" }}>
              <p className="font-lab text-white text-xl tracking-[0.4em]">
                {revealed ? (code || "——") : "••••"}
              </p>
            </div>
            <button onClick={() => setRevealed(p => !p)}
              className="font-mono-lab text-gray-500 hover:text-white text-xs px-3 py-2.5 rounded-xl transition"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              {revealed ? "HIDE" : "SHOW"}
            </button>
            <button onClick={() => { setEditing(true); setVal(code || "") }}
              className="font-mono-lab text-gray-500 hover:text-white text-xs px-3 py-2.5 rounded-xl transition"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              EDIT
            </button>
            <button
              onClick={() => { const c = generateCode(); setVal(c); onSave(c); setSaved(true); setTimeout(() => setSaved(false), 2000) }}
              className="font-mono-lab text-gray-500 hover:text-white text-xs px-3 py-2.5 rounded-xl transition"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
              🔀
            </button>
          </>
        )}
      </div>

      <AnimatePresence>
        {saved && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="font-mono-lab text-green-400 text-xs tracking-widest mt-2">
            // SAVED ✓
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function SettingsTab({ members, fetchAll }) {
  const [masterCode, setMasterCode] = useState("")
  const [memberCodes, setMemberCodes] = useState({}) // { memberId: { code, enabled } }
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchSettings() }, [])

  async function fetchSettings() {
    try {
      // Fetch master code from a "settings" doc in Firestore
      const settingsSnap = await getDoc(doc(db, "settings", "studio"))
      if (settingsSnap.exists()) {
        setMasterCode(settingsSnap.data().masterCode || "")
      }

      // Fetch member codes from each member doc
      const codes = {}
      members.forEach(m => {
        codes[m.id] = {
          code: m.personalCode || "",
          enabled: m.codeEnabled !== false, // default true
        }
      })
      setMemberCodes(codes)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function saveMasterCode(code) {
    try {
      await setDoc(doc(db, "settings", "studio"), { masterCode: code }, { merge: true })
      setMasterCode(code)
    } catch (err) { console.error(err) }
  }

  async function saveMemberCode(memberId, code) {
    try {
      await updateDoc(doc(db, "team", memberId), { personalCode: code })
      setMemberCodes(prev => ({
        ...prev,
        [memberId]: { ...prev[memberId], code }
      }))
    } catch (err) { console.error(err) }
  }

  async function toggleMemberCode(memberId) {
    const current = memberCodes[memberId]?.enabled !== false
    try {
      await updateDoc(doc(db, "team", memberId), { codeEnabled: !current })
      setMemberCodes(prev => ({
        ...prev,
        [memberId]: { ...prev[memberId], enabled: !current }
      }))
    } catch (err) { console.error(err) }
  }

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING SETTINGS...</p>
    </div>
  )

  return (
    <div className="flex flex-col gap-8">

      {/* Master Code */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <img src={xenaStrict} alt="XENA" className="w-8 h-8 rounded-full"
            style={{ border: "1px solid rgba(99,102,241,0.4)" }} />
          <div>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// MASTER ACCESS</p>
            <p className="font-lab text-white font-bold tracking-wide">Master Code</p>
          </div>
        </div>
        <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-4 leading-relaxed">
          // This code works on ALL project downloads. Only you know this. Keep it safe~
        </p>
        <CodeField
          label="Master Kaizo's Code"
          sublabel="Works on every project"
          code={masterCode}
          onSave={saveMasterCode}
        />
      </div>

      {/* Divider */}
      <div className="h-px" style={{ background: "rgba(99,102,241,0.1)" }} />

      {/* Member Codes */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <img src={xenaFocused} alt="XENA" className="w-8 h-8 rounded-full"
            style={{ border: "1px solid rgba(99,102,241,0.4)" }} />
          <div>
            <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// TEAM ACCESS</p>
            <p className="font-lab text-white font-bold tracking-wide">Member Codes</p>
          </div>
        </div>
        <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-4 leading-relaxed">
          // Each member has a personal code that works on any project download. You can disable any member's access at any time~
        </p>

        {members.length === 0 ? (
          <div className="rounded-2xl p-8 text-center"
            style={{ background: "rgba(99,102,241,0.03)", border: "1px solid rgba(99,102,241,0.1)" }}>
            <p className="font-mono-lab text-gray-600 text-xs tracking-widest">// NO MEMBERS YET</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {members.map(m => (
              <CodeField
                key={m.id}
                label={m.name}
                sublabel={`${m.field} · ${m.role || "No role set"}`}
                code={memberCodes[m.id]?.code || ""}
                enabled={memberCodes[m.id]?.enabled !== false}
                onSave={(code) => saveMemberCode(m.id, code)}
                onToggle={() => toggleMemberCode(m.id)}
              />
            ))}
          </div>
        )}
      </div>

    </div>
  )
}