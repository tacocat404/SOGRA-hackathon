/**
 * 토마토 파스타 퀘스트 — CookQuest (recipes/토마토 파스타 전용)
 */
(function () {
  "use strict";

  var XP = {
    PREP: 15,
    STEP: 5,
    COOK_SUCCESS: 95,
  };

  var MAX_QUEST_XP = XP.PREP + XP.STEP * 3 + XP.COOK_SUCCESS;

  var XP_GUIDE = [
    { label: "재료 준비 완료", amount: XP.PREP },
    { label: "2단계: 면 삶기", amount: XP.STEP },
    { label: "3단계: 소스 투하·졸이기", amount: XP.STEP },
    { label: "4단계: 플레이팅·가니쉬", amount: XP.STEP },
    { label: "조리 성공", amount: XP.COOK_SUCCESS },
  ];

  var NOODLE_POSITIONS = [
    { w: 190, t: 60, l: 40, r: 15 },
    { w: 210, t: 100, l: 20, r: -10 },
    { w: 180, t: 140, l: 50, r: 45 },
    { w: 220, t: 180, l: 15, r: -25 },
    { w: 200, t: 220, l: 35, r: 30 },
    { w: 170, t: 80, l: 70, r: 75 },
    { w: 205, t: 120, l: 45, r: -50 },
    { w: 195, t: 160, l: 30, r: 60 },
    { w: 215, t: 200, l: 25, r: -15 },
    { w: 185, t: 240, l: 60, r: 20 },
    { w: 200, t: 90, l: 55, r: -35 },
    { w: 220, t: 150, l: 20, r: 5 },
  ];

  var PIPELINE = [
    {
      step: 1,
      title: "1단계: 원팬 재료 준비",
      desc: "파스타면·토마토 소스·물·소금·올리브유를 정량 계량해 주세요.",
      time: 0,
      act: "interactive-check",
    },
    {
      step: 2,
      title: "2단계: 강불 면 삶기",
      desc: "물이 끓으면 면을 반으로 부러뜨려 넣고 눌어붙지 않게 저어 주세요.",
      time: 8,
      act: "noodle-boil",
    },
    {
      step: 3,
      title: "3단계: 토마토 소스 졸이기",
      desc: "면수에 토마토 소스를 붓고 중불에서 빠르게 볶아 주세요.",
      time: 5,
      act: "source-stir",
    },
    {
      step: 4,
      title: "4단계: 플레이팅·가니쉬",
      desc: "치즈와 통후추를 솔솔 뿌려 마무리하세요.",
      time: 4,
      act: "plating-decor",
    },
  ];

  var state = {
    pointer: 0,
    timeTick: 0,
    loopInterval: null,
    garnishInterval: null,
    checkedItems: 0,
    cleanPenaltyTick: 8,
    penaltyLevel: 0,
    cleanInterval: null,
    successPhase: false,
    sessionXp: 0,
    xpBreakdown: [],
    awardedPrep: false,
    awardedSteps: { 1: false, 2: false, 3: false },
    awardedCookSuccess: false,
    xpCommitted: false,
  };

  var dom = {};

  function $(id) {
    return document.getElementById(id);
  }

  var Xp = window.CookQuestXp;

  function formatXp(n) {
    return Xp ? Xp.formatXp(n) : Number(n).toLocaleString("ko-KR");
  }

  function getBaseXp() {
    return Xp ? Xp.getBaseXp() : 1280;
  }

  function commitXp(amount) {
    return Xp ? Xp.commitXp(amount) : getBaseXp();
  }

  function getXpProgress(xp) {
    return Xp ? Xp.getXpProgress(xp) : { percent: 0, needXp: 0, rangeEnd: 0 };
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
    dom.btnGiveUp = $("btn-give-up");
    dom.btnGiveUpClean = $("btn-give-up-clean");
    dom.cTitle = $("cook-title");
    dom.cDesc = $("cook-desc");
    dom.cStepTime = $("cook-step-time");
    dom.cLog = $("cook-log");
    dom.tText = $("timer-text");
    dom.tBar = $("timer-bar");
    dom.clZone = $("checklist-zone");
    dom.stZone = $("stage-zone");
    dom.timerUi = $("timer-ui");
    dom.npcText = $("npc-text");
    dom.npcFace = $("npc-face");
    dom.wLayer = $("water-layer");
    dom.sStream = $("sauce-stream");
    dom.cTool = $("chopstick-tool");
    dom.bBox = $("break-box");
    dom.nPool = $("noodle-pool");
    dom.sJar = $("garnish-shaker");
    dom.pGarnish = $("plate-garnish-zone");
    dom.sEngine = $("steam-engine");
    dom.celebrationSide = $("celebration-side");
    dom.toast = $("quest-toast");
    dom.toastMsg = $("toast-message");
    dom.toastOk = $("toast-ok");
    dom.hudXpCurrent = $("hud-xp-current");
    dom.hudXpMax = $("hud-xp-max");
    dom.hudXpFill = $("hud-xp-fill");
    dom.introXpList = $("intro-xp-list");
    dom.introXpMax = $("intro-xp-max");
    dom.resultXpTotal = $("result-xp-total");
    dom.resultXpBreakdown = $("result-xp-breakdown");
  }

  function renderIntroXpGuide() {
    if (dom.introXpMax) dom.introXpMax.textContent = String(MAX_QUEST_XP);
    if (!dom.introXpList) return;
    dom.introXpList.replaceChildren();
    XP_GUIDE.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item.label + " +" + item.amount + " XP";
      dom.introXpList.appendChild(li);
    });
  }

  function renderXpHud() {
    if (dom.hudXpCurrent) dom.hudXpCurrent.textContent = String(state.sessionXp);
    if (dom.hudXpMax) dom.hudXpMax.textContent = String(MAX_QUEST_XP);
    if (dom.hudXpFill) {
      var pct = MAX_QUEST_XP > 0 ? (state.sessionXp / MAX_QUEST_XP) * 100 : 0;
      dom.hudXpFill.style.width = Math.min(100, pct) + "%";
    }
  }

  function awardXp(label, amount, awardKey) {
    if (amount <= 0) return false;
    if (awardKey === "prep") {
      if (state.awardedPrep) return false;
      state.awardedPrep = true;
    } else if (awardKey === "cook") {
      if (state.awardedCookSuccess) return false;
      state.awardedCookSuccess = true;
    } else if (awardKey && awardKey.indexOf("step-") === 0) {
      var stepIdx = awardKey.replace("step-", "");
      if (state.awardedSteps[stepIdx]) return false;
      state.awardedSteps[stepIdx] = true;
    }
    state.sessionXp += amount;
    state.xpBreakdown.push({ label: label, amount: amount });
    renderXpHud();
    return true;
  }

  function updateStepTimeDisplay(frame) {
    if (!dom.cStepTime) return;
    if (frame.act === "interactive-check") {
      dom.cStepTime.textContent = "조리 시간: 체크리스트 (자유 진행)";
      return;
    }
    if (frame.time > 0) {
      dom.cStepTime.textContent = "조리 시간: " + frame.time + "초";
      return;
    }
    dom.cStepTime.textContent = "조리 시간: —";
  }

  function renderResultXpBreakdown() {
    if (dom.resultXpTotal) {
      dom.resultXpTotal.textContent = formatXp(state.sessionXp);
    }
    if (!dom.resultXpBreakdown) return;
    dom.resultXpBreakdown.replaceChildren();
    if (state.xpBreakdown.length === 0) {
      var empty = document.createElement("li");
      empty.className = "xp-breakdown__empty";
      empty.textContent = "획득한 XP가 없습니다.";
      dom.resultXpBreakdown.appendChild(empty);
      return;
    }
    state.xpBreakdown.forEach(function (row) {
      var li = document.createElement("li");
      var label = document.createElement("span");
      label.textContent = row.label;
      var amt = document.createElement("strong");
      amt.textContent = "+" + row.amount + " XP";
      li.appendChild(label);
      li.appendChild(amt);
      dom.resultXpBreakdown.appendChild(li);
    });
    var totalLi = document.createElement("li");
    totalLi.className = "xp-breakdown__sum";
    var totalLabel = document.createElement("span");
    totalLabel.textContent = "합계";
    var totalAmt = document.createElement("strong");
    totalAmt.textContent = "+" + formatXp(state.sessionXp) + " XP";
    totalLi.appendChild(totalLabel);
    totalLi.appendChild(totalAmt);
    dom.resultXpBreakdown.appendChild(totalLi);
  }

  function clearGarnishInterval() {
    if (state.garnishInterval) {
      clearInterval(state.garnishInterval);
      state.garnishInterval = null;
    }
  }

  function giveUpQuest() {
    if (
      !confirm(
        "요리를 포기할까요?\n요리 단계에서 얻은 XP는 반영되지 않습니다."
      )
    ) {
      return;
    }
    clearInterval(state.loopInterval);
    clearInterval(state.cleanInterval);
    clearGarnishInterval();
    window.location.href = "../../mainpage/mainpage.html";
  }

  function setLog(msg, isWarn) {
    if (!dom.cLog) return;
    dom.cLog.textContent = msg;
    dom.cLog.classList.toggle("is-warn", !!isWarn);
  }

  function setNpc(face, text) {
    if (dom.npcFace) dom.npcFace.textContent = face;
    if (dom.npcText) dom.npcText.textContent = text;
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

  function initNoodleFibers() {
    if (!dom.nPool) return;
    dom.nPool.replaceChildren();
    NOODLE_POSITIONS.forEach(function (pos) {
      var div = document.createElement("div");
      div.className = "strand";
      div.style.width = pos.w + "px";
      div.style.top = pos.t + "px";
      div.style.left = pos.l + "px";
      div.style.setProperty("--r", pos.r + "deg");
      div.style.transform = "rotate(" + pos.r + "deg)";
      dom.nPool.appendChild(div);
    });
  }

  function resetCookingVisuals() {
    clearGarnishInterval();
    if (dom.wLayer) {
      dom.wLayer.className = "water-layer";
      dom.wLayer.style.opacity = "";
      dom.wLayer.style.background = "";
      dom.wLayer.style.transform = "";
    }
    if (dom.sStream) {
      dom.sStream.classList.remove("pour-animation");
    }
    if (dom.cTool) {
      dom.cTool.className = "chopstick-tool";
    }
    if (dom.bBox) {
      dom.bBox.style.display = "none";
      var left = dom.bBox.querySelector(".n-left");
      var right = dom.bBox.querySelector(".n-right");
      if (left) left.classList.remove("snap-left");
      if (right) right.classList.remove("snap-right");
    }
    if (dom.nPool) {
      dom.nPool.classList.remove("pool-stirring");
      dom.nPool.style.opacity = "0";
    }
    if (dom.sJar) {
      dom.sJar.className = "garnish-shaker";
      dom.sJar.style.display = "";
    }
    if (dom.pGarnish) {
      dom.pGarnish.classList.remove("is-visible");
      dom.pGarnish.replaceChildren();
    }
    if (dom.sEngine) {
      dom.sEngine.classList.remove("is-active");
    }
    if (dom.stZone) {
      dom.stZone.classList.remove("eat-vanish");
    }
    if (dom.celebrationSide) {
      dom.celebrationSide.classList.add("hidden");
      dom.celebrationSide.classList.remove("is-active");
      dom.celebrationSide.setAttribute("aria-hidden", "true");
    }
    dom.stZone &&
      dom.stZone.querySelectorAll(".falling-particle").forEach(function (p) {
        p.remove();
      });
    state.successPhase = false;
  }

  function showCelebration() {
    if (!dom.celebrationSide) return;
    dom.celebrationSide.classList.remove("hidden");
    dom.celebrationSide.classList.add("is-active");
    dom.celebrationSide.setAttribute("aria-hidden", "false");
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
      if (awardXp("재료 준비 완료", XP.PREP, "prep")) {
        setLog("전처리 완료! +" + XP.PREP + " XP · 다음 단계를 진행하세요.");
      } else {
        setLog("전처리 완료! 다음 단계를 진행하세요.");
      }
      setNpc("👨‍🍳", "완벽한 전처리! 팬에 불을 올려 면을 삶아 봅시다.");
      dom.btnNext.disabled = false;
      dom.btnNext.style.opacity = "1";
      dom.btnNext.textContent = "다음 단계";
    } else {
      dom.btnNext.disabled = true;
      dom.btnNext.style.opacity = "0.5";
      dom.btnNext.textContent = "준비 체크 중… (" + state.checkedItems + "/4)";
    }
  }

  function onTimedStepComplete(frame) {
    var stepKey = String(state.pointer);
    if (state.pointer >= 1 && state.pointer <= 3) {
      if (awardXp(frame.title + " 완료", XP.STEP, "step-" + stepKey)) {
        setLog(frame.title + " 완료! +" + XP.STEP + " XP · 다음을 눌러 주세요.");
        return;
      }
    }
    setLog("단계 완료! 다음을 눌러 주세요.");
  }

  function triggerVisualReactor(act) {
    if (act === "noodle-boil") {
      resetCookingVisuals();
      if (dom.wLayer) {
        dom.wLayer.style.opacity = "1";
        dom.wLayer.classList.add("boiling-active");
      }
      if (dom.sEngine) {
        dom.sEngine.classList.add("is-active");
      }
      setLog("물이 끓기 시작합니다…");
      return;
    }

    if (act === "source-stir") {
      clearGarnishInterval();
      if (dom.cTool) dom.cTool.classList.remove("stir-active");
      if (dom.nPool) dom.nPool.classList.remove("pool-stirring");
      if (dom.sStream) {
        dom.sStream.classList.remove("pour-animation");
        void dom.sStream.offsetWidth;
        dom.sStream.classList.add("pour-animation");
      }
      setLog("토마토 소스 200g을 면 위로 투하합니다…");

      setTimeout(function () {
        if (dom.wLayer) {
          dom.wLayer.className = "water-layer is-sauce";
          dom.wLayer.style.opacity = "0.95";
        }
        dom.nPool &&
          dom.nPool.querySelectorAll(".strand").forEach(function (el) {
            el.style.background = "#ffc078";
          });
        if (dom.cTool) dom.cTool.classList.add("stir-active");
        setLog("중불에서 소스와 면을 빠르게 볶는 중…");
      }, 600);
      return;
    }

    if (act === "plating-decor") {
      if (dom.cTool) dom.cTool.classList.remove("stir-active");
      if (dom.sEngine) dom.sEngine.style.opacity = "0.5";
      if (dom.sJar) dom.sJar.classList.add("shaker-active");
      if (dom.pGarnish) dom.pGarnish.classList.add("is-visible");
      setLog("치즈·후추 가니쉬를 솔솔 뿌리는 중…");

      clearGarnishInterval();
      state.garnishInterval = setInterval(function () {
        if (!dom.stZone || !dom.pGarnish) return;
        var isCheese = Math.random() > 0.5;
        var p = document.createElement("div");
        p.className = "falling-particle drop-p";
        p.style.background = isCheese ? "#fff9db" : "#212529";
        p.style.left = 140 + Math.random() * 80 + "px";
        p.style.setProperty("--offset", Math.random() * 40 - 20 + "px");
        dom.stZone.appendChild(p);

        var fixed = document.createElement("div");
        fixed.className = "g-fixed";
        fixed.style.width = isCheese ? "10px" : "3px";
        fixed.style.height = isCheese ? "4px" : "3px";
        fixed.style.background = p.style.background;
        fixed.style.left = 100 + Math.random() * 160 + "px";
        fixed.style.top = 120 + Math.random() * 140 + "px";
        dom.pGarnish.appendChild(fixed);

        setTimeout(function () {
          p.remove();
        }, 600);
      }, 150);
    }
  }

  function executePipelineEngine() {
    var frame = PIPELINE[state.pointer];
    dom.cTitle.textContent = frame.title;
    dom.cDesc.textContent = frame.desc;
    updateStepTimeDisplay(frame);

    if (frame.act === "interactive-check") {
      dom.clZone.classList.add("is-visible");
      dom.stZone.classList.add("hidden");
      dom.timerUi.classList.add("hidden");
      dom.tText.classList.add("hidden");
      dom.btnNext.disabled = true;
      dom.btnNext.style.opacity = "0.5";
      dom.btnNext.textContent = "준비 체크 중… (0/4)";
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
    dom.tText.textContent = "남은 시간: " + state.timeTick + "초 / " + frame.time + "초";
    dom.tBar.style.width = "100%";

    triggerVisualReactor(frame.act);

    clearInterval(state.loopInterval);
    state.loopInterval = setInterval(function () {
      state.timeTick--;
      dom.tText.textContent =
        "남은 시간: " + state.timeTick + "초 / " + frame.time + "초";
      dom.tBar.style.width = (state.timeTick / frame.time) * 100 + "%";

      if (frame.act === "noodle-boil") {
        if (state.timeTick === 7 && dom.bBox) {
          dom.bBox.style.display = "block";
          setLog("파스타 면을 양손으로 잡았습니다.");
        }
        if (state.timeTick === 6 && dom.bBox) {
          var nLeft = dom.bBox.querySelector(".n-left");
          var nRight = dom.bBox.querySelector(".n-right");
          if (nLeft) nLeft.classList.add("snap-left");
          if (nRight) nRight.classList.add("snap-right");
          setLog("콰직! 면을 반으로 부러뜨렸습니다!");
        }
        if (state.timeTick === 5) {
          if (dom.bBox) dom.bBox.style.display = "none";
          if (dom.nPool) {
            dom.nPool.style.opacity = "1";
            dom.nPool.classList.add("pool-stirring");
          }
          if (dom.cTool) dom.cTool.classList.add("stir-active");
          setLog("면발이 팬 안에서 익어 갑니다!");
        }
      }

      if (state.timeTick <= 0) {
        clearInterval(state.loopInterval);
        onTimedStepComplete(frame);
        dom.btnNext.disabled = false;
        dom.btnNext.style.opacity = "1";
        dom.btnNext.textContent = "다음 단계";
      }
    }, 1000);
  }

  function triggerEatingPhase() {
    if (state.successPhase) return;
    state.successPhase = true;
    clearGarnishInterval();

    if (dom.sJar) {
      dom.sJar.classList.remove("shaker-active");
      dom.sJar.style.display = "none";
    }

    if (awardXp("조리 성공", XP.COOK_SUCCESS, "cook")) {
      setNpc("😋", "조리 성공! +" + XP.COOK_SUCCESS + " XP · 식사하기를 눌러 주세요!");
    } else {
      setNpc("😋", "완벽한 알 dente! 식사하기를 눌러 주세요.");
    }

    dom.cTitle.textContent = "조리 성공!";
    dom.cDesc.textContent = "토마토 소스가 면에 빈틈없이 배었어요. 맛있게 드세요!";
    if (dom.cStepTime) dom.cStepTime.textContent = "조리 시간: 완료";

    dom.btnNext.classList.add("hidden");
    dom.btnEat.classList.remove("hidden");
    dom.btnEat.disabled = false;
    dom.btnEat.textContent = "🍽️ 식사하기";

    dom.timerUi.classList.add("hidden");
    dom.tText.classList.add("hidden");

    showCelebration();
    setLog(
      "🎉 완성! +" +
        XP.COOK_SUCCESS +
        " XP (누적 " +
        state.sessionXp +
        " XP)"
    );
  }

  function triggerEatingAnimation() {
    dom.btnEat.disabled = true;
    dom.btnEat.textContent = "포크로 면치기 중…";

    if (dom.stZone) dom.stZone.classList.add("eat-vanish");
    if (dom.sEngine) dom.sEngine.style.opacity = "0";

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

      if (state.cleanPenaltyTick >= 0 && pText) {
        pText.textContent = "패널티까지: " + state.cleanPenaltyTick + "초";
        pText.className = "";
      }

      if (state.cleanPenaltyTick <= 0) {
        state.penaltyLevel++;
        if (state.penaltyLevel === 1) {
          nFace.textContent = "😰";
          nText.textContent = "토마토 소스가 팬에 말라붙기 전에 빨리 설거지하세요!";
          nText.className = "npc-text text-warn";
          state.cleanPenaltyTick = 8;
        } else if (state.penaltyLevel >= 2) {
          nFace.textContent = "🤬";
          nText.textContent = "설거지를 미루면 안 됩니다! 지금 정리하세요!";
          nText.className = "npc-text text-warn";
          if (pText) {
            pText.textContent = "주방장 경고 — 화면 흔들림 패널티";
            pText.className = "text-warn";
          }
          nPanel.classList.add("mad-shake");
          dom.sClean.classList.add("mad-shake");
          clearInterval(state.cleanInterval);
        }
      }
    }, 1000);
  }

  function verifyCleanQuest() {
    var c1 = $("c-pan").checked;
    var c2 = $("c-sticks").checked;
    var c3 = $("c-plate").checked;

    if (c1 && c2 && c3) {
      dom.sClean.classList.remove("mad-shake");
      $("clean-npc-panel").classList.remove("mad-shake");
      $("clean-npc-face").textContent = "😇";
      var nText = $("clean-npc-text");
      nText.textContent = "완벽한 뒷정리! 설거지 스트릭 보너스에 가까워졌어요.";
      nText.className = "npc-text text-accent";
      var indicator = $("clean-timer-indicator");
      if (indicator) {
        indicator.textContent = "싱크대 정화 완료";
        indicator.className = "text-accent";
      }
      dom.btnFinishClean.disabled = false;
      dom.btnFinishClean.className = "btn btn-main btn-block";
    }
  }

  function triggerXpAnimate() {
    var earned = state.sessionXp;
    var baseXp = getBaseXp();
    var newXp = earned > 0 ? commitXp(earned) : baseXp;
    state.xpCommitted = true;

    renderResultXpBreakdown();

    var xpBar = $("xp-fill-node");
    var badge = $("lvl-badge");
    var string = $("xp-string");
    var progressBefore = getXpProgress(baseXp);
    var progressAfter = getXpProgress(newXp);

    var rankBefore = Xp ? Xp.getRankByXp(baseXp) : null;
    if (badge && rankBefore) {
      badge.textContent = rankBefore.icon + " " + rankBefore.title + " 티어";
    }
    if (string) {
      string.textContent =
        formatXp(baseXp) + " / " + formatXp(progressBefore.rangeEnd) + " XP";
    }
    if (xpBar) xpBar.style.width = progressBefore.percent + "%";

    setTimeout(function () {
      if (xpBar) xpBar.style.width = progressAfter.percent + "%";
      var rankAfter = Xp ? Xp.getRankByXp(newXp) : null;
      if (string && progressAfter.needXp > 0) {
        string.textContent =
          formatXp(newXp) +
          " / " +
          formatXp(progressAfter.rangeEnd) +
          " XP (" +
          (progressAfter.next ? progressAfter.next.title : "다음 티어") +
          "까지 " +
          formatXp(progressAfter.needXp) +
          ")";
      } else if (string) {
        string.textContent = formatXp(newXp) + " XP — 토마토 파스타 퀘스트 완료!";
      }
      if (badge && rankAfter) {
        badge.textContent = rankAfter.icon + " " + rankAfter.title + " 티어";
      }
    }, 400);

    setTimeout(function () {
      if (badge) {
        badge.textContent =
          earned > 0
            ? "🎉 퀘스트 완료 +" + formatXp(earned) + " XP"
            : badge.textContent;
        badge.classList.add("rank-up");
        badge.style.transform = "scale(1.08)";
      }
    }, 1200);

    if (window.CookQuest && CookQuest.renderResultNextRecipe) {
      CookQuest.renderResultNextRecipe("result-next-recipe", "파스타", {
        applyQuestCompletion: true,
      });
    }
  }

  function bindEvents() {
    dom.btnStart.addEventListener("click", function () {
      state.pointer = 0;
      state.checkedItems = 0;
      state.cleanPenaltyTick = 8;
      state.penaltyLevel = 0;
      state.sessionXp = 0;
      state.xpBreakdown = [];
      state.awardedPrep = false;
      state.awardedSteps = { 1: false, 2: false, 3: false };
      state.awardedCookSuccess = false;
      state.xpCommitted = false;

      document.querySelectorAll("[data-check]").forEach(function (cb) {
        cb.checked = false;
        cb.parentElement.classList.remove("checked");
      });

      initNoodleFibers();
      resetCookingVisuals();
      renderXpHud();

      dom.s0.classList.add("hidden");
      dom.sCook.classList.remove("hidden");
      executePipelineEngine();
    });

    dom.btnNext.addEventListener("click", function () {
      if (state.successPhase) return;
      clearInterval(state.loopInterval);
      clearGarnishInterval();
      state.pointer++;
      if (state.pointer < PIPELINE.length) {
        executePipelineEngine();
      } else {
        triggerEatingPhase();
      }
    });

    dom.btnEat.addEventListener("click", triggerEatingAnimation);

    dom.btnFinishClean.addEventListener("click", function () {
      if (state.xpCommitted) return;
      clearInterval(state.cleanInterval);
      dom.sClean.classList.add("hidden");
      dom.sResult.classList.remove("hidden");
      triggerXpAnimate();
    });

    if (dom.btnGiveUp) dom.btnGiveUp.addEventListener("click", giveUpQuest);
    if (dom.btnGiveUpClean) dom.btnGiveUpClean.addEventListener("click", giveUpQuest);

    document.querySelectorAll("[data-check]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        updateCheck(cb);
      });
    });

    ["c-pan", "c-sticks", "c-plate"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("change", verifyCleanQuest);
    });
  }

  function init() {
    cacheDom();
    if (!dom.btnStart || !dom.stZone || !dom.nPool) {
      console.error("[tomato-pasta] 필수 DOM을 찾을 수 없습니다.");
      return;
    }
    renderIntroXpGuide();
    renderXpHud();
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
