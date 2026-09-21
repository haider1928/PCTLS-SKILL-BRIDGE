import React, { createContext, useContext, useState, useCallback } from 'react'

type Toast = { id: string; type: 'info' | 'success' | 'error' | 'warn'; message: string }
const ToastContext = createContext<{ show: (type: Toast['type'], message: string) => void } | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const show = useCallback((type: Toast['type'], message: string) => {
    const id = String(Date.now()) + Math.random().toString(36).slice(2, 7)
    setToasts(t => [...t, { id, type, message }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 5000)
  }, [])
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div style={{ position: 'fixed', right: 20, bottom: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {toasts.map(t => (
          <div key={t.id} style={{ minWidth: 260, padding: '10px 14px', borderRadius: 8, color: 'white', background: t.type === 'success' ? '#0f6cbd' : t.type === 'error' ? '#c53030' : t.type === 'warn' ? '#d69e2e' : '#2b6cb0', boxShadow: '0 6px 18px rgba(15,20,40,0.12)' }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.type === 'success' ? 'Success' : t.type === 'error' ? 'Error' : t.type === 'warn' ? 'Warning' : 'Info'}</div>
            <div style={{ fontSize: 13 }}>{t.message}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
