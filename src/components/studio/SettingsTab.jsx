import { useEffect, useState } from "react"
import { db } from "../../firebase"
import { collection, getDocs, doc, updateDoc, getDoc, setDoc } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import { Eye, EyeOff, Pencil, Shuffle, X, Check, Shield } from "lucide-react"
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
    <div className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">{label}</p>
          {sublabel && (
            <p className="text-xs text-lab-muted mt-0.5">{sublabel}</p>
          )}
        </div>
        {onToggle && (
          <button
            onClick={onToggle}
            className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
              enabled
                ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20"
            }`}>
            {enabled ? "Active" : "Disabled"}
          </button>
        )}
      </div>

      {/* Code field */}
      <div className="flex items-center gap-2">
        {editing ? (
          <>
            <input
              value={val}
              onChange={(e) => setVal(e.target.value.replace(/\D/, "").slice(0, 4))}
              placeholder="0000"
              maxLength={4}
              className="flex-1 bg-lab-bg dark:bg-lab-dark-bg border border-[#6366f1]/30 rounded-xl px-4 py-2.5 text-center text-xl font-mono tracking-[0.4em] text-lab-text dark:text-lab-dark-text placeholder:text-lab-muted focus:outline-none focus:border-[#6366f1] transition-all" />
            <button
              onClick={handleSave}
              className="text-xs font-medium px-4 py-2.5 rounded-xl bg-[#6366f1] hover:bg-[#5254cc] text-white transition-all">
              Save
            </button>
            <button
              onClick={() => { setEditing(false); setVal(code || "") }}
              className="p-2.5 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all">
              <X size={14} />
            </button>
          </>
        ) : (
          <>
            <div className="flex-1 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border rounded-xl px-4 py-2.5 flex items-center justify-center">
              <p className="text-xl font-mono tracking-[0.4em] text-lab-text dark:text-lab-dark-text">
                {revealed ? (code || "——") : "••••"}
              </p>
            </div>
            <button
              onClick={() => setRevealed(p => !p)}
              className="p-2.5 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all"
              title={revealed ? "Hide code" : "Show code"}>
              {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button
              onClick={() => { setEditing(true); setVal(code || "") }}
              className="p-2.5 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all"
              title="Edit code">
              <Pencil size={14} />
            </button>
            <button
              onClick={() => {
                const c = generateCode()
                setVal(c)
                onSave(c)
                setSaved(true)
                setTimeout(() => setSaved(false), 2000)
              }}
              className="p-2.5 rounded-xl text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border transition-all"
              title="Generate random code">
              <Shuffle size={14} />
            </button>
          </>
        )}
      </div>

      {/* Saved confirmation */}
      <AnimatePresence>
        {saved && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-1.5 mt-3">
            <Check size={12} className="text-green-600 dark:text-green-400" />
            <p className="text-xs font-medium text-green-600 dark:text-green-400">Saved</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function SettingsTab({ members, fetchAll }) {
  const [masterCode, setMasterCode] = useState("")
  const [memberCodes, setMemberCodes] = useState({})
  const [loading, setLoading] = useState(true)
  const [paymentMethods, setPaymentMethods] = useState({
    bkash:  { number: "", type: "personal", enabled: false },
    rocket: { number: "", type: "personal", enabled: false },
    nagad:  { number: "", type: "personal", enabled: false },
  })
  const [savingPayment, setSavingPayment] = useState(false)
  const [savedPayment, setSavedPayment] = useState(false)
  
  const [partnershipPricing, setPartnershipPricing] = useState({
    starter: { price: "", offer: false, offerPercent: "" },
    pro:     { price: "", offer: false, offerPercent: "" },
    elite:   { price: "", offer: false, offerPercent: "" },
  })
  const [savingPricing, setSavingPricing] = useState(false)
  const [savedPricing, setSavedPricing] = useState(false)

  useEffect(() => { fetchSettings() }, [])

  async function fetchSettings() {
    try {
      const settingsSnap = await getDoc(doc(db, "settings", "studio"))
      if (settingsSnap.exists()) {
        const data = settingsSnap.data()
        setMasterCode(data.masterCode || "")
        if (data.paymentMethods) setPaymentMethods(data.paymentMethods)
        if (data.partnershipPricing) setPartnershipPricing(data.partnershipPricing)
      }
      const codes = {}
      members.forEach(m => {
        codes[m.id] = {
          code: m.personalCode || "",
          enabled: m.codeEnabled !== false,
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

  async function savePaymentMethods() {
    setSavingPayment(true)
    try {
      await setDoc(doc(db, "settings", "studio"), { paymentMethods }, { merge: true })
      setSavedPayment(true)
      setTimeout(() => setSavedPayment(false), 2000)
    } catch (err) { console.error(err) }
    finally { setSavingPayment(false) }
  }

  function updateMethod(key, field, value) {
    setPaymentMethods(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: value }
    }))
  }

  async function savePartnershipPricing() {
    setSavingPricing(true)
    try {
      await setDoc(doc(db, "settings", "studio"), { partnershipPricing }, { merge: true })
      setSavedPricing(true)
      setTimeout(() => setSavedPricing(false), 2000)
    } catch (err) { console.error(err) }
    finally { setSavingPricing(false) }
  }

  function updatePricing(plan, field, value) {
    setPartnershipPricing(prev => ({
      ...prev,
      [plan]: { ...prev[plan], [field]: value }
    }))
  }

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <p className="text-sm text-lab-muted animate-pulse">Loading settings...</p>
    </div>
  )

  return (
    <div className="flex flex-col gap-8">

      {/* Master Code Section */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <img
            src={xenaStrict}
            alt="XENA"
            className="w-8 h-8 rounded-full ring-2 ring-[#6366f1]/30" />
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Master Access</p>
            <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">Master Code</p>
          </div>
        </div>
        <p className="text-sm text-lab-muted mb-4 leading-relaxed">
          This code works on all project downloads. Only you know this — keep it safe.
        </p>
        <CodeField
          label="Master Code"
          sublabel="Works on every project"
          code={masterCode}
          onSave={saveMasterCode}
        />
      </div>

      {/* Divider */}
      <div className="h-px bg-lab-border dark:bg-lab-dark-border" />

      {/* Member Codes Section */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <img
            src={xenaFocused}
            alt="XENA"
            className="w-8 h-8 rounded-full ring-2 ring-[#6366f1]/30" />
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Team Access</p>
            <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">Member Codes</p>
          </div>
        </div>
        <p className="text-sm text-lab-muted mb-4 leading-relaxed">
          Each member has a personal code that works on any project download. You can disable any member's access at any time.
        </p>

        {members.length === 0 ? (
          <div className="rounded-2xl p-8 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
            <p className="text-sm text-lab-muted">No members yet.</p>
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

      {/* Divider */}
      <div className="h-px bg-lab-border dark:bg-lab-dark-border" />

      {/* Partnership Pricing Section */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Shield size={22} className="text-[#6366f1]" />
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Pricing Setup</p>
            <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">Partnership Plans</p>
          </div>
        </div>
        <p className="text-sm text-lab-muted mb-4 leading-relaxed">
          Set the base price for each Partnership plan. You can also offer limited-time discounts.
        </p>

        <div className="flex flex-col gap-4">
          {[
            { plan: "starter", label: "Partnership Starter", color: "text-slate-500 dark:text-slate-400", bgAccent: "slate" },
            { plan: "pro",     label: "Partnership Pro",     color: "text-amber-500", bgAccent: "amber" },
            { plan: "elite",   label: "Partnership Elite",   color: "text-indigo-500", bgAccent: "indigo" },
          ].map(({ plan, label, color }) => (
            <div key={plan}
              className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              
              <p className={`text-sm font-bold mb-4 ${color}`}>{label}</p>
              
              {/* Price input */}
              <div className="mb-4">
                <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1.5 block">
                  Base Price (BDT)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5000"
                  value={partnershipPricing[plan].price}
                  onChange={e => updatePricing(plan, "price", e.target.value)}
                  className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
                />
              </div>

              {/* Offer toggle */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Special Offer</span>
                <button
                  onClick={() => updatePricing(plan, "offer", !partnershipPricing[plan].offer)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                    partnershipPricing[plan].offer
                      ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                      : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20"
                  }`}>
                  {partnershipPricing[plan].offer ? "Active" : "Disabled"}
                </button>
              </div>

              {/* Offer percentage */}
              {partnershipPricing[plan].offer && (
                <div>
                  <label className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1.5 block">
                    Discount Percentage (%)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 20"
                    value={partnershipPricing[plan].offerPercent}
                    onChange={e => updatePricing(plan, "offerPercent", e.target.value)}
                    className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Save button */}
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={savePartnershipPricing}
            disabled={savingPricing}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-lab-accent hover:opacity-90 disabled:opacity-50 transition">
            {savingPricing ? "Saving..." : "Save Partnership Pricing"}
          </button>
          {savedPricing && (
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-green-500" />
              <span className="text-xs text-green-500 font-medium">Saved</span>
            </div>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-lab-border dark:bg-lab-dark-border" />

      {/* Payment Numbers Section */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <img src={xenaFocused} alt="XENA"
            className="w-8 h-8 rounded-full ring-2 ring-[#6366f1]/30" />
          <div>
            <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Payment Setup</p>
            <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">Mobile Banking Numbers</p>
          </div>
        </div>
        <p className="text-sm text-lab-muted mb-4 leading-relaxed">
          Set your payment numbers here. Only enabled ones will show to local clients.
        </p>

        <div className="flex flex-col gap-4">
          {[
            { key: "bkash",  label: "bKash",  color: "text-pink-500" },
            { key: "rocket", label: "Rocket", color: "text-purple-500" },
            { key: "nagad",  label: "Nagad",  color: "text-orange-500" },
          ].map(({ key, label, color }) => (
            <div key={key}
              className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
              
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <p className={`text-sm font-bold ${color}`}>{label}</p>
                <button
                  onClick={() => updateMethod(key, "enabled", !paymentMethods[key].enabled)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-xl transition-all ${
                    paymentMethods[key].enabled
                      ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                      : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20"
                  }`}>
                  {paymentMethods[key].enabled ? "Enabled" : "Disabled"}
                </button>
              </div>

              {/* Number input */}
              <input
                type="text"
                placeholder={`${label} number`}
                value={paymentMethods[key].number}
                onChange={e => updateMethod(key, "number", e.target.value)}
                className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-[#6366f1]/40 transition mb-3"
              />

              {/* Personal / Agent toggle */}
              <div className="flex gap-2">
                {["personal", "agent"].map(t => (
                  <button key={t}
                    onClick={() => updateMethod(key, "type", t)}
                    className={`flex-1 text-xs font-medium py-2 rounded-xl border transition capitalize ${
                      paymentMethods[key].type === t
                        ? "bg-lab-accent text-white border-lab-accent"
                        : "border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text"
                    }`}>
                    {t === "personal" ? "Personal (Send Money)" : "Agent (Payment)"}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Save button */}
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={savePaymentMethods}
            disabled={savingPayment}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-lab-accent hover:opacity-90 disabled:opacity-50 transition">
            {savingPayment ? "Saving..." : "Save Payment Settings"}
          </button>
          {savedPayment && (
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-green-500" />
              <span className="text-xs text-green-500 font-medium">Saved</span>
            </div>
          )}
        </div>
      </div>

    </div>
  )
}