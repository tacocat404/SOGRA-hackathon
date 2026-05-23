/** @file 내 정보 페이지 진입점 */

import { isLoggedIn, logout } from "../auth.js";
import { resolveRoute } from "../config.js";
import { initNav } from "../nav.js";
import { renderProfile } from "../profile-ui.js";

const PAGE = "profile";

if (!isLoggedIn()) {
  window.location.replace(resolveRoute(PAGE, "login"));
} else {
  initNav(PAGE);
  renderProfile();

  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    if (confirm("로그아웃 하시겠습니까?")) {
      logout();
      window.location.href = resolveRoute(PAGE, "main");
    }
  });
}
