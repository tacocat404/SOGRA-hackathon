/**
 * CookQuest — file:// · 로컬 서버 모두 동작 (ES module 불필요)
 * 설정·인증·페이지 초기화 통합
 */
(function () {
  "use strict";

  var STORAGE = { loggedIn: "cookquest_logged_in", user: "cookquest_user" };
  var DEMO = { id: "spacecat", password: "12345678" };

  var ROUTES = {
    main: {
      main: "mainpage.html",
      login: "../login/login.html",
      profile: "../profile/profile.html",
    },
    login: {
      main: "../mainpage/mainpage.html",
      login: "login.html",
      profile: "../profile/profile.html",
    },
    profile: {
      main: "../mainpage/mainpage.html",
      login: "../login/login.html",
      profile: "profile.html",
    },
  };

  var COOKING_RANKS = [
    { minXp: 0, title: "주방 새싹", icon: "🌱", tier: 1 },
    { minXp: 300, title: "라면 견습", icon: "🍜", tier: 2 },
    { minXp: 800, title: "자취 요리사", icon: "🍳", tier: 3 },
    { minXp: 1500, title: "미션 헌터", icon: "⚔️", tier: 4 },
    { minXp: 3000, title: "키친 마스터", icon: "👑", tier: 5 },
  ];

  var USER_PROFILES = {
    spacecat: {
      displayName: "spacecat",
      xp: 1280,
      recipes: [
        { name: "파스타", tag: "입문", emoji: "🍝" },
        { name: "간장 계란볶음밥", tag: "초급", emoji: "🍳" },
        { name: "계란찜", tag: "입문", emoji: "🥚" },
        { name: "된장찌개", tag: "중급", emoji: "🍲" },
      ],
      ingredients: [
        { name: "양파", icon: "🧅" },
        { name: "계란", icon: "🥚" },
        { name: "대파", icon: "🌿" },
        { name: "간장", icon: "🫙" },
        { name: "파스타면", icon: "🍝" },
        { name: "된장", icon: "🫘" },
      ],
      tools: [
        { name: "프라이팬", icon: "🍳" },
        { name: "냄비", icon: "🫕" },
        { name: "전자레인지", icon: "📻" },
        { name: "도마", icon: "🔪" },
        { name: "계량컵", icon: "🥛" },
      ],
    },
  };

  var DISH_STREAK_DEMO = {
    "2026-05-01": true, "2026-05-02": true, "2026-05-03": false, "2026-05-04": true,
    "2026-05-05": true, "2026-05-06": false, "2026-05-07": true, "2026-05-08": true,
    "2026-05-09": true, "2026-05-10": false, "2026-05-11": true, "2026-05-12": true,
    "2026-05-13": true, "2026-05-14": false, "2026-05-15": true, "2026-05-16": true,
    "2026-05-17": true, "2026-05-18": false, "2026-05-19": true, "2026-05-20": true,
    "2026-05-21": true, "2026-05-22": false, "2026-05-23": true, "2026-05-24": true,
  };

  function route(page, target) {
    var map = ROUTES[page] || ROUTES.main;
    return map[target];
  }

  function isLoggedIn() {
    return localStorage.getItem(STORAGE.loggedIn) === "true";
  }

  function getUser() {
    return localStorage.getItem(STORAGE.user) || "";
  }

  function login(userId) {
    localStorage.setItem(STORAGE.loggedIn, "true");
    localStorage.setItem(STORAGE.user, userId);
  }

  function logout() {
    localStorage.removeItem(STORAGE.loggedIn);
    localStorage.removeItem(STORAGE.user);
  }

  function validateCredentials(id, password) {
    return id === DEMO.id && password === DEMO.password;
  }

  function getRankByXp(xp) {
    var rank = COOKING_RANKS[0];
    for (var i = 0; i < COOKING_RANKS.length; i++) {
      if (xp >= COOKING_RANKS[i].minXp) rank = COOKING_RANKS[i];
    }
    return rank;
  }

  function getNextRank(xp) {
    for (var i = 0; i < COOKING_RANKS.length; i++) {
      if (COOKING_RANKS[i].minXp > xp) return COOKING_RANKS[i];
    }
    return null;
  }

  function getXpProgress(xp) {
    var current = getRankByXp(xp);
    var next = getNextRank(xp);
    if (!next) return { percent: 100, needXp: 0 };

    var rangeStart = current.minXp;
    var rangeEnd = next.minXp;
    var percent = Math.round(((xp - rangeStart) / (rangeEnd - rangeStart)) * 100);
    return { percent: percent, needXp: rangeEnd - xp, next: next };
  }

  function initNav(page) {
    var loginBtn = document.getElementById("loginBtn");
    if (!loginBtn) return;

    if (isLoggedIn()) {
      var user = getUser() || "회원";
      loginBtn.textContent = user + "님";
      loginBtn.href = route(page, "profile");
      loginBtn.classList.add("btn-profile");
    } else {
      loginBtn.href = route(page, "login");
    }
  }

  function renderStreakCalendar(records) {
    records = records || DISH_STREAK_DEMO;
    var grid = document.getElementById("streakGrid");
    var monthEl = document.getElementById("calMonth");
    var streakEl = document.getElementById("streakCount");
    var doneEl = document.getElementById("monthDone");
    if (!grid || !monthEl) return;

    var today = new Date();
    var y = today.getFullYear();
    var m = today.getMonth();
    var todayDate = today.getDate();

    monthEl.textContent = y + "년 " + (m + 1) + "월";
    grid.innerHTML = "";

    var pad = function (n) { return String(n).padStart(2, "0"); };
    var dateKey = function (day) {
      return y + "-" + pad(m + 1) + "-" + pad(day);
    };

    var firstDow = new Date(y, m, 1).getDay();
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var doneCount = 0;

    for (var i = 0; i < firstDow; i++) {
      var empty = document.createElement("div");
      empty.className = "cal-day empty";
      grid.appendChild(empty);
    }

    for (var d = 1; d <= daysInMonth; d++) {
      var cell = document.createElement("div");
      cell.className = "cal-day";
      cell.textContent = String(d);
      var k = dateKey(d);

      if (d === todayDate) cell.classList.add("today");

      if (d > todayDate) {
        cell.classList.add("future");
        cell.title = "아직 해당 없음";
      } else if (records[k] === true) {
        cell.classList.add("done");
        cell.title = "설거지 완료";
        doneCount++;
      } else {
        cell.classList.add("miss");
        cell.title = "설거지 미완료";
      }
      grid.appendChild(cell);
    }

    var currentStreak = 0;
    for (var s = todayDate; s >= 1; s--) {
      if (records[dateKey(s)] === true) currentStreak++;
      else break;
    }

    if (streakEl) streakEl.textContent = "🔥 " + currentStreak + "일 연속";
    if (doneEl) doneEl.textContent = doneCount + "일";
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderProfile() {
    var userId = getUser();
    var profile = USER_PROFILES[userId];
    if (!profile) return;

    var rank = getRankByXp(profile.xp);
    var progress = getXpProgress(profile.xp);
    var next = getNextRank(profile.xp);

    setText("profileName", (profile.displayName || userId) + "님");
    setText("profileId", "@" + userId);
    setText("rankTitle", rank.icon + " " + rank.title);
    setText("rankTier", "Tier " + rank.tier);
    setText("xpValue", profile.xp.toLocaleString() + " XP");
    setText(
      "xpDetail",
      next ? "다음 랭크까지 " + progress.needXp.toLocaleString() + " XP" : "최고 랭크 달성!"
    );

    var bar = document.getElementById("xpBar");
    if (bar) bar.style.width = progress.percent + "%";

    var recipeList = document.getElementById("recipeList");
    if (recipeList) {
      recipeList.innerHTML = "";
      profile.recipes.forEach(function (item) {
        var tagClass = item.tag === "입문" ? "easy" : item.tag === "초급" ? "mid" : "hard";
        var el = document.createElement("span");
        el.className = "badge badge--recipe badge--" + tagClass;
        el.innerHTML = item.emoji + " " + item.name + " <small>" + item.tag + "</small>";
        recipeList.appendChild(el);
      });
    }

    function fillAbilityGrid(id, items, toolClass) {
      var container = document.getElementById(id);
      if (!container) return;
      container.innerHTML = "";
      items.forEach(function (item) {
        var el = document.createElement("article");
        el.className = "ability" + (toolClass ? " ability--tool" : "");
        el.innerHTML =
          '<span class="ability__icon">' + item.icon + "</span>" +
          '<span class="ability__name">' + item.name + "</span>";
        container.appendChild(el);
      });
    }

    fillAbilityGrid("ingredientList", profile.ingredients, false);
    fillAbilityGrid("toolList", profile.tools, true);
  }

  function initLoginPage() {
    if (isLoggedIn()) {
      window.location.replace(route("login", "main"));
      return;
    }

    var form = document.getElementById("loginForm");
    var errorMsg = document.getElementById("errorMsg");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (errorMsg) errorMsg.classList.remove("is-visible");

      var idEl = document.getElementById("userId");
      var pwEl = document.getElementById("password");
      var id = idEl ? idEl.value.trim() : "";
      var pw = pwEl ? pwEl.value : "";

      if (validateCredentials(id, pw)) {
        login(id);
        window.location.href = route("login", "main");
        return;
      }

      if (errorMsg) errorMsg.classList.add("is-visible");
    });
  }

  function initStreakSection(page) {
    var card = document.getElementById("streakCard");
    var lock = document.getElementById("streakLock");
    var loginBtn = document.getElementById("streakLoginBtn");
    var badge = document.getElementById("streakCount");
    if (!card) return;

    renderStreakCalendar();

    if (isLoggedIn()) {
      card.classList.remove("is-locked");
      if (lock) lock.setAttribute("aria-hidden", "true");
      if (badge) badge.classList.remove("streak-badge--locked");
    } else {
      card.classList.add("is-locked");
      if (lock) lock.setAttribute("aria-hidden", "false");
      if (loginBtn) loginBtn.href = route(page, "login");
      if (badge) {
        badge.textContent = "로그인 필요";
        badge.classList.add("streak-badge--locked");
      }
      var doneEl = document.getElementById("monthDone");
      if (doneEl) doneEl.textContent = "—";
    }
  }

  function initMainPage() {
    initNav("main");
    initStreakSection("main");
  }

  function initProfilePage() {
    if (!isLoggedIn()) {
      window.location.replace(route("profile", "login"));
      return;
    }
    initNav("profile");
    renderProfile();

    var logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        if (confirm("로그아웃 하시겠습니까?")) {
          logout();
          window.location.href = route("profile", "main");
        }
      });
    }
  }

  function boot() {
    var page = document.body && document.body.getAttribute("data-page");
    if (page === "login") initLoginPage();
    else if (page === "main") initMainPage();
    else if (page === "profile") initProfilePage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
