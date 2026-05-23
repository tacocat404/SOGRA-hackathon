/**
 * CookQuest — 페이지 UI · 라우팅 (데이터/도메인은 core/* · data/*)
 */
(function () {
  "use strict";

  var D = window.CookQuestData;
  var SEC = window.CookQuestSecurity;
  var Rank = window.CookQuestRank;
  var Profile = window.CookQuestProfile;
  var Recipes = window.CookQuestRecipes;
  var Todo = window.CookQuestTodo;
  var TodoUI = window.CookQuestTodoUI;

  if (!D || !SEC || !Rank || !Profile || !Recipes || !Todo || !TodoUI) {
    console.error(
      "[CookQuest] 로드 순서: constants → security → rank → profile → recipes → todo → todo-ui → cookquest.js"
    );
    return;
  }

  var inventoryPickerType = null;
  var inventoryPickerMode = "add";

  function route(page, target) {
    var map = D.ROUTES[page] || D.ROUTES.main;
    return map[target];
  }

  function isLoggedIn() {
    return SEC.isLoggedIn();
  }

  function getUser() {
    return SEC.getUser();
  }

  function login(userId) {
    return SEC.login(userId);
  }

  function logout() {
    SEC.logout();
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function initNav(page) {
    var loginBtn = document.getElementById("loginBtn");
    if (!loginBtn) return;

    if (isLoggedIn()) {
      loginBtn.textContent = (getUser() || "회원") + "님";
      loginBtn.href = route(page, "profile");
      loginBtn.classList.add("btn-profile");
    } else {
      loginBtn.textContent = "로그인";
      loginBtn.href = route(page, "login");
      loginBtn.classList.remove("btn-profile");
    }
  }

  function renderStreakCalendar(records) {
    records = records || D.DISH_STREAK_DEMO;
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
    grid.replaceChildren();

    var pad = function (n) {
      return String(n).padStart(2, "0");
    };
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

  function renderProfile() {
    var userId = getUser();
    var profile = Profile.getUserProfile();
    if (!profile) return;

    var rank = Rank.getRankByXp(profile.xp);
    var progress = Rank.getXpProgress(profile.xp);
    var next = Rank.getNextRank(profile.xp);

    setText("profileName", (profile.displayName || userId) + "님");
    setText("profileId", "@" + userId);
    setText("rankTitle", rank.icon + " " + rank.title);

    var tierEl = document.getElementById("rankTier");
    if (tierEl) {
      tierEl.textContent = rank.title + " 티어";
      tierEl.className =
        "rank-card__tier rank-card__tier--" + SEC.sanitizeTierClass(rank.tierClass || "stone");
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
      recipeList.replaceChildren();
      D.RECIPE_CATALOG.filter(function (recipe) {
        return Rank.isRecipeTierUnlocked(profile.xp, recipe.tierClass);
      }).forEach(function (recipe) {
        var tierRank = Rank.getRankByTierClass(recipe.tierClass);
        recipeList.appendChild(SEC.createRecipeBadge(recipe, tierRank.title));
      });
    }

    function fillAbilityGrid(id, items, toolClass) {
      var container = document.getElementById(id);
      if (!container) return;
      container.replaceChildren();
      items.forEach(function (item) {
        container.appendChild(SEC.createAbilityElement(item, toolClass));
      });
    }

    fillAbilityGrid("ingredientList", profile.ingredients, false);
    fillAbilityGrid("toolList", profile.tools, true);
  }

  function renderRecipeModalList() {
    var list = document.getElementById("recipeModalList");
    if (!list) return;

    var profile = Profile.getUserProfile();
    var userXp = profile ? profile.xp : 0;
    var owned = Recipes.getOwnedIngredientNames();
    var ownedTools = Recipes.getOwnedToolNames();
    var results = Recipes.analyzeRecipes(owned, ownedTools, userXp);

    list.replaceChildren();

    results.forEach(function (item) {
      var card = document.createElement("article");
      var ready = item.canCook;
      var locked = !item.tierUnlocked;
      card.className =
        "recipe-pick" +
        (ready ? " recipe-pick--ready" : "") +
        (locked ? " recipe-pick--locked" : "");

      card.appendChild(SEC.createRecipePickHead(item.recipe, item.tierRequired));

      if (locked) {
        var tierLock = document.createElement("div");
        tierLock.className = "recipe-pick__tier-lock";
        tierLock.textContent =
          "🔒 " +
          item.tierRequired.title +
          " 티어 이상 필요 (현재 " +
          Rank.getRankByXp(userXp).title +
          ")";
        card.appendChild(tierLock);
      } else if (!ready) {
        if (item.missing.length > 0) {
          var missWrap = document.createElement("div");
          missWrap.className = "recipe-pick__missing";
          var missLabel = document.createElement("span");
          missLabel.className = "recipe-pick__missing-label";
          missLabel.textContent = "부족한 재료";
          missWrap.appendChild(missLabel);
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
          var toolLabel = document.createElement("span");
          toolLabel.className = "recipe-pick__missing-label";
          toolLabel.textContent = "부족한 도구";
          toolWrap.appendChild(toolLabel);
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

      if (ready) {
        var recipePath = D.RECIPE_PAGE_PATHS[item.recipe.name];
        if (recipePath) {
          card.style.cursor = "pointer";
          card.addEventListener("click", function () {
            closeRecipeModal();
            window.location.href = recipePath;
          });
        }
      }

      list.appendChild(card);
    });
  }

  function renderMainRecipeList() {
    var container = document.getElementById("mainRecipeList");
    if (!container) return;

    container.replaceChildren();
    var profile = Profile.getUserProfile();
    var userXp = profile ? profile.xp : 0;
    var analyzed = {};
    Recipes.analyzeRecipes(
      Recipes.getOwnedIngredientNames(),
      Recipes.getOwnedToolNames(),
      userXp
    ).forEach(function (item) {
      analyzed[item.recipe.name] = item;
    });

    D.RECIPE_CATALOG.forEach(function (recipe) {
      var tierRank = Rank.getRankByTierClass(recipe.tierClass);
      var info = analyzed[recipe.name];
      var reqParts = ["재료 " + recipe.ingredients.join(", ")];
      if (recipe.tools && recipe.tools.length) {
        reqParts.push("도구 " + recipe.tools.join(", "));
      }
      var statusNode = null;
      if (info) {
        statusNode = document.createElement("p");
        if (!info.tierUnlocked) {
          statusNode.className = "recipe-status recipe-status--lock";
          statusNode.textContent = "🔒 " + tierRank.title + " 티어 이상 필요";
        } else if (info.canCook) {
          statusNode.className = "recipe-status recipe-status--ready";
          statusNode.textContent = "✓ 지금 만들 수 있어요";
        } else {
          var bits = [];
          if (info.missing.length) bits.push("재료 " + info.missing.join(", "));
          if (info.missingTools.length) bits.push("도구 " + info.missingTools.join(", "));
          statusNode.className = "recipe-status recipe-status--lack";
          statusNode.textContent = "부족: " + bits.join(" · ");
        }
      }
      container.appendChild(SEC.createMainRecipeArticle(recipe, tierRank, reqParts, statusNode));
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

  function renderInventoryPicker() {
    var list = document.getElementById("inventoryPickerList");
    var title = document.getElementById("inventoryModalTitle");
    var sub = document.getElementById("inventoryModalSub");
    if (!list || !inventoryPickerType) return;

    var profile = Profile.getUserProfile();
    if (!profile) {
      list.replaceChildren();
      var needLogin = document.createElement("p");
      needLogin.className = "inventory-picker__empty";
      needLogin.textContent = "로그인 후 이용할 수 있어요.";
      list.appendChild(needLogin);
      return;
    }
    var isIngredient = inventoryPickerType === "ingredients";
    var isRemove = inventoryPickerMode === "remove";
    var owned = isIngredient ? profile.ingredients : profile.tools;

    if (title) {
      title.textContent = isRemove
        ? isIngredient
          ? "재료 제거"
          : "도구 제거"
        : isIngredient
          ? "재료 추가"
          : "도구 추가";
    }
    if (sub) {
      sub.textContent = isRemove
        ? "다 쓴 항목을 선택하면 보유 목록에서 빠져요"
        : "추가할 항목을 선택하세요";
    }

    list.replaceChildren();

    if (isRemove) {
      if (owned.length === 0) {
        var emptyRemove = document.createElement("p");
        emptyRemove.className = "inventory-picker__empty";
        emptyRemove.textContent = "제거할 항목이 없습니다.";
        list.appendChild(emptyRemove);
        return;
      }
      owned.forEach(function (item) {
        list.appendChild(
          SEC.createInventoryPickButton(
            item,
            function () {
              var label = isIngredient ? "재료" : "도구";
              if (
                !confirm(
                  '"' +
                    item.name +
                    '" ' +
                    label +
                    "를 보유 목록에서 제거할까요?\n(나중에 + 추가로 다시 넣을 수 있어요)"
                )
              ) {
                return;
              }
              Profile.removeInventoryItem(inventoryPickerType, item.name);
              renderProfile();
              renderInventoryPicker();
              renderMainRecipeList();
              TodoUI.renderMainTodoList();
              if (window.CookQuestUI) {
                CookQuestUI.showToast('"' + item.name + '"을(를) 목록에서 제거했어요', "success");
              }
            },
            { variant: "remove" }
          )
        );
      });
      return;
    }

    var ownedMap = {};
    owned.forEach(function (i) {
      ownedMap[i.name] = true;
    });
    var catalog = Profile.getCatalog(inventoryPickerType);
    var available = catalog.filter(function (item) {
      return !ownedMap[item.name];
    });

    if (available.length === 0) {
      var empty = document.createElement("p");
      empty.className = "inventory-picker__empty";
      empty.textContent = "추가할 수 있는 항목이 없습니다. 이미 모두 보유 중이에요.";
      list.appendChild(empty);
      return;
    }

    available.forEach(function (item) {
      list.appendChild(
        SEC.createInventoryPickButton(item, function () {
          var added = Profile.addInventoryItem(inventoryPickerType, item);
          renderProfile();
          renderInventoryPicker();
          renderMainRecipeList();
          TodoUI.renderMainTodoList();
          if (window.CookQuestUI) {
            if (added) {
              CookQuestUI.showToast('"' + item.name + '"을(를) 보유 목록에 추가했어요', "success");
            } else {
              CookQuestUI.showToast('이미 보유 중인 "' + item.name + '"이에요', "warn");
            }
          }
        })
      );
    });
  }

  function openInventoryModal(type, mode) {
    var modal = document.getElementById("inventoryModal");
    if (!modal) return;
    inventoryPickerType = type;
    inventoryPickerMode = mode === "remove" ? "remove" : "add";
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
    inventoryPickerMode = "add";
  }

  function showLoginLockout(errorMsg, retryAfterSec) {
    if (!errorMsg) return;
    errorMsg.textContent =
      "로그인 시도가 너무 많습니다. " + retryAfterSec + "초 후에 다시 시도해 주세요.";
    errorMsg.classList.add("is-visible");
  }

  function initLoginPage() {
    if (isLoggedIn()) {
      window.location.replace(route("login", "main"));
      return;
    }

    var form = document.getElementById("loginForm");
    var errorMsg = document.getElementById("errorMsg");
    if (!form) return;

    var preLock = SEC.getLoginLockout();
    if (preLock.locked) showLoginLockout(errorMsg, preLock.retryAfterSec);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (errorMsg) {
        errorMsg.classList.remove("is-visible");
        errorMsg.textContent = "아이디 또는 비밀번호가 올바르지 않습니다.";
      }

      var lockCheck = SEC.getLoginLockout();
      if (lockCheck.locked) {
        showLoginLockout(errorMsg, lockCheck.retryAfterSec);
        return;
      }

      var idEl = document.getElementById("userId");
      var pwEl = document.getElementById("password");
      var id = idEl ? idEl.value.trim() : "";
      var pw = pwEl ? pwEl.value : "";
      var submitBtn = form.querySelector('button[type="submit"]');

      if (window.CookQuestUI) CookQuestUI.setButtonLoading(submitBtn, true, "확인 중…");

      SEC.validateCredentials(id, pw)
        .then(function (result) {
          if (result.lockout && result.lockout.locked) {
            showLoginLockout(errorMsg, result.lockout.retryAfterSec);
            return;
          }
          if (result.ok) {
            if (window.CookQuestUI) CookQuestUI.setButtonLoading(submitBtn, true, "로그인 중…");
            return login(id).then(function () {
              window.location.href = route("login", "main");
            });
          }
          if (errorMsg) errorMsg.classList.add("is-visible");
        })
        .finally(function () {
          if (window.CookQuestUI) CookQuestUI.setButtonLoading(submitBtn, false);
        });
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

  function handleStartCook(page) {
    if (!isLoggedIn()) {
      if (confirm("로그인이 필요합니다. 로그인 페이지로 이동할까요?")) {
        window.location.href = route(page, "login");
      }
      return;
    }
    openRecipeModal();
  }

  function initMainCta(page) {
    ["startCookBtn", "navStartBtn", "footerStartBtn"].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener("click", function () {
          handleStartCook(page);
        });
      }
    });
    var demoBtn = document.getElementById("demoScrollBtn");
    if (demoBtn) {
      demoBtn.addEventListener("click", function () {
        var target =
          document.getElementById("mainRecipeList") ||
          document.getElementById("quest-todo");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function initRecipeModal(page) {
    var modal = document.getElementById("recipeModal");
    if (!modal) return;

    initMainCta(page);

    modal.querySelectorAll("[data-close-modal]").forEach(function (el) {
      el.addEventListener("click", closeRecipeModal);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeRecipeModal();
    });
  }

  function initInventoryPicker() {
    var modal = document.getElementById("inventoryModal");
    if (!modal) return;

    var addIng = document.getElementById("addIngredientBtn");
    var addTool = document.getElementById("addToolBtn");
    var removeIng = document.getElementById("removeIngredientBtn");
    var removeTool = document.getElementById("removeToolBtn");

    if (addIng) addIng.addEventListener("click", function () { openInventoryModal("ingredients", "add"); });
    if (addTool) addTool.addEventListener("click", function () { openInventoryModal("tools", "add"); });
    if (removeIng) removeIng.addEventListener("click", function () { openInventoryModal("ingredients", "remove"); });
    if (removeTool) removeTool.addEventListener("click", function () { openInventoryModal("tools", "remove"); });

    modal.querySelectorAll("[data-close-modal]").forEach(function (el) {
      el.addEventListener("click", closeInventoryModal);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) closeInventoryModal();
    });
  }

  function initMainPage() {
    initNav("main");
    initStreakSection("main");
    initRecipeModal("main");
    Todo.setOnInventoryChanged(function () {
      renderMainRecipeList();
      TodoUI.renderMainTodoList();
    });
    renderMainRecipeList();
    TodoUI.initMainTodo();
    if (window.location.hash === "#quest-todo") {
      var todoSection = document.getElementById("quest-todo");
      if (todoSection) {
        setTimeout(function () {
          todoSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }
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
    SEC.initSession().then(function () {
      var page = document.body && document.body.getAttribute("data-page");
      if (page === "login") initLoginPage();
      else if (page === "main") initMainPage();
      else if (page === "profile") initProfilePage();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
