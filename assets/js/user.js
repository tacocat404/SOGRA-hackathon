/** @file 유저 프로필 · 랭크 계산 */

import { COOKING_RANKS, USER_PROFILES } from "./config.js";
import { getUser } from "./auth.js";

export function getUserProfile() {
  const id = getUser();
  if (!id) return null;
  return USER_PROFILES[id] ?? null;
}

export function getRankByXp(xp) {
  let rank = COOKING_RANKS[0];
  for (const r of COOKING_RANKS) {
    if (xp >= r.minXp) rank = r;
  }
  return rank;
}

export function getNextRank(xp) {
  return COOKING_RANKS.find((r) => r.minXp > xp) ?? null;
}

export function getXpProgress(xp) {
  const current = getRankByXp(xp);
  const next = getNextRank(xp);
  if (!next) return { percent: 100, currentXp: xp, needXp: 0, rangeStart: current.minXp };

  const rangeStart = current.minXp;
  const rangeEnd = next.minXp;
  const percent = Math.round(((xp - rangeStart) / (rangeEnd - rangeStart)) * 100);

  return {
    percent,
    currentXp: xp,
    needXp: rangeEnd - xp,
    rangeStart,
    rangeEnd,
    next,
  };
}
