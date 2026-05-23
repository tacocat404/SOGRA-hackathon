/**
 * XP 티어 · 진행률 계산
 */
(function (global) {
  "use strict";

  var D = global.CookQuestData;
  if (!D) {
    console.error("[CookQuest] constants.js를 rank.js보다 먼저 로드하세요.");
    return;
  }

  var RANKS = D.COOKING_RANKS;

  function getRankByXp(xp) {
    var rank = RANKS[0];
    for (var i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) rank = RANKS[i];
    }
    return rank;
  }

  function getNextRank(xp) {
    for (var i = 0; i < RANKS.length; i++) {
      if (RANKS[i].minXp > xp) return RANKS[i];
    }
    return null;
  }

  function getRankByTierClass(tierClass) {
    for (var i = 0; i < RANKS.length; i++) {
      if (RANKS[i].tierClass === tierClass) return RANKS[i];
    }
    return RANKS[0];
  }

  function isRecipeTierUnlocked(userXp, tierClass) {
    return getRankByXp(userXp).tier >= getRankByTierClass(tierClass).tier;
  }

  function getXpProgress(xp) {
    var current = getRankByXp(xp);
    var next = getNextRank(xp);
    if (!next) {
      return { percent: 100, needXp: 0, next: null, rangeStart: current.minXp, rangeEnd: current.minXp };
    }
    var rangeStart = current.minXp;
    var rangeEnd = next.minXp;
    var percent = Math.round(((xp - rangeStart) / (rangeEnd - rangeStart)) * 100);
    return {
      percent: Math.min(100, Math.max(0, percent)),
      needXp: rangeEnd - xp,
      next: next,
      rangeStart: rangeStart,
      rangeEnd: rangeEnd,
    };
  }

  global.CookQuestRank = {
    getRankByXp: getRankByXp,
    getNextRank: getNextRank,
    getRankByTierClass: getRankByTierClass,
    isRecipeTierUnlocked: isRecipeTierUnlocked,
    getXpProgress: getXpProgress,
  };
})(typeof window !== "undefined" ? window : globalThis);
