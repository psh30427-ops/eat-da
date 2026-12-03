import { isPotCapacity, MIN_POT_PEOPLE, MAX_POT_PEOPLE, SOCIAL_MANAGEMENT_PICKUP } from "@/domain/potPolicy";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { mealStyles, pickupZones, type Criteria } from "./types/pot";
import { parseRecruitment } from "./parseRecruitment";
import { hasMultiplePickupTimes, parseSeoulDateTime, seoulDateTime } from "@/domain/pickupTime";

const pickupFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

export type RecruitmentSeed = {
  menu: string;
  pickupDate?: string;
  pickupClock?: string;
  periodLabel?: string;
  pickupZone?: Criteria["pickupZone"];
  mealStyle?: Criteria["mealStyle"];
};

const draftStorageKey = "eatda:recruitment-draft:v1";

const draftListKey = "eatda:recruitment-drafts:v1";

type SavedDraft = {
  activeId?: string;
  menu?: string;
  pickupDate?: string;
  pickupClock?: string;
  pickupZone?: string;
  people?: string;
  mealStyle?: string;
  periodLabel?: string;
  editedDraft?: string | null;
};

type DraftEntry = { id: string; title: string; contents: SavedDraft };

function loadDraftList(): DraftEntry[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(draftListKey) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter(entry => entry && typeof entry.id === "string" &&
      typeof entry.title === "string" && entry.contents && typeof entry.contents === "object");
  } catch {
    return [];
  }
}

function loadDraft(): SavedDraft {
  try {
    const data = JSON.parse(localStorage.getItem(draftStorageKey) ?? sessionStorage.getItem(draftStorageKey) ?? "null");
    if (!data || typeof data !== "object") return {};
    return Object.fromEntries(Object.entries(data).filter(([, value]) => typeof value === "string"));
  } catch {
    return {};
  }
}

export function RecruitmentDraft({ seed, onApply }: {
  seed?: RecruitmentSeed;
  onApply: (draft: { menu?: string; pickupTime: string; pickupZone: string; people: number; mealStyle: string; description: string }) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [initial] = useState<SavedDraft>(() => seed ?? loadDraft());
  const [menu, setMenu] = useState(initial.menu);
  const [activeId, setActiveId] = useState(initial.activeId);
  const [savedDrafts, setSavedDrafts] = useState(loadDraftList);
  const [listNotice, setListNotice] = useState("");
  const requestForm = useRef<HTMLFormElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const [pickupDate, setPickupDate] = useState(initial.pickupDate ?? "");
  const [pickupClock, setPickupClock] = useState(initial.pickupClock ?? "");
  const [pickupZone, setPickupZone] = useState(initial.pickupZone === "창의관" ? SOCIAL_MANAGEMENT_PICKUP : initial.pickupZone ?? "");
  const [people, setPeople] = useState(initial.people ?? "");
  const [mealStyle, setMealStyle] = useState(initial.mealStyle ?? "");
  const [periodLabel, setPeriodLabel] = useState(initial.periodLabel);
  const [notice, setNotice] = useState("");
  const [editedDraft, setEditedDraft] = useState<string | null>(initial.editedDraft ?? null);
  const [copyResult, setCopyResult] = useState<{ draft: string; message: string }>();
  const [storageStatus, setStorageStatus] = useState<"saved" | "unavailable">();

  useEffect(() => {
    if (seed) heading.current?.focus();
  }, [seed]);

  useEffect(() => {
    const current: SavedDraft = { menu, pickupDate, pickupClock, pickupZone, people, mealStyle, periodLabel, editedDraft, activeId };
    try {
      if (Object.values(current).some(value => typeof value === "string" && value.length > 0)) {
        localStorage.setItem(draftStorageKey, JSON.stringify(current));
        sessionStorage.removeItem(draftStorageKey);
        setStorageStatus("saved");
      } else {
        localStorage.removeItem(draftStorageKey);
        sessionStorage.removeItem(draftStorageKey);
        setStorageStatus(undefined);
      }
    } catch {
      setStorageStatus("unavailable");
    }
  }, [menu, pickupDate, pickupClock, pickupZone, people, mealStyle, periodLabel, editedDraft, activeId]);


  function fillForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const text = String(fields.get("recruitmentRequest") ?? "");
    const query = parseRecruitment(text);
    const multipleTimes = hasMultiplePickupTimes(text);
    const [date, clock] = query.targetPickupTime === undefined ? ["", ""] : seoulDateTime(query.targetPickupTime).split("T");
    if (!menu || date) setPickupDate(date);
    if (!menu || clock || multipleTimes) setPickupClock(clock);
    if (date && clock) setPeriodLabel(undefined);
    if (!menu || query.pickupZone) setPickupZone(query.pickupZone ?? "");
    setPeople(query.people !== undefined ? String(query.people) : "");
    if (!menu || query.mealStyle) setMealStyle(query.mealStyle ?? "");

    const missing = [];
    if (query.targetPickupTime === undefined && !multipleTimes) missing.push("픽업 시간");
    if (!query.pickupZone) missing.push("픽업존");
    if (query.people === undefined) missing.push("모집 인원");
    if (!query.mealStyle) missing.push("식사 방식");
    const guidance = [];
    if (multipleTimes) guidance.push("픽업 시간이 여러 개예요. 모집 폼에서 시간을 직접 선택해 주세요.");
    if (missing.length) guidance.push(missing.join(", ") + " 항목을 직접 입력해 주세요.");
    setNotice(guidance.join(" ") || "모집 조건을 채웠어요. 아래에서 초안을 확인해 주세요.");
  }

  const timestamp = pickupDate && pickupClock ? parseSeoulDateTime(pickupDate + "T" + pickupClock) : NaN;
  const count = Number(people);
  const hasTime = Number.isFinite(timestamp);
  const hasCount = Number.isSafeInteger(count) && count > 0;
  const complete = hasTime && pickupZone && hasCount && mealStyle;
  const generatedDraft = complete || menu
    ? [
        menu ? `[공동배달] ${menu} 팟을 모집해요!` : `[공동배달] ${pickupZone}에서 픽업할 ${count}명을 모집해요!`,
        "",
        `픽업 예정: ${hasTime ? pickupFormatter.format(timestamp) : [pickupDate, periodLabel, "[시각 입력]"].filter(Boolean).join(" ")}`,
        `픽업 장소: ${pickupZone || "[픽업존 선택]"}`,
        `모집 인원: ${hasCount ? count + "명" : "[인원 입력]"}`,
        `식사 방식: ${mealStyle || "[식사 방식 선택]"}`,
        "",
        "함께 주문할 분은 참여해 주세요!",
      ].join("\n")
    : "";


  const draft = editedDraft ?? generatedDraft;
  const canCopy = Boolean(complete && draft.trim());

  function loadIntoForm(contents: SavedDraft = {}) {
    requestForm.current?.reset();
    setActiveId(contents.activeId);
    setMenu(contents.menu);
    setPickupDate(contents.pickupDate ?? "");
    setPickupClock(contents.pickupClock ?? "");
    setPickupZone(contents.pickupZone === "창의관" ? SOCIAL_MANAGEMENT_PICKUP : contents.pickupZone ?? "");
    setPeople(contents.people ?? "");
    setMealStyle(contents.mealStyle ?? "");
    setPeriodLabel(contents.periodLabel);
    setNotice("");
    setEditedDraft(contents.editedDraft ?? null);
    setCopyResult(undefined);
    setListNotice("");
  }

  function saveToList() {
    if (!draft.trim()) return;
    const id = activeId ?? crypto.randomUUID();
    const title = draft.split("\n").find(line => line.trim())?.trim().slice(0, 80) ?? "모집글 초안";
    const entry = {
      id,
      title,
      contents: { activeId: id, menu, pickupDate, pickupClock, pickupZone, people, mealStyle, periodLabel, editedDraft },
    };
    const entries = [entry, ...loadDraftList().filter(item => item.id !== id)];
    try {
      localStorage.setItem(draftListKey, JSON.stringify(entries));
      setSavedDrafts(entries);
      setActiveId(id);
      setListNotice("초안을 목록에 저장했어요.");
    } catch {
      setListNotice("초안을 저장하지 못했어요.");
    }
  }

  function resetDraft() {
    if (activeId) {
      const entries = loadDraftList().filter(item => item.id !== activeId);
      try {
        if (entries.length) localStorage.setItem(draftListKey, JSON.stringify(entries));
        else localStorage.removeItem(draftListKey);
        setSavedDrafts(entries);
      } catch {
        setListNotice("저장된 초안을 지우지 못했어요.");
        return;
      }
    }
    loadIntoForm();
  }


  async function copyDraft() {
    if (!canCopy) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopyResult({ draft, message: "모집글 전체를 복사했어요." });
    } catch {
      setCopyResult({ draft, message: "복사하지 못했어요. 초안 내용을 선택해 직접 복사해 주세요." });
    }
  }

  return (
    <section className="recruitment" aria-labelledby="recruitment-title">
      <h2 id="recruitment-title" ref={heading} tabIndex={-1}>모집글 자동 작성</h2>
      <div className="saved-draft-list">
        <h3>저장된 모집글 초안</h3>
        <button type="button" className="restore-draft" onClick={() => loadIntoForm()}>새 초안</button>
        {savedDrafts.length ? (
          <ul>{savedDrafts.map(entry => (
            <li key={entry.id}>
              <button type="button" className="restore-draft" aria-pressed={entry.id === activeId} onClick={() => loadIntoForm(entry.contents)}>{entry.title}</button>
            </li>
          ))}</ul>
        ) : <p>저장된 초안이 없어요.</p>}
        <p role="status">{listNotice}</p>
      </div>
      {menu && <p><strong>{menu}</strong> 모집글을 시작했어요. 빈 조건을 채워 주세요.</p>}
      <form ref={requestForm} className="request-form" onSubmit={fillForm}>
        <label>모집 조건을 문장으로 입력
          <input name="recruitmentRequest" required maxLength={240} placeholder="예: 내일 저녁 7시 CLC 앞에서 3명, 각자 먹기" />
        </label>
        <button type="submit">모집 조건 채우기</button>
        <p role="status">{notice}</p>
      </form>
      <div className="recruitment-fields" role="group" aria-label="모집 폼">
        <label>모집 픽업 날짜 (한국 시간)
          <input type="date" value={pickupDate} onInput={event => setPickupDate(event.currentTarget.value)} />
        </label>
        <label>모집 픽업 시각 (한국 시간)
          <input type="time" value={pickupClock} onInput={event => setPickupClock(event.currentTarget.value)} />
          {periodLabel && <small>질문에서 가져온 시간대: {periodLabel}</small>}
        </label>
        <label>모집 픽업존
          <select value={pickupZone} onChange={event => setPickupZone(event.target.value)}>
            <option value="">선택하세요</option>
            {pickupZones.map(zone => <option key={zone}>{zone}</option>)}
          </select>
        </label>
        <label>모집 인원
          <input type="number" min="1" step="1" value={people} onChange={event => setPeople(event.target.value)} />
        </label>
        <label>모집 식사 방식
          <select value={mealStyle} onChange={event => setMealStyle(event.target.value)}>
            <option value="">선택하세요</option>
            {mealStyles.map(style => <option key={style}>{style}</option>)}
          </select>
        </label>
        <label className="draft-preview">모집글 초안
          <textarea
            rows={8}
            readOnly={!generatedDraft && editedDraft === null}
            value={draft}
            onChange={event => {
              setEditedDraft(event.target.value);
              setCopyResult(undefined);
            }}
            placeholder="모집 조건 네 가지를 채우면 여기에 초안이 표시돼요."
          />
        </label>
        {editedDraft !== null && <p className="draft-edit-note">{storageStatus === "saved" && "이 브라우저에 임시 저장했어요. "}{storageStatus === "unavailable" && "이 브라우저에서는 임시 저장할 수 없어요. "}폼의 최신 조건으로 다시 작성하려면 자동 초안으로 되돌려 주세요.</p>}
        {hasCount && !isPotCapacity(count) && <p className="draft-edit-note" role="status">팟에 적용하려면 모집 인원을 {MIN_POT_PEOPLE}~{MAX_POT_PEOPLE}명으로 수정해 주세요.</p>}
        <div className="draft-actions">
          <button type="button" onClick={saveToList} disabled={!draft.trim()}>{activeId ? "저장된 초안 업데이트" : "목록에 초안 저장"}</button>
          <button type="button" className="restore-draft" disabled={!complete || !isPotCapacity(count)} onClick={() => onApply({
            menu, pickupTime: pickupDate + "T" + pickupClock, pickupZone, people: count, mealStyle, description: draft,
          })}>팟 만들기 폼에 적용</button>
          <button type="button" onClick={copyDraft} disabled={!canCopy}>모집글 복사</button>
          {editedDraft !== null && (
            <button type="button" className="restore-draft" onClick={() => {
              setEditedDraft(null);
              setCopyResult(undefined);
            }}>자동 초안으로 되돌리기</button>
          )}
          <button type="button" className="restore-draft" onClick={() => resetDialog.current?.showModal()}>모집글 초기화</button>
          <span role="status">{copyResult?.draft === draft ? copyResult.message : ""}</span>
        </div>
      </div>
      <dialog className="draft-reset-dialog" ref={resetDialog} aria-labelledby="draft-reset-title" aria-describedby="draft-reset-description">
        <h3 id="draft-reset-title">모집글을 초기화할까요?</h3>
        <p id="draft-reset-description">현재 모집글과 모집 조건이 지워져요. 목록에서 열어 놓은 초안도 함께 지워져요.</p>
        <div className="draft-reset-actions">
          <button type="button" className="restore-draft" onClick={() => resetDialog.current?.close()}>취소</button>
          <button type="button" onClick={() => {
            resetDraft();
            resetDialog.current?.close();
          }}>초기화</button>
        </div>
      </dialog>
    </section>
  );
}
