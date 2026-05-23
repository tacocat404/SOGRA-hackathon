/**
 * 메인 TODO — 저장 · 동기화 · 퀘스트 완료 보너스
 */
(function (global) {
  "use strict";

  var D = global.CookQuestData;
  var Profile = global.CookQuestProfile;
  var Recipes = global.CookQuestRecipes;
  if (!D || !Profile || !Recipes) return;

  var onInventoryChanged = null;

  function setOnInventoryChanged(fn) {
    onInventoryChanged = typeof fn === "function" ? fn : null;
  }

  function emptyTodos() {
    return { ingredients: [], cook: null };
  }

  function loadTodos(userId) {
    try {
      var raw = localStorage.getItem(D.STORAGE_KEYS.todo(userId));
      if (!raw) return emptyTodos();
      var data = JSON.parse(raw);
      var out = emptyTodos();
      if (data && Array.isArray(data.ingredients)) {
        data.ingredients.forEach(function (row) {
          if (!row || typeof row.name !== "string") return;
          var fromCatalog = row.isTool
            ? Profile.findCatalogItem("tools", row.name)
            : Profile.findCatalogItem("ingredients", row.name);
          if (!fromCatalog) return;
          out.ingredients.push({
            name: fromCatalog.name,
            icon: fromCatalog.icon,
            checked: !!row.checked,
            isTool: !!row.isTool,
          });
        });
      }
      if (data && data.cook && typeof data.cook.recipeName === "string") {
        var recipe = Recipes.findRecipeByName(data.cook.recipeName);
        if (recipe) {
          out.cook = {
            recipeName: recipe.name,
            recipeEmoji: recipe.emoji || "🍳",
            checked: !!data.cook.checked,
            bonusClaimed: !!data.cook.bonusClaimed,
          };
        }
      }
      return out;
    } catch (e) {
      return emptyTodos();
    }
  }

  function saveTodos(userId, todos) {
    try {
      localStorage.setItem(D.STORAGE_KEYS.todo(userId), JSON.stringify(todos));
    } catch (e) {
      /* ignore */
    }
  }

  function syncTodosFromRecommendation(rec) {
    var userId = Profile.getUser();
    if (!userId || !rec) return;

    var existing = loadTodos(userId);
    var checkedByKey = {};
    existing.ingredients.forEach(function (row) {
      checkedByKey[row.name + (row.isTool ? ":tool" : ":ing")] = !!row.checked;
    });

    var ownedIng = {};
    var ownedTool = {};
    var profile = Profile.getUserProfile();
    if (profile) {
      profile.ingredients.forEach(function (i) {
        ownedIng[i.name] = true;
      });
      profile.tools.forEach(function (i) {
        ownedTool[i.name] = true;
      });
    }

    var todos = emptyTodos();
    rec.missing.forEach(function (name) {
      var item = Profile.findCatalogItem("ingredients", name);
      if (!item) return;
      var key = item.name + ":ing";
      todos.ingredients.push({
        name: item.name,
        icon: item.icon,
        checked: !!checkedByKey[key] || !!ownedIng[item.name],
        isTool: false,
      });
    });
    rec.missingTools.forEach(function (name) {
      var item = Profile.findCatalogItem("tools", name);
      if (!item) return;
      var toolKey = item.name + ":tool";
      todos.ingredients.push({
        name: item.name,
        icon: item.icon,
        checked: !!checkedByKey[toolKey] || !!ownedTool[item.name],
        isTool: true,
      });
    });

    var sameCook =
      existing.cook && existing.cook.recipeName === rec.recipe.name;
    todos.cook = {
      recipeName: rec.recipe.name,
      recipeEmoji: rec.recipe.emoji || "🍳",
      checked: sameCook ? !!existing.cook.checked : false,
      bonusClaimed: sameCook ? !!existing.cook.bonusClaimed : false,
    };
    saveTodos(userId, todos);
  }

  function ensureMainTodos(isLoggedIn) {
    if (!isLoggedIn) return;
    var userId = Profile.getUser();
    var todos = loadTodos(userId);
    if (
      (todos.ingredients.length > 0 || todos.cook) &&
      (!todos.cook || Recipes.findRecipeByName(todos.cook.recipeName))
    ) {
      return;
    }
    var rec = Recipes.getNextRecipeRecommendation();
    if (rec) syncTodosFromRecommendation(rec);
  }

  function toggleTodoIngredient(name, checked) {
    var userId = Profile.getUser();
    if (!userId) return null;
    var todos = loadTodos(userId);
    var row = todos.ingredients.find(function (i) {
      return i.name === name;
    });
    if (!row) return null;
    row.checked = checked;
    var added = false;
    if (checked) {
      if (row.isTool) {
        var tool = Profile.findCatalogItem("tools", name);
        if (tool) added = Profile.addInventoryItem("tools", tool);
      } else {
        var ing = Profile.findCatalogItem("ingredients", name);
        if (ing) added = Profile.addInventoryItem("ingredients", ing);
      }
    }
    saveTodos(userId, todos);
    if (onInventoryChanged) onInventoryChanged();
    return { name: name, checked: checked, added: added, isTool: !!row.isTool };
  }

  function completeQuestRecipe(recipeName) {
    var userId = Profile.getUser();
    if (!userId || !recipeName) return 0;
    var todos = loadTodos(userId);
    if (!todos.cook || todos.cook.recipeName !== recipeName) return 0;
    todos.cook.checked = true;
    if (todos.cook.bonusClaimed) {
      saveTodos(userId, todos);
      return 0;
    }
    todos.cook.bonusClaimed = true;
    saveTodos(userId, todos);
    Profile.addBonusXp(D.TODO_BONUS_XP);
    return D.TODO_BONUS_XP;
  }

  function onQuestComplete(recipeName) {
    var bonus = completeQuestRecipe(recipeName);
    var next = Recipes.getNextRecipeRecommendation(recipeName);
    if (next) syncTodosFromRecommendation(next);
    return { bonusXp: bonus, next: next };
  }

  global.CookQuestTodo = {
    setOnInventoryChanged: setOnInventoryChanged,
    loadTodos: loadTodos,
    ensureMainTodos: ensureMainTodos,
    toggleTodoIngredient: toggleTodoIngredient,
    onQuestComplete: onQuestComplete,
    syncTodosFromRecommendation: syncTodosFromRecommendation,
    getNextRecipeRecommendation: function (exclude) {
      return Recipes.getNextRecipeRecommendation(exclude);
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
