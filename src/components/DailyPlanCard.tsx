import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { language } from '../../shared/locale'
import { buildDailyPlan } from '../../shared/daily-plan'
import { labs, topics } from '../content'
import { useLearning } from '../learning'

const L = (ru: string, en: string) => (language === 'en' ? en : ru)

export function DailyPlanCard() {
  const learning = useLearning()
  const plan = useMemo(
    () => buildDailyPlan(learning.p, learning.route, topics, labs),
    [learning.p, learning.route],
  )

  const srsTitle =
    plan.srsDueCount > 0
      ? L(`Повторить ${plan.srsDueCount} карточек SM-2`, `Review ${plan.srsDueCount} due SM-2 cards`)
      : plan.srsDoneToday
        ? L('Повторение на сегодня закрыто', 'Today’s SRS review complete')
        : plan.srsTrackedCount > 0
          ? L('Закрепить 5 новых карточек', 'Learn 5 new flashcards')
          : L('Запустить 5 базовых флеш-карт', 'Start 5 starter flashcards')

  const practiceLabel =
    plan.practice.kind === 'resume-lab'
      ? L('Продолжить практику', 'Resume practice')
      : plan.practice.kind === 'sandbox'
        ? L('Собрать формулу', 'Formulate in Sandbox')
        : L('Закрепить практикой', 'Reinforce with lab')

  return (
    <section className="panel daily-plan" aria-label={L('План на сегодня', 'Today’s study plan')}>
      <div className="daily-plan-head">
        <div>
          <p className="eyebrow" style={{ margin: 0 }}>{L('Ежедневный ритм · 20–25 мин', 'Daily Rhythm · 20–25 min')}</p>
          <h2 style={{ margin: '4px 0 0' }}>{L('План на сегодня', 'Plan for Today')}</h2>
        </div>
        <div className="daily-plan-stats">
          <span className="plan-pill">
            {plan.streakDays > 0
              ? L(`🔥 Серия: ${plan.streakDays} дн.`, `🔥 Streak: ${plan.streakDays} d`)
              : L('🌱 Старт серии сегодня', '🌱 Start streak today')}
          </span>
          <span className="plan-pill num">
            {L(`Темы: ${plan.topicsVisited}/${plan.topicsTotal}`, `Topics: ${plan.topicsVisited}/${plan.topicsTotal}`)}
          </span>
          <span className="plan-pill num">
            {L(`Практика: ${plan.labsDone}/${plan.labsTotal}`, `Labs: ${plan.labsDone}/${plan.labsTotal}`)}
          </span>
          {!learning.diagDone && (
            <Link className="btn small ghost" to="/diagnostic">
              {L('Экспресс-диагностика →', 'Placement check →')}
            </Link>
          )}
        </div>
      </div>

      <div className="daily-plan-grid">
        <Link to="/flashcards" className={`plan-step ${plan.srsDoneToday ? 'done' : ''}`}>
          <span className="plan-step-num">{plan.srsDoneToday ? '✓' : '1'}</span>
          <div className="plan-step-body">
            <span className="small muted">{L('Интервальное повторение · 5 мин', 'Spaced repetition · 5 min')}</span>
            <b>{srsTitle}</b>
          </div>
          <span className="plan-step-arrow" aria-hidden="true">→</span>
        </Link>

        {plan.chapter && (
          <Link to={`/topics/${plan.chapter.id}`} className="plan-step">
            <span className="plan-step-num">2</span>
            <div className="plan-step-body">
              <span className="small muted">
                {plan.chapter.reason === 'route'
                  ? L(`Глава по маршруту · ${plan.chapter.minutes} мин`, `Route chapter · ${plan.chapter.minutes} min`)
                  : plan.chapter.reason === 'resume'
                    ? L(`Продолжить чтение · ${plan.chapter.minutes} мин`, `Resume reading · ${plan.chapter.minutes} min`)
                    : L(`Базовая глава · ${plan.chapter.minutes} мин`, `Core chapter · ${plan.chapter.minutes} min`)}
              </span>
              <b>{plan.chapter.title}</b>
            </div>
            <span className="plan-step-arrow" aria-hidden="true">→</span>
          </Link>
        )}

        <Link to={plan.practice.path} className="plan-step">
          <span className="plan-step-num">3</span>
          <div className="plan-step-body">
            <span className="small muted">{`${practiceLabel} · ${plan.practice.minutes} ${L('мин', 'min')}`}</span>
            <b>{plan.practice.kind === 'sandbox' ? L('Лаборатория рецептур', 'Formula Sandbox') : plan.practice.title}</b>
          </div>
          <span className="plan-step-arrow" aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  )
}
