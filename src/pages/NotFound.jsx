import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-lab-bg dark:bg-lab-dark-bg flex items-center justify-center px-6">
      <div className="text-center max-w-md mx-auto">

        {/* 404 */}
        <motion.p
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-[100px] md:text-[130px] font-bold leading-none select-none"
          style={{
            background: 'linear-gradient(135deg, #6366f1 0%, rgba(99,102,241,0.2) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          404
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <p className="text-xs font-semibold text-[#6366f1] uppercase tracking-widest mb-3">Page Not Found</p>
          <h1 className="text-xl font-semibold text-lab-text dark:text-lab-dark-text mb-3">
            This page doesn't exist.
          </h1>
          <p className="text-sm text-lab-muted leading-relaxed mb-8 max-w-xs mx-auto">
            You may have mistyped the URL or the page was moved. Head back to safety.
          </p>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-lab-muted border border-lab-border dark:border-lab-dark-border hover:text-lab-text dark:hover:text-lab-dark-text transition-all"
            >
              <ArrowLeft size={14} /> Go Back
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-white transition-all hover:opacity-90"
              style={{ background: '#6366f1' }}
            >
              <Home size={14} /> Dashboard
            </button>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-lab-muted text-xs mt-14 font-mono uppercase tracking-widest opacity-30"
        >
          XANIN LAB — error 404
        </motion.p>

      </div>
    </div>
  )
}