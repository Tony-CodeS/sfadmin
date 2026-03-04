function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseDateOnly(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return startOfDay(new Date(value));
  }

  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function createRelativeDate(daysFromToday: number) {
  return toDateInputValue(addDays(startOfDay(new Date()), daysFromToday));
}

export function formatAdminMatchDate(matchDate: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parseDateOnly(matchDate));
}

export function getRelativeAdminLabel(matchDate: string, now = new Date()) {
  const today = startOfDay(now);
  const target = startOfDay(parseDateOnly(matchDate));
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Tomorrow";
  }

  return formatAdminMatchDate(matchDate);
}

export function isWithinCurrentWeek(matchDate: string, now = new Date()) {
  const today = startOfDay(now);
  const target = startOfDay(parseDateOnly(matchDate));
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  return diffDays >= 0 && diffDays < 7;
}

export function isWithinCurrentMonth(matchDate: string, now = new Date()) {
  const today = startOfDay(now);
  const target = startOfDay(parseDateOnly(matchDate));

  return (
    target.getFullYear() === today.getFullYear() &&
    target.getMonth() === today.getMonth() &&
    target >= today
  );
}
