/**
 * 레시피 페이지 — 세션 초기화만 (메인 앱 boot 생략)
 */
(function () {
  "use strict";

  var SEC = window.CookQuestSecurity;
  if (!SEC) return;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      SEC.initSession();
    });
  } else {
    SEC.initSession();
  }
})();
