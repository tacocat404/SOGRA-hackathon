/**
 * 레시피 분석 · 다음 요리 추천
 */
(function (global) {
  "use strict";

  var D = global.CookQuestData;
  var Rank = global.CookQuestRank;
  var Profile = global.CookQuestProfile;
  if (!D || !Rank || !Profile) {
    console.error("[CookQuest] constants, rank, profile를 recipes.js보다 먼저 로드하세요.");
    return;
  }

  function findRecipeByName(name) {
    for (var i = 0; i < D.RECIPE_CATALOG.length; i++) {
      if (D.RECIPE_CATALOG[i].name === name) return D.RECIPE_CATALOG[i];
    }
    return null;
  }

  function getOwnedIngredientNames() {
    var profile = Profile.getUserProfile();
    if (!profile || !profile.ingredients) return [];
    return profile.ingredients.map(function (item) {
      return item.name;
    });
  }

  function getOwnedToolNames() {
    var profile = Profile.getUserProfile();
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

    return D.RECIPE_CATALOG.map(function (recipe) {
      var missing = recipe.ingredients.filter(function (ing) {
        return !owned[ing];
      });
      var toolList = recipe.tools || [];
      var missingTools = toolList.filter(function (tool) {
        return !ownedTools[tool];
      });
      var tierUnlocked = Rank.isRecipeTierUnlocked(xp, recipe.tierClass);
      return {
        recipe: recipe,
        tierUnlocked: tierUnlocked,
        tierRequired: Rank.getRankByTierClass(recipe.tierClass),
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

  function getRecipeAnalysisContext() {
    var profile = Profile.getUserProfile();
    var userXp = profile ? profile.xp : 0;
    var owned = getOwnedIngredientNames();
    var ownedTools = getOwnedToolNames();
    return {
      profile: profile,
      userXp: userXp,
      owned: owned,
      ownedTools: ownedTools,
      results: analyzeRecipes(owned, ownedTools, userXp),
    };
  }

  function isAlmostRecipe(item) {
    if (!item.tierUnlocked || item.canCook) return false;
    var recipe = item.recipe;
    var ownedCount = recipe.ingredients.filter(function (ing) {
      return item.missing.indexOf(ing) === -1;
    }).length;
    var toolList = recipe.tools || [];
    var ownedToolCount = toolList.filter(function (tool) {
      return item.missingTools.indexOf(tool) === -1;
    }).length;
    var totalNeed = recipe.ingredients.length + toolList.length;
    var totalHave = ownedCount + ownedToolCount;
    return totalNeed > 0 && totalHave > 0 && totalHave < totalNeed;
  }

  function getNextRecipeRecommendation(excludeRecipeName) {
    var ctx = getRecipeAnalysisContext();
    var candidates = ctx.results.filter(function (item) {
      if (excludeRecipeName && item.recipe.name === excludeRecipeName) return false;
      return isAlmostRecipe(item);
    });

    candidates.sort(function (a, b) {
      var missA = a.missing.length + a.missingTools.length;
      var missB = b.missing.length + b.missingTools.length;
      if (missA !== missB) return missA - missB;
      return a.tierRequired.tier - b.tierRequired.tier;
    });

    if (candidates.length === 0) return null;

    var pick = candidates[0];
    var needList = pick.missing.concat(pick.missingTools);
    return {
      recipe: pick.recipe,
      tierRequired: pick.tierRequired,
      missing: pick.missing,
      missingTools: pick.missingTools,
      needList: needList,
      message:
        needList.join(", ") + "만 있으면 " + pick.recipe.name + "를 만들 수 있어요",
    };
  }

  global.CookQuestRecipes = {
    findRecipeByName: findRecipeByName,
    analyzeRecipes: analyzeRecipes,
    getRecipeAnalysisContext: getRecipeAnalysisContext,
    getNextRecipeRecommendation: getNextRecipeRecommendation,
    getOwnedIngredientNames: getOwnedIngredientNames,
    getOwnedToolNames: getOwnedToolNames,
  };
})(typeof window !== "undefined" ? window : globalThis);
