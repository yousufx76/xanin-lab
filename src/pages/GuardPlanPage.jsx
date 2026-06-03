import { useEffect, useState } from "react"
import { auth, db } from "../firebase"
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, Check, X, Shield } from "lucide-react"
import xenaHappy from "../assets/happy.png"
import xenaThink from "../assets/think.png"
import xenaLoading from "../assets/loading.png"

function getDaysLeft(dateStr) {
  if (!dateStr) return null
  const diff = new Date(dateStr) - new Date()
  return Math.ceil(diff / 86400000)
}

function getExpiry(startDate, duration) {
  if (!startDate) return null
  const d = new Date(startDate)
  if (duration === '6months') d.setMonth(d.getMonth() + 6)
  else d.setFullYear(d.getFullYear() + 1)
  return d.toISOString()
}

const PLANS = [
  {
    id: 'none',
    label: 'No Partnership',
    features: [
      'No project coverage',
      'No revisions included',
      'No bug fix guarantee',
      'No priority support',
      'No backups',
      'No monitoring',
      'No reports',
    ],
    featureState: [false, false, false, false, false, false, false],
    price: null,
  },
  {
    id: 'starter',
    label: 'Partnership Starter',
    tier: 'Silver',
    features: [
      '1 specific project covered',
      '1 revision per month per project',
      '48hr bug fix guarantee',
      'Priority WhatsApp support',
      'Code backup monthly',
      'Basic security monitoring',
      'Monthly progress report',
    ],
    featureState: [true, true, true, true, true, true, true],
    price: 'Contact for pricing',
    accentColor: 'text-slate-500 dark:text-slate-400',
    borderColor: 'border-slate-200 dark:border-slate-500/30',
    bgColor: 'bg-slate-50 dark:bg-slate-500/10',
    badgeColor: 'text-slate-500 bg-slate-100 dark:bg-slate-500/20 border-slate-200 dark:border-slate-500/30',
    btnColor: 'text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-500/10 border-slate-200 dark:border-slate-500/30 hover:bg-slate-100 dark:hover:bg-slate-500/20',
  },
  {
    id: 'pro',
    label: 'Partnership Pro',
    tier: 'Gold',
    popular: true,
    features: [
      'All XANIN XZ projects covered',
      '2 revisions per month per project',
      '48hr bug fix guarantee',
      'Priority WhatsApp support',
      'Code backup weekly',
      'Advanced security monitoring',
      'Monthly progress report',
      'SEO health check monthly',
      'Performance optimization quarterly',
      'Emergency support included',
    ],
    featureState: [true, true, true, true, true, true, true, true, true, true],
    price: 'Contact for pricing',
    accentColor: 'text-amber-500',
    borderColor: 'border-amber-200 dark:border-amber-500/30',
    bgColor: 'bg-amber-50 dark:bg-amber-500/10',
    badgeColor: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20',
    btnColor: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20 hover:bg-amber-100 dark:hover:bg-amber-500/20',
  },
  {
    id: 'elite',
    label: 'Partnership Elite',
    tier: 'Platinum',
    features: [
      'All XANIN XZ projects covered',
      '1 revision per month per project',
      '24hr bug fix guarantee',
      'Dedicated support channel',
      'Code + database backup daily',
      'Premium security monitoring',
      'Weekly progress report',
      'SEO health check monthly',
      'Performance optimization monthly',
      'Custom feature addition (1/month)',
      'Analytics report monthly',
      'Priority queue — always first',
    ],
    featureState: [true, true, true, true, true, true, true, true, true, true, true, true],
    price: 'Contact for pricing',
    accentColor: 'text-indigo-500',
    borderColor: 'border-indigo-200 dark:border-indigo-500/30',
    bgColor: 'bg-indigo-50 dark:bg-indigo-500/10',
    badgeColor: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20',
    btnColor: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/20',
  },
]

export default function GuardPlanPage() {
  const [user, setUser] = useState(null)
  const [guard, setGuard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [xenaStep, setXenaStep] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [wantDomain, setWantDomain] = useState(false)
  const [wantHosting, setWantHosting] = useState(false)
  const [clientType, setClientType] = useState("local")
  const [pricing, setPricing] = useState({
    starter: { price: "", offer: false, offerPercent: "" },
    pro:     { price: "", offer: false, offerPercent: "" },
    elite:   { price: "", offer: false, offerPercent: "" },
  })
  const navigate = useNavigate()

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) { navigate('/login'); return }
      setUser(u)
      try {
        const [guardsSnap, profileSnap, settingsSnap] = await Promise.all([
          getDocs(query(collection(db, 'guards'), where('clientId', '==', u.email))),
          getDoc(doc(db, 'clients', u.email)),
          getDoc(doc(db, 'settings', 'studio')),
        ])
        if (!guardsSnap.empty) setGuard({ id: guardsSnap.docs[0].id, ...guardsSnap.docs[0].data() })
        if (profileSnap.exists()) setClientType(profileSnap.data().clientType || "local")
        if (settingsSnap.exists() && settingsSnap.data().partnershipPricing) {
          setPricing(settingsSnap.data().partnershipPricing)
        }
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    })
    return () => unsub()
  }, [navigate])

  const guardExpiry = guard ? getExpiry(guard.startDate, guard.duration) : null
  const guardDays = getDaysLeft(guardExpiry)
  const guardExpired = guardDays !== null && guardDays <= 0

  // Map old plan ids to new ones for backwards compatibility
  const rawPlanId = guard?.plan || 'none'
  const planIdMap = { solo: 'starter', full: 'pro', none: 'none' }
  const activePlanId = planIdMap[rawPlanId] || rawPlanId

  const hasDomain = !!guard?.domain?.name
  const hasHosting = !!guard?.hosting?.name

  function handlePurchaseClick(plan) {
    if (plan.id === 'none') return
    setSelectedPlan(plan)
    setWantDomain(false)
    setWantHosting(false)
    if (hasDomain) setXenaStep('ask-domain')
    else if (hasHosting) setXenaStep('ask-hosting')
    else setXenaStep('summary')
  }

  function handleDomainAnswer(yes) {
    setWantDomain(yes)
    if (hasHosting) setXenaStep('ask-hosting')
    else setXenaStep('summary')
  }

  function handleHostingAnswer(yes) {
    setWantHosting(yes)
    setXenaStep('summary')
  }

  function buildContactMessage() {
    const lines = [
      `Hi! I'd like to get ${selectedPlan?.label}.`,
    ]
    if (wantDomain && guard?.domain?.name) lines.push(`+ Domain renewal: ${guard.domain.name} (${guard.domain.price})`)
    if (wantHosting && guard?.hosting?.name) lines.push(`+ Hosting renewal: ${guard.hosting.name} (${guard.hosting.price})`)
    lines.push(`My account: ${user?.email}`)
    return encodeURIComponent(lines.join('\n'))
  }

  function getActivePlanLabel(id) {
    const plan = PLANS.find(p => p.id === id)
    return plan?.label || id
  }

  if (loading) return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center">
      <div className="text-center">
        <img src={xenaLoading} className="w-14 h-14 rounded-full mx-auto mb-4 animate-pulse" alt="Loading" />
        <p className="text-sm text-lab-muted">Loading...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg px-4 sm:px-6 py-10">
      <div className="max-w-5xl mx-auto">

        {/* Back */}
        <button onClick={() => navigate('/profile')}
          className="flex items-center gap-2 text-sm text-lab-muted hover:text-lab-text dark:hover:text-lab-dark-text transition mb-8">
          <ChevronLeft size={14} /> Back to Profile
        </button>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-1">XANIN Partnership</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-lab-text dark:text-lab-dark-text mb-3">
            Choose Your Plan
          </h1>
          <p className="text-lab-muted text-sm max-w-lg leading-relaxed">
            XANIN Partnership keeps your project protected after delivery. Bug fixes, revisions, support and more — we stay with you long after the project ends.
          </p>
        </motion.div>

        {/* Active plan banner */}
        {guard && activePlanId !== 'none' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            className={`mb-8 rounded-2xl p-4 flex items-center gap-3 border ${
              guardExpired
                ? 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'
                : 'bg-[#6366f1]/5 dark:bg-[#6366f1]/10 border-[#6366f1]/20'
            }`}>
            <Shield size={16} className={guardExpired ? 'text-red-500' : 'text-[#6366f1]'} />
            <div>
              <p className={`text-sm font-semibold ${guardExpired ? 'text-red-600 dark:text-red-400' : 'text-lab-text dark:text-lab-dark-text'}`}>
                {guardExpired ? 'Your plan has expired' : `Active: ${getActivePlanLabel(activePlanId)}`}
              </p>
              <p className={`text-xs mt-0.5 ${guardExpired ? 'text-red-500' : 'text-lab-muted'}`}>
                {guardExpired
                  ? 'Renew your plan to restore coverage'
                  : `${guardDays}d remaining · ${guard.duration === 'yearly' ? 'Yearly' : '6-Month'} plan`
                }
              </p>
            </div>
          </motion.div>
        )}

        {/* Plan cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-10">
          {PLANS.map((plan, i) => {
            const isActive = activePlanId === plan.id && !guardExpired
            const isExpiredPlan = activePlanId === plan.id && guardExpired

            return (
              <motion.div key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className={`rounded-2xl p-5 relative flex flex-col bg-white dark:bg-lab-dark-card border transition-all duration-300 ${
                  isActive && plan.borderColor ? plan.borderColor : 'border-lab-border dark:border-lab-dark-border'
                }`}>

                {/* Popular badge */}
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="text-[9px] font-semibold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-400 text-white whitespace-nowrap">
                      Most Popular
                    </span>
                  </div>
                )}

                {/* Active badge */}
                {isActive && (
                  <div className="absolute top-4 right-4">
                    <span className={`text-[9px] font-semibold uppercase tracking-widest px-2 py-1 rounded-full border ${plan.badgeColor}`}>
                      Active
                    </span>
                  </div>
                )}

                {/* Plan header */}
                <div className="mb-4">
                  <Shield size={18} className={plan.accentColor || 'text-lab-muted'} />
                  <h3 className="text-sm font-bold text-lab-text dark:text-lab-dark-text mt-2 leading-tight">
                    {plan.label}
                  </h3>
                  {plan.tier && (
                    <span className={`text-xs font-medium ${plan.accentColor}`}>{plan.tier}</span>
                  )}
                </div>

                {/* Features */}
                <div className="flex-1 space-y-2 mb-5">
                  {plan.features.map((feature, fi) => (
                    <div key={fi} className="flex items-start gap-2">
                      {plan.featureState[fi]
                        ? <Check size={11} className={`${plan.accentColor || 'text-lab-muted'} flex-shrink-0 mt-0.5`} />
                        : <X size={11} className="text-lab-muted flex-shrink-0 mt-0.5" />
                      }
                      <p className={`text-xs leading-relaxed ${
                        plan.featureState[fi]
                          ? 'text-lab-text dark:text-lab-dark-text'
                          : 'text-lab-muted'
                      }`}>
                        {feature}
                      </p>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <div className="mt-auto">
                  {plan.id !== 'none' && (() => {
                    const p = pricing[plan.id]
                    const basePrice = p?.price ? `৳${p.price} BDT` : "Contact for pricing"
                    const hasOffer = p?.offer && p?.offerPercent
                    const discountedPrice = hasOffer
                      ? Math.round(parseFloat(p.price) * (1 - parseFloat(p.offerPercent) / 100))
                      : null

                    return (
                      <div className="mb-2.5">
                        {hasOffer && (
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500 text-white">
                              {p.offerPercent}% OFF
                            </span>
                            <span className="text-xs text-lab-muted line-through">{basePrice}</span>
                          </div>
                        )}
                        <p className={`text-xs font-medium ${plan.accentColor}`}>
                          {hasOffer ? `৳${discountedPrice} BDT` : basePrice}
                        </p>
                      </div>
                    )
                  })()}
                  {plan.id === 'none' ? (
                    <div className="w-full py-2.5 rounded-xl text-xs text-lab-muted text-center border border-lab-border dark:border-lab-dark-border">
                      No plan
                    </div>
                  ) : isActive ? (
                    <div className={`w-full py-2.5 rounded-xl text-xs font-semibold text-center border ${plan.btnColor}`}>
                      Current Plan
                    </div>
                  ) : (
                    <button
                      onClick={() => handlePurchaseClick(plan)}
                      className={`w-full py-2.5 rounded-xl text-xs font-semibold transition border ${plan.btnColor}`}>
                      {isExpiredPlan ? 'Renew Plan' : activePlanId !== 'none' ? 'Switch Plan' : 'Get This Plan'}
                    </button>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* How it works */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
          className="rounded-2xl p-5 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">
          <p className="text-xs font-semibold text-lab-muted uppercase tracking-wider mb-3">How It Works</p>
          <div className="space-y-2 text-sm text-lab-muted leading-relaxed">
            <p>Click "Get This Plan" and XENA will guide you through the process.</p>
            <p>You'll contact us directly — a pre-filled message will be ready for you.</p>
            <p>Available in 6-month or yearly billing cycles.</p>
            <p>Starter covers one specific project. Pro and Elite cover all your XANIN XZ projects.</p>
            <p>Upgrade from Starter to Pro anytime at 70% of Starter price.</p>
            <p>Elite members get a dedicated channel and are always first in the queue.</p>
          </div>
        </motion.div>
      </div>

      {/* XENA Flow Modal */}
      <AnimatePresence>
        {xenaStep && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center px-4 pb-6 sm:pb-0"
            onClick={() => setXenaStep(null)}>
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl p-6 bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border">

              {/* XENA header */}
              <div className="flex items-center gap-3 mb-5">
                <img
                  src={xenaStep === 'summary' || xenaStep === 'contact' ? xenaHappy : xenaThink}
                  className="w-11 h-11 rounded-full border-2 border-[#6366f1]/30 flex-shrink-0"
                  alt="Xena"
                />
                <div>
                  <p className="text-sm font-bold text-lab-text dark:text-lab-dark-text">XENA</p>
                  <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider">Your Guide</p>
                </div>
              </div>

              {/* Ask domain */}
              {xenaStep === 'ask-domain' && (
                <div>
                  <p className="text-lab-text dark:text-lab-dark-text text-sm mb-1">
                    You have a domain — <span className="font-semibold text-[#6366f1]">{guard?.domain?.name}</span>.
                  </p>
                  <p className="text-lab-muted text-sm mb-6">
                    Want to include domain renewal ({guard?.domain?.price}) in this order?
                  </p>
                  <div className="flex gap-3">
                    <button onClick={() => handleDomainAnswer(true)}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-[#6366f1] hover:bg-[#5254cc] text-white transition">
                      Yes, add it
                    </button>
                    <button onClick={() => handleDomainAnswer(false)}
                      className="flex-1 py-2.5 rounded-xl text-sm font-medium text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                      No thanks
                    </button>
                  </div>
                </div>
              )}

              {/* Ask hosting */}
              {xenaStep === 'ask-hosting' && (
                <div>
                  <p className="text-lab-text dark:text-lab-dark-text text-sm mb-1">
                    You also have hosting — <span className="font-semibold text-[#6366f1]">{guard?.hosting?.name}</span>.
                  </p>
                  <p className="text-lab-muted text-sm mb-6">
                    Want to include hosting renewal ({guard?.hosting?.price}) too?
                  </p>
                  <div className="flex gap-3">
                    <button onClick={() => handleHostingAnswer(true)}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-[#6366f1] hover:bg-[#5254cc] text-white transition">
                      Yes, add it
                    </button>
                    <button onClick={() => handleHostingAnswer(false)}
                      className="flex-1 py-2.5 rounded-xl text-sm font-medium text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                      No thanks
                    </button>
                  </div>
                </div>
              )}

              {/* Summary */}
              {xenaStep === 'summary' && (
                <div>
                  <p className="text-lab-text dark:text-lab-dark-text text-sm mb-4">Here's your order summary:</p>
                  <div className="rounded-xl p-4 mb-4 space-y-2.5 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-lab-muted">Plan</p>
                      <p className="text-sm font-bold text-lab-text dark:text-lab-dark-text">{selectedPlan?.label}</p>
                    </div>
                    {wantDomain && guard?.domain?.name && (
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-lab-muted">Domain</p>
                        <p className="text-sm text-lab-text dark:text-lab-dark-text">{guard.domain.name} — {guard.domain.price}</p>
                      </div>
                    )}
                    {wantHosting && guard?.hosting?.name && (
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-lab-muted">Hosting</p>
                        <p className="text-sm text-lab-text dark:text-lab-dark-text">{guard.hosting.name} — {guard.hosting.price}</p>
                      </div>
                    )}
                  </div>
                  <p className="text-lab-muted text-xs mb-5 leading-relaxed">
                    Contact us to complete this order. A pre-filled message is ready for you.
                  </p>
                  <div className="flex gap-3">
                    <button onClick={() => setXenaStep('contact')}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-[#6366f1] hover:bg-[#5254cc] text-white transition">
                      Contact Now
                    </button>
                    <button onClick={() => setXenaStep(null)}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                      Later
                    </button>
                  </div>
                </div>
              )}

              {/* Contact */}
              {xenaStep === 'contact' && (
                <div>
                  <p className="text-lab-text dark:text-lab-dark-text text-sm mb-5">
                    {clientType === 'local'
                      ? "You'll be redirected to the payments page with your plan pre-selected."
                      : "Please reach out directly to arrange payment."
                    }
                  </p>

                  {clientType === 'local' ? (
                    <button
                      onClick={() => {
                        const extras = []
                        if (wantDomain && guard?.domain?.name) extras.push({
                          id: "domain",
                          type: "domain",
                          title: `Domain — ${guard.domain.name}`,
                          subtitle: `Renewal · ${guard.domain.cycle || "yearly"}`,
                          price: guard.domain.price,
                        })
                        if (wantHosting && guard?.hosting?.name) extras.push({
                          id: "hosting",
                          type: "hosting",
                          title: `Hosting — ${guard.hosting.name}`,
                          subtitle: `Renewal · ${guard.hosting.cycle || "yearly"}`,
                          price: guard.hosting.price,
                        })
                        navigate('/payments', {
                          state: {
                            guardPlan: {
                              id: "guard_plan",
                              type: "guard_plan",
                              title: selectedPlan?.label,
                              subtitle: "Partnership Plan",
                              price: (() => {
                                const p = pricing[selectedPlan?.id]
                                if (!p?.price) return "Contact for pricing"
                                if (p.offer && p.offerPercent) {
                                  const discounted = Math.round(parseFloat(p.price) * (1 - parseFloat(p.offerPercent) / 100))
                                  return `৳${discounted} BDT`
                                }
                                return `৳${p.price} BDT`
                              })(),
                            },
                            extras,
                          }
                        })
                      }}
                      className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-lab-accent hover:opacity-90 transition mb-3">
                      Go to Payments →
                    </button>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <a href={`https://wa.me/8801352192471?text=${buildContactMessage()}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center justify-between w-full py-3 px-4 rounded-xl text-sm font-semibold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/20 hover:border-green-400 transition">
                        WhatsApp <span>→</span>
                      </a>
                      <a href={`mailto:yousufx76@gmail.com?subject=Partnership Plan — ${selectedPlan?.label}&body=${buildContactMessage()}`}
                        className="flex items-center justify-between w-full py-3 px-4 rounded-xl text-sm font-semibold text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:border-[#6366f1]/40 transition">
                        Gmail <span>→</span>
                      </a>
                    </div>
                  )}

                  <button onClick={() => setXenaStep(null)}
                    className="mt-3 w-full py-2.5 rounded-xl text-sm font-medium text-lab-muted bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition">
                    Close
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}