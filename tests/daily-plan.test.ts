import { describe, expect, it } from 'vitest'
import { emptyProgress } from '../shared/merge'
import { buildDailyPlan, computeActivityStreak, summarizePlacementFastTrack } from '../shared/daily-plan'
import type { RouteStep } from '../shared/mastery'

const sampleTopics = [
  { id: 't1', title: 'Water', level: 1 as const, minutes: 15, labs: ['l1'] },
  { id: 't2', title: 'Emulsions', level: 2 as const, minutes: 15, labs: ['l2'] },
  { id: 't3', title: 'Scale-up', level: 3 as const, minutes: 15, labs: ['l3'] },
]

const sampleLabs = [
  { id: 'l1', title: 'Water Lab', minutes: 10 },
  { id: 'l2', title: 'Emulsion Lab', minutes: 12 },
  { id: 'l3', title: 'Scale-up Lab', minutes: 15 },
]

describe('Phase 3 Daily Plan & Placement Fast-Track', () => {
  it('computes consecutive daily activity streak accurately', () => {
    const now = new Date('2026-12-04T12:00:00Z').getTime()
    const day = 86_400_000
    const p = emptyProgress()
    p.visited = { t1: now, t2: now - day, t3: now - 2 * day }
    expect(computeActivityStreak(p, now)).toBe(3)

    const broken = emptyProgress()
    broken.visited = { t1: now - 3 * day }
    expect(computeActivityStreak(broken, now)).toBe(0)
  })

  it('builds 3-step daily plan prioritizing due SRS, current route topic, and unfinished lab', () => {
    const now = new Date('2026-12-04T12:00:00Z').getTime()
    const p = emptyProgress()
    p.visited = { t1: now }
    p.labDone = { l1: { at: now, attempts: 1 } }
    p.labs = { l2: { phase: 'work', finished: false, _at: now } }
    p.flashcards = {
      'inci-01': { reps: 1, intervalDays: 1, ease: 2.5, dueAt: now - 1000, lastAt: now - 86_400_000 },
      'inci-02': { reps: 2, intervalDays: 6, ease: 2.5, dueAt: now + 86_400_000, lastAt: now },
    }
    const route: RouteStep[] = [
      { topic: 't1', skill: 's1', status: 'done', reason: 'confirmed' },
      { topic: 't2', skill: 's2', status: 'now', reason: 'next' },
      { topic: 't3', skill: 's3', status: 'later', reason: 'later' },
    ]
    const plan = buildDailyPlan(p, route, sampleTopics, sampleLabs, now)
    expect(plan.srsDueCount).toBe(1)
    expect(plan.chapter?.id).toBe('t2')
    expect(plan.practice.path).toBe('/labs/l2')
    expect(plan.practice.kind).toBe('resume-lab')
    expect(plan.topicsVisited).toBe(1)
    expect(plan.labsDone).toBe(1)
  })

  it('summarizes placement fast-track skipped basics and first gap', () => {
    const route: RouteStep[] = [
      { topic: 't1', skill: 's1', status: 'done', reason: 'confirmed' },
      { topic: 't2', skill: 's2', status: 'now', reason: 'gap' },
      { topic: 't3', skill: 's3', status: 'later', reason: 'later' },
    ]
    const summary = summarizePlacementFastTrack(route, sampleTopics)
    expect(summary.confirmedCount).toBe(1)
    expect(summary.skippedLevel1Count).toBe(1)
    expect(summary.remainingCount).toBe(2)
    expect(summary.firstGapTopicId).toBe('t2')
    expect(summary.firstGapLevel).toBe(2)
  })
})
