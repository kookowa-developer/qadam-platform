export interface DateLabels {
  months: string[]
  weekdays: string[]
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function toDate(iso: string): Date | null {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateTime(iso: string, labels: DateLabels): string {
  const date = toDate(iso)
  if (!date) return '—'
  const month = labels.months[date.getMonth()] ?? ''
  return `${date.getDate()} ${month} ${date.getFullYear()}, ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function formatDateShort(iso: string, labels: DateLabels): string {
  const date = toDate(iso)
  if (!date) return '—'
  const month = labels.months[date.getMonth()] ?? ''
  return `${date.getDate()} ${month} ${date.getFullYear()}`
}

export function formatWeekday(date: Date, labels: DateLabels): string {
  return labels.weekdays[date.getDay()] ?? ''
}

export function startOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

/** Returns yyyy-mm-dd in local time, suitable for <input type="date"> comparisons. */
export function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
