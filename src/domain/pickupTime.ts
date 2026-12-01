export const minute = 60_000;
export const pickupTolerance = 30 * minute;
const seoulOffset = 9 * 60 * minute;

export function seoulDateTime(timestamp: number): string {
  return new Date(timestamp + seoulOffset).toISOString().slice(0, 16);
}

export function parseSeoulDateTime(value: string): number {
  return Date.parse(value + ":00+09:00");
}

export function seoulDay(timestamp: number, daysAhead = 0): string {
  return seoulDateTime(timestamp + daysAhead * 24 * 60 * minute).slice(0, 10);
}

function pickupTimeCandidates(text: string) {
  return [...text.normalize("NFKC").matchAll(/(?<![\d.])(?:(오전|오후|아침|점심|저녁|밤|새벽)\s*)?(\d{1,2})\s*(?:시(?:\s*(반|\d{1,2}\s*분))?|:\s*(\d{2}))(?![\d간])/g)];
}

export function hasMultiplePickupTimes(text: string): boolean {
  return pickupTimeCandidates(text).length > 1;
}

export function parsePickupTime(text: string, now: number): number | undefined {
  const days = new Set(text.match(/오늘|내일|모레|어제/g));
  if (days.size > 1 || days.has("어제") || days.has("모레")) return undefined;

  const times = pickupTimeCandidates(text);
  if (times.length !== 1) return undefined;

  const [, period, hours, minutes, clockMinutes] = times[0];
  let hour = Number(hours);
  const minuteOfHour = minutes === "반" ? 30 : parseInt(minutes ?? clockMinutes ?? "0", 10);
  if (minuteOfHour >= 60 || hour > 23) return undefined;

  if (period) {
    if (hour < 1 || hour > 12) return undefined;
    if (["오후", "점심", "저녁", "밤"].includes(period)) hour = hour % 12 + 12;
    else hour %= 12;
  } else if (hour > 0 && hour <= 12 && hours.length !== 2) {
    return undefined;
  }

  const day = seoulDay(now, days.has("내일") ? 1 : 0);
  return parseSeoulDateTime(day + "T" + String(hour).padStart(2, "0") + ":" + String(minuteOfHour).padStart(2, "0"));
}
export function formatSchedule(value: string) {
  return value?.replace('T', ' ')
}

export function defaultSchedule() {
  const now = Date.now()
  return {
    deadline: seoulDateTime(now + 60 * 60_000),
    pickupTime: seoulDateTime(now + 90 * 60_000),
  }
}

export function deadlineTimestamp(value?: string) {
  return /^\d{4}-\d{2}-\d{2}T/.test(value ?? '') ? parseSeoulDateTime(value) : undefined
}
