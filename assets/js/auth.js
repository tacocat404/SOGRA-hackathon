/** @file 로그인 상태 (localStorage) */

import { DEMO_ACCOUNT, STORAGE_KEYS } from "./config.js";

export function isLoggedIn() {
  return localStorage.getItem(STORAGE_KEYS.loggedIn) === "true";
}

export function getUser() {
  return localStorage.getItem(STORAGE_KEYS.user) || "";
}

export function login(userId) {
  localStorage.setItem(STORAGE_KEYS.loggedIn, "true");
  localStorage.setItem(STORAGE_KEYS.user, userId);
}

export function logout() {
  localStorage.removeItem(STORAGE_KEYS.loggedIn);
  localStorage.removeItem(STORAGE_KEYS.user);
}

export function validateCredentials(id, password) {
  return id === DEMO_ACCOUNT.id && password === DEMO_ACCOUNT.password;
}
