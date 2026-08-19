export function formatMinutes(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const days = Math.floor(safeMinutes / 1440);
  const hours = Math.floor((safeMinutes % 1440) / 60);
  const minutes = safeMinutes % 60;

  if (days > 0) {
    return `${days}天${hours > 0 ? `${hours}小时` : ""}${minutes > 0 ? `${minutes}分钟` : ""}`;
  }

  if (hours > 0) {
    return `${hours}小时${minutes > 0 ? `${minutes}分钟` : ""}`;
  }

  return `${minutes}分钟`;
}

export function formatHours(totalMinutes: number): string {
  const hours = totalMinutes / 60;
  return Number.isInteger(hours) ? `${hours}小时` : `${hours.toFixed(1)}小时`;
}

export function formatDataDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: value.includes("T") ? "2-digit" : undefined,
    minute: value.includes("T") ? "2-digit" : undefined,
  }).format(date);
}

export function nextSaturdayAtEight(now = new Date()): string {
  const result = new Date(now);
  const currentDay = result.getDay();
  const daysUntilSaturday = (6 - currentDay + 7) % 7 || 7;
  result.setDate(result.getDate() + daysUntilSaturday);
  result.setHours(8, 0, 0, 0);

  const pad = (value: number) => String(value).padStart(2, "0");
  return `${result.getFullYear()}-${pad(result.getMonth() + 1)}-${pad(result.getDate())}T${pad(result.getHours())}:${pad(result.getMinutes())}`;
}
