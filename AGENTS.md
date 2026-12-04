# Работа над платформой «Фаза» (Antigravity Rules)

«Фаза» — двуязычная (RU/EN) учебная платформа для косметических химиков и технологов (`statlas95-pixel/Faza`, публичный адрес https://faza-1boj.onrender.com/). Общайся с Димой на русском языке, объясняй изменения по делу и показывай, как увидеть результат в приложении.

---

## 1. Протокол работы с двух ПК (домашний ↔ рабочий)

Разработка ведётся попеременно на двух машинах через GitHub (`origin/main`). Чтобы оба ПК всегда работали в единых рамках и с общим маршрутом:

1. **Начало каждой сессии (обязательно до правок):**
   - Проверь состояние Git: `git fetch origin` и `git status -sb`. Если локальная ветка отстаёт от `origin/main` — выполни `git pull --ff-only` (при необходимости обнови зависимости через `npm ci`).
   - Прочитай верхний блок [HANDOFF.md](HANDOFF.md) и [docs/ROADMAP.md](docs/ROADMAP.md), чтобы точно знать последний коммит, завершённые этапы и согласованный следующий шаг.
2. **Работа законченными этапами:**
   - Один связанный набор изменений → проверки (`npm run check`, `npm test`, `npm run build`, при изменении роутера/бандла/контента также `npm run build:single`) → браузерная проверка затронутых сценариев → обновление верхнего блока `HANDOFF.md` (и статуса в `docs/ROADMAP.md`, если шаг из дорожной карты закрыт) → коммит и `git push`.
   - Незавершённую работу или сломанную сборку в `main` не пушить — для долгих незавершённых задач используй feature-ветку и запушь её в `origin`, чтобы продолжить с другого ПК.
3. **Честность проверок:**
   - Всегда отличай проверки, выполненные в текущей сессии, от записей из истории `HANDOFF.md`.
   - `main` автоматически деплоится на Render (сервис `Faza`, `srv-dbtlav15efls73e3mlm0`); сам факт `git push` не означает проверку live-деплоя, пока он не подтверждён.

---

## 2. Актуальная архитектура и где что менять

Подробные инварианты совместимости прогресса зафиксированы в `docs/ARCHITECTURE.md`, синтаксис контента — в `docs/AUTHORING.md`, деплой и Render Blueprint — в `docs/DEPLOY.md` и `render.yaml`.

- **Контент (`content/`):**
  - 60 глав теории: `content/topics/*.md`
  - 54 практикума/кейса: `content/labs/*.yaml`
  - Словарь (234 термина) и источники (47): `content/glossary.yaml`, `content/sources.yaml`
  - Каталог сырья (190 ингредиентов) и пресеты Песочницы: `content/ingredients.yaml`, `content/sandbox-presets.yaml`
  - Маршрут, навыки и диагностика: `content/curriculum.yaml`, `content/skills.yaml`, `content/diagnostic.yaml`
  - Двуязычные схемы (180 пар = 360 файлов): `content/images/ru/*.svg`, `content/images/en/*.svg`, реестр `content/images/registry.yaml`
  - Английские переводы: `content/locales/en.json`
- **Клиент (`src/`):**
  - Страницы: `src/pages/` (`Home`, `Topics`, `Sandbox`, `Tools`, `Learning`, `Portfolio`, `Assessment`, `Tutor`, …)
  - Интерактивные инженерные виджеты: `src/widgets/` (`EngineeringWidgets.tsx`, реестр `index.tsx`)
  - Движки практик: `src/labs/` (`LabPage.tsx`, `Worksheet`, `GmpTrainer`, `BranchingSim`, `ShiftTrend`, …)
  - Гибридный роутинг: `src/router-utils.ts`, `src/App.tsx`, `src/md.tsx` — веб-сборка использует `BrowserRouter` (`/topics/...`) + `<HashRedirector />` для старых ссылок `/#/...`; автономная сборка `dist-single/index.html` (`mode === 'single'`) обязана сохранять `HashRouter` и `eager` импорты.
  - Ленивая подгрузка контента и EN-словарей настроена в `vite.config.ts` (`fazaSplitPlugin`).
  - Офлайн-PWA: `public/sw.js`, `public/manifest.webmanifest`, `src/components/OfflineBanner.tsx`.
- **Общая детерминированная логика (`shared/`):**
  - Расчётные модели, прогресс, слияние, Песочница, виджеты, ежедневный план, локальный AI-ревьюер: `mastery.ts`, `merge.ts`, `formulation.ts`, `widget-models.ts`, `daily-plan.ts`, `local-mentor.ts`, `competencies.ts`.
- **Сервер (`server/`):**
  - `server/app.ts`, `server/index.ts`, `server/db.ts` (SQLite WAL + автобэкапы через `VACUUM INTO` и `/api/admin/backup`), `server/seo.ts` (динамические OG/JSON-LD, `/sitemap.xml`, `/robots.txt`), `server/ai.ts` (нативный Gemini + Anthropic + OpenAI-compatible, SSE-стриминг `/api/ai/tutor/stream`, RU/EN-промпты).

---

## 3. Обязательные стандарты качества (не нарушать)

1. **Стандарт «Учебник 2.1» для глав теории:**
   - Связный текст ~1 500–1 800 слов, 2–3 открытых сквозных расчёта с единицами, допущениями и независимым пересчётом, блоки `:::deep`, `:::takeaways`, `:::decision`, 3×3 проверочных вопроса (`checks`).
   - **0 кириллицы внутри KaTeX-формул** (`$...$`, `$$...$$`).
   - В каждой главе — **3 двуязычных Liquid Glass SVG** (`content/images/ru/` + `content/images/en/`) с поддержкой Light и Deep Obsidian Dark тем (`GlassFigure.tsx`), зарегистрированных в `content/images/registry.yaml`.
2. **Полный RU/EN-паритет:**
   - Любой новый текст UI, главы, лабы, виджета или глоссария сразу переводится в `content/locales/en.json` без машинных артефактов (`batch`, не `party`; `jacket`, не `shirt`; `DLVO`, `Debye`, `Hardy`).
   - Для английского языка не допускаются утечки кириллицы в теле страниц и интерфейсе.
3. **Совместимость данных и офлайн-режима:**
   - Не переименовывать существующие `id` тем, лаб, навыков и заданий без миграции прогресса.
   - Обучение, калькуляторы, Песочница и локальный разбор наставника обязаны работать без аккаунта и внешних API-ключей.
   - База (`data/`), секреты (`.env`) и `node_modules/` никогда не попадают в Git.
4. **Адаптивность и UI:**
   - Проверять ширины `1360 px` и мобильную `390 px`, Light и Dark темы; никаких горизонтальных скроллбаров на странице и у inline `.katex`.

---

## 4. Команды запуска и проверки

Среда: **Node.js 24** (как в `Dockerfile`).

```powershell
npm ci                  # установка зависимостей по lock-файлу
npm run dev             # интерфейс + сервер для разработки
npm start               # сборка и запуск на http://localhost:8787
npm run check           # строгая проверка контента, схем, SVG и ссылок
npm test                # все unit/integration тесты (Vitest)
npm run build           # проверка типов TS + веб-сборка + сборка сервера (dist-server/index.js)
npm run build:single    # автономный HTML-файл dist-single/index.html
```

Перед завершением этапа и `git push` должны чисто проходить `npm run check`, `npm test` и `npm run build` (и `npm run build:single` при изменениях роутинга/контента/сборки). Ключи ИИ-провайдеров для этих команд не требуются.
