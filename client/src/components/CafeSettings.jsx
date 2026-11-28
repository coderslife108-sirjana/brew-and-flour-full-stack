import { createContext, useContext, useEffect, useState } from 'react'
import { getSettings } from '../api.js'

const CafeSettingsContext = createContext(null)

const themeVariables = (colors) => ({
  '--dark': colors.primary,
  '--dark-soft': colors.primarySoft,
  '--cream': colors.background,
  '--cream-deep': colors.surface,
  '--card': colors.card,
  '--gold': colors.accent,
  '--gold-deep': colors.accentDeep,
  '--green': colors.secondary,
  '--text-dark': colors.text,
  '--text-muted': colors.muted,
  '--text-light': colors.lightText,
  '--border': colors.border,
  '--danger': colors.danger,
  '--gold-rgb': colors.accent
    .match(/[a-f\d]{2}/gi)
    .map((part) => parseInt(part, 16))
    .join(', '),
  '--dark-rgb': colors.primary
    .match(/[a-f\d]{2}/gi)
    .map((part) => parseInt(part, 16))
    .join(', '),
})

export function CafeSettingsProvider({ children }) {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getSettings()
      .then((result) => {
        if (active) {
          setSettings(result)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
    return () => {
      active = false
    }
  }, [attempt])

  useEffect(() => {
    if (settings) document.title = settings.name
  }, [settings])

  if (!settings) {
    return (
      <main className="settings-status" role={error ? 'alert' : 'status'}>
        {error ? (
          <>
            <p>Could not load café settings. {error}</p>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Try again
            </button>
          </>
        ) : (
          <p>Loading café…</p>
        )}
      </main>
    )
  }

  return (
    <CafeSettingsContext.Provider value={settings}>
      <div className="app-theme" style={themeVariables(settings.colors)}>
        {children}
      </div>
    </CafeSettingsContext.Provider>
  )
}

export function useCafeSettings() {
  const settings = useContext(CafeSettingsContext)
  if (!settings) throw new Error('useCafeSettings must be used inside CafeSettingsProvider.')
  return settings
}
