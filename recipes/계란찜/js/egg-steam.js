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
    successPhase: false,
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
    dom.bPlate = $("bowl-plate");
    dom.eLiquid = $("egg-liquid");
    dom.sTool = $("spoon-tool");
    dom.scoopSpoon = $("scoop-spoon");
    dom.gLayer = $("garnish-layer");
    dom.wFilm = $("wrap-film");
    dom.mwTint = $("mw-tint");
    dom.mwGlow = $("mw-glow");
    dom.mwAmbient = $("mw-ambient");
    dom.celebrationSide = $("celebration-side");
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

  function forceReflow(el) {
    if (el) void el.offsetWidth;
  }

  function replayClass(el, className) {
    if (!el) return;
    el.classList.remove(className);
    forceReflow(el);
    el.classList.add(className);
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

  function resetCookingVisuals() {
    if (dom.bAnim) {
      dom.bAnim.className = "bowl-anim";
    }
    if (dom.bPlate) {
      dom.bPlate.className = "bowl-anim__plate";
    }
    if (dom.sTool) {
      dom.sTool.className = "spoon-tool";
    }
    if (dom.eLiquid) {
      dom.eLiquid.className = "egg-liquid";
      dom.eLiquid.style.height = "";
    }
    if (dom.gLayer) {
      dom.gLayer.className = "garnish-layer";
    }
    if (dom.wFilm) {
      dom.wFilm.className = "wrap-film";
      dom.wFilm.style.opacity = "";
      dom.wFilm.style.transform = "";
      dom.wFilm.style.visibility = "";
    }
    if (dom.wFilm) {
      dom.wFilm.querySelectorAll(".wrap-hole").forEach(function (h) {
        h.classList.add("hidden");
        h.classList.remove("is-poked");
      });
    }
    if (dom.mwTint) {
      dom.mwTint.classList.remove("is-active");
      dom.mwTint.style.opacity = "";
      forceReflow(dom.mwTint);
    }
    if (dom.mwGlow) {
      dom.mwGlow.classList.remove("is-active");
    }
    if (dom.mwAmbient) {
      dom.mwAmbient.classList.remove("is-active");
    }
    if (dom.stZone) {
      dom.stZone.classList.remove("is-microwaving");
    }
    if (dom.sEngine) {
      dom.sEngine.classList.remove("is-active", "is-burst");
    }
    if (dom.scoopSpoon) {
      dom.scoopSpoon.classList.add("hidden");
      dom.scoopSpoon.classList.remove("is-scooping");
    }
    if (dom.celebrationSide) {
      dom.celebrationSide.classList.add("hidden");
      dom.celebrationSide.classList.remove("is-active");
      dom.celebrationSide.setAttribute("aria-hidden", "true");
    }
    state.successPhase = false;
  }

  function peelWrapFilm() {
    if (!dom.wFilm) return;
    dom.wFilm.classList.remove("is-sealing");
    replayClass(dom.wFilm, "is-peeling");
  }

  function showCelebration() {
    if (!dom.celebrationSide) return;
    dom.celebrationSide.classList.remove("hidden");
    dom.celebrationSide.classList.add("is-active");
    dom.celebrationSide.setAttribute("aria-hidden", "false");
  }

  function pokeWrapHoles() {
    var holes = dom.wFilm.querySelectorAll(".wrap-hole");
    holes.forEach(function (h, i) {
      setTimeout(function () {
        h.classList.remove("hidden");
        h.classList.add("is-poked");
      }, i * 180);
    });
  }

  function triggerVisualReactor(act) {
    if (act === "egg-mix") {
      resetCookingVisuals();
      setLog("계란을 그릇에 투하합니다…");

      requestAnimationFrame(function () {
        replayClass(dom.eLiquid, "is-poured");
      });

      setTimeout(function () {
        dom.eLiquid.classList.add("is-filled");
        setLog("알을 풀며 저어 주세요…");
        replayClass(dom.sTool, "stir-active");
        replayClass(dom.bAnim, "bowl-stir");
        dom.eLiquid.classList.add("is-stirring");
      }, 1200);
      return;
    }

    if (act === "wrap-seal") {
      dom.sTool.classList.remove("stir-active");
      dom.bAnim.classList.remove("bowl-stir");
      dom.eLiquid.classList.remove("is-stirring");
      dom.eLiquid.classList.add("is-filled", "is-set");

      setTimeout(function () {
        setLog("대파·참깨 고명을 올립니다…");
        replayClass(dom.gLayer, "is-dropping");
      }, 400);

      setTimeout(function () {
        setLog("크린랩으로 밀봉합니다…");
        replayClass(dom.wFilm, "is-sealing");
      }, 1800);
      return;
    }

    if (act === "microwave-run") {
      dom.stZone.classList.add("is-microwaving");
      if (dom.mwAmbient) {
        dom.mwAmbient.classList.add("is-active");
      }
      dom.mwTint.classList.add("is-active");
      forceReflow(dom.mwTint);
      dom.mwGlow.classList.add("is-active");
      if (dom.bPlate) {
        replayClass(dom.bPlate, "mw-spin");
      }
      dom.eLiquid.classList.remove("is-set");
      dom.eLiquid.classList.add("is-filled", "is-cooking");
      setLog("전자레인지 700W 가열 중…");
      return;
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
        pokeWrapHoles();
        setLog("숟가락으로 숨구멍 3개!");
      }

      if (state.timeTick <= 0) {
        clearInterval(state.loopInterval);
        if (frame.act === "microwave-run") {
          triggerEatingPhase();
          return;
        }
        dom.btnNext.disabled = false;
        dom.btnNext.style.opacity = "1";
        dom.btnNext.textContent = "다음 단계";
        setLog("단계 완료! 다음을 눌러 주세요.");
      }
    }, 1000);
  }

  function triggerEatingPhase() {
    if (state.successPhase) return;
    state.successPhase = true;

    dom.cTitle.textContent = "조리 성공!";
    dom.cDesc.textContent = "폭신한 계란찜이 완성됐어요. 랩을 벗기고 식사해 보세요!";
    dom.btnNext.classList.add("hidden");
    dom.btnNext.disabled = true;
    dom.btnEat.classList.remove("hidden");
    dom.btnEat.disabled = false;
    dom.btnEat.textContent = "🍽️ 식사하기";

    dom.timerUi.classList.add("hidden");
    dom.tText.classList.add("hidden");

    dom.stZone.classList.remove("is-microwaving");
    if (dom.mwAmbient) {
      dom.mwAmbient.classList.remove("is-active");
    }
    dom.mwTint.classList.remove("is-active");
    dom.mwGlow.classList.remove("is-active");
    if (dom.bPlate) {
      dom.bPlate.classList.remove("mw-spin");
    }
    dom.bAnim.classList.remove("bowl-stir");
    replayClass(dom.bAnim, "mw-done");
    dom.eLiquid.classList.remove("is-cooking");
    dom.eLiquid.classList.add("is-filled", "is-set");

    peelWrapFilm();
    showCelebration();

    dom.sEngine.classList.add("is-active", "is-burst");
    setLog("🎉 완성! 랩을 벗기고 김이 올라옵니다.");
    setNpc("🥳", "축하해요! 이제 식사하기를 눌러 드세요!");
  }

  function triggerEatingAnimation() {
    dom.btnEat.disabled = true;
    dom.btnEat.textContent = "한 숟가락 떠먹는 중…";

    dom.sEngine.classList.remove("is-active", "is-burst");
    dom.scoopSpoon.classList.remove("hidden");
    dom.scoopSpoon.classList.add("is-scooping");

    setTimeout(function () {
      dom.bAnim.classList.remove("mw-done");
      dom.bAnim.classList.add("eat-vanish");
    }, 900);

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
      if (state.successPhase) return;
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
    if (!dom.btnStart || !dom.bAnim || !dom.bPlate) {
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
