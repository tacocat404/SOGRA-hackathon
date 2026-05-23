/**
 * 퀘스트 페이지 공통 XP (티어 진행률 단일화)
 */
(function (global) {
  "use strict";

  var D = global.CookQuestData;
  var SEC = global.CookQuestSecurity;
  var Rank = global.CookQuestRank;
  if (!D || !SEC || !Rank) return;

  function getUserId() {
    return SEC.getUser ? SEC.getUser() : "";
  }

  function formatXp(n) {
    return Number(n).toLocaleString("ko-KR");
  }

  function getBaseXp() {
    var userId = SEC.sanitizeUserId(getUserId());
    if (!userId) return D.USER_PROFILES[D.DEMO_USER_ID].xp;
    var base = D.USER_PROFILES[userId];
    if (!base) return 0;
    try {
      var stored = localStorage.getItem(D.STORAGE_KEYS.xp(userId));
      if (stored !== null) {
        var n = parseInt(stored, 10);
        if (!isNaN(n) && n >= 0) return n;
      }
    } catch (e) {
      /* ignore */
    }
    return base.xp;
  }

  function commitXp(amount) {
    var userId = SEC.sanitizeUserId(getUserId());
    if (!userId || amount <= 0) return getBaseXp();
    var next = getBaseXp() + amount;
    try {
      localStorage.setItem(D.STORAGE_KEYS.xp(userId), String(next));
    } catch (e) {
      /* ignore */
    }
    return next;
  }

  function getXpProgress(xp) {
    return Rank.getXpProgress(xp);
  }

  function getRankLabel(xp) {
    var rank = Rank.getRankByXp(xp);
    return rank.icon + " " + rank.title + " 티어";
  }

  global.CookQuestXp = {
    getUserId: getUserId,
    formatXp: formatXp,
    getBaseXp: getBaseXp,
    commitXp: commitXp,
    getXpProgress: getXpProgress,
    getRankLabel: getRankLabel,
    getRankByXp: Rank.getRankByXp,
  };
})(typeof window !== "undefined" ? window : globalThis);
