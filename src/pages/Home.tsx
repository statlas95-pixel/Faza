import { tr } from '../../shared/locale'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { site, labById, topicById, topics, labs, ingredients, terms } from '../content'
import { useLearning } from '../learning'
import { DailyCaseCard } from '../components/DailyCaseCard'
import { DailyPlanCard } from '../components/DailyPlanCard'
import { GoalPicker, StepCard } from './Learning'
import { useTitle } from './util'
import emulsionMacro from '../assets/emulsion-macro.jpg'

type PhaseId = 'A' | 'B' | 'C'

const LAB_PHASES: Record<PhaseId, { label: string; sub: string; pct: number; temp: string; title: string; comp: string }> = {
  A: {
    label: 'Фаза A',
    sub: 'Водная',
    pct: 0.72,
    temp: '75 °C',
    title: 'Водная основа:',
    comp: 'вода, глицерин, хелатор',
  },
  B: {
    label: 'Фаза B',
    sub: 'Масляная',
    pct: 0.22,
    temp: '75 °C',
    title: 'Масляная фаза:',
    comp: 'эмоленты, эмульгатор ГЛБ 11.4',
  },
  C: {
    label: 'Фаза C',
    sub: 'Активы',
    pct: 0.06,
    temp: '≤ 40 °C',
    title: 'Активы и ввод:',
    comp: 'пантенол, консервант, буфер',
  },
}

const BATCH_OPTIONS = [100, 500, 1000] as const

/** Интерактивный лабораторный блок эмульсии в стиле японской R&D-лаборатории. */
function LabEmulsionCard() {
  const [phase, setPhase] = useState<PhaseId>('A')
  const [batch, setBatch] = useState<number>(500)
  const active = LAB_PHASES[phase]
  const grams = Math.round(batch * active.pct)

  return (
    <aside className="washi-lab-card" aria-label={tr('Лабораторный блок эмульсии')}>
      <div>
        <div className="lab-card-head">
          <div className="lab-card-title-wrap">
            <span className="lab-card-title">{tr('Лабораторный блок')}</span>
            <span className="lab-type-tag">O/W</span>
          </div>
          <div className="batch-switcher" role="group" aria-label={tr('Масса партии')}>
            {BATCH_OPTIONS.map((mass) => (
              <button
                key={mass}
                type="button"
                className={`batch-btn ${batch === mass ? 'is-active' : ''}`}
                aria-pressed={batch === mass}
                onClick={() => setBatch(mass)}
              >
                {mass === 1000 ? '1 000' : mass} {tr('г')}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-visual">
          <img
            src={emulsionMacro}
            alt={tr('Макрофотография полупрозрачных капель косметической эмульсии в мягком лабораторном свете')}
          />
          <div className="lab-visual-overlay">
            <span className="live-pulse" aria-hidden="true" />
            <span>{tr(active.label)} · {grams} {tr('г')} · {active.temp}</span>
          </div>
        </div>

        <div className="phase-bar" aria-hidden="true">
          {(['A', 'B', 'C'] as const).map((id) => (
            <div
              key={id}
              className={`phase-bar-seg phase-bar-seg--${id.toLowerCase()} ${phase !== id ? 'is-dim' : ''}`}
            />
          ))}
        </div>

        <div className="phase-selector" role="tablist" aria-label={tr('Фазы рецептуры')}>
          {(['A', 'B', 'C'] as const).map((id) => {
            const item = LAB_PHASES[id]
            const isOn = phase === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isOn}
                className={`phase-tab ${isOn ? 'is-active' : ''}`}
                onClick={() => setPhase(id)}
              >
                <span className="phase-tab-top">
                  <span className="phase-tab-name">{tr(item.label)}</span>
                  <span className="phase-tab-pct">{Math.round(item.pct * 100)} %</span>
                </span>
                <span className="phase-tab-sub">{tr(item.sub)}</span>
              </button>
            )
          })}
        </div>

        <div className="phase-detail-strip" aria-live="polite">
          <span className="phase-detail-comp">
            <strong>{tr(active.title)}</strong> {tr(active.comp)}
          </span>
          <span className="phase-detail-badges">
            <span className="phase-spec-pill">{grams} {tr('г')}</span>
            <span className="phase-spec-pill">{active.temp}</span>
          </span>
        </div>
      </div>

      <div className="lab-metrics">
        <div className="lab-metric">
          <div className="lab-metric-label">pH</div>
          <div className="lab-metric-val">5.5</div>
        </div>
        <div className="lab-metric">
          <div className="lab-metric-label">{tr('ΔГЛБ')}</div>
          <div className="lab-metric-val">0.2</div>
        </div>
        <div className="lab-metric">
          <div className="lab-metric-label">
            <span className="balance-dot" aria-hidden="true" />
            {tr('Баланс')}
          </div>
          <div className="lab-metric-val">100 %</div>
        </div>
      </div>
    </aside>
  )
}

const SYMPTOM_QUERIES = [
  { label: 'расслоение', query: 'расслоение' },
  { label: 'жидкая партия', query: 'партия вышла жидкой' },
  { label: 'коллапс карбомера', query: 'карбомер' },
] as const

function Entries({ routeCount }: { routeCount: number }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const submitSearch = (val: string) => {
    const trimmed = val.trim()
    nav(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog')
  }

  return (
    <section className="washi-section" aria-label={tr('Три способа работать с платформой')}>
      <div className="washi-section-head">
        <h2>{tr('Способы работы')}</h2>
      </div>
      <div className="washi-modes-grid">
        <article className="washi-mode-card">
          <div>
            <div className="mode-head">
              <h3 className="mode-title"><span className="mode-num">01</span> {tr('Мой маршрут')}</h3>
              {routeCount > 0 && <span className="mode-count">{routeCount} {tr('тем')}</span>}
            </div>
            <p className="mode-desc">{tr('Рекомендуемая тема, её обоснование и профиль навыков.')}</p>
          </div>
          <Link to="/route" className="mode-action">
            {tr('Продолжить')}
            <span className="arrow-sage" aria-hidden="true">→</span>
          </Link>
        </article>

        <article className="washi-mode-card">
          <div>
            <div className="mode-head">
              <h3 className="mode-title"><span className="mode-num">02</span> {tr('Карта знаний')}</h3>
              <span className="mode-count">{topics.length} {tr('тем')}</span>
            </div>
            <p className="mode-desc">{tr('Разделы, модули и темы. Открыть можно любую.')}</p>
          </div>
          <Link to="/map" className="mode-action">
            {tr('Открыть карту')}
            <span className="arrow-sage" aria-hidden="true">→</span>
          </Link>
        </article>

        <article className="washi-mode-card">
          <div>
            <div className="mode-head">
              <h3 className="mode-title">
                <span className="mode-num">03</span>{' '}
                <label htmlFor="hq">{tr('Найти ответ на рабочий вопрос')}</label>
              </h3>
            </div>
            <form
              className="washi-search-form"
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                submitSearch(q)
              }}
            >
              <input
                ref={inputRef}
                id="hq"
                type="search"
                className="washi-search-input"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={tr('жидкая партия, расслоение, соль…')}
              />
              <button type="submit" className="btn primary" aria-label={tr('Искать')}>
                {tr('Спросить')}
              </button>
            </form>
          </div>
          <div className="symptom-chips" aria-label={tr('Частые симптомы')}>
            <span className="symptom-label">{tr('Например:')}</span>
            {SYMPTOM_QUERIES.map((s) => (
              <button
                key={s.label}
                type="button"
                className="symptom-chip"
                onClick={() => {
                  const text = tr(s.query)
                  setQ(text)
                  inputRef.current?.focus()
                }}
              >
                {tr(s.label)}
              </button>
            ))}
          </div>
        </article>
      </div>
    </section>
  )
}

function SimulatorsShowcase() {
  return (
    <section className="washi-section" aria-label={tr('Интерактивные симуляторы платформы')}>
      <div className="washi-section-head">
        <h2>{tr('Интерактивные симуляторы')}</h2>
        <Link to="/labs" className="washi-section-link">{tr('Все симуляторы')}</Link>
      </div>

      <div className="washi-sim-grid">
        <Link to="/campaigns" className="washi-sim-card">
          <div>
            <div className="sim-top">
              <h3 className="sim-title">{tr('Кампании запуска: от брифа до серии 1 000 кг')}</h3>
              <span className="sim-tag">{tr('5 этапов')}</span>
            </div>
            <p className="sim-subtitle">
              {tr('Проведите SPF 50+ флюид или сыворотку 0,3 % Retinol через Лабораторию, упаковку, реактор и рекламацию.')}
            </p>
          </div>
          <div className="sim-stage sim-stage--dark" aria-hidden="true">
            <div className="stage-bar">
              <span>SPF 50+ · O/W · SCALE-UP</span>
              <span>0.5 {tr('кг')} → 1 000 {tr('кг')}</span>
            </div>
            <svg viewBox="0 0 480 120" fill="none">
              <line x1="48" y1="52" x2="432" y2="52" stroke="rgba(244,242,236,0.18)" strokeWidth="1.5" />
              <line x1="48" y1="52" x2="432" y2="52" stroke="#8fb096" strokeWidth="2.5" strokeLinecap="round" className="pipeline-pulse" />
              <g>
                <circle cx="48" cy="52" r="14" fill="#1d221e" stroke="#8fb096" strokeWidth="1.5" className="stage-node-glow" />
                <text x="48" y="56" textAnchor="middle" fill="#f4f2ec" fontFamily="var(--mono)" fontSize="10">01</text>
                <text x="48" y="86" textAnchor="middle" fill="rgba(244,242,236,0.72)" fontFamily="var(--sans)" fontSize="10.5">{tr('Бриф')}</text>
              </g>
              <g>
                <circle cx="144" cy="52" r="14" fill="#1d221e" stroke="#8fb096" strokeWidth="1.5" className="stage-node-glow stage-node-glow-2" />
                <text x="144" y="56" textAnchor="middle" fill="#f4f2ec" fontFamily="var(--mono)" fontSize="10">02</text>
                <text x="144" y="86" textAnchor="middle" fill="rgba(244,242,236,0.72)" fontFamily="var(--sans)" fontSize="10.5">{tr('Лаб 0.5 кг')}</text>
              </g>
              <g>
                <circle cx="240" cy="52" r="14" fill="#1d221e" stroke="#8fb096" strokeWidth="1.5" className="stage-node-glow stage-node-glow-3" />
                <text x="240" y="56" textAnchor="middle" fill="#f4f2ec" fontFamily="var(--mono)" fontSize="10">03</text>
                <text x="240" y="86" textAnchor="middle" fill="rgba(244,242,236,0.72)" fontFamily="var(--sans)" fontSize="10.5">{tr('Тара')}</text>
              </g>
              <g>
                <circle cx="336" cy="52" r="14" fill="#1d221e" stroke="#8fb096" strokeWidth="1.5" className="stage-node-glow stage-node-glow-4" />
                <text x="336" y="56" textAnchor="middle" fill="#f4f2ec" fontFamily="var(--mono)" fontSize="10">04</text>
                <text x="336" y="86" textAnchor="middle" fill="rgba(244,242,236,0.72)" fontFamily="var(--sans)" fontSize="10.5">{tr('Реактор')}</text>
              </g>
              <g>
                <circle cx="432" cy="52" r="14" fill="#27322a" stroke="#a6c4ac" strokeWidth="1.8" className="stage-node-glow stage-node-glow-5" />
                <text x="432" y="56" textAnchor="middle" fill="#f4f2ec" fontFamily="var(--mono)" fontSize="10">QC</text>
                <text x="432" y="86" textAnchor="middle" fill="#a6c4ac" fontFamily="var(--sans)" fontSize="10.5">1 000 {tr('кг')}</text>
              </g>
            </svg>
            <div className="stage-bar">
              <span>{tr('Сдвиг · Т °C · Вакуум')}</span>
              <span>{tr('Открыть кампанию →')}</span>
            </div>
          </div>
        </Link>

        <Link to="/reactions" className="washi-sim-card">
          <div>
            <div className="sim-top">
              <h3 className="sim-title">{tr('Реакции и механизмы косметической химии')}</h3>
              <span className="sim-tag">RK4 · 60 FPS</span>
            </div>
            <p className="sim-subtitle">
              {tr('Живая кинетика омыления, коллапса карбомера, окисления ПНЖК, гидролиза активов и мицеллярного экрана.')}
            </p>
          </div>
          <div className="sim-stage sim-stage--sage" aria-hidden="true">
            <div className="stage-bar">
              <span>{tr('C(t) · КИНЕТИКА РЕАКЦИИ')}</span>
              <span>k₁ = 0.14 с⁻¹</span>
            </div>
            <svg viewBox="0 0 480 120" fill="none">
              <line x1="36" y1="14" x2="36" y2="98" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
              <line x1="36" y1="98" x2="452" y2="98" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
              <line x1="36" y1="36" x2="448" y2="36" stroke="var(--sage)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="4 4" />
              <path d="M 38 22 C 110 24, 170 72, 265 85 C 335 93, 395 95, 446 96" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.5" strokeDasharray="5 4" />
              <path d="M 38 96 C 98 93, 148 44, 240 39 C 318 35, 385 36, 446 36 L 446 98 L 38 98 Z" fill="var(--sage)" fillOpacity="0.16" />
              <path d="M 38 96 C 98 93, 148 44, 240 39 C 318 35, 385 36, 446 36" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="kinetic-curve-main" />
              <circle cx="240" cy="39" r="5" fill="var(--sage)" stroke="var(--bg-surface)" strokeWidth="2" className="kinetic-dot" />
              <text x="252" y="31" fill="currentColor" fontFamily="var(--mono)" fontSize="10">{tr('t½ · равновесие')}</text>
              <text x="444" y="112" textAnchor="end" fill="currentColor" fillOpacity="0.58" fontFamily="var(--mono)" fontSize="10">{tr('t, с')}</text>
            </svg>
            <div className="stage-bar">
              <span>{tr('pH-сдвиг · Ионная сила')}</span>
              <span>{tr('Запустить кинетику →')}</span>
            </div>
          </div>
        </Link>
      </div>
    </section>
  )
}

export default function Home() {
  useTitle('')
  const L = useLearning()
  const p = L.p
  const open = Object.entries(p.labs)
    .filter(([id, s]: any) => labById(id) && !s.finished && s.phase !== 'brief')
    .sort((a: any, b: any) => (b[1]._at ?? 0) - (a[1]._at ?? 0))[0]
  const openLab = open ? labById(open[0]) : undefined
  const lastTopic = p.last?.path.startsWith('/topics/') ? topicById(p.last.path.split('/')[2]) : undefined
  const state = !L.goal
    ? (L.started ? 'legacy' : 'first')
    : openLab || (L.started && lastTopic && L.next?.topic === lastTopic.id)
      ? 'resume'
      : L.diagDone || L.started
        ? 'route'
        : 'diag'

  return (
    <div className="home washi-home">
      {/* Workspace Header + Knowledge Base Volume */}
      <section className="washi-header">
        <div className="washi-title-group">
          {state === 'first' && (
            <>
              <h1>{tr('Понять, ')}<em>{tr('почему')}</em>{tr(' продукт ведёт себя так')}</h1>
              <p className="washi-goal-line">
                <span className="washi-goal-dot" aria-hidden="true" />
                <span>{tr('Для технологов производства и разработчиков рецептур')}</span>
              </p>
            </>
          )}
          {state === 'legacy' && (
            <>
              <h1>{tr('С возвращением')}</h1>
              <p className="washi-goal-line">
                <span className="washi-goal-dot" aria-hidden="true" />
                <span>{tr('Ваш прогресс сохранён — выберите цель, чтобы собрать маршрут')}</span>
              </p>
            </>
          )}
          {(state === 'route' || state === 'diag' || state === 'resume') && (
            <>
              <h1>{tr('Маршрут')}</h1>
              <p className="washi-goal-line">
                <span className="washi-goal-dot" aria-hidden="true" />
                <span>{tr('Цель:')}</span>
                <strong>{L.goal!.name}</strong>
                {state === 'route' && !L.diagDone && <span>· {tr('рекомендация предварительная')}</span>}
              </p>
            </>
          )}
        </div>

        <div className="kb-stats-strip" aria-label={tr('Объём базы знаний')}>
          <Link to="/map" className="kb-stat-cell">
            <div className="kb-stat-num">{topics.length}</div>
            <div className="kb-stat-label">{tr('Тем')}</div>
          </Link>
          <Link to="/labs" className="kb-stat-cell">
            <div className="kb-stat-num">{labs.length}</div>
            <div className="kb-stat-label">{tr('Тренажёров')}</div>
          </Link>
          <Link to="/sandbox" className="kb-stat-cell">
            <div className="kb-stat-num">{ingredients.length}</div>
            <div className="kb-stat-label">{tr('Сырья')}</div>
          </Link>
          <Link to="/glossary" className="kb-stat-cell">
            <div className="kb-stat-num">{terms.length}</div>
            <div className="kb-stat-label">{tr('Терминов')}</div>
          </Link>
        </div>
      </section>

      {/* Primary Focus Grid: Next Step + Interactive Lab Emulsion Card */}
      <section className="washi-primary-grid" aria-label={tr('Главный фокус и лабораторный блок')}>
        <div>
          {state === 'first' && (
            <div className="washi-focus-card">
              <div>
                <p className="step-main-eyebrow">{tr('С чего начать')}</p>
                <h2>{tr('Выберите цель — платформа соберёт маршрут и объяснит каждую рекомендацию')}</h2>
                <div style={{ marginTop: 18 }}>
                  <GoalPicker />
                </div>
              </div>
              <p className="washi-diag-hint">
                {tr('Не хотите выбирать? ')}<Link to="/map">{tr('Откройте карту знаний')}</Link>{tr(' — все темы и занятия доступны без диагностики.')}
              </p>
            </div>
          )}

          {state === 'legacy' && (
            <div className="washi-focus-card">
              <div>
                <p className="step-main-eyebrow">{tr('Обновлённый маршрут')}</p>
                <h2>{tr('Ваш прогресс сохранён. Соберём из него маршрут?')}</h2>
                <p className="mode-desc">{tr('В новой версии платформа различает, что вы открывали и что умеете делать сами. Прежние прохождения на месте; уровни навыков по ним пока не оценены.')}</p>
                <div style={{ marginTop: 16 }}>
                  <GoalPicker />
                </div>
              </div>
              {p.last && (
                <p className="washi-diag-hint">
                  <Link to={p.last.path}>{tr('Или вернуться туда, где остановились: ')}{p.last.title.replace(/ — Фаза$/, '')}</Link>
                </p>
              )}
            </div>
          )}

          {state === 'diag' && (
            <div className="washi-focus-card">
              <div>
                <p className="step-main-eyebrow">{tr('Предварительная диагностика')}</p>
                <h2>{tr('Начнём с вопросов под вашу подготовку')}</h2>
                <p className="mode-desc">
                  {tr('Выберите вариант для выпускника химического вуза, начинающего или опытного специалиста. Вопросы по физической и коллоидной химии, процессам и аппаратам сочетаются с практическими ситуациями. Ответы помогут выбрать темы; это предварительная диагностика, а не экзамен.')}
                </p>
              </div>
              <div className="step-main-actions">
                <Link className="btn primary" to="/diagnostic">
                  {L.diagAnswered ? tr('Продолжить диагностику') : tr('Пройти диагностику')}
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </Link>
                <Link className="btn ghost" to="/route">{tr('Пропустить — показать маршрут по цели')}</Link>
              </div>
            </div>
          )}

          {state === 'resume' && (
            <div className="washi-focus-card">
              <div>
                <p className="step-main-eyebrow">{tr('Вы остановились здесь')}</p>
                <h2>{openLab ? openLab.title : lastTopic!.title}</h2>
                <p className="mode-desc">
                  {openLab
                    ? tr('Занятие начато и не доведено до разбора. Ваши действия сохранены — продолжите с того же шага.')
                    : tr('Тема открыта, навык по ней ещё не подтверждён действием.')}
                </p>
              </div>
              <div className="step-main-actions">
                <Link className="btn primary" to={openLab ? `/labs/${openLab.id}` : `/topics/${lastTopic!.id}`}>
                  {tr('Продолжить')}
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </Link>
                <Link className="btn ghost" to="/route">{tr('Мой маршрут')}</Link>
              </div>
            </div>
          )}

          {state === 'route' && (
            <>
              {L.next ? (
                <StepCard r={L.next} main />
              ) : (
                <div className="washi-focus-card">
                  <div>
                    <p className="step-main-eyebrow">{tr('Маршрут завершён')}</p>
                    <h2>{tr('Все навыки маршрута подтверждены')}</h2>
                    <p className="mode-desc">
                      {tr('Загляните в ')}<Link to="/map">{tr('карту знаний')}</Link>{tr(' — там видны дополнительные модули и тренажёры.')}
                    </p>
                  </div>
                </div>
              )}
              {!L.diagDone && (
                <p className="washi-diag-hint">
                  <Link to="/diagnostic">{L.diagAnswered ? tr('Продолжить диагностику') : tr('Пройти диагностику')}</Link>{tr(' — рекомендация станет точнее.')}
                </p>
              )}
            </>
          )}
        </div>

        <LabEmulsionCard />
      </section>

      <Entries routeCount={L.route.length} />

      <SimulatorsShowcase />

      <div className="strip">
        <DailyPlanCard />
      </div>
      <div className="strip">
        <DailyCaseCard />
      </div>
      <section className="strip">
        <div className="washi-section-head">
          <h2>{tr('Частые рабочие ситуации')}</h2>
        </div>
        <ul className="tasklist two">
          {site.tasks.map((t: any) => (
            <li key={t.text}>
              <Link to={t.to}>
                <b>{t.text}</b>
                <span>{t.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
