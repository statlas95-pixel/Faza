import { useEffect, useState } from 'react'
import { language } from '../../shared/locale'

const L = (ru: string, en: string) => (language === 'en' ? en : ru)

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false))
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const onOff = () => { setOffline(true); setDismissed(false) }
    const onOn = () => { setOffline(false) }
    window.addEventListener('offline', onOff)
    window.addEventListener('online', onOn)
    return () => {
      window.removeEventListener('offline', onOff)
      window.removeEventListener('online', onOn)
    }
  }, [])

  if (!offline || dismissed) return null

  return (
    <div className="offline-bar no-print" role="status" aria-live="polite">
      <span>
        <b>{L('Офлайн-режим:', 'Offline mode:')}</b>{' '}
        {L(
          'открытые ранее главы, SVG-схемы и калькуляторы работают без сети; прогресс сохраняется локально.',
          'previously opened chapters, SVG diagrams, and calculators work offline; progress is saved locally.',
        )}
      </span>
      <button type="button" className="btn small ghost" onClick={() => setDismissed(true)}>
        ✕
      </button>
    </div>
  )
}

export function PwaInstallButton() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setEvt(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!evt || installed) return null

  async function install() {
    if (!evt) return
    await evt.prompt()
    const choice = await evt.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setEvt(null)
  }

  return (
    <button type="button" className="btn small ghost" onClick={() => void install()}>
      ⬇ {L('Установить как приложение (PWA)', 'Install as App (PWA)')}
    </button>
  )
}
