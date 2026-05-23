/**
 * CookQuest 클라이언트 보안 유틸
 * - 서명된 세션 (localStorage 단순 플래그 우회 방지)
 * - 비밀번호 SHA-256 검증 (평문 저장·비교 제거)
 * - 로그인 시도 제한 (브루트포스 완화)
 * - 인벤토리 화이트리스트·DOM 안전 렌더링 (XSS 방지)
 *
 * 주의: 정적 프론트만으로는 숙련된 공격자의 완전 차단은 불가합니다.
 * 프로덕션에서는 반드시 서버 인증·API 인가를 사용하세요.
 */
(function (global) {
  "use strict";

  var KEYS = global.CookQuestData && global.CookQuestData.STORAGE_KEYS;
  var SESSION_KEY = (KEYS && KEYS.session) || "cookquest_session";
  var LEGACY_LOGGED_IN = (KEYS && KEYS.legacyLoggedIn) || "cookquest_logged_in";
  var LEGACY_USER = (KEYS && KEYS.legacyUser) || "cookquest_user";
  var LOGIN_ATTEMPTS_KEY = (KEYS && KEYS.loginAttempts) || "cookquest_login_attempts";
  var SESSION_HMAC_SECRET = "cq-demo-hmac-v1-7f3a9c2e";
  var PASSWORD_SALT = "cookquest-demo-salt-v1";
  var DEMO_USER_ID =
    (global.CookQuestData && global.CookQuestData.DEMO_USER_ID) || "spacecat";
  var DEMO_PASSWORD_HASH =
    "f3ff44b042d0c47238f2f811009a3765591b2176972e3e7991104c8ae4efbfba";
  var MAX_LOGIN_ATTEMPTS = 5;
  var LOCKOUT_MS = 15 * 60 * 1000;
  var SESSION_TTL_MS = 12 * 60 * 60 * 1000;
  var USER_ID_RE = /^[a-zA-Z0-9_]{1,32}$/;
  var ALLOWED_TIER_CLASSES = {
    stone: true,
    bronze: true,
    silver: true,
    gold: true,
    platinum: true,
    diamond: true,
    ruby: true,
    master: true,
  };

  var sessionUserId = null;
  var sessionReady = false;

  function safeJsonParse(raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function enc(s) {
    return new TextEncoder().encode(s);
  }

  function bufToHex(buf) {
    return Array.from(new Uint8Array(buf))
      .map(function (b) {
        return b.toString(16).padStart(2, "0");
      })
      .join("");
  }

  function sha256Hex(text) {
    return crypto.subtle.digest("SHA-256", enc(text)).then(bufToHex);
  }

  function importHmacKey() {
    return crypto.subtle.importKey(
      "raw",
      enc(SESSION_HMAC_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );
  }

  function hmacSignHex(message) {
    return importHmacKey().then(function (key) {
      return crypto.subtle.sign("HMAC", key, enc(message)).then(bufToHex);
    });
  }

  function hmacVerifyHex(message, signatureHex) {
    if (!signatureHex || typeof signatureHex !== "string") return Promise.resolve(false);
    return importHmacKey().then(function (key) {
      var sigBytes = new Uint8Array(signatureHex.length / 2);
      for (var i = 0; i < sigBytes.length; i++) {
        sigBytes[i] = parseInt(signatureHex.substr(i * 2, 2), 16);
      }
      return crypto.subtle.verify("HMAC", key, sigBytes, enc(message));
    });
  }

  function timingSafeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    var len = Math.max(a.length, b.length);
    var diff = a.length ^ b.length;
    for (var i = 0; i < len; i++) {
      var ca = i < a.length ? a.charCodeAt(i) : 0;
      var cb = i < b.length ? b.charCodeAt(i) : 0;
      diff |= ca ^ cb;
    }
    return diff === 0;
  }

  function sanitizeUserId(id) {
    if (typeof id !== "string") return "";
    var trimmed = id.trim();
    return USER_ID_RE.test(trimmed) ? trimmed : "";
  }

  function sanitizeTierClass(tierClass) {
    if (typeof tierClass !== "string") return "stone";
    return ALLOWED_TIER_CLASSES[tierClass] ? tierClass : "stone";
  }

  function clearLegacyAuth() {
    try {
      localStorage.removeItem(LEGACY_LOGGED_IN);
      localStorage.removeItem(LEGACY_USER);
    } catch (e) {
      /* ignore */
    }
  }

  function readLoginAttempts() {
    try {
      var raw = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
      if (!raw) return { count: 0, lockedUntil: 0 };
      var data = safeJsonParse(raw);
      if (!data) return { count: 0, lockedUntil: 0 };
      return {
        count: typeof data.count === "number" ? data.count : 0,
        lockedUntil: typeof data.lockedUntil === "number" ? data.lockedUntil : 0,
      };
    } catch (e) {
      return { count: 0, lockedUntil: 0 };
    }
  }

  function writeLoginAttempts(data) {
    try {
      localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  function getLoginLockout() {
    var attempts = readLoginAttempts();
    var now = Date.now();
    if (attempts.lockedUntil > now) {
      return {
        locked: true,
        retryAfterSec: Math.ceil((attempts.lockedUntil - now) / 1000),
      };
    }
    if (attempts.lockedUntil > 0 && attempts.lockedUntil <= now) {
      writeLoginAttempts({ count: 0, lockedUntil: 0 });
    }
    return { locked: false, retryAfterSec: 0 };
  }

  function recordFailedLogin() {
    var attempts = readLoginAttempts();
    var count = attempts.count + 1;
    var lockedUntil = 0;
    if (count >= MAX_LOGIN_ATTEMPTS) {
      lockedUntil = Date.now() + LOCKOUT_MS;
      count = 0;
    }
    writeLoginAttempts({ count: count, lockedUntil: lockedUntil });
    return getLoginLockout();
  }

  function clearLoginAttempts() {
    writeLoginAttempts({ count: 0, lockedUntil: 0 });
  }

  function persistSession(userId) {
    var exp = Date.now() + SESSION_TTL_MS;
    var payload = userId + "|" + exp;
    return hmacSignHex(payload).then(function (sig) {
      var session = { v: 1, userId: userId, exp: exp, sig: sig };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      sessionUserId = userId;
      sessionReady = true;
    });
  }

  function parseAndVerifySession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) {
        sessionUserId = null;
        sessionReady = true;
        return Promise.resolve(null);
      }
      var data = safeJsonParse(raw);
      if (
        !data ||
        data.v !== 1 ||
        typeof data.userId !== "string" ||
        typeof data.exp !== "number" ||
        typeof data.sig !== "string"
      ) {
        logout();
        sessionReady = true;
        return Promise.resolve(null);
      }
      var userId = sanitizeUserId(data.userId);
      if (!userId || Date.now() > data.exp) {
        logout();
        sessionReady = true;
        return Promise.resolve(null);
      }
      var payload = userId + "|" + data.exp;
      return hmacVerifyHex(payload, data.sig).then(function (valid) {
        if (!valid) {
          logout();
          sessionReady = true;
          return null;
        }
        sessionUserId = userId;
        sessionReady = true;
        return userId;
      });
    } catch (e) {
      logout();
      sessionReady = true;
      return Promise.resolve(null);
    }
  }

  function initSession() {
    clearLegacyAuth();
    return parseAndVerifySession();
  }

  function isLoggedIn() {
    return sessionReady && !!sessionUserId;
  }

  function getUser() {
    return sessionUserId || "";
  }

  function login(userId) {
    var safeId = sanitizeUserId(userId);
    if (!safeId) return Promise.resolve(false);
    clearLoginAttempts();
    return persistSession(safeId);
  }

  function logout() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {
      /* ignore */
    }
    sessionUserId = null;
    sessionReady = true;
  }

  function validateCredentials(id, password) {
    var lockout = getLoginLockout();
    if (lockout.locked) {
      return Promise.resolve({ ok: false, lockout: lockout });
    }

    var safeId = sanitizeUserId(id);
    if (!safeId || safeId !== DEMO_USER_ID) {
      var failLock = recordFailedLogin();
      return Promise.resolve({ ok: false, lockout: failLock });
    }

    if (typeof password !== "string" || password.length > 128) {
      var failLock2 = recordFailedLogin();
      return Promise.resolve({ ok: false, lockout: failLock2 });
    }

    return sha256Hex(PASSWORD_SALT + "|" + password).then(function (hash) {
      if (timingSafeEqual(hash, DEMO_PASSWORD_HASH)) {
        clearLoginAttempts();
        return { ok: true, lockout: { locked: false, retryAfterSec: 0 } };
      }
      var failLock3 = recordFailedLogin();
      return { ok: false, lockout: failLock3 };
    });
  }

  function requireAuth(loginPath) {
    return initSession().then(function (userId) {
      if (!userId) {
        window.location.replace(loginPath);
        return false;
      }
      return true;
    });
  }

  function buildCatalogMap(catalog) {
    var map = Object.create(null);
    (catalog || []).forEach(function (item) {
      if (item && typeof item.name === "string") {
        map[item.name] = { name: item.name, icon: item.icon || "📦" };
      }
    });
    return map;
  }

  function sanitizeInventoryExtras(raw, ingredientCatalog, toolCatalog) {
    var ingMap = buildCatalogMap(ingredientCatalog);
    var toolMap = buildCatalogMap(toolCatalog);
    var out = {
      ingredients: [],
      tools: [],
      removedIngredients: [],
      removedTools: [],
    };

    function pickList(list, map) {
      var seen = Object.create(null);
      if (!Array.isArray(list)) return [];
      var result = [];
      list.forEach(function (item) {
        if (!item || typeof item.name !== "string") return;
        var canonical = map[item.name];
        if (!canonical || seen[canonical.name]) return;
        seen[canonical.name] = true;
        result.push({ name: canonical.name, icon: canonical.icon });
      });
      return result;
    }

    function pickRemovedNames(list, map) {
      var seen = Object.create(null);
      if (!Array.isArray(list)) return [];
      var result = [];
      list.forEach(function (entry) {
        var name = typeof entry === "string" ? entry : entry && entry.name;
        if (typeof name !== "string") return;
        var canonical = map[name];
        if (!canonical || seen[canonical.name]) return;
        seen[canonical.name] = true;
        result.push(canonical.name);
      });
      return result;
    }

    if (raw && typeof raw === "object") {
      out.ingredients = pickList(raw.ingredients, ingMap);
      out.tools = pickList(raw.tools, toolMap);
      out.removedIngredients = pickRemovedNames(raw.removedIngredients, ingMap);
      out.removedTools = pickRemovedNames(raw.removedTools, toolMap);
    }
    return out;
  }

  function appendText(parent, text) {
    parent.appendChild(document.createTextNode(text == null ? "" : String(text)));
  }

  function createAbilityElement(item, toolClass) {
    var article = document.createElement("article");
    article.className = "ability" + (toolClass ? " ability--tool" : "");
    var iconSpan = document.createElement("span");
    iconSpan.className = "ability__icon";
    iconSpan.textContent = item.icon || "📦";
    var nameSpan = document.createElement("span");
    nameSpan.className = "ability__name";
    nameSpan.textContent = item.name || "";
    article.appendChild(iconSpan);
    article.appendChild(nameSpan);
    return article;
  }

  function createRecipeBadge(recipe, tierTitle) {
    var el = document.createElement("span");
    el.className =
      "badge badge--recipe rank-card__tier--" + sanitizeTierClass(recipe.tierClass);
    appendText(el, (recipe.emoji || "") + " ");
    appendText(el, recipe.name || "");
    var small = document.createElement("small");
    small.textContent = tierTitle || "";
    el.appendChild(small);
    return el;
  }

  function createInventoryPickButton(item, onClick, options) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "inventory-pick" + (options && options.variant === "remove" ? " inventory-pick--remove" : "");
    var iconSpan = document.createElement("span");
    iconSpan.className = "inventory-pick__icon";
    iconSpan.textContent = item.icon || "📦";
    var nameSpan = document.createElement("span");
    nameSpan.className = "inventory-pick__name";
    nameSpan.textContent = item.name || "";
    btn.appendChild(iconSpan);
    btn.appendChild(nameSpan);
    btn.addEventListener("click", onClick);
    return btn;
  }

  function createRecipePickHead(recipe, tierRequired) {
    var head = document.createElement("div");
    head.className = "recipe-pick__head";
    var title = document.createElement("span");
    title.className = "recipe-pick__title";
    title.textContent = (recipe.emoji || "") + " " + (recipe.name || "");
    var tag = document.createElement("span");
    tag.className =
      "tag tag--tier rank-card__tier--" + sanitizeTierClass(recipe.tierClass);
    tag.textContent = (tierRequired.icon || "") + " " + (tierRequired.title || "");
    head.appendChild(title);
    head.appendChild(tag);
    return head;
  }

  function createMainRecipeArticle(recipe, tierRank, reqParts, statusNode) {
    var article = document.createElement("article");
    article.className = "recipe";
    var tag = document.createElement("span");
    tag.className = "tag tag--tier rank-card__tier--" + sanitizeTierClass(recipe.tierClass);
    tag.textContent = (tierRank.icon || "") + " " + (tierRank.title || "");
    var h4 = document.createElement("h4");
    h4.textContent = (recipe.emoji || "") + " " + (recipe.name || "");
    var desc = document.createElement("p");
    desc.className = "muted";
    desc.textContent = recipe.desc || "";
    var req = document.createElement("p");
    req.className = "recipe-req";
    req.textContent = reqParts.join(" · ");
    article.appendChild(tag);
    article.appendChild(h4);
    article.appendChild(desc);
    article.appendChild(req);
    if (statusNode) article.appendChild(statusNode);
    return article;
  }

  var api = {
    SESSION_KEY: SESSION_KEY,
    DEMO_USER_ID: DEMO_USER_ID,
    initSession: initSession,
    isLoggedIn: isLoggedIn,
    getUser: getUser,
    login: login,
    logout: logout,
    validateCredentials: validateCredentials,
    getLoginLockout: getLoginLockout,
    requireAuth: requireAuth,
    sanitizeUserId: sanitizeUserId,
    sanitizeTierClass: sanitizeTierClass,
    sanitizeInventoryExtras: sanitizeInventoryExtras,
    createAbilityElement: createAbilityElement,
    createRecipeBadge: createRecipeBadge,
    createInventoryPickButton: createInventoryPickButton,
    createRecipePickHead: createRecipePickHead,
    createMainRecipeArticle: createMainRecipeArticle,
    appendText: appendText,
  };

  global.CookQuestSecurity = api;
})(typeof window !== "undefined" ? window : globalThis);
