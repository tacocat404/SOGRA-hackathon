/**
 * 프로필 · 인벤토리 · XP (localStorage)
 */
(function (global) {
  "use strict";

  var D = global.CookQuestData;
  var SEC = global.CookQuestSecurity;
  if (!D || !SEC) {
    console.error("[CookQuest] constants.js, security.js를 profile.js보다 먼저 로드하세요.");
    return;
  }

  function getUser() {
    return SEC.getUser();
  }

  function emptyInventoryExtras() {
    return {
      ingredients: [],
      tools: [],
      removedIngredients: [],
      removedTools: [],
    };
  }

  function loadInventoryExtras(userId) {
    try {
      var raw = localStorage.getItem(D.STORAGE_KEYS.inventory(userId));
      if (!raw) return emptyInventoryExtras();
      return SEC.sanitizeInventoryExtras(
        JSON.parse(raw),
        D.INGREDIENT_CATALOG,
        D.TOOL_CATALOG
      );
    } catch (e) {
      return emptyInventoryExtras();
    }
  }

  function saveInventoryExtras(userId, extras) {
    try {
      localStorage.setItem(D.STORAGE_KEYS.inventory(userId), JSON.stringify(extras));
    } catch (e) {
      /* ignore */
    }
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

  function filterRemovedItems(items, removedNames) {
    var removed = {};
    (removedNames || []).forEach(function (name) {
      removed[name] = true;
    });
    return (items || []).filter(function (item) {
      return item && item.name && !removed[item.name];
    });
  }

  function getUserXp() {
    var userId = SEC.sanitizeUserId(getUser());
    if (!userId) return 0;
    var base = D.USER_PROFILES[userId];
    if (!base) return 0;
    try {
      var stored = localStorage.getItem(D.STORAGE_KEYS.xp(userId));
      if (stored !== null) {
        var n = parseInt(stored, 10);
        if (!isNaN(n) && n >= 0) return n;
      }
    } catch (e) {
      /* ignore */
    }
    return base.xp;
  }

  function addBonusXp(amount) {
    var userId = getUser();
    if (!userId || amount <= 0) return getUserXp();
    var next = getUserXp() + amount;
    try {
      localStorage.setItem(D.STORAGE_KEYS.xp(userId), String(next));
    } catch (e) {
      /* ignore */
    }
    return next;
  }

  function getUserProfile() {
    var userId = SEC.sanitizeUserId(getUser());
    if (!userId) return null;
    var base = D.USER_PROFILES[userId];
    if (!base) return null;

    var extras = loadInventoryExtras(userId);
    return {
      displayName: base.displayName,
      xp: getUserXp(),
      ingredients: filterRemovedItems(
        mergeInventoryItems(base.ingredients, extras.ingredients),
        extras.removedIngredients
      ),
      tools: filterRemovedItems(
        mergeInventoryItems(base.tools, extras.tools),
        extras.removedTools
      ),
    };
  }

  function addInventoryItem(type, item) {
    var userId = SEC.sanitizeUserId(getUser());
    if (!userId || !item || !item.name) return false;
    var base = D.USER_PROFILES[userId];
    if (!base) return false;

    var profile = getUserProfile();
    if (!profile) return false;
    var list = type === "ingredients" ? profile.ingredients : profile.tools;
    if (list.some(function (i) {
      return i.name === item.name;
    })) {
      return false;
    }

    var baseList = type === "ingredients" ? base.ingredients : base.tools;
    var inBase =
      baseList &&
      baseList.some(function (i) {
        return i.name === item.name;
      });

    var extras = loadInventoryExtras(userId);
    var removedKey = type === "ingredients" ? "removedIngredients" : "removedTools";
    extras[removedKey] = extras[removedKey].filter(function (name) {
      return name !== item.name;
    });
    if (!inBase) {
      extras[type].push({ name: item.name, icon: item.icon });
    }
    saveInventoryExtras(userId, extras);
    return true;
  }

  function removeInventoryItem(type, itemName) {
    var userId = SEC.sanitizeUserId(getUser());
    if (!userId || !itemName) return false;

    var profile = getUserProfile();
    if (!profile) return false;
    var list = type === "ingredients" ? profile.ingredients : profile.tools;
    if (!list.find(function (i) {
      return i.name === itemName;
    })) {
      return false;
    }

    var extras = loadInventoryExtras(userId);
    var removedKey = type === "ingredients" ? "removedIngredients" : "removedTools";
    var inExtras = extras[type].some(function (i) {
      return i.name === itemName;
    });

    if (inExtras) {
      extras[type] = extras[type].filter(function (i) {
        return i.name !== itemName;
      });
    } else if (extras[removedKey].indexOf(itemName) === -1) {
      extras[removedKey].push(itemName);
    }

    saveInventoryExtras(userId, extras);
    return true;
  }

  global.CookQuestProfile = {
    getUser: getUser,
    getUserProfile: getUserProfile,
    getUserXp: getUserXp,
    addBonusXp: addBonusXp,
    addInventoryItem: addInventoryItem,
    removeInventoryItem: removeInventoryItem,
    getCatalog: function (type) {
      return type === "ingredients" ? D.INGREDIENT_CATALOG : D.TOOL_CATALOG;
    },
    findCatalogItem: function (type, name) {
      var catalog = type === "ingredients" ? D.INGREDIENT_CATALOG : D.TOOL_CATALOG;
      for (var i = 0; i < catalog.length; i++) {
        if (catalog[i].name === name) return catalog[i];
      }
      return null;
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
