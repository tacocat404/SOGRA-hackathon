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

  /** XP 티어 8단계 */
  var COOKING_RANKS = [
    { minXp: 0, title: "돌멩이", icon: "🪨", tier: 1, tierClass: "stone" },
    { minXp: 300, title: "브론즈", icon: "🥉", tier: 2, tierClass: "bronze" },
    { minXp: 600, title: "실버", icon: "🥈", tier: 3, tierClass: "silver" },
    { minXp: 1000, title: "골드", icon: "🥇", tier: 4, tierClass: "gold" },
    { minXp: 1400, title: "플레티넘", icon: "💠", tier: 5, tierClass: "platinum" },
    { minXp: 1900, title: "다이야", icon: "💎", tier: 6, tierClass: "diamond" },
    { minXp: 2600, title: "루비", icon: "♦️", tier: 7, tierClass: "ruby" },
    { minXp: 3500, title: "마스터", icon: "👑", tier: 8, tierClass: "master" },
  ];

  var USER_PROFILES = {
    spacecat: {
      displayName: "spacecat",
      xp: 1280,
      ingredients: [
        { name: "양파", icon: "🧅" },
        { name: "계란", icon: "🥚" },
        { name: "대파", icon: "🌿" },
        { name: "간장", icon: "🫙" },
        { name: "파스타면", icon: "🍝" },
        { name: "된장", icon: "🫘" },
        { name: "밥", icon: "🍚" },
        { name: "물", icon: "💧" },
        { name: "소금", icon: "🧂" },
        { name: "참기름", icon: "✨" },
        { name: "참깨", icon: "🌾" },
      ],
      tools: [
        { name: "프라이팬", icon: "🍳" },
        { name: "냄비", icon: "🫕" },
        { name: "전자레인지", icon: "📻" },
        { name: "도마", icon: "🔪" },
        { name: "계량컵", icon: "🥛" },
        { name: "젓가락", icon: "🥢" },
        { name: "숟가락", icon: "🥄" },
        { name: "그릇", icon: "🥣" },
        { name: "랩", icon: "📦" },
      ],
    },
  };

  /** 레시피별 필요 재료 — 보유 재료와 비교 */
  /** 레시피 — tierClass: 해금에 필요한 최소 티어 */
  var RECIPE_CATALOG = [
    {
      name: "계란후라이",
      emoji: "🍳",
      tierClass: "stone",
      desc: "기름 온도 / 뒤집기 타이밍",
      ingredients: ["계란", "식용유"],
    },
    {
      name: "파스타",
      emoji: "🍝",
      tierClass: "bronze",
      desc: "면 삶기 / 소스 졸이기",
      ingredients: ["파스타면", "양파"],
    },
    {
      name: "계란찜",
      emoji: "🥚",
      tierClass: "silver",
      desc: "계량 / 섞기 / 전자레인지 타이머",
      ingredients: ["계란", "물", "소금", "참기름", "대파", "참깨"],
      tools: ["그릇", "숟가락", "전자레인지", "랩"],
    },
    {
      name: "간장 계란볶음밥",
      emoji: "🍚",
      tierClass: "gold",
      desc: "재료 손질 / 볶기 타이밍",
      ingredients: ["밥", "계란", "간장", "대파"],
    },
    {
      name: "된장찌개",
      emoji: "🍲",
      tierClass: "platinum",
      desc: "끓이기 / 불 조절",
      ingredients: ["된장", "양파", "대파", "물"],
    },
    {
      name: "김치볶음밥",
      emoji: "🍛",
      tierClass: "diamond",
      desc: "볶기 / 간 맞추기",
      ingredients: ["밥", "김치", "계란", "참기름"],
    },
    {
      name: "스테이크",
      emoji: "🥩",
      tierClass: "ruby",
      desc: "굽기 단계 / 휴지",
      ingredients: ["소고기", "버터", "후추", "마늘"],
    },
    {
      name: "트러플 리조또",
      emoji: "✨",
      tierClass: "master",
      desc: "최종 미션 — 농도·타이밍",
      ingredients: ["밥", "버터", "치즈", "양파"],
    },
  ];

  /** 추가 가능한 전체 재료 목록 */
  var INGREDIENT_CATALOG = [
    { name: "양파", icon: "🧅" }, { name: "계란", icon: "🥚" }, { name: "대파", icon: "🌿" },
    { name: "간장", icon: "🫙" }, { name: "파스타면", icon: "🍝" }, { name: "된장", icon: "🫘" },
    { name: "밥", icon: "🍚" }, { name: "물", icon: "💧" }, { name: "마늘", icon: "🧄" },
    { name: "감자", icon: "🥔" }, { name: "당근", icon: "🥕" }, { name: "김치", icon: "🥬" },
    { name: "두부", icon: "🧈" }, { name: "돼지고기", icon: "🥩" }, { name: "닭고기", icon: "🍗" },
    { name: "소고기", icon: "🥩" }, { name: "우유", icon: "🥛" }, { name: "버터", icon: "🧈" },
    { name: "식용유", icon: "🫗" }, { name: "소금", icon: "🧂" }, { name: "설탕", icon: "🍬" },
    { name: "후추", icon: "🌶️" }, { name: "고춧가루", icon: "🌶️" }, { name: "참기름", icon: "✨" },
    { name: "참깨", icon: "🌾" },
    { name: "식초", icon: "🍶" }, { name: "라면", icon: "🍜" }, { name: "김", icon: "🍙" },
    { name: "콩나물", icon: "🌱" }, { name: "버섯", icon: "🍄" }, { name: "토마토소스", icon: "🍅" },
    { name: "치즈", icon: "🧀" }, { name: "베이컨", icon: "🥓" }, { name: "새우", icon: "🦐" },
    { name: "참치캔", icon: "🐟" }, { name: "청양고추", icon: "🌶️" }, { name: "피망", icon: "🫑" },
    { name: "브로콜리", icon: "🥦" }, { name: "애호박", icon: "🥒" }, { name: "다시마", icon: "🌿" },
    { name: "멸치", icon: "🐟" }, { name: "굴소스", icon: "🦪" }, { name: "올리브오일", icon: "🫒" },
    { name: "빵", icon: "🍞" }, { name: "떡", icon: "🍡" }, { name: "순두부", icon: "🧈" },
    { name: "미역", icon: "🌊" }, { name: "깻잎", icon: "🌿" }, { name: "상추", icon: "🥬" },
    { name: "양배추", icon: "🥬" }, { name: "시래기", icon: "🌿" }, { name: "냉동만두", icon: "🥟" },
    { name: "스팸", icon: "🥫" }, { name: "옥수수콘", icon: "🌽" }, { name: "파프리카", icon: "🫑" },
  ];

  /** 추가 가능한 전체 도구 목록 */
  var TOOL_CATALOG = [
    { name: "그릇", icon: "🥣" },
    { name: "프라이팬", icon: "🍳" }, { name: "냄비", icon: "🫕" }, { name: "전자레인지", icon: "📻" },
    { name: "도마", icon: "🔪" }, { name: "계량컵", icon: "🥛" }, { name: "젓가락", icon: "🥢" },
    { name: "숟가락", icon: "🥄" }, { name: "칼", icon: "🔪" }, { name: "가위", icon: "✂️" },
    { name: "뒤집개", icon: "🥄" }, { name: "국자", icon: "🥄" }, { name: "휘핑기", icon: "🥄" },
    { name: "믹싱볼", icon: "🥣" }, { name: "찜기", icon: "🫕" }, { name: "에어프라이어", icon: "🍟" },
    { name: "밥솥", icon: "🍚" }, { name: "토스터", icon: "🍞" }, { name: "오븐", icon: "🔥" },
    { name: "전기포트", icon: "☕" }, { name: "채칼", icon: "🔪" }, { name: "강판", icon: "🧀" },
    { name: "계량스푼", icon: "🥄" }, { name: "키친타월", icon: "🧻" }, { name: "랩", icon: "📦" },
    { name: "지퍼백", icon: "🛍️" }, { name: "압력솥", icon: "🫕" }, { name: "블렌더", icon: "🥤" },
    { name: "핸드믹서", icon: "🌀" }, { name: "냄비받침", icon: "⭕" }, { name: "집게", icon: "🥢" },
    { name: "거품기", icon: "🥄" }, { name: "스텐볼", icon: "🥣" },
  ];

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

  function getRankByTierClass(tierClass) {
    for (var i = 0; i < COOKING_RANKS.length; i++) {
      if (COOKING_RANKS[i].tierClass === tierClass) return COOKING_RANKS[i];
    }
    return COOKING_RANKS[0];
  }

  function isRecipeTierUnlocked(userXp, tierClass) {
    return getRankByXp(userXp).tier >= getRankByTierClass(tierClass).tier;
  }

  function getRecipeTierLabel(recipe) {
    return getRankByTierClass(recipe.tierClass).title;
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

  function inventoryStorageKey(userId) {
    return "cookquest_inventory_" + userId;
  }

  function loadInventoryExtras(userId) {
    try {
      var raw = localStorage.getItem(inventoryStorageKey(userId));
      if (!raw) return { ingredients: [], tools: [] };
      var data = JSON.parse(raw);
      return {
        ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
        tools: Array.isArray(data.tools) ? data.tools : [],
      };
    } catch (e) {
      return { ingredients: [], tools: [] };
    }
  }

  function saveInventoryExtras(userId, extras) {
    localStorage.setItem(inventoryStorageKey(userId), JSON.stringify(extras));
  }

  function mergeInventoryItems(baseList, extraList) {
    var seen = {};
    var merged = [];
    (baseList || []).concat(extraList || []).forEach(function (item) {
      if (!item || !item.name || seen[item.name]) return;
      seen[item.name] = true;
      merged.push({ name: item.name, icon: item.icon || "📦" });
    });
    return merged;
  }

  function getUserProfile() {
    var userId = getUser();
    var base = USER_PROFILES[userId];
    if (!base) return null;

    var extras = loadInventoryExtras(userId);
    return {
      displayName: base.displayName,
      xp: base.xp,
      ingredients: mergeInventoryItems(base.ingredients, extras.ingredients),
      tools: mergeInventoryItems(base.tools, extras.tools),
    };
  }

  function addInventoryItem(type, item) {
    var userId = getUser();
    if (!userId || !item) return false;

    var profile = getUserProfile();
    var list = type === "ingredients" ? profile.ingredients : profile.tools;
    var exists = list.some(function (i) {
      return i.name === item.name;
    });
    if (exists) return false;

    var extras = loadInventoryExtras(userId);
    extras[type].push({ name: item.name, icon: item.icon });
    saveInventoryExtras(userId, extras);
    return true;
  }

  function renderProfile() {
    var userId = getUser();
    var profile = getUserProfile();
    if (!profile) return;

    var rank = getRankByXp(profile.xp);
    var progress = getXpProgress(profile.xp);
    var next = getNextRank(profile.xp);

    setText("profileName", (profile.displayName || userId) + "님");
    setText("profileId", "@" + userId);
    setText("rankTitle", rank.icon + " " + rank.title);

    var tierEl = document.getElementById("rankTier");
    if (tierEl) {
      tierEl.textContent = rank.title + " 티어";
      tierEl.className = "rank-card__tier rank-card__tier--" + (rank.tierClass || "stone");
    }
    setText("xpValue", profile.xp.toLocaleString() + " XP");
    setText(
      "xpDetail",
      next ? "다음 티어까지 " + progress.needXp.toLocaleString() + " XP" : "최고 티어 달성!"
    );

    var bar = document.getElementById("xpBar");
    if (bar) bar.style.width = progress.percent + "%";

    var recipeList = document.getElementById("recipeList");
    if (recipeList) {
      recipeList.innerHTML = "";
      RECIPE_CATALOG.filter(function (recipe) {
        return isRecipeTierUnlocked(profile.xp, recipe.tierClass);
      }).forEach(function (recipe) {
        var tierRank = getRankByTierClass(recipe.tierClass);
        var el = document.createElement("span");
        el.className =
          "badge badge--recipe rank-card__tier--" + (recipe.tierClass || "stone");
        el.innerHTML =
          recipe.emoji + " " + recipe.name + " <small>" + tierRank.title + "</small>";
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

  function getOwnedIngredientNames() {
    var profile = getUserProfile();
    if (!profile || !profile.ingredients) return [];
    return profile.ingredients.map(function (item) {
      return item.name;
    });
  }

  function getOwnedToolNames() {
    var profile = getUserProfile();
    if (!profile || !profile.tools) return [];
    return profile.tools.map(function (item) {
      return item.name;
    });
  }

  function analyzeRecipes(ownedNames, ownedToolNames, userXp) {
    var owned = {};
    ownedNames.forEach(function (name) {
      owned[name] = true;
    });
    var ownedTools = {};
    (ownedToolNames || []).forEach(function (name) {
      ownedTools[name] = true;
    });
    var xp = typeof userXp === "number" ? userXp : 0;

    return RECIPE_CATALOG.map(function (recipe) {
      var missing = recipe.ingredients.filter(function (ing) {
        return !owned[ing];
      });
      var toolList = recipe.tools || [];
      var missingTools = toolList.filter(function (tool) {
        return !ownedTools[tool];
      });
      var tierUnlocked = isRecipeTierUnlocked(xp, recipe.tierClass);
      return {
        recipe: recipe,
        tierUnlocked: tierUnlocked,
        tierRequired: getRankByTierClass(recipe.tierClass),
        canCook: tierUnlocked && missing.length === 0 && missingTools.length === 0,
        missing: missing,
        missingTools: missingTools,
      };
    }).sort(function (a, b) {
      if (a.tierUnlocked !== b.tierUnlocked) return a.tierUnlocked ? -1 : 1;
      if (a.canCook !== b.canCook) return a.canCook ? -1 : 1;
      return a.tierRequired.tier - b.tierRequired.tier;
    });
  }

  function renderRecipeModalList() {
    var list = document.getElementById("recipeModalList");
    if (!list) return;

    var profile = getUserProfile();
    var userXp = profile ? profile.xp : 0;
    var owned = getOwnedIngredientNames();
    var ownedTools = getOwnedToolNames();
    var results = analyzeRecipes(owned, ownedTools, userXp);

    list.innerHTML = "";

    if (results.length === 0) {
      list.innerHTML = '<p class="recipe-modal__empty">등록된 레시피가 없습니다.</p>';
      return;
    }

    results.forEach(function (item) {
      var card = document.createElement("article");
      var ready = item.canCook;
      var locked = !item.tierUnlocked;
      card.className =
        "recipe-pick" +
        (ready ? " recipe-pick--ready" : "") +
        (locked ? " recipe-pick--locked" : "");

      var head = document.createElement("div");
      head.className = "recipe-pick__head";
      head.innerHTML =
        '<span class="recipe-pick__title">' + item.recipe.emoji + " " + item.recipe.name + "</span>" +
        '<span class="tag tag--tier rank-card__tier--' + item.recipe.tierClass + '">' +
        item.tierRequired.icon + " " + item.tierRequired.title +
        "</span>";
      card.appendChild(head);

      if (locked) {
        var tierLock = document.createElement("div");
        tierLock.className = "recipe-pick__tier-lock";
        tierLock.textContent =
          "🔒 " + item.tierRequired.title + " 티어 이상 필요 (현재 " + getRankByXp(userXp).title + ")";
        card.appendChild(tierLock);
      } else if (!ready) {
        if (item.missing.length > 0) {
          var missWrap = document.createElement("div");
          missWrap.className = "recipe-pick__missing";
          missWrap.innerHTML = "<span class=\"recipe-pick__missing-label\">부족한 재료</span>";
          var ul = document.createElement("ul");
          item.missing.forEach(function (name) {
            var li = document.createElement("li");
            li.textContent = name;
            ul.appendChild(li);
          });
          missWrap.appendChild(ul);
          card.appendChild(missWrap);
        }
        if (item.missingTools.length > 0) {
          var toolWrap = document.createElement("div");
          toolWrap.className = "recipe-pick__missing recipe-pick__missing--tools";
          toolWrap.innerHTML = "<span class=\"recipe-pick__missing-label\">부족한 도구</span>";
          var toolUl = document.createElement("ul");
          item.missingTools.forEach(function (name) {
            var li = document.createElement("li");
            li.textContent = name;
            toolUl.appendChild(li);
          });
          toolWrap.appendChild(toolUl);
          card.appendChild(toolWrap);
        }
      }

      // 조건 충족 시 클릭하면 요리 페이지로 이동
      if (ready) {
        card.style.cursor = "pointer";
        card.addEventListener("click", function () {
          closeRecipeModal();
          var recipePath = "../recipes/" + item.recipe.name + "/" + item.recipe.name + ".html";
          window.location.href = recipePath;
        });
      }

      list.appendChild(card);
    });
  }

  function renderMainRecipeList() {
    var container = document.getElementById("mainRecipeList");
    if (!container) return;

    container.innerHTML = "";
    var profile = getUserProfile();
    var userXp = profile ? profile.xp : 0;
    var owned = getOwnedIngredientNames();
    var ownedTools = getOwnedToolNames();
    var analyzed = {};
    analyzeRecipes(owned, ownedTools, userXp).forEach(function (item) {
      analyzed[item.recipe.name] = item;
    });

    RECIPE_CATALOG.forEach(function (recipe) {
      var tierRank = getRankByTierClass(recipe.tierClass);
      var info = analyzed[recipe.name];
      var reqParts = ['<span class="recipe-req__label">재료</span> ' + recipe.ingredients.join(", ")];
      if (recipe.tools && recipe.tools.length) {
        reqParts.push('<span class="recipe-req__label">도구</span> ' + recipe.tools.join(", "));
      }
      var statusHtml = "";
      if (info) {
        if (!info.tierUnlocked) {
          statusHtml =
            '<p class="recipe-status recipe-status--lock">🔒 ' +
            tierRank.title +
            " 티어 이상 필요</p>";
        } else if (info.canCook) {
          statusHtml = '<p class="recipe-status recipe-status--ready">✓ 지금 만들 수 있어요</p>';
        } else {
          var bits = [];
          if (info.missing.length) bits.push("재료 " + info.missing.join(", "));
          if (info.missingTools.length) bits.push("도구 " + info.missingTools.join(", "));
          statusHtml =
            '<p class="recipe-status recipe-status--lack">부족: ' + bits.join(" · ") + "</p>";
        }
      }
      var article = document.createElement("article");
      article.className = "recipe";
      article.innerHTML =
        '<span class="tag tag--tier rank-card__tier--' + recipe.tierClass + '">' +
        tierRank.icon + " " + tierRank.title +
        "</span>" +
        "<h4>" + recipe.emoji + " " + recipe.name + "</h4>" +
        '<p class="muted">' + (recipe.desc || "") + "</p>" +
        '<p class="recipe-req">' + reqParts.join(" · ") + "</p>" +
        statusHtml;
      container.appendChild(article);
    });
  }

  function openRecipeModal() {
    var modal = document.getElementById("recipeModal");
    if (!modal) return;
    renderRecipeModalList();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeRecipeModal() {
    var modal = document.getElementById("recipeModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function initRecipeModal(page) {
    var startBtn = document.getElementById("startCookBtn");
    var modal = document.getElementById("recipeModal");
    if (!startBtn || !modal) return;

    startBtn.addEventListener("click", function () {
      if (!isLoggedIn()) {
        if (confirm("로그인이 필요합니다. 로그인 페이지로 이동할까요?")) {
          window.location.href = route(page, "login");
        }
        return;
      }
      openRecipeModal();
    });

    modal.querySelectorAll("[data-close-modal]").forEach(function (el) {
      el.addEventListener("click", closeRecipeModal);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeRecipeModal();
      }
    });
  }

  function initMainPage() {
    initNav("main");
    initStreakSection("main");
    initRecipeModal("main");
    renderMainRecipeList();
  }

  var inventoryPickerType = null;

  function getCatalog(type) {
    return type === "ingredients" ? INGREDIENT_CATALOG : TOOL_CATALOG;
  }

  function renderInventoryPicker() {
    var list = document.getElementById("inventoryPickerList");
    var title = document.getElementById("inventoryModalTitle");
    var sub = document.getElementById("inventoryModalSub");
    if (!list || !inventoryPickerType) return;

    var profile = getUserProfile();
    var owned = inventoryPickerType === "ingredients" ? profile.ingredients : profile.tools;
    var ownedMap = {};
    owned.forEach(function (i) {
      ownedMap[i.name] = true;
    });

    var catalog = getCatalog(inventoryPickerType);
    var available = catalog.filter(function (item) {
      return !ownedMap[item.name];
    });

    if (title) {
      title.textContent =
        inventoryPickerType === "ingredients" ? "재료 추가" : "도구 추가";
    }
    if (sub) {
      sub.textContent = "추가할 항목을 선택하세요";
    }

    list.innerHTML = "";

    if (available.length === 0) {
      list.innerHTML =
        '<p class="inventory-picker__empty">추가할 수 있는 항목이 없습니다.<br/>이미 모두 보유 중이에요.</p>';
      return;
    }

    available.forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inventory-pick";
      btn.innerHTML =
        '<span class="inventory-pick__icon">' + item.icon + "</span>" +
        '<span class="inventory-pick__name">' + item.name + "</span>";
      btn.addEventListener("click", function () {
        addInventoryItem(inventoryPickerType, item);
        renderProfile();
        renderInventoryPicker();
      });
      list.appendChild(btn);
    });
  }

  function openInventoryModal(type) {
    var modal = document.getElementById("inventoryModal");
    if (!modal) return;
    inventoryPickerType = type;
    renderInventoryPicker();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeInventoryModal() {
    var modal = document.getElementById("inventoryModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    inventoryPickerType = null;
  }

  function initInventoryPicker() {
    var modal = document.getElementById("inventoryModal");
    var addIng = document.getElementById("addIngredientBtn");
    var addTool = document.getElementById("addToolBtn");
    if (!modal) return;

    if (addIng) {
      addIng.addEventListener("click", function () {
        openInventoryModal("ingredients");
      });
    }
    if (addTool) {
      addTool.addEventListener("click", function () {
        openInventoryModal("tools");
      });
    }

    modal.querySelectorAll("[data-close-modal]").forEach(function (el) {
      el.addEventListener("click", closeInventoryModal);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeInventoryModal();
      }
    });
  }

  function initProfilePage() {
    if (!isLoggedIn()) {
      window.location.replace(route("profile", "login"));
      return;
    }
    initNav("profile");
    renderProfile();
    initInventoryPicker();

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
