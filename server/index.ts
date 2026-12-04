import { loadConfig } from './config'
import { openDb, createBackupSnapshot } from './db'
import { createAuth } from './auth'
import { loadContent } from './content'
import { createTutor } from './ai'
import { createApp } from './app'

const cfg = loadConfig()
const db = openDb(cfg.dataDir)
const auth = await createAuth(cfg, db)
const tutor = createTutor(cfg)
const app = createApp({ cfg, db, auth, content: loadContent(), tutor })

// Ежедневные онлайн-снапшоты SQLite WAL (VACUUM INTO) с ротацией последних 7 копий.
const runBackup = () => {
  try {
    const snap = createBackupSnapshot(db, cfg.dataDir, 7)
    console.log(`  бэкап SQLite: ${snap.file} (${Math.round(snap.bytes / 1024)} кБ)`)
  } catch (e) {
    console.error('Ошибка создания снапшота SQLite:', e)
  }
}
const initTimer = setTimeout(runBackup, 30_000)
initTimer.unref()
const dailyTimer = setInterval(runBackup, 24 * 60 * 60 * 1000)
dailyTimer.unref()

app.listen(cfg.port, () => {
  const st = tutor.status()
  console.log(`Фаза 2.0 — сервер запущен: ${cfg.baseUrl}`)
  console.log(`  данные: ${cfg.dataDir} · почта: ${cfg.smtp ? 'SMTP' : `папка ${cfg.dataDir}/outbox`}`)
  console.log(`  ИИ-наставник: ${st.configured ? st.models.map((m) => m.id).join(', ') : 'не настроен (см. .env.example)'}`)
})
