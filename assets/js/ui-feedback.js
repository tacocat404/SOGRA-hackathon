/**
 * CookQuest — 짧은 토스트·버튼 로딩 피드백
 */
(function (global) {
  "use strict";

  var hideTimer = null;

  function ensureToastEl() {
    var el = document.getElementById("cq-toast");
    if (el) return el;
    el = document.createElement("div");
    el.id = "cq-toast";
    el.className = "cq-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
    return el;
  }

  function showToast(message, type) {
    if (!message) return;
    var el = ensureToastEl();
    el.textContent = message;
    el.className = "cq-toast cq-toast--show" + (type ? " cq-toast--" + type : "");
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      el.classList.remove("cq-toast--show");
    }, 2800);
  }

  function setButtonLoading(btn, loading, loadingText) {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.cqLabel) btn.dataset.cqLabel = btn.textContent;
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btn.textContent = loadingText || "처리 중…";
    } else {
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
      if (btn.dataset.cqLabel) {
        btn.textContent = btn.dataset.cqLabel;
        delete btn.dataset.cqLabel;
      }
    }
  }

  global.CookQuestUI = {
    showToast: showToast,
    setButtonLoading: setButtonLoading,
  };
})(typeof window !== "undefined" ? window : globalThis);
