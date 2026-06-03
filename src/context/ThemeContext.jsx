import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext()

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    // Check saved preference first
    const saved = localStorage.getItem('xanin-lab-theme')
    if (saved) return saved
    // Auto-detect device preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  useEffect(() => {
    // Toggle dark class on html element
    document.documentElement.classList.toggle('dark', theme === 'dark')
    // Explicitly set body background color for immediate visual feedback
    document.body.style.backgroundColor = theme === 'dark' ? '#0f0f14' : '#f8f8fb'
    // Save to localStorage
    localStorage.setItem('xanin-lab-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark')

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}