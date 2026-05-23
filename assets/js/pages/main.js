/** @file 메인 페이지 진입점 */

import { initNav } from "../nav.js";
import { renderStreakCalendar } from "../streak.js";

const PAGE = "main";

initNav(PAGE);
renderStreakCalendar();
