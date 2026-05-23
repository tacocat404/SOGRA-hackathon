/** @file 설거지 스트릭 달력 */

import { DISH_STREAK_DEMO } from "./config.js";

const pad = (n) => String(n).padStart(2, "0");
const dateKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function renderStreakCalendar(records = DISH_STREAK_DEMO) {
  const grid = document.getElementById("streakGrid");
  const monthEl = document.getElementById("calMonth");
  const streakEl = document.getElementById("streakCount");
  const doneEl = document.getElementById("monthDone");

  if (!grid || !monthEl) return;

  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  const todayDate = today.getDate();

  monthEl.textContent = `${y}년 ${m + 1}월`;
  grid.replaceChildren();

  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  for (let i = 0; i < firstDow; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day empty";
    grid.appendChild(empty);
  }

  let doneCount = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const cell = document.createElement("div");
    cell.className = "cal-day";
    cell.textContent = String(d);
    const k = dateKey(y, m, d);

    if (d === todayDate) cell.classList.add("today");

    if (d > todayDate) {
      cell.classList.add("future");
      cell.title = "아직 해당 없음";
    } else if (records[k] === true) {
      cell.classList.add("done");
      cell.title = "설거지 완료";
      doneCount++;
    } else {
      cell.classList.add("miss");
      cell.title = "설거지 미완료";
    }

    grid.appendChild(cell);
  }

  let currentStreak = 0;
  for (let d = todayDate; d >= 1; d--) {
    if (records[dateKey(y, m, d)] === true) currentStreak++;
    else break;
  }

  if (streakEl) streakEl.textContent = `🔥 ${currentStreak}일 연속`;
  if (doneEl) doneEl.textContent = `${doneCount}일`;
}
