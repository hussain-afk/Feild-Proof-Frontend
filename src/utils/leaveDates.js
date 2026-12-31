// Leave dates "YYYY-MM-DD" strings ke roop me aati hain (timezone shift se bachne ke liye).

const pad = (value) => String(value).padStart(2, "0");

// Browser ke local calendar ke hisaab se aaj ki date
export const todayDateStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// "YYYY-MM-DD" + days -> "YYYY-MM-DD" (UTC arithmetic, koi DST issue nahi)
export const addDaysToDateStr = (dateStr, days) => {
  const [year, month, day] = String(dateStr || "")
    .split("-")
    .map(Number);
  if (!year || !month || !day) return "";
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
};

// "YYYY-MM-DD" -> "31 Dec 2026"
export const formatLeaveDate = (dateStr) => {
  if (!dateStr) return "";
  const [year, month, day] = String(dateStr).split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const leaveRangeText = (startDate, endDate) =>
  !endDate || startDate === endDate
    ? formatLeaveDate(startDate)
    : `${formatLeaveDate(startDate)} – ${formatLeaveDate(endDate)}`;

export const leaveDaysText = (days) =>
  `${days} ${Number(days) === 1 ? "day" : "days"}`;
