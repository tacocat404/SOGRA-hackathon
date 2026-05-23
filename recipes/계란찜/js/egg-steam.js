/**
 * 계란찜 퀘스트 — CookQuest (recipes/계란찜 전용, 메인 앱 미연동)
 */
(function () {
  "use strict";

  var PIPELINE = [
    {
      step: 1,
      title: "1단계: 재료 준비 체크리스트",
      desc: "조리대에 계란찜 필수 재료를 꺼내 주세요.",
      time: 0,
      act: "interactive-check",
    },
    {
      step: 2,
      title: "2단계: 계란물 섞기",
      desc: "계란·물·소금·참기름을 넣고 알갱이가 풀릴 때까지 저어 주세요.",
      time: 6,
      act: "egg-mix",
    },
    {
      step: 3,
      title: "3단계: 고명 & 랩 밀봉",
      desc: "대파·참깨를 올리고 랩으로 덮은 뒤 숨구멍을 뚫어 주세요.",
      time: 5,
      act: "wrap-seal",
    },
    {
      step: 4,
      title: "4단계: 전자레인지 가열",
      desc: "700W로 중심까지 부드럽게 익혀 주세요.",
      time: 8,
      act: "microwave-run",
    },
  ];

  var state = {
    pointer: 0,
    timeTick: 0,
    loopInterval: null,
    checkedItems: 0,
    cleanPenaltyTick: 8,
    penaltyLevel: 0,
    cleanInterval: null,
  };

  var dom = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheDom() {
    dom.s0 = $("s0");
    dom.sCook = $("s-cook");
    dom.sClean = $("s-clean");
    dom.sResult = $("s-result");
    dom.btnStart = $("btn-start");
    dom.btnNext = $("btn-next");
    dom.btnEat = $("btn-eat");
    dom.btnFinishClean = $("btn-finish-clean");
    dom.cTitle = $("cook-title");
    dom.cDesc = $("cook-desc");
    dom.cLog = $("cook-log");
    dom.tText = $("timer-text");
    dom.tBar = $("timer-bar");
    dom.clZone = $("checklist-zone");
    dom.stZone = $("stage-zone");
    dom.timerUi = $("timer-ui");
    dom.npcText = $("npc-text");
    dom.npcFace = $("npc-face");
    dom.bShaker = $("bowl-shaker");
    dom.bAnim = $("bowl-anim");
    dom.eLiquid = $("egg-liquid");
    dom.sTool = $("spoon-tool");
    dom.gLayer = $("garnish-layer");
    dom.wFilm = $("wrap-film");
    dom.mwTint = $("mw-tint");
    dom.sEngine = $("steam-engine");
    dom.toast = $("quest-toast");
    dom.toastMsg = $("toast-message");
    dom.toastOk = $("toast-ok");
  }

  function setLog(msg, isWarn) {
    if (!dom.cLog) return;
    dom.cLog.textContent = msg;
    dom.cLog.classList.toggle("is-warn", !!isWarn);
  }

  function setNpc(face, text, nameColor) {
    if (dom.npcFace) dom.npcFace.textContent = face;
    if (dom.npcText) dom.npcText.textContent = text;
    var nameEl = $("npc-name");
    if (nameEl && nameColor) nameEl.style.color = nameColor;
  }

  function showToast(message, onConfirm) {
    if (!dom.toast || !dom.toastMsg) {
      if (onConfirm) onConfirm();
      return;
    }
    dom.toastMsg.textContent = message;
    dom.toast.classList.add("is-open");
    dom.toast.setAttribute("aria-hidden", "false");

    function close() {
      dom.toast.classList.remove("is-open");
      dom.toast.setAttribute("aria-hidden", "true");
      dom.toastOk.removeEventListener("click", onOk);
      if (onConfirm) onConfirm();
    }

    function onOk() {
      close();
    }

    dom.toastOk.addEventListener("click", onOk);
  }

  function updateCheck(checkbox) {
    var label = checkbox.parentElement;
    if (checkbox.checked) {
      label.classList.add("checked");
      state.checkedItems++;
    } else {
      label.classList.remove("checked");
      state.checkedItems--;
    }

    if (state.checkedItems === 4) {
      setNpc("👨‍🍳", "전처리 완료! 2단계로 넘어갑니다.");
      setLog("전처리 검증 성공! 다음 단계를 진행하세요.");
      dom.btnNext.disabled = false;
      dom.btnNext.className = "btn btn-main";
      dom.btnNext.textContent = "다음 단계";
    } else {
      dom.btnNext.disabled = true;
      dom.btnNext.className = "btn btn-main";
      dom.btnNext.style.opacity = "0.5";
      dom.btnNext.textContent = "준비 체크 중…";
    }
  }

  function resetAnimLayer() {
    if (!dom.bAnim) return;
    dom.bAnim.className = "bowl-anim";
    dom.sTool.className = "spoon-tool";
  }

  function triggerVisualReactor(act) {
    if (act === "egg-mix") {
      resetAnimLayer();
      dom.eLiquid.style.opacity = "1";
      dom.eLiquid.style.background = "#fde68a";
      dom.gLayer.style.opacity = "0";
      dom.wFilm.style.opacity = "0";
      dom.wFilm.querySelectorAll(".wrap-hole").forEach(function (h) {
        h.classList.add("hidden");
      });
      dom.mwTint.classList.remove("is-active");
      dom.mwTint.style.opacity = "0";

      setTimeout(function () {
        dom.sTool.classList.add("stir-active");
        dom.bAnim.classList.add("egg-shake");
        setLog("계란물을 저어 주세요…");
      }, 600);
      return;
    }

    if (act === "wrap-seal") {
      dom.sTool.classList.remove("stir-active");
      dom.bAnim.classList.remove("egg-shake");

      setTimeout(function () {
        dom.gLayer.style.opacity = "1";
        setLog("대파·참깨 고명 올리는 중…");
      }, 800);
      setTimeout(function () {
        dom.wFilm.style.opacity = "1";
        setLog("크린랩으로 밀봉 중…");
      }, 2000);
      return;
    }

    if (act === "microwave-run") {
      dom.mwTint.style.opacity = "1";
      dom.mwTint.classList.add("is-active");
      dom.bAnim.classList.add("mw-active");
      setLog("전자레인지 가열 중…");

      setTimeout(function () {
        dom.bAnim.classList.add("mw-heat");
        dom.eLiquid.style.background = "#facc15";
      }, 2500);
    }
  }

  function executePipelineEngine() {
    var frame = PIPELINE[state.pointer];
    dom.cTitle.textContent = frame.title;
    dom.cDesc.textContent = frame.desc;

    if (frame.act === "interactive-check") {
      dom.clZone.classList.add("is-visible");
      dom.stZone.classList.add("hidden");
      dom.timerUi.classList.add("hidden");
      dom.tText.classList.add("hidden");
      dom.btnNext.disabled = true;
      dom.btnNext.style.opacity = "0.5";
      dom.btnNext.textContent = "준비 체크 중…";
      return;
    }

    dom.clZone.classList.remove("is-visible");
    dom.stZone.classList.remove("hidden");
    dom.timerUi.classList.remove("hidden");
    dom.tText.classList.remove("hidden");
    dom.btnNext.disabled = true;
    dom.btnNext.style.opacity = "0.5";
    dom.btnNext.textContent = "조리 중…";

    state.timeTick = frame.time;
    dom.tText.textContent = "남은 시간: " + state.timeTick + "초";
    dom.tBar.style.width = "100%";

    triggerVisualReactor(frame.act);

    clearInterval(state.loopInterval);
    state.loopInterval = setInterval(function () {
      state.timeTick--;
      dom.tText.textContent = "남은 시간: " + state.timeTick + "초";
      dom.tBar.style.width = (state.timeTick / frame.time) * 100 + "%";

      if (frame.act === "wrap-seal" && state.timeTick === 2) {
        dom.wFilm.querySelectorAll(".wrap-hole").forEach(function (h) {
          h.classList.remove("hidden");
        });
        setLog("랩에 숨구멍 3개 완료!");
      }

      if (state.timeTick <= 0) {
        clearInterval(state.loopInterval);
        dom.btnNext.disabled = false;
        dom.btnNext.style.opacity = "1";
        dom.btnNext.textContent = "다음 단계";
        setLog("단계 완료! 다음을 눌러 주세요.");
      }
    }, 1000);
  }

  function triggerEatingPhase() {
    dom.cTitle.textContent = "조리 성공!";
    dom.cDesc.textContent = "김이 나는 계란찜을 맛보세요.";
    dom.btnNext.classList.add("hidden");
    dom.btnEat.classList.remove("hidden");
    dom.mwTint.classList.remove("is-active");
    dom.mwTint.style.opacity = "0";
    dom.bAnim.classList.remove("mw-active", "mw-heat");
    dom.bAnim.classList.add("mw-heat");
    dom.sEngine.classList.add("is-active");
    setLog("완성! 김이 올라오고 있어요.");
    setNpc("😋", "뜨거우니 화상 조심하고 드세요!");
  }

  function triggerEatingAnimation() {
    dom.btnEat.disabled = true;
    dom.btnEat.textContent = "맛있게 먹는 중…";

    dom.bAnim.classList.remove("mw-active", "mw-heat");
    dom.bAnim.classList.add("eat-vanish");
    dom.sEngine.classList.remove("is-active");

    setTimeout(function () {
      showToast(
        "식사가 끝났어요.\n뒷정리 퀘스트가 시작됩니다.\n\n싱크대를 정리해 주세요!",
        function () {
          dom.sCook.classList.add("hidden");
          dom.sClean.classList.remove("hidden");
          startCleanPenaltyTimer();
        }
      );
    }, 2600);
  }

  function startCleanPenaltyTimer() {
    var pText = $("clean-timer-indicator");
    var nFace = $("clean-npc-face");
    var nText = $("clean-npc-text");
    var nPanel = $("clean-npc-panel");

    clearInterval(state.cleanInterval);
    state.cleanInterval = setInterval(function () {
      state.cleanPenaltyTick--;

      if (state.cleanPenaltyTick >= 0) {
        pText.textContent = "패널티까지: " + state.cleanPenaltyTick + "초";
        pText.className = "";
      }

      if (state.cleanPenaltyTick <= 0) {
        state.penaltyLevel++;
        if (state.penaltyLevel === 1) {
          nFace.textContent = "😰";
          nText.textContent = "단백질이 말라붙기 전에 빨리 설거지하세요!";
          nText.className = "npc-text text-warn";
          state.cleanPenaltyTick = 8;
        } else if (state.penaltyLevel >= 2) {
          nFace.textContent = "🤬";
          nText.textContent = "설거지를 미루면 안 됩니다! 지금 정리하세요!";
          nText.className = "npc-text text-warn";
          pText.innerHTML = '<span class="text-warn">주방장 경고 — 화면 흔들림 패널티</span>';
          nPanel.classList.add("mad-shake");
          dom.sClean.classList.add("mad-shake");
          clearInterval(state.cleanInterval);
        }
      }
    }, 1000);
  }

  function verifyCleanQuest() {
    var c1 = $("c-dish").checked;
    var c2 = $("c-power").checked;
    var c3 = $("c-waste").checked;

    if (c1 && c2 && c3) {
      dom.sClean.classList.remove("mad-shake");
      $("clean-npc-panel").classList.remove("mad-shake");
      $("clean-npc-face").textContent = "😇";
      var nText = $("clean-npc-text");
      nText.textContent = "완벽한 뒷정리! 설거지 스트릭 보너스에 가까워졌어요.";
      nText.className = "npc-text text-accent";
      $("clean-timer-indicator").innerHTML =
        '<span class="text-accent">싱크대 정화 완료</span>';
      dom.btnFinishClean.disabled = false;
      dom.btnFinishClean.className = "btn btn-main btn-block";
    }
  }

  function triggerXpAnimate() {
    var xpBar = $("xp-fill-node");
    var badge = $("lvl-badge");
    var string = $("xp-string");

    setTimeout(function () {
      xpBar.style.width = "85%";
      string.textContent = "1,280 / 1,400 XP (플레티넘까지 120)";
    }, 400);

    setTimeout(function () {
      badge.textContent = "🥇 골드 티어 유지 +50 XP";
      badge.classList.add("rank-up");
      badge.style.transform = "scale(1.08)";
      xpBar.style.transition = "none";
      xpBar.style.width = "0%";
      setTimeout(function () {
        xpBar.style.transition = "width 1.2s cubic-bezier(0.1, 0.8, 0.3, 1)";
        xpBar.style.width = "91%";
        string.textContent = "1,330 XP — 계란찜 퀘스트 완료!";
      }, 150);
    }, 1800);
  }

  function bindEvents() {
    dom.btnStart.addEventListener("click", function () {
      dom.s0.classList.add("hidden");
      dom.sCook.classList.remove("hidden");
      executePipelineEngine();
    });

    dom.btnNext.addEventListener("click", function () {
      clearInterval(state.loopInterval);
      state.pointer++;
      if (state.pointer < PIPELINE.length) {
        executePipelineEngine();
      } else {
        triggerEatingPhase();
      }
    });

    dom.btnEat.addEventListener("click", triggerEatingAnimation);

    dom.btnFinishClean.addEventListener("click", function () {
      clearInterval(state.cleanInterval);
      dom.sClean.classList.add("hidden");
      dom.sResult.classList.remove("hidden");
      triggerXpAnimate();
    });

    document.querySelectorAll("[data-check]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        updateCheck(cb);
      });
    });

    ["c-dish", "c-power", "c-waste"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("change", verifyCleanQuest);
    });

    var btnRestart = $("btn-restart");
    if (btnRestart) {
      btnRestart.addEventListener("click", function () {
        location.reload();
      });
    }
  }

  function init() {
    cacheDom();
    if (!dom.btnStart || !dom.bAnim) {
      console.error("[egg-steam] 필수 DOM을 찾을 수 없습니다. js/html 경로를 확인하세요.");
      return;
    }
    bindEvents();
    dom.btnNext.disabled = true;
    dom.btnNext.style.opacity = "0.5";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
