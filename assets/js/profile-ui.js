/** @file 내 정보 화면 렌더링 */

import { getUser } from "./auth.js";
import { getNextRank, getRankByXp, getUserProfile, getXpProgress } from "./user.js";

export function renderProfile() {
  const profile = getUserProfile();
  const userId = getUser();
  if (!profile) return;

  const rank = getRankByXp(profile.xp);
  const progress = getXpProgress(profile.xp);
  const next = getNextRank(profile.xp);

  setText("profileName", `${profile.displayName || userId}님`);
  setText("profileId", `@${userId}`);
  setText("rankTitle", `${rank.icon} ${rank.title}`);
  const tierEl = document.getElementById("rankTier");
  if (tierEl) {
    tierEl.textContent = `${rank.title} 티어`;
    tierEl.className = `rank-card__tier rank-card__tier--${rank.tierClass || "stone"}`;
  }
  setText("xpValue", `${profile.xp.toLocaleString()} XP`);
  setText("xpDetail", next
    ? `다음 랭크까지 ${progress.needXp.toLocaleString()} XP`
    : "최고 랭크 달성!");

  const bar = document.getElementById("xpBar");
  if (bar) bar.style.width = `${progress.percent}%`;

  renderBadges("recipeList", profile.recipes, (item) => {
    const el = document.createElement("span");
    el.className = `badge badge--recipe badge--${item.tag === "입문" ? "easy" : item.tag === "초급" ? "mid" : "hard"}`;
    el.innerHTML = `${item.emoji} ${item.name} <small>${item.tag}</small>`;
    return el;
  });

  renderBadges("ingredientList", profile.ingredients, (item) => {
    const el = document.createElement("article");
    el.className = "ability";
    el.innerHTML = `
      <span class="ability__icon">${item.icon}</span>
      <span class="ability__name">${item.name}</span>
    `;
    return el;
  });

  renderBadges("toolList", profile.tools, (item) => {
    const el = document.createElement("article");
    el.className = "ability ability--tool";
    el.innerHTML = `
      <span class="ability__icon">${item.icon}</span>
      <span class="ability__name">${item.name}</span>
    `;
    return el;
  });
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function renderBadges(containerId, items, factory) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.replaceChildren(...items.map(factory));
}
