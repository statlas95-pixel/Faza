import type { Progress } from './merge'
import type { RouteStep } from './mastery'

export interface PlanTopicRef {
  id: string
  title: string
  level: 1 | 2 | 3
  minutes: number
  labs: string[]
}

export interface PlanLabRef {
  id: string
  title: string
  minutes: number
}

export interface DailyPlan {
  streakDays: number
  topicsVisited: number
  topicsTotal: number
  labsDone: number
  labsTotal: number
  srsDueCount: number
  srsTrackedCount: number
  srsDoneToday: boolean
  chapter: {
    id: string
    title: string
    minutes: number
    visited: boolean
    reason: 'route' | 'resume' | 'starter'
  } | null
  practice: {
    path: string
    title: string
    minutes: number
    kind: 'resume-lab' | 'topic-lab' | 'next-lab' | 'sandbox'
  }
}

function dayKey(ts: number): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function computeActivityStreak(progress: Progress, now = Date.now()): number {
  const days = new Set<string>()
  for (const ts of Object.values(progress.visited ?? {})) if (ts > 0) days.add(dayKey(ts))
  for (const rec of Object.values(progress.labDone ?? {})) if (rec?.at > 0) days.add(dayKey(rec.at))
  for (const a of progress.attempts ?? []) if (a?.at > 0) days.add(dayKey(a.at))
  for (const fc of Object.values(progress.flashcards ?? {})) if (fc?.lastAt > 0) days.add(dayKey(fc.lastAt))
  if (!days.size) return 0

  const DAY_MS = 86_400_000
  const today = dayKey(now)
  const yesterday = dayKey(now - DAY_MS)
  if (!days.has(today) && !days.has(yesterday)) return 0

  let cursor = days.has(today) ? now : now - DAY_MS
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak++
    cursor -= DAY_MS
  }
  return streak
}

export function buildDailyPlan(
  progress: Progress,
  route: RouteStep[],
  topics: PlanTopicRef[],
  labs: PlanLabRef[],
  now = Date.now(),
): DailyPlan {
  const topicMap = new Map(topics.map((t) => [t.id, t]))
  const labMap = new Map(labs.map((l) => [l.id, l]))
  const fcEntries = Object.values(progress.flashcards ?? {})
  const today = dayKey(now)

  const srsDueCount = fcEntries.filter((r) => r.dueAt <= now).length
  const srsTrackedCount = fcEntries.length
  const srsDoneToday = fcEntries.some((r) => r.lastAt > 0 && dayKey(r.lastAt) === today) && srsDueCount === 0

  // 2. Выбор главы дня: текущий шаг маршрута -> последняя открытая незавершённая -> первая непройденная level 1
  let chapter: DailyPlan['chapter'] = null
  const routeNow = route.find((r) => r.status === 'now')
  if (routeNow && topicMap.has(routeNow.topic)) {
    const t = topicMap.get(routeNow.topic)!
    chapter = { id: t.id, title: t.title, minutes: t.minutes, visited: !!progress.visited[t.id], reason: 'route' }
  } else if (progress.last?.path?.startsWith('/topics/')) {
    const tid = progress.last.path.split('/')[2]
    const t = tid ? topicMap.get(tid) : undefined
    if (t) chapter = { id: t.id, title: t.title, minutes: t.minutes, visited: true, reason: 'resume' }
  }
  if (!chapter) {
    const firstUnvisited =
      topics.find((t) => t.level === 1 && !progress.visited[t.id]) ??
      topics.find((t) => !progress.visited[t.id]) ??
      topics[0]
    if (firstUnvisited) {
      chapter = {
        id: firstUnvisited.id,
        title: firstUnvisited.title,
        minutes: firstUnvisited.minutes,
        visited: !!progress.visited[firstUnvisited.id],
        reason: 'starter',
      }
    }
  }

  // 3. Выбор практики дня: незавершённая лаба -> лаба главы дня -> первая невыполненная лаба -> Песочница
  const openLabEntry = Object.entries(progress.labs ?? {})
    .filter(([id, st]: any) => labMap.has(id) && st && !st.finished && st.phase !== 'brief')
    .sort((a: any, b: any) => (b[1]._at ?? 0) - (a[1]._at ?? 0))[0]

  let practice: DailyPlan['practice']
  if (openLabEntry) {
    const l = labMap.get(openLabEntry[0])!
    practice = { path: `/labs/${l.id}`, title: l.title, minutes: l.minutes, kind: 'resume-lab' }
  } else {
    const chapterTopic = chapter ? topicMap.get(chapter.id) : undefined
    const chapterLab = chapterTopic?.labs.map((id) => labMap.get(id)).find((l) => l && !progress.labDone[l.id])
    const fallbackLab = labs.find((l) => !progress.labDone[l.id])
    if (chapterLab) {
      practice = { path: `/labs/${chapterLab.id}`, title: chapterLab.title, minutes: chapterLab.minutes, kind: 'topic-lab' }
    } else if (fallbackLab) {
      practice = { path: `/labs/${fallbackLab.id}`, title: fallbackLab.title, minutes: fallbackLab.minutes, kind: 'next-lab' }
    } else {
      practice = { path: '/sandbox', title: 'Лаборатория рецептур', minutes: 10, kind: 'sandbox' }
    }
  }

  return {
    streakDays: computeActivityStreak(progress, now),
    topicsVisited: Object.keys(progress.visited ?? {}).filter((id) => topicMap.has(id)).length,
    topicsTotal: topics.length,
    labsDone: Object.keys(progress.labDone ?? {}).filter((id) => labMap.has(id)).length,
    labsTotal: labs.length,
    srsDueCount,
    srsTrackedCount,
    srsDoneToday,
    chapter,
    practice,
  }
}

export interface PlacementFastTrackSummary {
  totalRouteTopics: number
  confirmedCount: number
  skippedLevel1Count: number
  remainingCount: number
  firstGapTopicId: string | null
  firstGapLevel: number | null
}

export function summarizePlacementFastTrack(
  route: RouteStep[],
  topics: Pick<PlanTopicRef, 'id' | 'level'>[],
): PlacementFastTrackSummary {
  const levelById = new Map(topics.map((t) => [t.id, t.level]))
  const doneSteps = route.filter((r) => r.status === 'done')
  const skippedLevel1Count = doneSteps.filter((r) => levelById.get(r.topic) === 1).length
  const firstGap = route.find((r) => r.status === 'now') ?? route.find((r) => r.status !== 'done')
  return {
    totalRouteTopics: route.length,
    confirmedCount: doneSteps.length,
    skippedLevel1Count,
    remainingCount: route.length - doneSteps.length,
    firstGapTopicId: firstGap?.topic ?? null,
    firstGapLevel: firstGap ? (levelById.get(firstGap.topic) ?? null) : null,
  }
}
