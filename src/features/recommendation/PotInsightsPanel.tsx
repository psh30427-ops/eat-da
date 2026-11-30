import { useEffect, useState, type FormEvent } from "react";
import { periods, potInsightsPath, weekdays, type PotInsights } from "../../types/potInsights";

import { parseInsightsQuestion, type MealQuestion } from "./parseInsightsQuestion";
import { mealPickupDate, recommendMeal } from "./recommendMeal";
import { seoulDateTime } from "./pickupTime";
import type { RecruitmentSeed } from "./RecruitmentDraft";

const pickupTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit",
});

export function PotInsightsPanel({ onCreateDraft }: { onCreateDraft: (seed: RecruitmentSeed) => void }) {
  const [query, setQuery] = useState(new URLSearchParams());
  const [insights, setInsights] = useState<PotInsights | null>(null);
  const [error, setError] = useState(false);
  const [answer, setAnswer] = useState<"both" | "popular" | "open" | MealQuestion>("both");
  const [questionNotice, setQuestionNotice] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState("");

  useEffect(() => {
    const request = new AbortController();
    async function load() {
      try {
        const response = await fetch(potInsightsPath + "?" + query, { signal: request.signal });
        if (!response.ok) throw new Error("Could not load pot insights");
        const data: PotInsights = await response.json();
        if (!request.signal.aborted) setInsights(data);
      } catch {
        if (!request.signal.aborted) setError(true);
      }
    }
    void load();
    const meal = typeof answer === "object" ? answer : undefined;
  const matches = meal && insights ? recommendMeal(meal, insights.openPots) : [];
  const won = (amount: number) => amount.toLocaleString("ko-KR") + "원";

  function createDraft(menu: string, question: MealQuestion) {
    const { criteria } = question;
    onCreateDraft({
      menu,
      pickupDate: mealPickupDate(question),
      pickupClock: criteria.targetPickupTime === undefined ? undefined : seoulDateTime(criteria.targetPickupTime).slice(11),
      periodLabel: question.period === undefined ? undefined : periods[question.period].label,
      pickupZone: criteria.pickupZone,
      mealStyle: criteria.mealStyle,
    });
  }

  return () => request.abort();
  }, [query]);

  function requestInsights(day: string, period: string, mode: typeof answer) {
    const filters = new URLSearchParams();
    if (day) filters.set("day", day);
    if (period) filters.set("period", period);
    setInsights(null);
    setError(false);
    setAnswer(mode);
    setQuery(filters);
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const question = parseInsightsQuestion(String(form.get("insightsQuestion") ?? ""));
    if (!question) {
      setQuestionNotice("질문을 확인해 주세요. ‘금요일 저녁에 뭐가 인기야?’처럼 요일과 시간대를 각각 하나씩 쓰거나, 현재 참여 가능한 팟을 물어보세요.");
      return;
    }

    const day = question.day === undefined ? "" : String(question.day);
    const period = question.period === undefined ? "" : String(question.period);
    setQuestionNotice("");
    setSelectedDay(day);
    setSelectedPeriod(period);
    requestInsights(day, period, question.intent === "meal" ? question : question.intent);
  }

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuestionNotice("");
    requestInsights(selectedDay, selectedPeriod, "both");
  }


  const day = query.get("day");
  const period = query.get("period");
  const scope = [
    day === null ? "모든 요일" : weekdays[Number(day)],
    period === null ? "모든 시간대" : periods[Number(period)].label,
  ].join(" · ");

  const meal = typeof answer === "object" ? answer : undefined;
  const matches = meal && insights ? recommendMeal(meal, insights.openPots) : [];
  const won = (amount: number) => amount.toLocaleString("ko-KR") + "원";

  function createDraft(menu: string, question: MealQuestion) {
    const { criteria } = question;
    onCreateDraft({
      menu,
      pickupDate: mealPickupDate(question),
      pickupClock: criteria.targetPickupTime === undefined ? undefined : seoulDateTime(criteria.targetPickupTime).slice(11),
      periodLabel: question.period === undefined ? undefined : periods[question.period].label,
      pickupZone: criteria.pickupZone,
      mealStyle: criteria.mealStyle,
    });
  }

  return (
    <section aria-labelledby="insights-title">
      <h2 id="insights-title">지금 주문할 수 있는 팟과 인기 메뉴</h2>
      <form className="request-form" onSubmit={submitQuestion}>
        <label>팟이나 인기 메뉴 물어보기
          <input name="insightsQuestion" required maxLength={240} placeholder="예: 금요일 저녁에 기숙사에서 9천 원 안으로 뭐 먹을까?" onChange={() => setQuestionNotice("")} />
        </label>
        <button type="submit">답변 보기</button>
        <p role="status">{questionNotice}</p>
      </form>
      <form className="insight-filters" onSubmit={submitFilters}>
        <label>주문 요일
          <select name="day" value={selectedDay} onChange={event => setSelectedDay(event.target.value)}>
            <option value="">모든 요일</option>
            {weekdays.map((name, index) => <option key={name} value={index}>{name}</option>)}
          </select>
        </label>
        <label>주문 시간대
          <select name="period" value={selectedPeriod} onChange={event => setSelectedPeriod(event.target.value)}>
            <option value="">모든 시간대</option>
            {periods.map(({ label }, index) => <option key={label} value={index}>{label}</option>)}
          </select>
        </label>
        <button type="submit">인기 메뉴 보기</button>
      </form>
      {!insights && !error && <p role="status">팟과 인기 메뉴를 불러오는 중이에요.</p>}
      {error && <p role="alert">팟과 인기 메뉴를 불러오지 못했어요. 다시 시도해 주세요.</p>}
      {insights && (
        <div className={answer === "both" ? "insight-results" : "insight-results insight-answer"} aria-live="polite">
          {meal && matches.length > 0 && <article>
            <h3>조건에 맞는 추천 팟 ({matches.length}개)</h3>
            <ol>{matches.map(({ pot, total }) => (
              <li key={pot.id}>
                <strong>{pot.menu}</strong>
                <span>{pot.pickupZone} · {pickupTime.format(pot.pickupTime)} 픽업 · 예상 총액 {won(total)}</span>
              </li>
            ))}</ol>
          </article>}
          {(answer === "both" || answer === "open") && <article>
            <h3>현재 모집 중인 팟 ({insights.openPots.length}개)</h3>
            {insights.openPots.length ? (
              <ul>{insights.openPots.map(pot => (
                <li key={pot.id}>
                  <strong>{pot.menu}</strong>
                  <span>{pot.pickupZone} · {pickupTime.format(pot.pickupTime)} 픽업 · {pot.capacity - pot.participants}자리 남음</span>
                </li>
              ))}</ul>
            ) : <p>현재 참여할 수 있는 팟이 없어요.</p>}
          </article>}
          {answer !== "open" && matches.length === 0 && <article>
            {meal && <p>조건에 맞는 참여 가능 팟이 없어요. 해당 요일·시간대의 인기 메뉴를 보여드릴게요.</p>}
            <h3>인기 메뉴</h3>
            <p className="meta">{scope}{insights.sampleHistory && " · 샘플 주문 이력"}</p>
            {meal && <p className="meta">인기 순위는 요일·시간대별 주문 건수 기준이에요.</p>}
            {insights.popularMenus.length ? (
              <ol>{insights.popularMenus.map(({ menu, count }) => (
                <li key={menu}>
                  {meal ? (
                    <button type="button" className="secondary menu-draft-button" onClick={() => createDraft(menu, meal)}>
                      {menu} · {count.toLocaleString("ko-KR")}건 · 모집글 작성
                    </button>
                  ) : <>{menu} <strong>{count.toLocaleString("ko-KR")}건</strong></>}
                </li>
              ))}</ol>
            ) : <p>선택한 요일과 시간대에 주문 이력이 없어요.</p>}
          </article>}
        </div>
      )}
    </section>
  );
}
