import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPots, isPotOpen } from '@/features/pots/potRepository'
import { sampleOrders } from './data/sampleOrders'
import { periods, type PotInsights } from './types/potInsights'
import { PotInsightsPanel } from './PotInsightsPanel'
import { RecruitmentDraft, type RecruitmentSeed } from './RecruitmentDraft'
import { seoulDateTime } from '@/domain/pickupTime'
import { toRecommendationPot } from './teamPots'

async function loadInsights(query: URLSearchParams): Promise<PotInsights> {
  const now = Date.now()
  const openPots = (await getPots()).filter(pot => isPotOpen(pot, now))
    .flatMap(pot => {
      const mapped = toRecommendationPot(pot)
      return mapped && mapped.pickupTime >= now ? [mapped] : []
    })
    .sort((a, b) => a.pickupTime - b.pickupTime)
  const day = query.get('day')
  const period = query.has('period') ? periods[Number(query.get('period'))] : undefined
  const counts = new Map<string, number>()

  for (const order of sampleOrders) {
    const time = Date.parse(order.orderedAt)
    if (time > now) continue
    const local = seoulDateTime(time)
    const weekday = new Date(local + 'Z').getUTCDay()
    const hour = Number(local.slice(11, 13))
    if (day !== null && weekday !== Number(day)) continue
    if (period && !(period.from < period.until
      ? hour >= period.from && hour < period.until
      : hour >= period.from || hour < period.until)) continue
    counts.set(order.menu, (counts.get(order.menu) ?? 0) + order.count)
  }

  return {
    openPots,
    popularMenus: [...counts].map(([menu, count]) => ({ menu, count }))
      .sort((a, b) => b.count - a.count || a.menu.localeCompare(b.menu, 'ko')).slice(0, 3),
    sampleHistory: true,
  }
}

export function AiToolsPage() {
  const navigate = useNavigate()
  const [draftSeed, setDraftSeed] = useState<(RecruitmentSeed & { revision: number })>()
  return (
    <div className="ai-tools">
      <h1>AI·추천</h1>
      <PotInsightsPanel loadInsights={loadInsights}
        onOpenPot={potId => navigate('/', { state: { potId } })}
        onCreateDraft={seed => setDraftSeed(previous => ({ ...seed, revision: (previous?.revision ?? 0) + 1 }))} />
      <RecruitmentDraft key={draftSeed?.revision ?? 0} seed={draftSeed}
        onApply={draft => navigate('/', { state: { recruitment: draft } })} />
    </div>
  )
}
