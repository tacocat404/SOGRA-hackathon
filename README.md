# 🍳 CookQuest

> **요리를 게임 퀘스트로** — 자취생의 "오늘 뭐 해먹지?" 막막함을 XP·티어·스트릭으로 바꾼 게이미피케이션 요리 웹앱

**SOGRA 해커톤** 출품작 · 순수 프론트엔드(HTML / CSS / Vanilla JS) 정적 웹 데모

---

## 📖 프로젝트 소개

CookQuest는 배달 의존과 "요리하기 귀찮음"이라는 자취 생활의 심리적 장벽을,
**게임 퀘스트 프레임**으로 재정의한 프로젝트입니다.

- 요리 한 번 = **퀘스트 클리어** → XP 획득
- 누적 XP로 **8단계 티어**(돌멩이 → 마스터) 승급
- 설거지 습관은 **스트릭 달력**으로 시각화
- 보유 재료·도구를 기반으로 **"거의 만들 수 있는" 다음 요리**를 자동 추천

단순 레시피 앱이 아니라 **행동 유도형 게임 루프**(요리 → 다음 추천 → 장보기 TODO → 다시 요리)를 지향합니다.

---

## ✨ 핵심 기능

| 구분 | 기능 | 설명 |
|------|------|------|
| 🎮 게이미피케이션 | XP · 8단계 티어 · 스트릭 | 요리·설거지 행동에 XP 부여, 티어 승급과 설거지 달력으로 동기 부여 |
| 🧠 추천 | "거의 만들 수 있는" 다음 요리 | 티어 충족 + 재료·도구 일부 보유 레시피를 골라 부족 항목만 안내 |
| 🔗 연동 루프 | 메인 TODO ↔ 프로필 인벤토리 ↔ 퀘스트 결과 | "재료 구해오기" 체크 → 프로필 자동 반영, 추천 요리 완료 시 보너스 XP |
| 🍳 인터랙티브 조리 | 레시피별 조리 파이프라인 | 단계별 체크리스트·타이머·XP HUD·뒷정리 패널티 등 체감형 미션 플레이 |
| 🔐 보안 | 로그인·세션·XSS 방어 | 서버 없이 브라우저에서 가능한 방어를 `security.js`에 집중 구현 |

---

## 🗂️ 프로젝트 구조

```
SOGRA-hackathon/
├── mainpage/mainpage.html       # 메인 (레시피·TODO·스트릭)
├── login/login.html             # 로그인
├── profile/profile.html         # 프로필·인벤토리
├── recipes/                     # 레시피 퀘스트 페이지 (메인과 분리 관리)
│   ├── 계란찜/                   # 계란찜 퀘스트 (구현 완료)
│   └── 토마토 파스타/            # 파스타 퀘스트 (구현·연동 완료)
├── assets/
│   ├── css/                     # tokens · base · components · main · profile · login · animations
│   └── js/
│       ├── data/constants.js    # 정적 데이터·ROUTES·STORAGE_KEYS (단일 출처)
│       ├── security.js          # 인증·세션·XSS-safe DOM
│       ├── core/                # rank · profile · recipes · todo · todo-ui (도메인 계층)
│       ├── cookquest.js         # 페이지 부트·UI (main/login/profile)
│       ├── quest-xp.js          # 퀘스트 XP 공통
│       ├── quest-bridge.js      # 레시피 페이지 세션 초기화
│       └── auth-guard.js        # 레시피 페이지 인가
└── docs/                        # 기획안·발표자료·심사 대응 문서
```

### 아키텍처 (단일 책임 분리)

`data(정적 데이터) → security(인증·방어) → core/*(도메인 로직) → cookquest(UI 부트)` 계층으로
데이터·보안·도메인·UI 경계를 명확히 분리했습니다. 메인·프로필·결과 화면이
`CookQuestProfile` / `CookQuestRecipes` 등 공통 API로 같은 도메인 규칙을 공유합니다.

**스크립트 로드 순서**
```
constants.js → security.js → rank.js → profile.js → recipes.js
→ todo.js → todo-ui.js → cookquest.js
```

---

## 🔐 보안 (해커톤 심사 40점 대응)

> 별도 백엔드·DB가 없는 정적 데모라는 전제 위에서, **브라우저에서 가능한 방어**에 집중했습니다.

| 위협 | 대응 | 위치 |
|------|------|------|
| Brute Force | 로그인 5회 실패 → 15분 잠금 | `security.js` `recordFailedLogin` |
| XSS | CSP + `createElement`/`textContent` 렌더 (innerHTML 미사용) | 전 HTML meta CSP · `security.js` |
| 비밀번호 평문 저장 | SHA-256(salt \| pw) + timing-safe 비교 | `security.js` `validateCredentials` |
| 세션 변조 | HMAC-SHA256 서명 세션 + 12h 만료 검증 | `persistSession` / `parseAndVerifySession` |
| 인가 우회 | `requireAuth` + 경로 화이트리스트 | `auth-guard.js` · `RECIPE_PAGE_PATHS` |
| SQL Injection | DB 미사용 → 입력은 카탈로그 화이트리스트만 반영 | `sanitizeInventoryExtras` |

**정직한 한계 & 로드맵**: 클라이언트 데모 범위이므로 secret이 JS에 노출됩니다.
프로덕션 확장 시 서버 세션(HttpOnly Cookie)·환경 변수·bcrypt/Argon2·서버 Rate Limit으로 이전하도록 설계했습니다.

---

## 🚀 실행 방법

별도 빌드·의존성 없이 정적 파일로 동작합니다.

```bash
# 저장소 클론 후
git clone https://github.com/tacocat404/SOGRA-hackathon.git
cd SOGRA-hackathon

# 로컬 서버로 실행 (예: Python)
python -m http.server 8000
# 브라우저에서 http://localhost:8000/mainpage/mainpage.html 접속
```

> 상대 경로·모듈 로드 때문에 `file://` 직접 열기보다 로컬 서버 실행을 권장합니다.

**데모 계정** — ID: `spacecat` / PW: `12345678` (비밀번호는 `security.js`에서 SHA-256 해시로 검증)

---

## 🛠️ 기술 스택

- **Frontend**: HTML5, CSS3 (디자인 토큰 기반), Vanilla JavaScript (ES5 IIFE 모듈 패턴)
- **저장소**: `localStorage` (세션·XP·인벤토리·TODO)
- **보안**: Web Crypto API (SHA-256, HMAC-SHA256), Content Security Policy
- **백엔드/DB**: 없음 (정적 웹 데모)

---

## 📚 문서

- [`docs/CookQuest_기획안(최종).pdf`](docs/) — 기획안
- [`docs/심사기준_기술적격성_정리.md`](docs/Sogra해커톤%20후기-아르고스%20세미나%20발표/심사기준_기술적격성_정리.md) — 심사 기준별 기술 대응 정리
- `docs/Sogra해커톤 후기-아르고스 세미나 발표/` — 세미나 발표 자료·스크립트

---

## 📝 라이선스

SOGRA 해커톤 출품용 프로젝트입니다.
