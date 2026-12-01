import { useState } from 'react'
import { parseInsightsQuestion } from './parseInsightsQuestion'
import { recommendMeal } from './recommendMeal'
import { toRecommendationPot } from './teamPots'

const money = (amount) => amount.toLocaleString('ko-KR') + '원'
const pickup = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})

export default function TeamRecommendations({ pots, onOpenPot }) {
  const [question, setQuestion] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const text = question.trim()
    const parsed = parseInsightsQuestion(text)
    const search = parsed?.intent === 'meal' ? parsed : null
    setSubmitted(search)
    setError(search ? '' : '예시처럼 예산이나 픽업 장소, 시간을 알려 주세요.')
  }

  const candidates = pots.map(toRecommendationPot).filter(Boolean)
  const results = submitted ? recommendMeal(submitted, candidates) : null

  return (
    <section className="team-recommendations" aria-labelledby="team-ai-title">
      <h2 id="team-ai-title">AI 팟 추천</h2>
      <form className="team-recommendation-form" onSubmit={submit}>
        <label>어떤 팟을 찾고 있나요?
          <input value={question} onChange={event => setQuestion(event.target.value)} required
            placeholder="예: 기숙사에서 9천 원 안으로 뭐 먹을까?" />
        </label>
        <button className="primary-btn" type="submit">추천받기</button>
      </form>
      {error && <p role="status">{error}</p>}
      {results && (
        <div aria-live="polite">
          <h3>추천 팟 {results.length}개</h3>
          {results.length === 0 && <p>조건에 맞는 모집 중인 팟이 없어요.</p>}
          {results.length > 0 && <ul>{results.map(({ pot, total, reasons }) => (
            <li key={pot.id}>
              <div><strong>{pot.menu}</strong><p>{pot.restaurant} · {pot.pickupZone} · {pickup.format(pot.pickupTime)} 픽업</p>
                <p>예상 총액 {money(total)} · {reasons.join(' · ')}</p></div>
              <button type="button" className="text-btn" onClick={() => onOpenPot(pot.id)}>팟 상세 보기</button>
            </li>
          ))}</ul>}
        </div>
      )}
      <p className="muted">픽업 일정과 가격이 입력된 모집 중 팟을 추천해요.</p>
    </section>
  )
}
