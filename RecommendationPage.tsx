import { useRef, useState, type FormEvent } from "react";
import type { RecommendationResults } from "../../types/recommendations";
import { mealStyles, pickupZones, type Criteria } from "../../types/pot";
import { parseRequest } from "./parseRequest";
import { PotInsightsPanel } from "./PotInsightsPanel";
import { RecruitmentDraft, type RecruitmentSeed } from "./RecruitmentDraft";
import { fetchRecommendations } from "./fetchRecommendations";

import { hasMultiplePickupTimes, parseSeoulDateTime, seoulDateTime } from "./pickupTime";

type Results = RecommendationResults;
const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const time = (value: number) => new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit",
}).format(value);

export function Recommend() {
  const [draftSeed, setDraftSeed] = useState<(RecruitmentSeed & { revision: number }) | undefined>();
  const activeRequest = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [selected, setSelected] = useState<Results[number] | null>(null);

  const [budget, setBudget] = useState("8000");
  const [pickupZone, setPickupZone] = useState<Criteria["pickupZone"]>(pickupZones[0]);
  const [mealStyle, setMealStyle] = useState<Criteria["mealStyle"]>(mealStyles[0]);
  const [pickupTime, setPickupTime] = useState("");
  const [notice, setNotice] = useState("");

  function applyRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("request") ?? "");
    const conditions = parseRequest(text);
    const multipleTimes = hasMultiplePickupTimes(text);
    const applied = [];
    const missing = [];

    if (conditions.budget !== undefined) {
      setBudget(String(conditions.budget));
      applied.push(won(conditions.budget));
    } else missing.push("예산");

    if (conditions.pickupZone !== undefined) {
      setPickupZone(conditions.pickupZone);
      applied.push(conditions.pickupZone);
    } else missing.push("픽업존");

    if (conditions.mealStyle !== undefined) {
      setMealStyle(conditions.mealStyle);
      applied.push(conditions.mealStyle);
    } else missing.push("식사 방식");

    if (conditions.targetPickupTime !== undefined) {
      setPickupTime(seoulDateTime(conditions.targetPickupTime));
      applied.push(time(conditions.targetPickupTime));
    } else if (multipleTimes) {
      setPickupTime("");
    } else if (/오늘|내일|오전|오후|저녁|\d\s*시/.test(text)) {
      missing.push("픽업 시간");
    }

    const review = missing.length ? missing.join(", ") + "은 아래 폼에서 직접 확인해 주세요." : "아래 조건을 확인하고 추천받기를 눌러 주세요.";
    const summary = applied.length ? applied.join(" · ") + " 조건을 채웠어요. " : "";
    const guidance = multipleTimes
      ? "픽업 시간이 여러 개예요. 희망 픽업 시간을 직접 선택해 주세요." + (missing.length && applied.length ? " " + review : "")
      : applied.length ? review : "조건을 찾지 못했어요. 예시처럼 쓰거나 아래에서 직접 입력해 주세요.";
    setNotice(summary + guidance);
    if (applied.length || multipleTimes) {
      activeRequest.current?.abort();
      setLoading(false);
      setError("");
      setResults(null);
      setSelected(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    activeRequest.current?.abort();
    const request = new AbortController();
    activeRequest.current = request;
    setLoading(true);
    setError("");
    setResults(null);
    setSelected(null);

    try {
      const recommendations = await fetchRecommendations({
        budget: Number(budget),
        targetPickupTime: pickupTime ? parseSeoulDateTime(pickupTime) : undefined,
        pickupZone,
        mealStyle,
      }, request.signal);
      if (!request.signal.aborted) setResults(recommendations);
    } catch {
      if (!request.signal.aborted) setError("추천을 불러오지 못했어요. 다시 시도해 주세요.");
    } finally {
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setLoading(false);
      }
    }
  }


  return (
    <>
      <header><div className="shell brand"><strong>잇다</strong><span>한림대 공동배달</span></div></header>
      <main className="shell">
        <h1>내 조건에 맞는 팟 찾기</h1>
        <p className="intro">먹고 싶은 방식과 예산에 맞춰 함께 주문할 팟을 찾아보세요.</p>
        <form className="request-form" onSubmit={applyRequest}>
          <label>원하는 조건을 문장으로 입력
            <input name="request" type="text" required maxLength={240} placeholder="예: 오늘 저녁 7시쯤 CLC 앞에서 8천 원으로 혼자 먹고 싶어" onChange={() => setNotice("")} />
          </label>
          <button type="submit">조건 채우기</button>
          <p role="status">{notice}</p>
        </form>
        <form onSubmit={submit}>
          <label>예산 (원)<input name="budget" type="number" min="1" step="1" required value={budget} onChange={event => setBudget(event.target.value)} /></label>
          <label>픽업존<select name="pickupZone" value={pickupZone} onChange={event => setPickupZone(event.target.value as Criteria["pickupZone"])}>{pickupZones.map(zone => <option key={zone}>{zone}</option>)}</select></label>
          <label>식사 방식<select name="mealStyle" value={mealStyle} onChange={event => setMealStyle(event.target.value as Criteria["mealStyle"])}>{mealStyles.map(style => <option key={style}>{style}</option>)}</select></label>
          <label className="pickup-time">희망 픽업 시간 (한국 시간)
            <input type="datetime-local" value={pickupTime} onChange={event => setPickupTime(event.target.value)} />
            <small>선택 사항 · 앞뒤 30분 이내 팟 추천</small>
          </label>
          <button type="submit">추천받기</button>
        </form>
        {loading && <p role="status">추천 팟을 불러오는 중이에요.</p>}
        {error && <p role="alert">{error}</p>}
        {results && (
          <section aria-labelledby="results-title">
            <h2 id="results-title">추천 팟 <span>{results.length}개</span></h2>
            {results.length === 0 && <p className="empty">조건에 맞는 모집 중인 팟이 없어요. 예산, 픽업존, 식사 방식 또는 픽업 시간을 바꿔보세요.</p>}
            <div className="cards">
              {results.map(result => (
                <article key={result.pot.id}>
                  <p className="meta">{result.pot.pickupZone} · {result.pot.mealStyle}</p><p className="meta">픽업 예정 {time(result.pot.pickupTime)}</p>
                  <h3>{result.pot.menu}</h3>
                  <p>{result.pot.restaurant}</p>
                  <p className="price"><small>예상 총액</small> {won(result.total)}</p>
                  <p className="reasons">{result.reasons.join(" · ")}</p>
                  <button type="button" className="secondary" aria-expanded={selected?.pot.id === result.pot.id} aria-controls={selected?.pot.id === result.pot.id ? "pot-detail" : undefined} onClick={() => setSelected(selected?.pot.id === result.pot.id ? null : result)}>
                    {selected?.pot.id === result.pot.id ? "상세 닫기" : "팟 상세 보기"}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}
        {selected && (
          <section className="detail" id="pot-detail" aria-labelledby="detail-title">
            <h2 id="detail-title">{selected.pot.menu} 팟 상세</h2>
            <p>{selected.pot.pickupZone} · {selected.pot.mealStyle} · {selected.pot.capacity - selected.pot.participants}자리 남음</p>
            <p>모집 마감 {time(selected.pot.deadline)} · 픽업 예정 {time(selected.pot.pickupTime)}</p>
            <dl>
              <div><dt>음식값</dt><dd>{won(selected.pot.foodPrice)}</dd></div>
              <div><dt>예상 배달비 분담액 ({selected.splitCount}명 기준)</dt><dd>{won(selected.deliveryShare)}</dd></div>
              <div><dt>이용료</dt><dd>{won(selected.pot.serviceFee)}</dd></div>
              <div className="total"><dt>예상 총액</dt><dd>{won(selected.total)}</dd></div>
            </dl>
            <p className="meta">배달비는 현재 참여 인원에 본인을 포함해 계산합니다. 참여 인원이 바뀌면 예상 금액이 달라질 수 있습니다.</p>
          </section>
        )}
        <PotInsightsPanel onCreateDraft={seed => setDraftSeed(previous => ({ ...seed, revision: (previous?.revision ?? 0) + 1 }))} />
        <RecruitmentDraft key={draftSeed?.revision ?? 0} seed={draftSeed} />
        <footer>샘플 데이터로 작동하는 추천 데모</footer>
      </main>
    </>
  );
}
