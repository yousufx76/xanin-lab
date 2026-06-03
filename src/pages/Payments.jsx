import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { onAuthStateChanged } from "firebase/auth"
import { collection, query, where, getDocs, doc, getDoc, addDoc, serverTimestamp } from "firebase/firestore"
import { useNavigate, useLocation } from "react-router-dom"
import { motion } from "framer-motion"
import { generateReceipt, downloadReceipt } from "../utils/generateReceipt"
import { CreditCard, MessageCircle, Mail, ExternalLink, Check } from "lucide-react"
import xenaLoading from "../assets/loading.png"
import xenaFocused from "../assets/focused.png"
import xenaHappy from "../assets/welcome.png"

const PAYMENT_WEBHOOK = "https://discord.com/api/webhooks/1507901640831926373/3oaK7ZqOfcC4374SLMbE9G2noJs6GY6GwaEGjvn3iRLErVGAplLdSUjx9xkdR2vH0z1Z"

function parseAmount(str) {
  if (!str) return 0
  // Remove currency symbols, letters, spaces — keep only digits and dots
  const cleaned = str.toString().replace(/[^\d.]/g, "")
  const n = parseFloat(cleaned)
  return isNaN(n) ? 0 : n
}

function extractCurrency(str) {
  if (!str) return "BDT"
  const s = str.toString()
  if (s.includes("BDT") || s.includes("৳")) return "BDT"
  if (s.includes("USD") || s.includes("$")) return "USD"
  const match = s.match(/[^\d.,\s৳]+/)
  return match ? match[0].trim() : "BDT"
}

export default function Payments() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [projects, setProjects] = useState([])
  const [guard, setGuard] = useState(null)
  const [paymentMethods, setPaymentMethods] = useState({})
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(1)
  const [selectedItems, setSelectedItems] = useState([])
  const [selectedMethod, setSelectedMethod] = useState(null)
  const [trxId, setTrxId] = useState("")
  const [senderNumber, setSenderNumber] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [receiptData, setReceiptData] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate("/login"); return }
      setUser(u)
      await fetchAll(u)
    })
    return () => unsub()
  }, [])

  async function fetchAll(u) {
    try {
      const [profileSnap, projectsSnap, guardsSnap, settingsSnap] = await Promise.all([
        getDoc(doc(db, "clients", u.email)),
        getDocs(query(collection(db, "projects"), where("clientEmail", "==", u.email))),
        getDocs(query(collection(db, "guards"), where("clientId", "==", u.email))),
        getDoc(doc(db, "settings", "studio")),
      ])
      const profileData = profileSnap.exists() ? profileSnap.data() : {}
      setProfile(profileData)
      const approvedProjects = projectsSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.approved)
      setProjects(approvedProjects)
      const guardData = !guardsSnap.empty ? { id: guardsSnap.docs[0].id, ...guardsSnap.docs[0].data() } : null
      setGuard(guardData)
      const methods = settingsSnap.exists() ? settingsSnap.data().paymentMethods || {} : {}
      setPaymentMethods(methods)

      const incomingState = location.state
      const items = buildPayableItems(guardData, incomingState)
      setSelectedItems(items.map(item => ({ ...item, selected: true })))
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  function buildPayableItems(guardData, incomingState) {
    const items = []

    // Add plan from Partnership page if coming from there
    if (incomingState?.guardPlan) {
      items.push({ 
        ...incomingState.guardPlan, 
        amount: parseAmount(incomingState.guardPlan.price), 
        currency: extractCurrency(incomingState.guardPlan.price) 
      })
    }

    // Add extras (domain/hosting) selected in XENA flow
    if (incomingState?.extras?.length) {
      incomingState.extras.forEach(e => {
        items.push({ 
          ...e, 
          amount: parseAmount(e.price), 
          currency: extractCurrency(e.price) 
        })
      })
      // Skip adding domain/hosting from guard again since already added
      return items
    }

    // Domain
    if (guardData?.domain?.name && guardData?.domain?.price) {
      items.push({
        id: "domain",
        type: "domain",
        title: `Domain — ${guardData.domain.name}`,
        subtitle: `Renewal · ${guardData.domain.cycle || "yearly"}`,
        price: guardData.domain.price,
        amount: parseAmount(guardData.domain.price),
        currency: extractCurrency(guardData.domain.price),
      })
    }

    // Hosting
    if (guardData?.hosting?.name && guardData?.hosting?.price) {
      items.push({
        id: "hosting",
        type: "hosting",
        title: `Hosting — ${guardData.hosting.name}`,
        subtitle: `Renewal · ${guardData.hosting.cycle || "yearly"}`,
        price: guardData.hosting.price,
        amount: parseAmount(guardData.hosting.price),
        currency: extractCurrency(guardData.hosting.price),
      })
    }

    // Other subscriptions
    if (guardData?.otherSubs?.length) {
      guardData.otherSubs.forEach((sub, i) => {
        if (sub.name && sub.price) {
          items.push({
            id: `sub_${i}`,
            type: "subscription",
            title: sub.name,
            subtitle: `Subscription · ${sub.cycle || "monthly"}`,
            price: sub.price,
            amount: parseAmount(sub.price),
            currency: extractCurrency(sub.price),
          })
        }
      })
    }

    return items
  }

  function toggleItem(id) {
    setSelectedItems(prev => prev.map(item =>
      item.id === id ? { ...item, selected: !item.selected } : item
    ))
  }

  const payableItems = selectedItems
  const checkedItems = payableItems.filter(i => i.selected)
  const isLocal = profile?.clientType === "local" || !profile?.clientType
  const enabledMethods = Object.entries(paymentMethods).filter(([, v]) => v.enabled)

  // Calculate total
  const currencies = [...new Set(checkedItems.map(i => i.currency))]
  const totalByCurrency = currencies.map(cur => ({
    currency: cur,
    total: checkedItems.filter(i => i.currency === cur).reduce((sum, i) => sum + i.amount, 0)
  }))
  const totalDisplay = totalByCurrency.map(t => `${t.total} ${t.currency}`).join(" + ") || "—"
  const forTitle = checkedItems.map(i => i.title).join(", ")

  async function handleSubmit() {
    if (!trxId.trim() || !senderNumber.trim() || checkedItems.length === 0) return
    setSubmitting(true)
    try {
      const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
      const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
      const methodData = paymentMethods[selectedMethod]
      const clientName = profile?.clientName || profile?.name || user.email

      await addDoc(collection(db, "payments"), {
        clientEmail: user.email,
        clientName,
        clientType: profile?.clientType || "local",
        method: selectedMethod,
        number: senderNumber.trim(),
        trxId: trxId.trim(),
        amount: totalDisplay,
        items: checkedItems.map(i => ({ title: i.title, price: i.price })),
        forTitle,
        receiptNumber,
        status: "pending",
        createdAt: serverTimestamp(),
      })

      // Discord
      await fetch(PAYMENT_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          embeds: [{
            title: "💳 New Payment Submitted",
            color: 0x6366f1,
            fields: [
              { name: "Client", value: clientName, inline: true },
              { name: "Receipt", value: receiptNumber, inline: true },
              { name: "Method", value: selectedMethod.toUpperCase(), inline: true },
              { name: "Sender Number", value: senderNumber, inline: true },
              { name: "TrxID", value: trxId, inline: true },
              { name: "Total", value: totalDisplay, inline: true },
              { name: "Items", value: checkedItems.map(i => `${i.title} — ${i.price}`).join("\n"), inline: false },
            ],
            timestamp: new Date().toISOString(),
            footer: { text: "XANIN LAB — Payment System" },
          }]
        })
      })

      // Receipt
      const dataUrl = await generateReceipt({
        receiptNumber,
        clientName,
        method: selectedMethod,
        number: methodData.number,
        trxId: trxId.trim(),
        amount: totalDisplay,
        forTitle: checkedItems.length === 1 ? checkedItems[0].title : `${checkedItems.length} items`,
        date,
      })

      downloadReceipt(dataUrl, clientName, receiptNumber)

      await addDoc(collection(db, "clients", user.email, "documents"), {
        title: `Payment Receipt — ${receiptNumber}`,
        docUrl: dataUrl,
        type: "custom",
        projectTitle: forTitle,
        createdAt: serverTimestamp(),
      })

      setReceiptData({ receiptNumber, dataUrl })
      setStep(4)
    } catch (err) { console.error(err) }
    finally { setSubmitting(false) }
  }

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-11 h-11 rounded-full mx-auto mb-3 animate-pulse"
          style={{ border: "2px solid rgba(99,102,241,0.4)" }} />
        <p className="text-sm text-lab-muted">Loading payments...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg p-6 md:p-8">
      <div className="max-w-lg mx-auto">

        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-xl font-bold text-lab-text dark:text-lab-dark-text">Payments</h1>
          <p className="text-sm text-lab-muted mt-1">
            {isLocal ? "Select what you're paying for and submit your details." : "Contact us to arrange international payment."}
          </p>
        </motion.div>

        {/* International */}
        {!isLocal && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border text-center">
            <img src={xenaFocused} className="w-14 h-14 rounded-full mx-auto mb-4"
              style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
            <p className="font-semibold text-lab-text dark:text-lab-dark-text mb-1">International Payment</p>
            <p className="text-sm text-lab-muted mb-6 leading-relaxed">
              Please reach out directly to arrange payment via your preferred method.
            </p>
            <div className="flex flex-col gap-2">
              <a href="https://wa.me/8801352192471" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium text-white bg-green-600 hover:bg-green-700 transition">
                <MessageCircle size={16} /> WhatsApp
              </a>
              <a href="mailto:xaninstudio@gmail.com"
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                <Mail size={16} /> xaninstudio@gmail.com
              </a>
              <a href="https://xanin-xz.vercel.app" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                <ExternalLink size={16} /> Visit Portfolio
              </a>
            </div>
          </motion.div>
        )}

        {/* Local flow */}
        {isLocal && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">

            {/* Step 1 — Items */}
            {step === 1 && (
              <div className="space-y-4">
                {/* Payable items */}
                {payableItems.length > 0 && (
                  <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
                    <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
                      <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">Select what to pay</p>
                      <p className="text-xs text-lab-muted mt-0.5">All selected by default — unselect what you're not paying now</p>
                    </div>
                    <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
                      {payableItems.map(item => (
                        <button key={item.id}
                          onClick={() => toggleItem(item.id)}
                          className="w-full flex items-center gap-4 px-5 py-4 hover:bg-lab-bg dark:hover:bg-lab-dark-bg transition text-left">
                          {/* Checkbox */}
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                            item.selected
                              ? "border-lab-accent bg-lab-accent"
                              : "border-lab-border dark:border-lab-dark-border"
                          }`}>
                            {item.selected && <Check size={11} className="text-white" strokeWidth={3} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text">{item.title}</p>
                            <p className="text-xs text-lab-muted mt-0.5">{item.subtitle}</p>
                          </div>
                          <span className="text-sm font-semibold text-lab-accent flex-shrink-0">{item.price}</span>
                        </button>
                      ))}
                    </div>

                    {/* Total */}
                    {checkedItems.length > 0 && (
                      <div className="px-5 py-4 border-t border-lab-border dark:border-lab-dark-border flex items-center justify-between bg-lab-bg dark:bg-lab-dark-bg">
                        <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Total</p>
                        <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">{totalDisplay}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Projects — info only with thumbnail */}
                {projects.length > 0 && (
                  <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
                    <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
                      <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">Your Projects</p>
                      <p className="text-xs text-lab-muted mt-0.5">For reference only</p>
                    </div>
                    <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
                      {projects.map(p => (
                        <div key={p.id} className="flex items-center gap-4 px-5 py-4">
                          {/* Thumbnail */}
                          <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-lab-border dark:bg-lab-dark-border">
                            {p.thumbnail
                              ? <img src={p.thumbnail} alt={p.title} className="w-full h-full object-cover" />
                              : <div className="w-full h-full flex items-center justify-center text-xl">
                                  {p.type === "Web Development" ? "🌐" : p.type === "Video Editing" ? "🎬" : "🎨"}
                                </div>
                            }
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-lab-text dark:text-lab-dark-text truncate">{p.title}</p>
                            <p className="text-xs text-lab-muted mt-0.5">{p.type}</p>
                          </div>
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                            p.status === "Completed"
                              ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20"
                              : "text-lab-accent bg-lab-accent/8 dark:bg-lab-accent/15 border border-lab-accent/20"
                          }`}>
                            {p.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {payableItems.length === 0 && projects.length === 0 && (
                  <div className="rounded-2xl p-10 text-center bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
                    <p className="text-sm text-lab-muted">No payable items found.</p>
                    <p className="text-xs text-lab-muted mt-1">Domain, hosting and subscriptions will appear here once set up.</p>
                  </div>
                )}

                {/* Continue button */}
                {checkedItems.length > 0 && (
                  <button
                    onClick={() => setStep(2)}
                    className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-lab-accent hover:opacity-90 transition">
                    Continue to Payment →
                  </button>
                )}

                {/* Direct contact */}
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border p-4">
                  <p className="text-xs text-lab-muted text-center mb-3">Need help or prefer direct contact?</p>
                  <div className="flex gap-2">
                    <a href="https://wa.me/8801352192471" target="_blank" rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 hover:opacity-90 transition">
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                    <a href="mailto:xaninstudio@gmail.com"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                      <Mail size={13} /> Gmail
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2 — Method */}
            {step === 2 && (
              <div className="space-y-4">
                {/* Summary of selected */}
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border flex items-center justify-between">
                    <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">Paying for</p>
                    <button onClick={() => setStep(1)} className="text-xs text-lab-accent hover:opacity-80 transition">Change</button>
                  </div>
                  <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
                    {checkedItems.map(item => (
                      <div key={item.id} className="flex items-center justify-between px-5 py-3">
                        <p className="text-sm text-lab-text dark:text-lab-dark-text">{item.title}</p>
                        <span className="text-sm font-semibold text-lab-accent">{item.price}</span>
                      </div>
                    ))}
                  </div>
                  <div className="px-5 py-3 border-t border-lab-border dark:border-lab-dark-border flex items-center justify-between bg-lab-bg dark:bg-lab-dark-bg">
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider">Total</p>
                    <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">{totalDisplay}</p>
                  </div>
                </div>

                {/* Method selection */}
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border">
                    <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">Select Payment Method</p>
                  </div>
                  <div className="p-4 space-y-2">
                    {enabledMethods.length === 0 && (
                      <p className="text-sm text-lab-muted text-center py-4">No payment methods available.</p>
                    )}
                    {enabledMethods.map(([key, val]) => (
                      <button key={key}
                        onClick={() => { setSelectedMethod(key); setStep(3) }}
                        className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl border border-lab-border dark:border-lab-dark-border hover:border-lab-accent/30 dark:hover:border-lab-accent/30 bg-lab-bg dark:bg-lab-dark-bg hover:bg-white dark:hover:bg-lab-dark-card transition text-left group">
                        <div>
                          <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">
                            {key.charAt(0).toUpperCase() + key.slice(1)}
                          </p>
                          <p className="text-xs text-lab-muted mt-0.5">{val.number}</p>
                          {val.type === "personal" && (
                            <p className="text-xs text-amber-500 mt-0.5 font-medium">⚠️ Send Money — not Payment</p>
                          )}
                        </div>
                        <div className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
                          key === "bkash" ? "text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/30 border-pink-200 dark:border-pink-800" :
                          key === "rocket" ? "text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800" :
                          "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800"
                        }`}>
                          {key.toUpperCase()}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <a href="https://wa.me/8801352192471" target="_blank" rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 hover:opacity-90 transition">
                    <MessageCircle size={13} /> WhatsApp
                  </a>
                  <a href="mailto:xaninstudio@gmail.com"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                    <Mail size={13} /> Gmail
                  </a>
                </div>
              </div>
            )}

            {/* Step 3 — Details */}
            {step === 3 && (
              <div className="space-y-4">
                {/* What + method summary */}
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border overflow-hidden">
                  <div className="px-5 py-4 border-b border-lab-border dark:border-lab-dark-border flex items-center justify-between">
                    <p className="text-sm font-semibold text-lab-text dark:text-lab-dark-text">Payment Summary</p>
                    <button onClick={() => setStep(2)} className="text-xs text-lab-accent hover:opacity-80 transition">Change</button>
                  </div>
                  <div className="divide-y divide-lab-border dark:divide-lab-dark-border">
                    {checkedItems.map(item => (
                      <div key={item.id} className="flex items-center justify-between px-5 py-3">
                        <p className="text-sm text-lab-text dark:text-lab-dark-text">{item.title}</p>
                        <span className="text-sm font-semibold text-lab-accent">{item.price}</span>
                      </div>
                    ))}
                  </div>
                  <div className="px-5 py-3 border-t border-lab-border dark:border-lab-dark-border flex items-center justify-between bg-lab-bg dark:bg-lab-dark-bg">
                    <div>
                      <p className="text-xs text-lab-muted">Total · {selectedMethod?.charAt(0).toUpperCase() + selectedMethod?.slice(1)}</p>
                      <p className="text-xs text-lab-muted mt-0.5">Send to: {paymentMethods[selectedMethod]?.number}</p>
                    </div>
                    <p className="text-base font-bold text-lab-text dark:text-lab-dark-text">{totalDisplay}</p>
                  </div>
                </div>

                {/* Input fields */}
                <div className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border p-5 space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1.5">
                      Your {selectedMethod?.charAt(0).toUpperCase() + selectedMethod?.slice(1)} Number
                    </p>
                    <input
                      type="text"
                      placeholder="01XXXXXXXXX"
                      value={senderNumber}
                      onChange={e => setSenderNumber(e.target.value)}
                      className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-lab-accent/40 transition"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1.5">Transaction ID (TrxID)</p>
                    <input
                      type="text"
                      placeholder="e.g. ABC1234567"
                      value={trxId}
                      onChange={e => setTrxId(e.target.value)}
                      className="w-full rounded-xl px-4 py-2.5 text-sm text-lab-text dark:text-lab-dark-text bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border focus:outline-none focus:border-lab-accent/40 transition font-mono"
                    />
                  </div>

                  {paymentMethods[selectedMethod]?.type === "personal" && (
                    <div className="rounded-xl px-4 py-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                      <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed font-medium">
                        ⚠️ Remember — this is a personal number. Select <strong>Send Money</strong>, not Payment, in your app.
                      </p>
                    </div>
                  )}

                  <button
                    onClick={handleSubmit}
                    disabled={submitting || !trxId.trim() || !senderNumber.trim()}
                    className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-lab-accent hover:opacity-90 disabled:opacity-40 transition flex items-center justify-center gap-2">
                    {submitting
                      ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing...</>
                      : <><CreditCard size={15} /> Submit Payment</>
                    }
                  </button>
                </div>
              </div>
            )}

            {/* Step 4 — Done */}
            {step === 4 && receiptData && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border p-8 text-center">
                <img src={xenaHappy} className="w-16 h-16 rounded-full mx-auto mb-4"
                  style={{ border: "2px solid rgba(99,102,241,0.3)" }} />
                <p className="text-xs font-semibold text-lab-accent uppercase tracking-wider mb-2">Payment Submitted</p>
                <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-2">Receipt Downloaded!</h2>
                <p className="text-sm text-lab-muted mb-2 leading-relaxed">
                  Your payment is pending verification. Master Kaizo will confirm shortly.
                </p>
                <p className="text-xs font-mono text-lab-accent mb-6">{receiptData.receiptNumber}</p>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => downloadReceipt(receiptData.dataUrl, profile?.clientName || user.email, receiptData.receiptNumber)}
                    className="w-full py-2.5 rounded-xl text-sm font-medium border border-lab-border dark:border-lab-dark-border text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                    Download Receipt Again
                  </button>
                  <button
                    onClick={() => { setStep(1); setSelectedMethod(null); setTrxId(""); setSenderNumber(""); setReceiptData(null) }}
                    className="w-full py-2.5 rounded-xl text-sm font-medium text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition">
                    Make Another Payment
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  )
}