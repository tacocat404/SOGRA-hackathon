/**
 * TODO · 결과 화면 다음 추천 UI
 */
(function (global) {
  "use strict";

  var D = global.CookQuestData;
  var SEC = global.CookQuestSecurity;
  var Profile = global.CookQuestProfile;
  var Recipes = global.CookQuestRecipes;
  var Todo = global.CookQuestTodo;
  if (!D || !SEC || !Profile || !Recipes || !Todo) return;

  function isLoggedIn() {
    return SEC.isLoggedIn();
  }

  function mainPageHref() {
    var page = document.body && document.body.getAttribute("data-page");
    return page === "main" ? D.ROUTES.main.main : "../../mainpage/mainpage.html";
  }

  function route(page, target) {
    var map = D.ROUTES[page] || D.ROUTES.main;
    return map[target];
  }

  function renderResultNextRecipe(containerId, currentRecipeName, options) {
    options = options || {};
    var el = document.getElementById(containerId);
    if (!el) return;
    el.replaceChildren();

    if (!isLoggedIn()) {
      var guest = document.createElement("p");
      guest.className = "next-recipe__guest muted";
      guest.textContent = "로그인하면 다음에 만들 음식을 추천해 드려요.";
      el.appendChild(guest);
      return;
    }

    var outcome;
    if (options.applyQuestCompletion) {
      if (el.dataset.cqQuestApplied === currentRecipeName) {
        outcome = {
          bonusXp: 0,
          next: Recipes.getNextRecipeRecommendation(currentRecipeName),
        };
      } else {
        el.dataset.cqQuestApplied = currentRecipeName;
        outcome = Todo.onQuestComplete(currentRecipeName);
      }
    } else {
      outcome = {
        bonusXp: 0,
        next: Recipes.getNextRecipeRecommendation(currentRecipeName),
      };
    }
    if (outcome.bonusXp > 0) {
      var bonus = document.createElement("p");
      bonus.className = "next-recipe__bonus";
      bonus.textContent = "✨ TODO 완료 보너스 +" + outcome.bonusXp + " XP!";
      el.appendChild(bonus);
    }

    var rec = outcome.next || Recipes.getNextRecipeRecommendation(currentRecipeName);
    if (!rec) {
      var empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "지금 티어에서 도전할 다음 요리를 모두 확인했어요!";
      el.appendChild(empty);
      return;
    }

    var title = document.createElement("h3");
    title.className = "next-recipe__title";
    title.textContent = "다음 음식 추천";
    el.appendChild(title);

    var card = document.createElement("div");
    card.className = "next-recipe__card";
    var emoji = document.createElement("span");
    emoji.className = "next-recipe__emoji";
    emoji.textContent = rec.recipe.emoji || "🍳";
    var body = document.createElement("div");
    var msg = document.createElement("p");
    msg.className = "next-recipe__msg";
    msg.textContent = rec.message;
    var tier = document.createElement("p");
    tier.className = "next-recipe__tier muted";
    tier.textContent =
      rec.tierRequired.icon + " " + rec.tierRequired.title + " 티어 · 메인 TODO에 반영됐어요";
    body.appendChild(msg);
    body.appendChild(tier);
    card.appendChild(emoji);
    card.appendChild(body);
    el.appendChild(card);

    var link = document.createElement("a");
    link.className = "btn btn-ghost btn-block next-recipe__link";
    link.href = mainPageHref() + "#quest-todo";
    link.textContent = "메인 TODO 확인하기";
    el.appendChild(link);
  }

  function renderMainTodoList() {
    var list = document.getElementById("mainTodoList");
    var lock = document.getElementById("mainTodoLock");
    if (!list) return;

    if (!isLoggedIn()) {
      list.replaceChildren();
      if (lock) lock.classList.remove("hidden");
      return;
    }
    if (lock) lock.classList.add("hidden");

    Todo.ensureMainTodos(true);
    var userId = Profile.getUser();
    var todos = Todo.loadTodos(userId);
    list.replaceChildren();

    if (todos.ingredients.length === 0 && !todos.cook) {
      var rec = Recipes.getNextRecipeRecommendation();
      if (rec) Todo.syncTodosFromRecommendation(rec);
      todos = Todo.loadTodos(userId);
    }

    if (todos.ingredients.length === 0 && !todos.cook) {
      var empty = document.createElement("p");
      empty.className = "quest-todo__empty muted";
      empty.textContent = "추천할 다음 요리가 없어요. 프로필에서 재료를 업데이트해 보세요.";
      list.appendChild(empty);
      return;
    }

    todos.ingredients.forEach(function (row) {
      var label = document.createElement("label");
      label.className = "quest-todo__item";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = row.checked;
      cb.addEventListener("change", function () {
        var result = Todo.toggleTodoIngredient(row.name, cb.checked);
        if (result && result.checked && global.CookQuestUI) {
          if (result.added) {
            CookQuestUI.showToast('프로필에 "' + result.name + '"을(를) 추가했어요', "success");
          } else {
            CookQuestUI.showToast('이미 보유 중인 "' + result.name + '"이에요', "warn");
          }
        }
        renderMainTodoList();
      });
      var text = document.createElement("span");
      text.textContent =
        (row.icon || "📦") + " " + row.name + (row.isTool ? " 도구 구해오기" : " 재료 구해오기");
      label.appendChild(cb);
      label.appendChild(text);
      list.appendChild(label);
    });

    if (todos.cook) {
      var cookRow = document.createElement("div");
      cookRow.className = "quest-todo__item quest-todo__item--cook";
      var cookText = document.createElement("span");
      var doneMark = todos.cook.checked ? " ✓" : "";
      var bonusMark =
        todos.cook.bonusClaimed && todos.cook.checked ? " (+" + D.TODO_BONUS_XP + " XP)" : "";
      cookText.textContent =
        todos.cook.recipeEmoji + " " + todos.cook.recipeName + " 만들기" + doneMark + bonusMark;
      cookRow.appendChild(cookText);
      var recipePath = D.RECIPE_PAGE_PATHS[todos.cook.recipeName];
      if (recipePath && !todos.cook.checked) {
        var ctx = Recipes.getRecipeAnalysisContext();
        var info = null;
        ctx.results.forEach(function (item) {
          if (item.recipe.name === todos.cook.recipeName) info = item;
        });
        if (info && info.canCook) {
          var go = document.createElement("a");
          go.className = "btn btn-main quest-todo__go";
          go.href = recipePath;
          go.textContent = "요리 시작";
          cookRow.appendChild(go);
        } else if (info && !info.canCook) {
          var lack = document.createElement("p");
          lack.className = "quest-todo__hint quest-todo__hint--lack";
          var parts = [];
          if (info.missing && info.missing.length) {
            parts.push("재료: " + info.missing.join(", "));
          }
          if (info.missingTools && info.missingTools.length) {
            parts.push("도구: " + info.missingTools.join(", "));
          }
          lack.textContent =
            parts.length > 0
              ? "아직 부족해요 — " + parts.join(" · ")
              : "위 항목을 모두 체크하면 요리를 시작할 수 있어요";
          cookRow.appendChild(lack);
        }
      }
      list.appendChild(cookRow);
    }
  }

  function initMainTodo() {
    var loginBtn = document.getElementById("mainTodoLoginBtn");
    if (loginBtn) loginBtn.href = route("main", "login");
    renderMainTodoList();
  }

  global.CookQuestTodoUI = {
    renderMainTodoList: renderMainTodoList,
    renderResultNextRecipe: renderResultNextRecipe,
    initMainTodo: initMainTodo,
  };

  global.CookQuest = {
    onQuestComplete: Todo.onQuestComplete,
    renderResultNextRecipe: renderResultNextRecipe,
    getNextRecipeRecommendation: Recipes.getNextRecipeRecommendation,
    renderMainTodoList: renderMainTodoList,
    getUserXp: Profile.getUserXp,
    TODO_BONUS_XP: D.TODO_BONUS_XP,
  };
})(typeof window !== "undefined" ? window : globalThis);
