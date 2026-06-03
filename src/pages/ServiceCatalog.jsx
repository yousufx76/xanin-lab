import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { Globe } from "lucide-react"
import xenaWelcome from "../assets/welcome.png"

const translations = {
  en: {
    label: "Service Catalog",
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
    enter: "Explore Services →",
    currency: "Currency",
    language: "Language",
  },
  bn: {
    label: "সার্ভিস ক্যাটালগ",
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
    accentColor: "#6366f1",
    barClass: "bg-[#6366f1]",
    badgeClass: "text-[#6366f1] bg-[#6366f1]/8 border-[#6366f1]/20",
    btnClass: "bg-[#6366f1] hover:bg-[#5254cc]",
    defaultCurrency: "BDT",
    flag: "🇧🇩",
  },
  {
    id: "medium",
    accentColor: "#8b5cf6",
    barClass: "bg-[#8b5cf6]",
    badgeClass: "text-[#8b5cf6] bg-[#8b5cf6]/8 border-[#8b5cf6]/20",
    btnClass: "bg-[#8b5cf6] hover:bg-[#7c3aed]",
    defaultCurrency: "BDT",
    flag: "⚡",
  },
  {
    id: "premium",
    accentColor: "#eab308",
    barClass: "bg-amber-400",
    badgeClass: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-400/10 border-amber-200 dark:border-amber-400/20",
    btnClass: "bg-amber-400 hover:bg-amber-500",
    defaultCurrency: "USD",
    flag: "🌍",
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
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg px-4 sm:px-6 py-10 relative overflow-hidden">

      {/* Blackhole animation overlay — intentionally kept as inline style, it's a full-screen effect */}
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
              background: tiers.find(tr => tr.id === enteringTier)?.accentColor || "#6366f1",
            }}
          />
        )}
      </AnimatePresence>

      <div className="max-w-5xl mx-auto relative z-10">

        {/* Top bar */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <img
              src={xenaWelcome}
              alt="XENA"
              className="w-8 h-8 rounded-full ring-2 ring-[#6366f1]/40" />
            <span className="text-sm font-bold text-lab-text dark:text-lab-dark-text tracking-wide">
              XANIN XZ
            </span>
          </div>

          <button
            onClick={() => setLang(l => l === "en" ? "bn" : "en")}
            className="flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-xl text-[#6366f1] bg-[#6366f1]/8 dark:bg-[#6366f1]/15 border border-[#6366f1]/20 hover:bg-[#6366f1]/15 dark:hover:bg-[#6366f1]/25 transition-all">
            <Globe size={13} />
            {lang === "en" ? "বাংলা" : "English"}
          </button>
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12">
          <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-wider mb-2">
            {t.label}
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold text-lab-text dark:text-lab-dark-text mb-3">
            {t.title}
          </h1>
          <p className="text-sm text-lab-muted max-w-md mx-auto leading-relaxed">
            {t.subtitle}
          </p>
        </motion.div>

        {/* Tier cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-2xl overflow-hidden bg-white dark:bg-lab-dark-card border border-lab-border dark:border-lab-dark-border hover:border-[#6366f1]/30 dark:hover:border-[#6366f1]/30 transition-all duration-200">

              {/* Top accent bar */}
              <div className={`h-1 w-full ${tier.barClass}`} />

              <div className="p-6">

                {/* Flag + currency toggle */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl">{tier.flag}</span>
                  <button
                    onClick={() => toggleCurrency(tier.id)}
                    className={`text-xs font-medium px-2.5 py-1 rounded-xl border transition-all ${tier.badgeClass}`}>
                    {currencies[tier.id]}
                  </button>
                </div>

                {/* Name + sub */}
                <h2 className="text-xl font-bold text-lab-text dark:text-lab-dark-text mb-1">
                  {t[tier.id]}
                </h2>
                <p className={`text-xs font-semibold uppercase tracking-wider mb-3 ${tier.id === "premium" ? "text-amber-500 dark:text-amber-400" : "text-[#6366f1]"}`}>
                  {t[`${tier.id}Sub`]}
                </p>
                <p className="text-sm text-lab-muted leading-relaxed mb-6">
                  {t[`${tier.id}Desc`]}
                </p>

                {/* Currency display */}
                <div className="rounded-xl px-3 py-2 mb-6 flex items-center gap-2 bg-lab-bg dark:bg-lab-dark-bg border border-lab-border dark:border-lab-dark-border">
                  <span className="text-xs text-lab-muted">{t.currency}:</span>
                  <span className={`text-xs font-bold ${tier.id === "premium" ? "text-amber-500 dark:text-amber-400" : "text-[#6366f1]"}`}>
                    {currencies[tier.id] === "BDT" ? "৳ Taka" : "$ Dollar"}
                  </span>
                </div>

                <motion.button
                  onClick={() => handleEnter(tier.id)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className={`w-full text-sm font-semibold py-3.5 rounded-xl text-white transition-all ${tier.btnClass}`}>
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
          <p className="text-xs text-lab-muted">
            XANIN XZ · xaninstudio@gmail.com · All prices are estimates and subject to discussion
          </p>
        </motion.div>
      </div>
    </div>
  )
}