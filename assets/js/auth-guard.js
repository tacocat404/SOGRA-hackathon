/**
 * 보호 페이지·레시피 진입 시 로그인 세션 검증
 */
(function () {
  "use strict";
  var SEC = window.CookQuestSecurity;
  if (!SEC) return;

  var loginPath =
    document.body && document.body.getAttribute("data-login-path")
      ? document.body.getAttribute("data-login-path")
      : "../../login/login.html";

  SEC.requireAuth(loginPath);
})();
