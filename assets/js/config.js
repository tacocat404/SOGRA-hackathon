/** @file 앱 전역 설정 — 경로·인증·데모 데이터 한곳에서 관리 */

export const APP_NAME = "CookQuest";

export const STORAGE_KEYS = {
  loggedIn: "cookquest_logged_in",
  user: "cookquest_user",
};

/** 해커톤 데모 계정 (백엔드 연동 시 제거) */
export const DEMO_ACCOUNT = {
  id: "spacecat",
  password: "12345678",
};

/** 페이지별 상대 경로 — 폴더 구조가 바뀌면 여기만 수정 */
export const ROUTES = {
  main: {
    main: "mainpage.html",
    login: "../mainpage/mainpage.html",
    profile: "../mainpage/mainpage.html",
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

export function resolveRoute(currentPage, target) {
  return ROUTES[currentPage]?.[target] ?? ROUTES.main[target];
}

/** XP 구간별 요리 랭크 */
export const COOKING_RANKS = [
  { minXp: 0, title: "주방 새싹", icon: "🌱", tier: 1 },
  { minXp: 300, title: "라면 견습", icon: "🍜", tier: 2 },
  { minXp: 800, title: "자취 요리사", icon: "🍳", tier: 3 },
  { minXp: 1500, title: "미션 헌터", icon: "⚔️", tier: 4 },
  { minXp: 3000, title: "키친 마스터", icon: "👑", tier: 5 },
];

/** 유저별 프로필 데모 데이터 — API 연동 시 fetch로 교체 */
export const USER_PROFILES = {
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
      { name: "밥", icon: "🍚" },
    ],
    tools: [
      { name: "프라이팬", icon: "🍳" },
      { name: "냄비", icon: "🫕" },
      { name: "전자레인지", icon: "📻" },
      { name: "도마", icon: "🔪" },
      { name: "계량컵", icon: "🥛" },
      { name: "젓가락", icon: "🥢" },
      { name: "숟가락", icon: "🥄" },
    ],
  },
};

/** 설거지 완료 기록 — API 연동 시 fetch 결과로 교체 */
export const DISH_STREAK_DEMO = {
  "2026-05-01": true,
  "2026-05-02": true,
  "2026-05-03": false,
  "2026-05-04": true,
  "2026-05-05": true,
  "2026-05-06": false,
  "2026-05-07": true,
  "2026-05-08": true,
  "2026-05-09": true,
  "2026-05-10": false,
  "2026-05-11": true,
  "2026-05-12": true,
  "2026-05-13": true,
  "2026-05-14": false,
  "2026-05-15": true,
  "2026-05-16": true,
  "2026-05-17": true,
  "2026-05-18": false,
  "2026-05-19": true,
  "2026-05-20": true,
  "2026-05-21": true,
  "2026-05-22": false,
  "2026-05-23": true,
  "2026-05-24": true,
};
