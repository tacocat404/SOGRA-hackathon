/** @file 로그인 페이지 진입점 */

import { isLoggedIn, login, validateCredentials } from "../auth.js";
import { resolveRoute } from "../config.js";

const PAGE = "login";

function redirectIfLoggedIn() {
  if (isLoggedIn()) {
    window.location.replace(resolveRoute(PAGE, "main"));
  }
}

function bindLoginForm() {
  const form = document.getElementById("loginForm");
  const errorMsg = document.getElementById("errorMsg");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errorMsg?.classList.remove("is-visible");

    const id = document.getElementById("userId")?.value.trim() ?? "";
    const pw = document.getElementById("password")?.value ?? "";

    if (validateCredentials(id, pw)) {
      login(id);
      window.location.href = resolveRoute(PAGE, "main");
      return;
    }

    errorMsg?.classList.add("is-visible");
  });
}

redirectIfLoggedIn();
bindLoginForm();
