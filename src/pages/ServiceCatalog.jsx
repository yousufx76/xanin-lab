import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import xenaWelcome from "../assets/welcome.png"

const translations = {
  en: {
    label: "// SERVICE CATALOG",
    title: "What are you here for?",
    subtitle: "Pick your client type to see services and pricing tailored for you.",
    local: "Local Client",
    localSub: "Based in Bangladesh",
    localDesc: "Affordable pricing in BDT, built for local businesses and students.",
    medium: "Medium Client",
    mediumSub: "Regional / Mid-tier",
    mediumDesc: "Balanced pricing for growing businesses who need quality work.",
    premium: "Premium Client",
    premiumSub: "International / US",
    premiumDesc: "Top-tier pricing in USD for clients who want the best.",
    enter: "EXPLORE SERVICES →",
    currency: "Currency",
    language: "Language",
  },
  bn: {
    label: "// সার্ভিস ক্যাটালগ",
    title: "আপনি কী খুঁজছেন?",
    subtitle: "আপনার ক্লায়েন্ট টাইপ বেছে নিন এবং আপনার জন্য কাস্টম সার্ভিস দেখুন।",
    local: "লোকাল ক্লায়েন্ট",
    localSub: "বাংলাদেশ থেকে",
    localDesc: "বাংলাদেশী ব্যবসা ও শিক্ষার্থীদের জন্য সাশ্রয়ী মূল্যে সেবা।",
    medium: "মিডিয়াম ক্লায়েন্ট",
    mediumSub: "আঞ্চলিক / মধ্যম স্তর",
    mediumDesc: "গুণমানের কাজের জন্য ক্রমবর্ধমান ব্যবসার জন্য সুষম মূল্য।",
    premium: "প্রিমিয়াম ক্লায়েন্ট",
    premiumSub: "আন্তর্জাতিক / US",
    premiumDesc: "সেরা মানের কাজের জন্য USD-তে টপ-টায়ার মূল্য।",
    enter: "সার্ভিস দেখুন →",
    currency: "মুদ্রা",
    language: "ভাষা",
  }
}

const tiers = [
  {
    id: "local",
    color: "rgba(99,102,241,0.8)",
    borderColor: "rgba(99,102,241,0.3)",
    glowColor: "rgba(99,102,241,0.15)",
    defaultCurrency: "BDT",
    badge: "🇧🇩",
  },
  {
    id: "medium",
    color: "rgba(139,92,246,0.8)",
    borderColor: "rgba(139,92,246,0.3)",
    glowColor: "rgba(139,92,246,0.15)",
    defaultCurrency: "BDT",
    badge: "⚡",
  },
  {
    id: "premium",
    color: "rgba(234,179,8,0.8)",
    borderColor: "rgba(234,179,8,0.3)",
    glowColor: "rgba(234,179,8,0.15)",
    defaultCurrency: "USD",
    badge: "🌍",
  },
]

export default function ServiceCatalog() {
  const [lang, setLang] = useState("en")
  const [currencies, setCurrencies] = useState({ local: "BDT", medium: "BDT", premium: "USD" })
  const [enteringTier, setEnteringTier] = useState(null)
  const navigate = useNavigate()
  const t = translations[lang]

  function handleEnter(tierId) {
    setEnteringTier(tierId)
    setTimeout(() => {
      navigate(`/catalog/${tierId}`, { state: { currency: currencies[tierId], lang } })
    }, 900)
  }

  function toggleCurrency(tierId) {
    setCurrencies(prev => ({
      ...prev,
      [tierId]: prev[tierId] === "BDT" ? "USD" : "BDT"
    }))
  }

  return (
    <div className="min-h-screen grid-bg px-4 sm:px-6 py-10 relative overflow-hidden">
      <div className="scan-line fixed inset-0 pointer-events-none h-40 w-full" />

      {/* Blackhole animation overlay */}
      <AnimatePresence>
        {enteringTier && (
          <motion.div
            initial={{ scale: 0, opacity: 0, borderRadius: "50%" }}
            animate={{ scale: 40, opacity: 1, borderRadius: "50%" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeIn" }}
            className="fixed z-50 pointer-events-none"
            style={{
              width: "100px",
              height: "100px",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              background: tiers.find(t => t.id === enteringTier)?.color || "#6366f1",
              boxShadow: `0 0 80px 40px ${tiers.find(t => t.id === enteringTier)?.glowColor}`,
            }}
          />
        )}
      </AnimatePresence>

      <div className="max-w-5xl mx-auto relative z-10">

        {/* Top bar — language + currency global */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <img src={xenaWelcome} alt="XENA" className="w-8 h-8 rounded-full float"
              style={{ border: "1.5px solid rgba(99,102,241,0.4)" }} />
            <span className="font-lab text-white text-sm font-bold tracking-widest">XANIN XZ</span>
          </div>

          {/* Language toggle */}
          <button
            onClick={() => setLang(l => l === "en" ? "bn" : "en")}
            className="font-mono-lab text-xs tracking-widest px-4 py-2 rounded-xl transition"
            style={{
              background: "rgba(99,102,241,0.1)",
              border: "1px solid rgba(99,102,241,0.25)",
              color: "#6366f1",
            }}>
            {lang === "en" ? "বাংলা" : "English"}
          </button>
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12">
          <p className="font-mono-lab text-[#6366f1] text-xs tracking-widest mb-2">{t.label}</p>
          <h1 className="font-lab text-4xl sm:text-5xl font-bold text-white tracking-wide mb-3">{t.title}</h1>
          <p className="text-gray-500 text-sm max-w-md mx-auto leading-relaxed">{t.subtitle}</p>
        </motion.div>

        {/* Tier cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-3xl overflow-hidden relative"
              style={{
                background: "rgba(10,10,20,0.9)",
                border: `1px solid ${tier.borderColor}`,
                boxShadow: `0 0 30px ${tier.glowColor}`,
              }}>

              {/* Top glow bar */}
              <div className="h-1 w-full" style={{ background: tier.color }} />

              <div className="p-6">
                {/* Badge + name */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl">{tier.badge}</span>
                  <div className="flex items-center gap-2">
                    {/* Currency toggle */}
                    <button
                      onClick={() => toggleCurrency(tier.id)}
                      className="font-mono-lab text-xs px-2.5 py-1 rounded-lg transition"
                      style={{
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        color: "#9ca3af",
                      }}>
                      {currencies[tier.id]}
                    </button>
                  </div>
                </div>

                <h2 className="font-lab text-white text-xl font-bold tracking-wide mb-1">
                  {t[tier.id]}
                </h2>
                <p className="font-mono-lab text-xs tracking-widest mb-3"
                  style={{ color: tier.id === "premium" ? "#eab308" : "#6366f1" }}>
                  {t[`${tier.id}Sub`]}
                </p>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">
                  {t[`${tier.id}Desc`]}
                </p>

                {/* Currency display */}
                <div className="rounded-xl px-3 py-2 mb-6 flex items-center gap-2"
                  style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <span className="font-mono-lab text-gray-600 text-xs tracking-widest">{t.currency}:</span>
                  <span className="font-mono-lab text-xs font-bold"
                    style={{ color: tier.id === "premium" ? "#eab308" : "#6366f1" }}>
                    {currencies[tier.id] === "BDT" ? "৳ Taka" : "$ Dollar"}
                  </span>
                </div>

                <motion.button
                  onClick={() => handleEnter(tier.id)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="w-full font-lab tracking-widest text-sm font-bold py-3.5 rounded-xl transition text-white"
                  style={{
                    background: tier.color,
                    border: `1px solid ${tier.borderColor}`,
                    boxShadow: `0 0 20px ${tier.glowColor}`,
                  }}>
                  {t.enter}
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-12">
          <p className="font-mono-lab text-gray-700 text-xs tracking-widest">
            // XANIN XZ · xaninstudio@gmail.com · All prices are estimates and subject to discussion
          </p>
        </motion.div>
      </div>
    </div>
  )
}