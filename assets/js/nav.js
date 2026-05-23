/** @file 상단 네비게이션 — 로그인/로그아웃 버튼 */

import { getUser, isLoggedIn } from "./auth.js";
import { resolveRoute } from "./config.js";

export function initNav(page) {
  const loginBtn = document.getElementById("loginBtn");
  if (!loginBtn) return;

  if (isLoggedIn()) {
    const user = getUser() || "회원";
    loginBtn.textContent = `${user}님`;
    loginBtn.href = resolveRoute(page, "profile");
    loginBtn.classList.add("btn-profile");
    return;
  }

  loginBtn.href = resolveRoute(page, "login");
}
