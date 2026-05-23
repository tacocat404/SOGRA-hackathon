/**
 * CookQuest — 모핑 모션 초기화 (스크롤 등장·화면 전환)
 */
(function () {
  "use strict";

  var reduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function enableMotion() {
    document.documentElement.classList.add("motion-enabled");
    if (!reduced) {
      document.body.classList.add("is-motion-ready");
    }
  }

  function revealScrollTargetsInView() {
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    document.querySelectorAll(".morph-on-scroll:not(.is-visible)").forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.92 && rect.bottom > 0) {
        el.classList.add("is-visible");
      }
    });
  }

  function showAllScrollTargets() {
    document.querySelectorAll(".morph-on-scroll").forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  function initScrollMorph() {
    var nodes = document.querySelectorAll(".morph-on-scroll");
    if (!nodes.length) return;

    if (reduced) {
      showAllScrollTargets();
      return;
    }

    if (!("IntersectionObserver" in window)) {
      showAllScrollTargets();
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    nodes.forEach(function (el) {
      io.observe(el);
    });
    revealScrollTargetsInView();
    window.setTimeout(revealScrollTargetsInView, 400);
  }

  function markScrollTargets() {
    document.querySelectorAll(".grid-2 .card, .footer-cta, #quest-todo").forEach(function (el) {
      if (!el.classList.contains("morph-on-scroll")) {
        el.classList.add("morph-on-scroll");
      }
    });
  }

  function initQuestScreenObserver() {
    if (reduced) return;

    var screens = document.querySelectorAll(".screen");
    if (!screens.length) return;

    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        if (m.attributeName !== "class") return;
        var el = m.target;
        if (el.classList.contains("hidden")) return;
        el.style.animation = "none";
        void el.offsetHeight;
        el.style.animation = "";
      });
    });

    screens.forEach(function (screen) {
      observer.observe(screen, { attributes: true, attributeFilter: ["class"] });
    });
  }

  function boot() {
    enableMotion();
    markScrollTargets();
    initScrollMorph();
    initQuestScreenObserver();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
