import { useEffect, useState } from "react"
import { useParams, useLocation, useNavigate } from "react-router-dom"
import { db } from "../firebase"
import { doc, getDoc, setDoc, addDoc, collection } from "firebase/firestore"
import { motion, AnimatePresence } from "framer-motion"
import xenaWelcome from "../assets/welcome.png"
import xenaCelebrate from "../assets/celebrate.png"

// ─── Default services data ────────────────────────────────────────────────────
const DEFAULT_SERVICES = {
  categories: [
    {
      id: "web-design",
      name: "Web Design",
      namebn: "ওয়েব ডিজাইন",
      icon: "🌐",
      services: [
        {
          id: "pages",
          name: "Pages",
          namebn: "পেইজ",
          description: "Number of pages for your website.",
          descriptionbn: "আপনার ওয়েবসাইটের পেইজের সংখ্যা।",
          details: "Each page includes responsive design, animations, and full mobile optimization. Price is per page. Choose a fixed number or discuss with Kaizo for a custom count.",
          detailsbn: "প্রতিটি পেইজে রেসপন্সিভ ডিজাইন, অ্যানিমেশন এবং সম্পূর্ণ মোবাইল অপটিমাইজেশন অন্তর্ভুক্ত। মূল্য প্রতি পেইজ অনুযায়ী।",
          type: "per-page",
          pageOptions: [1, 2, 3, 5, 10],
          prices: { local: 300, medium: 800, premium: 15 },
        },
        {
          id: "form",
          name: "Workable Form",
          namebn: "ওয়ার্কেবল ফর্ম",
          description: "Contact or inquiry form connected to your email.",
          descriptionbn: "আপনার ইমেইলের সাথে সংযুক্ত যোগাযোগ বা অনুসন্ধান ফর্ম।",
          details: "Fully functional form that sends submissions directly to your inbox. Choose EmailJS (free tier friendly) or Resend (higher volume, more reliable). Includes validation and spam protection.",
          detailsbn: "সম্পূর্ণ কার্যকরী ফর্ম যা সরাসরি আপনার ইনবক্সে জমা পাঠায়। EmailJS বা Resend বেছে নিন।",
          type: "options",
          options: [
            { id: "emailjs", name: "EmailJS", namebn: "ইমেইলজেএস", prices: { local: 500, medium: 1200, premium: 20 } },
            { id: "resend", name: "Resend", namebn: "রিসেন্ড", prices: { local: 600, medium: 1500, premium: 25 } },
          ],
        },
        {
          id: "discord-bot",
          name: "Discord Bot",
          namebn: "ডিসকর্ড বট",
          description: "Custom Discord bot for your server or developer needs.",
          descriptionbn: "আপনার সার্ভার বা ডেভেলপার প্রয়োজনের জন্য কাস্টম ডিসকর্ড বট।",
          details: "Server Bot: moderation, welcome messages, role management, custom commands for your Discord community. Developer Bot: advanced API integrations, webhooks, slash commands, custom logic for developer tooling.",
          detailsbn: "সার্ভার বট: মডারেশন, ওয়েলকাম মেসেজ, রোল ম্যানেজমেন্ট। ডেভেলপার বট: এডভান্সড API ইন্টিগ্রেশন।",
          type: "options",
          options: [
            { id: "server-bot", name: "Server Bot", namebn: "সার্ভার বট", prices: { local: 800, medium: 2000, premium: 35 } },
            { id: "dev-bot", name: "Developer Bot", namebn: "ডেভেলপার বট", prices: { local: 1500, medium: 3500, premium: 60 } },
          ],
        },
        {
          id: "hosting",
          name: "Hosting Setup",
          namebn: "হোস্টিং সেটআপ",
          description: "Get your website live on the internet.",
          descriptionbn: "আপনার ওয়েবসাইট ইন্টারনেটে লাইভ করুন।",
          details: "Vercel: best for React/Next.js apps, fast CDN, free tier available. Main Hosting (VPS): full control, custom server, best for complex backends. Shared Hosting: budget option for simple HTML/PHP sites.",
          detailsbn: "Vercel: React/Next.js অ্যাপের জন্য সেরা। মেইন হোস্টিং: পূর্ণ নিয়ন্ত্রণ। শেয়ার্ড হোস্টিং: বাজেট অপশন।",
          type: "options",
          options: [
            { id: "vercel", name: "Vercel", namebn: "ভার্সেল", prices: { local: 300, medium: 600, premium: 10 } },
            { id: "vps", name: "Main / VPS", namebn: "মেইন / ভিপিএস", prices: { local: 1000, medium: 2500, premium: 40 } },
            { id: "shared", name: "Shared Hosting", namebn: "শেয়ার্ড হোস্টিং", prices: { local: 600, medium: 1200, premium: 20 } },
          ],
        },
        {
          id: "domain",
          name: "Domain",
          namebn: "ডোমেইন",
          description: "Your website's address on the internet.",
          descriptionbn: "ইন্টারনেটে আপনার ওয়েবসাইটের ঠিকানা।",
          details: "Vercel Domain: free subdomain (yoursite.vercel.app) — great for starting out. Custom Domain: buy and connect your own .com/.net/.xyz domain — looks professional and builds your brand.",
          detailsbn: "ভার্সেল ডোমেইন: বিনামূল্যে সাবডোমেইন। কাস্টম ডোমেইন: নিজের .com/.net ডোমেইন কিনুন।",
          type: "options",
          options: [
            { id: "vercel-domain", name: "Vercel Domain", namebn: "ভার্সেল ডোমেইন", prices: { local: 200, medium: 500, premium: 8 } },
            { id: "custom-domain", name: "Custom Domain", namebn: "কাস্টম ডোমেইন", prices: { local: 500, medium: 900, premium: 15 } },
          ],
        },
        {
          id: "seo",
          name: "SEO Setup",
          namebn: "এসইও সেটআপ",
          description: "Make Google know your website exists.",
          descriptionbn: "গুগলকে জানান আপনার ওয়েবসাইট আছে।",
          details: "Full SEO setup including: Google Search Console registration, sitemap generation, robots.txt, meta tags, Open Graph (social preview), schema markup (structured data), and Google Analytics integration. Your site will be indexed and discoverable.",
          detailsbn: "সম্পূর্ণ এসইও সেটআপ: গুগল সার্চ কনসোল, সাইটম্যাপ, মেটা ট্যাগ, স্কিমা মার্কআপ এবং গুগল অ্যানালিটিক্স।",
          type: "single",
          prices: { local: 700, medium: 1800, premium: 30 },
        },
        {
          id: "maintenance",
          name: "Yearly Maintenance",
          namebn: "বার্ষিক রক্ষণাবেক্ষণ",
          description: "I manage and maintain your website for a full year.",
          descriptionbn: "আমি এক বছরের জন্য আপনার ওয়েবসাইট পরিচালনা ও রক্ষণাবেক্ষণ করব।",
          details: "Annual contract covering: bug fixes, content updates, dependency updates, performance monitoring, uptime checks, minor feature additions, and priority support. You focus on your business — I keep your site running perfectly.",
          detailsbn: "বার্ষিক চুক্তি: বাগ ফিক্স, কন্টেন্ট আপডেট, পারফরম্যান্স মনিটরিং এবং প্রাধান্য সাপোর্ট।",
          type: "single",
          prices: { local: 1500, medium: 4000, premium: 80 },
        },
      ],
    },
  ],
}

// ─── Translations ─────────────────────────────────────────────────────────────
const t = {
  en: {
    back: "← BACK",
    catalog: "// SERVICE CATALOG",
    pickCategory: "Pick a Category",
    pickCategoryDesc: "Select a service category to explore what's available.",
    cart: "YOUR SELECTION",
    total: "ESTIMATED TOTAL",
    submit: "SEND INQUIRY →",
    submitDesc: "We'll discuss details and I'll send you an invite link.",
    name: "Your Name",
    email: "Your Email",
    discuss: "Discuss with Kaizo",
    discussbn: "কাইজোর সাথে আলোচনা করুন",
    infoClose: "CLOSE",
    pages: "pages",
    selectOption: "Select an option",
    added: "ADDED ✓",
    add: "ADD TO SELECTION",
    noItems: "No items selected yet.",
    successTitle: "Inquiry Sent!",
    successDesc: "Master Kaizo has been notified. He'll reach out to discuss and send your invite link.",
    currency: "Currency",
  },
  bn: {
    back: "← ফিরে যান",
    catalog: "// সার্ভিস ক্যাটালগ",
    pickCategory: "ক্যাটাগরি বেছে নিন",
    pickCategoryDesc: "কোন ধরনের সার্ভিস দেখতে চান তা বেছে নিন।",
    cart: "আপনার সিলেকশন",
    total: "আনুমানিক মোট",
    submit: "ইনকোয়ারি পাঠান →",
    submitDesc: "আমরা বিস্তারিত আলোচনা করব এবং আমি আপনাকে একটি ইনভাইট লিংক পাঠাব।",
    name: "আপনার নাম",
    email: "আপনার ইমেইল",
    discuss: "কাইজোর সাথে আলোচনা করুন",
    infoClose: "বন্ধ করুন",
    pages: "পেইজ",
    selectOption: "একটি অপশন বেছে নিন",
    added: "যোগ হয়েছে ✓",
    add: "সিলেকশনে যোগ করুন",
    noItems: "এখনও কিছু সিলেক্ট করা হয়নি।",
    successTitle: "ইনকোয়ারি পাঠানো হয়েছে!",
    successDesc: "মাস্টার কাইজো নোটিফাইড হয়েছেন। তিনি শীঘ্রই যোগাযোগ করবেন।",
    currency: "মুদ্রা",
  }
}

export default function CatalogCategory() {
  const { tier } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const lang = location.state?.lang || "en"
  const [currency, setCurrency] = useState(location.state?.currency || (tier === "premium" ? "USD" : "BDT"))
  const [currentLang, setCurrentLang] = useState(lang)
  const [services, setServices] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [cart, setCart] = useState([])
  const [pageSelections, setPageSelections] = useState({})
  const [optionSelections, setOptionSelections] = useState({})
  const [infoPopup, setInfoPopup] = useState(null)
  const [clientName, setClientName] = useState("")
  const [clientEmail, setClientEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const tx = t[currentLang]

  useEffect(() => { fetchServices() }, [])

  async function fetchServices() {
    try {
      const snap = await getDoc(doc(db, "catalog", "services"))
      if (snap.exists()) {
        setServices(snap.data())
      } else {
        await setDoc(doc(db, "catalog", "services"), DEFAULT_SERVICES)
        setServices(DEFAULT_SERVICES)
      }
    } catch (err) {
      console.error(err)
      setServices(DEFAULT_SERVICES)
    } finally {
      setLoading(false)
    }
  }

  function getPrice(service, optionId = null) {
    if (optionId) {
      const option = service.options?.find(o => o.id === optionId)
      return option?.prices?.[tier] || 0
    }
    return service.prices?.[tier] || 0
  }

  function formatPrice(amount) {
    if (currency === "USD") {
      const usdAmount = tier !== "premium" ? (amount / 110).toFixed(2) : amount
      return `$${usdAmount}`
    }
    const bdtAmount = tier === "premium" ? Math.round(amount * 110) : amount
    return `৳${bdtAmount}`
  }

  function isInCart(serviceId, optionId = null) {
    return cart.some(c => c.serviceId === serviceId && c.optionId === optionId)
  }

  function toggleCart(service, optionId = null, pageCount = null) {
    const key = `${service.id}-${optionId || "single"}`
    const exists = cart.some(c => c.key === key)
    if (exists) {
      setCart(prev => prev.filter(c => c.key !== key))
    } else {
      const price = optionId ? getPrice(service, optionId) : getPrice(service)
      const finalPrice = pageCount ? price * pageCount : price
      const optionObj = service.options?.find(o => o.id === optionId)
      setCart(prev => [...prev, {
        key,
        serviceId: service.id,
        optionId,
        name: currentLang === "bn" ? service.namebn : service.name,
        optionName: optionObj ? (currentLang === "bn" ? optionObj.namebn : optionObj.name) : null,
        pageCount,
        price: finalPrice,
        rawPrice: price,
      }])
    }
  }

  function totalEstimate() {
    return cart.reduce((sum, item) => sum + item.price, 0)
  }

  async function handleSubmit() {
    if (!clientName || !clientEmail || cart.length === 0) return
    setSubmitting(true)
    try {
      await addDoc(collection(db, "orders"), {
        clientName,
        clientEmail,
        tier,
        currency,
        lang: currentLang,
        selectedServices: cart,
        totalEstimate: totalEstimate(),
        status: "new",
        createdAt: new Date().toISOString(),
      })
      setSubmitted(true)
    } catch (err) { console.error(err) }
    finally { setSubmitting(false) }
  }

  const tierColors = {
    local: { main: "rgba(99,102,241,0.8)", border: "rgba(99,102,241,0.3)", glow: "rgba(99,102,241,0.15)" },
    medium: { main: "rgba(139,92,246,0.8)", border: "rgba(139,92,246,0.3)", glow: "rgba(139,92,246,0.15)" },
    premium: { main: "rgba(234,179,8,0.8)", border: "rgba(234,179,8,0.3)", glow: "rgba(234,179,8,0.15)" },
  }
  const tc = tierColors[tier] || tierColors.local

  if (loading) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest">// LOADING SERVICES...</p>
    </div>
  )

  if (submitted) return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <img src={xenaCelebrate} alt="XENA" className="w-24 h-24 rounded-full mx-auto mb-6 float"
          style={{ border: "2px solid rgba(99,102,241,0.5)", boxShadow: "0 0 30px rgba(99,102,241,0.2)" }} />
        <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-3">// INQUIRY SENT</p>
        <h2 className="font-lab text-3xl font-bold text-white mb-3 tracking-wide">{tx.successTitle}</h2>
        <p className="text-gray-400 max-w-md mx-auto leading-relaxed">{tx.successDesc}</p>
      </motion.div>
    </div>
  )

  const categories = services?.categories || []

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 relative">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Info popup */}
      <AnimatePresence>
        {infoPopup && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(14px)" }}
            onClick={() => setInfoPopup(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="w-full max-w-md rounded-3xl p-6"
              style={{ background: "rgba(10,10,20,0.99)", border: `1px solid ${tc.border}`, boxShadow: `0 0 40px ${tc.glow}` }}
              onClick={e => e.stopPropagation()}>
              <p className="font-mono-lab text-xs tracking-widest mb-1" style={{ color: tc.main }}>// DETAILS</p>
              <h3 className="font-lab text-white text-xl font-bold tracking-wide mb-4">
                {currentLang === "bn" ? infoPopup.namebn : infoPopup.name}
              </h3>
              <p className="text-gray-300 leading-relaxed text-sm mb-6">
                {currentLang === "bn" ? infoPopup.detailsbn : infoPopup.details}
              </p>
              <button onClick={() => setInfoPopup(null)}
                className="w-full font-lab tracking-widest text-sm py-3 rounded-xl text-white transition"
                style={{ background: tc.main, border: `1px solid ${tc.border}` }}>
                {tx.infoClose}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-5xl mx-auto">

        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => selectedCategory ? setSelectedCategory(null) : navigate("/catalog")}
            className="font-mono-lab text-gray-500 hover:text-white text-xs tracking-widest transition">
            {tx.back}
          </button>
          <div className="flex items-center gap-3">
            {/* Currency toggle */}
            <button onClick={() => setCurrency(c => c === "BDT" ? "USD" : "BDT")}
              className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
              {tx.currency}: {currency}
            </button>
            {/* Language toggle */}
            <button onClick={() => setCurrentLang(l => l === "en" ? "bn" : "en")}
              className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
              style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)", color: "#6366f1" }}>
              {currentLang === "en" ? "বাংলা" : "English"}
            </button>
          </div>
        </div>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <p className="font-mono-lab text-xs tracking-widest mb-1" style={{ color: tc.main }}>{tx.catalog}</p>
          <h1 className="font-lab text-3xl sm:text-4xl font-bold text-white tracking-wide">
            {selectedCategory
              ? (currentLang === "bn" ? selectedCategory.namebn : selectedCategory.name)
              : tx.pickCategory}
          </h1>
          {!selectedCategory && <p className="text-gray-600 text-sm mt-1">{tx.pickCategoryDesc}</p>}
        </motion.div>

        {/* Category picker */}
        {!selectedCategory && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {categories.map((cat, i) => (
              <motion.div key={cat.id}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => setSelectedCategory(cat)}
                className="rounded-2xl p-6 cursor-pointer group"
                style={{ background: "rgba(10,10,20,0.85)", border: `1px solid ${tc.border}` }}
                whileHover={{ borderColor: tc.main }}>
                <span className="text-3xl mb-3 block">{cat.icon}</span>
                <h3 className="font-lab text-white font-bold text-lg tracking-wide">
                  {currentLang === "bn" ? cat.namebn : cat.name}
                </h3>
                <p className="font-mono-lab text-xs tracking-widest mt-1" style={{ color: tc.main }}>
                  {cat.services?.length} SERVICES →
                </p>
              </motion.div>
            ))}
          </div>
        )}

        {/* Services list */}
        {selectedCategory && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Services — 2/3 width */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              {selectedCategory.services.map((service, i) => (
                <motion.div key={service.id}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="rounded-2xl p-5"
                  style={{ background: "rgba(10,10,20,0.85)", border: `1px solid ${tc.border}` }}>

                  {/* Service header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1">
                      <h3 className="font-lab text-white font-bold tracking-wide">
                        {currentLang === "bn" ? service.namebn : service.name}
                      </h3>
                      <p className="text-gray-500 text-xs mt-0.5">
                        {currentLang === "bn" ? service.descriptionbn : service.description}
                      </p>
                    </div>
                    <button onClick={() => setInfoPopup(service)}
                      className="font-mono-lab text-xs px-2.5 py-1 rounded-lg flex-shrink-0 transition"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#6b7280" }}>
                      ? INFO
                    </button>
                  </div>

                  {/* Per-page type */}
                  {service.type === "per-page" && (
                    <div>
                      <p className="font-mono-lab text-gray-600 text-xs tracking-widest mb-2">
                        {formatPrice(getPrice(service))} / {tx.pages}
                      </p>
                      <div className="flex gap-2 flex-wrap mb-3">
                        {service.pageOptions.map(count => (
                          <button key={count}
                            onClick={() => setPageSelections(p => ({ ...p, [service.id]: count }))}
                            className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                            style={{
                              background: pageSelections[service.id] === count ? tc.main : "rgba(255,255,255,0.04)",
                              border: `1px solid ${pageSelections[service.id] === count ? tc.border : "rgba(255,255,255,0.08)"}`,
                              color: pageSelections[service.id] === count ? "#fff" : "#6b7280",
                            }}>
                            {count}
                          </button>
                        ))}
                        <button
                          onClick={() => setPageSelections(p => ({ ...p, [service.id]: "discuss" }))}
                          className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                          style={{
                            background: pageSelections[service.id] === "discuss" ? tc.main : "rgba(255,255,255,0.04)",
                            border: `1px solid ${pageSelections[service.id] === "discuss" ? tc.border : "rgba(255,255,255,0.08)"}`,
                            color: pageSelections[service.id] === "discuss" ? "#fff" : "#6b7280",
                          }}>
                          {currentLang === "bn" ? tx.discuss : tx.discuss}
                        </button>
                      </div>
                      {pageSelections[service.id] && (
                        <button
                          onClick={() => {
                            const count = pageSelections[service.id]
                            const key = `${service.id}-single`
                            const exists = cart.some(c => c.key === key)
                            if (exists) { setCart(p => p.filter(c => c.key !== key)); return }
                            const price = count === "discuss" ? 0 : getPrice(service) * count
                            setCart(p => [...p, {
                              key,
                              serviceId: service.id,
                              optionId: null,
                              name: currentLang === "bn" ? service.namebn : service.name,
                              optionName: count === "discuss" ? "Discuss with Kaizo" : `${count} pages`,
                              pageCount: count,
                              price,
                              rawPrice: getPrice(service),
                            }])
                          }}
                          className="w-full font-lab tracking-widest text-xs py-2.5 rounded-xl transition text-white"
                          style={{
                            background: cart.some(c => c.key === `${service.id}-single`) ? "rgba(74,222,128,0.15)" : tc.main,
                            border: `1px solid ${cart.some(c => c.key === `${service.id}-single`) ? "rgba(74,222,128,0.3)" : tc.border}`,
                            color: cart.some(c => c.key === `${service.id}-single`) ? "#4ade80" : "#fff",
                          }}>
                          {cart.some(c => c.key === `${service.id}-single`) ? tx.added : tx.add}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Options type */}
                  {service.type === "options" && (
                    <div className="flex flex-col gap-2">
                      {service.options.map(option => {
                        const key = `${service.id}-${option.id}`
                        const inCart = cart.some(c => c.key === key)
                        return (
                          <div key={option.id}
                            className="flex items-center justify-between px-4 py-3 rounded-xl"
                            style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${inCart ? tc.border : "rgba(255,255,255,0.07)"}` }}>
                            <div>
                              <p className="font-lab text-white text-sm tracking-wide">
                                {currentLang === "bn" ? option.namebn : option.name}
                              </p>
                              <p className="font-mono-lab text-xs mt-0.5" style={{ color: tc.main }}>
                                {formatPrice(option.prices[tier])}
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                if (inCart) { setCart(p => p.filter(c => c.key !== key)); return }
                                setCart(p => [...p, {
                                  key,
                                  serviceId: service.id,
                                  optionId: option.id,
                                  name: currentLang === "bn" ? service.namebn : service.name,
                                  optionName: currentLang === "bn" ? option.namebn : option.name,
                                  pageCount: null,
                                  price: option.prices[tier],
                                  rawPrice: option.prices[tier],
                                }])
                              }}
                              className="font-mono-lab text-xs px-3 py-1.5 rounded-lg transition"
                              style={{
                                background: inCart ? "rgba(74,222,128,0.1)" : "rgba(255,255,255,0.05)",
                                border: `1px solid ${inCart ? "rgba(74,222,128,0.3)" : "rgba(255,255,255,0.1)"}`,
                                color: inCart ? "#4ade80" : "#9ca3af",
                              }}>
                              {inCart ? "✓" : "+"}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Single type */}
                  {service.type === "single" && (
                    <div className="flex items-center justify-between">
                      <p className="font-mono-lab text-xs tracking-widest" style={{ color: tc.main }}>
                        {formatPrice(getPrice(service))}
                      </p>
                      <button
                        onClick={() => {
                          const key = `${service.id}-single`
                          const inCart = cart.some(c => c.key === key)
                          if (inCart) { setCart(p => p.filter(c => c.key !== key)); return }
                          setCart(p => [...p, {
                            key,
                            serviceId: service.id,
                            optionId: null,
                            name: currentLang === "bn" ? service.namebn : service.name,
                            optionName: null,
                            pageCount: null,
                            price: getPrice(service),
                            rawPrice: getPrice(service),
                          }])
                        }}
                        className="font-lab tracking-widest text-xs px-4 py-2 rounded-xl transition text-white"
                        style={{
                          background: cart.some(c => c.key === `${service.id}-single`) ? "rgba(74,222,128,0.15)" : tc.main,
                          border: `1px solid ${cart.some(c => c.key === `${service.id}-single`) ? "rgba(74,222,128,0.3)" : tc.border}`,
                          color: cart.some(c => c.key === `${service.id}-single`) ? "#4ade80" : "#fff",
                        }}>
                        {cart.some(c => c.key === `${service.id}-single`) ? tx.added : tx.add}
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Cart — 1/3 width */}
            <div className="lg:col-span-1">
              <div className="rounded-2xl p-5 sticky top-20"
                style={{ background: "rgba(10,10,20,0.9)", border: `1px solid ${tc.border}` }}>
                <p className="font-mono-lab text-xs tracking-widest mb-4" style={{ color: tc.main }}>
                  // {tx.cart}
                </p>

                {cart.length === 0 ? (
                  <p className="text-gray-700 text-xs font-mono-lab tracking-widest py-4 text-center">{tx.noItems}</p>
                ) : (
                  <div className="flex flex-col gap-2 mb-4">
                    {cart.map(item => (
                      <div key={item.key} className="flex items-start justify-between gap-2 py-2"
                        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <div className="flex-1 min-w-0">
                          <p className="font-lab text-white text-xs tracking-wide truncate">{item.name}</p>
                          {item.optionName && <p className="text-gray-600 text-xs">{item.optionName}</p>}
                        </div>
                        <p className="font-mono-lab text-xs flex-shrink-0" style={{ color: tc.main }}>
                          {item.price === 0 ? "TBD" : formatPrice(item.price)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {cart.length > 0 && (
                  <div className="rounded-xl px-3 py-2 mb-4 flex justify-between"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <p className="font-mono-lab text-gray-600 text-xs tracking-widest">{tx.total}</p>
                    <p className="font-lab font-bold text-white text-sm">{formatPrice(totalEstimate())}</p>
                  </div>
                )}

                {/* Client info */}
                <div className="flex flex-col gap-2 mb-4">
                  <input placeholder={tx.name} value={clientName} onChange={e => setClientName(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-[#6366f1] transition" />
                  <input placeholder={tx.email} value={clientEmail} onChange={e => setClientEmail(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-[#6366f1] transition" />
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={submitting || cart.length === 0 || !clientName || !clientEmail}
                  className="w-full font-lab tracking-widest text-sm py-3 rounded-xl transition text-white disabled:opacity-40"
                  style={{ background: tc.main, border: `1px solid ${tc.border}` }}>
                  {submitting ? "// SENDING..." : tx.submit}
                </button>
                <p className="text-gray-700 text-xs text-center mt-2 leading-relaxed">{tx.submitDesc}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}