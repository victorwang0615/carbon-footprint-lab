(function () {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // The site still works when private browsing or browser settings block storage.
    }
  }

  function removeStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      // Ignore storage restrictions.
    }
  }

  let toastTimer;
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2800);
  }

  /* Theme --------------------------------------------------------------- */
  const themeToggle = document.getElementById("theme-toggle");

  function syncThemeLabel() {
    if (!themeToggle) return;
    const isDark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-label", isDark ? "切換淺色模式" : "切換深色模式");
    themeToggle.setAttribute("title", isDark ? "切換淺色模式" : "切換深色模式");
  }

  function toggleTheme() {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("cfl-theme", next);
    } catch (error) {
      // Theme still changes for the current visit.
    }
    syncThemeLabel();
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", toggleTheme);
    syncThemeLabel();
  }

  /* Header and mobile navigation --------------------------------------- */
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const siteNav = document.getElementById("site-nav");

  function setMenu(open) {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.querySelector(".sr-only").textContent = open ? "關閉選單" : "開啟選單";
    siteNav.classList.toggle("open", open);
    body.classList.toggle("menu-open", open);
  }

  if (menuToggle && siteNav) {
    menuToggle.addEventListener("click", function () {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });

    siteNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("click", function (event) {
      if (
        menuToggle.getAttribute("aria-expanded") === "true" &&
        !siteNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenu(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) setMenu(false);
    });
  }

  function updateHeader() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* Scroll reveal ------------------------------------------------------- */
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px" }
    );
    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  }

  /* Carbon footprint calculator ---------------------------------------- */
  const footprintForm = document.getElementById("footprint-form");
  const distanceInput = document.getElementById("weekly-distance");
  const meatInput = document.getElementById("meat-meals");
  const energyInput = document.getElementById("home-energy");
  const itemsInput = document.getElementById("new-items");
  const distanceOutput = document.getElementById("distance-output");
  const meatOutput = document.getElementById("meat-output");
  const itemsOutput = document.getElementById("items-output");
  const resetCalculator = document.getElementById("reset-calculator");

  const transportFactors = {
    walk: 0,
    transit: 0.04,
    bus: 0.08,
    car: 0.17
  };

  const energyEstimates = {
    low: 5,
    medium: 15,
    high: 28
  };

  const calculatorOutputs = {
    total: document.getElementById("total-value"),
    badge: document.getElementById("result-badge"),
    message: document.getElementById("result-message"),
    tip: document.getElementById("result-tip"),
    transportValue: document.getElementById("transport-value"),
    foodValue: document.getElementById("food-value"),
    energyValue: document.getElementById("energy-value"),
    itemsValue: document.getElementById("items-value"),
    transportBar: document.getElementById("transport-bar"),
    foodBar: document.getElementById("food-bar"),
    energyBar: document.getElementById("energy-bar"),
    itemsBar: document.getElementById("items-bar")
  };

  let displayedTotal = 0;
  let countAnimationFrame;

  function formatNumber(value) {
    return Number(value).toFixed(1);
  }

  function updateRangeLabels() {
    if (distanceOutput) distanceOutput.textContent = distanceInput.value + " 公里";
    if (meatOutput) meatOutput.textContent = meatInput.value + " 餐";
    if (itemsOutput) itemsOutput.textContent = itemsInput.value + " 件";
  }

  function getCalculatorInputs() {
    const transportNode = footprintForm.querySelector('input[name="transport"]:checked');
    return {
      transport: transportNode ? transportNode.value : "walk",
      distance: Number(distanceInput.value),
      meat: Number(meatInput.value),
      energy: energyInput.value,
      items: Number(itemsInput.value)
    };
  }

  function calculateFootprint() {
    const inputs = getCalculatorInputs();
    const categories = {
      transport: inputs.distance * transportFactors[inputs.transport],
      food: inputs.meat * 1.8,
      energy: energyEstimates[inputs.energy],
      items: inputs.items * 0.875
    };
    const total = Object.values(categories).reduce(function (sum, value) {
      return sum + value;
    }, 0);
    return { categories: categories, total: total, inputs: inputs };
  }

  function badgeForTotal(total) {
    if (total <= 25) {
      return {
        label: "低碳行動家",
        message: "你的日常選擇已經相對輕盈。繼續保持，也可以把好習慣分享給身邊的人。"
      };
    }
    if (total <= 55) {
      return {
        label: "穩步減碳中",
        message: "你已經有不少低碳習慣。只要調整佔比最高的一項，就能再向前一步。"
      };
    }
    if (total <= 90) {
      return {
        label: "有進步空間",
        message: "幾個生活環節加起來的影響較明顯。先挑一項最容易改的習慣，不必一次改變全部。"
      };
    }
    return {
      label: "高影響生活",
      message: "目前估算較高，代表你的日常選擇有很大改善空間，也代表每一項改變都能帶來明顯效果。"
    };
  }

  function tipForLargest(categoryKey) {
    const tips = {
      transport: "交通佔比最高。試着把每週其中 20 公里改為步行、單車或公共交通，並比較減少後的結果。",
      food: "飲食佔比最高。每週先選 2 至 3 餐多吃蔬菜或豆類，逐步減少紅肉份量。",
      energy: "用電佔比最高。離開房間前關燈、關冷氣，並把冷氣設定在 25°C 或以上。",
      items: "購物佔比最高。買新物品前先問自己：可以借用、維修或延後購買嗎？"
    };
    return tips[categoryKey] || tips.food;
  }

  function animateTotal(from, to) {
    window.cancelAnimationFrame(countAnimationFrame);
    if (reduceMotion || !calculatorOutputs.total) {
      calculatorOutputs.total.textContent = formatNumber(to);
      displayedTotal = to;
      return;
    }

    const start = performance.now();
    const duration = 560;

    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      calculatorOutputs.total.textContent = formatNumber(current);
      if (progress < 1) {
        countAnimationFrame = window.requestAnimationFrame(step);
      } else {
        displayedTotal = to;
      }
    }

    countAnimationFrame = window.requestAnimationFrame(step);
  }

  function renderFootprint(result, shouldSave) {
    const total = result.total;
    const categories = result.categories;
    const safeTotal = total > 0 ? total : 1;
    const entries = Object.keys(categories).map(function (key) {
      return [key, categories[key]];
    });
    entries.sort(function (a, b) {
      return b[1] - a[1];
    });
    const largestKey = entries[0][0];
    const badge = badgeForTotal(total);
    const categoryNames = {
      transport: "交通",
      food: "飲食",
      energy: "居家用電",
      items: "購物"
    };

    animateTotal(displayedTotal, total);
    calculatorOutputs.badge.textContent = badge.label;
    calculatorOutputs.message.textContent =
      "每週約 " +
      formatNumber(total) +
      " kg CO₂e；主要來源是「" +
      categoryNames[largestKey] +
      "」，約佔 " +
      Math.round((categories[largestKey] / safeTotal) * 100) +
      "%。";
    calculatorOutputs.tip.textContent = tipForLargest(largestKey);

    const mappings = [
      ["transport", calculatorOutputs.transportValue, calculatorOutputs.transportBar],
      ["food", calculatorOutputs.foodValue, calculatorOutputs.foodBar],
      ["energy", calculatorOutputs.energyValue, calculatorOutputs.energyBar],
      ["items", calculatorOutputs.itemsValue, calculatorOutputs.itemsBar]
    ];

    mappings.forEach(function (mapping) {
      const key = mapping[0];
      const valueNode = mapping[1];
      const barNode = mapping[2];
      const percentage = (categories[key] / safeTotal) * 100;
      valueNode.textContent = formatNumber(categories[key]) + " kg";
      barNode.style.width = percentage.toFixed(1) + "%";
    });

    calculatorOutputs.message.parentElement.classList.remove("is-updating");

    if (shouldSave) {
      writeStorage("cfl-calculator-v1", { inputs: result.inputs, total: total });
    }
  }

  function restoreCalculator() {
    const saved = readStorage("cfl-calculator-v1", null);
    if (!saved || !saved.inputs) return false;
    const inputs = saved.inputs;
    const transportChoice = footprintForm.querySelector('input[name="transport"][value="' + inputs.transport + '"]');
    if (transportChoice) transportChoice.checked = true;
    if (Number.isFinite(Number(inputs.distance))) distanceInput.value = String(Math.min(300, Math.max(0, Number(inputs.distance))));
    if (Number.isFinite(Number(inputs.meat))) meatInput.value = String(Math.min(21, Math.max(0, Number(inputs.meat))));
    if (energyEstimates[inputs.energy]) energyInput.value = inputs.energy;
    if (Number.isFinite(Number(inputs.items))) itemsInput.value = String(Math.min(10, Math.max(0, Number(inputs.items))));
    updateRangeLabels();
    return true;
  }

  if (footprintForm) {
    [distanceInput, meatInput, itemsInput].forEach(function (input) {
      input.addEventListener("input", updateRangeLabels);
    });

    footprintForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const result = calculateFootprint();
      renderFootprint(result, true);
      showToast("已更新你的每週碳足跡估算");
      const resultPanel = document.getElementById("result-panel");
      if (resultPanel && window.innerWidth < 1050) {
        window.setTimeout(function () {
          resultPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
        }, 120);
      }
    });

    if (resetCalculator) {
      resetCalculator.addEventListener("click", function () {
        footprintForm.reset();
        const walkChoice = footprintForm.querySelector('input[name="transport"][value="walk"]');
        if (walkChoice) walkChoice.checked = true;
        distanceInput.value = "60";
        meatInput.value = "7";
        energyInput.value = "medium";
        itemsInput.value = "2";
        updateRangeLabels();
        removeStorage("cfl-calculator-v1");
        displayedTotal = 0;
        calculatorOutputs.total.textContent = "--";
        calculatorOutputs.badge.textContent = "等待計算";
        calculatorOutputs.message.textContent = "填寫左邊的選項，再按「計算我的碳足跡」。";
        calculatorOutputs.tip.textContent = "完成計算後，這裡會顯示最值得先嘗試的行動。";
        [
          ["transportValue", "transportBar"],
          ["foodValue", "foodBar"],
          ["energyValue", "energyBar"],
          ["itemsValue", "itemsBar"]
        ].forEach(function (pair) {
          calculatorOutputs[pair[0]].textContent = "0.0 kg";
          calculatorOutputs[pair[1]].style.width = "0%";
        });
        showToast("已重設計算選項");
      });
    }

    updateRangeLabels();
    if (restoreCalculator()) {
      renderFootprint(calculateFootprint(), false);
    }
  }

  /* Seven-day challenge ------------------------------------------------- */
  const challengeInputs = Array.prototype.slice.call(document.querySelectorAll(".challenge-item input"));
  const challengeProgress = document.querySelector(".challenge-progress");
  const challengeProgressBar = document.getElementById("challenge-progress-bar");
  const challengeCount = document.getElementById("challenge-count");
  const challengePoints = document.getElementById("challenge-points");
  const challengeMessage = document.getElementById("challenge-message");
  const resetChallenges = document.getElementById("reset-challenges");

  function challengeMessageFor(count) {
    if (count === 0) return "先選一項最容易開始的行動。";
    if (count <= 2) return "起步了！把已完成的小事延續到明天。";
    if (count <= 4) return "你已建立不錯的節奏，繼續選下一個小行動。";
    if (count <= 6) return "只差一步就完成全部挑戰，繼續加油！";
    return "全部完成！你已經是校園裡的減碳行動家。";
  }

  function updateChallenges(shouldSave) {
    if (!challengeInputs.length) return;
    const checked = challengeInputs.filter(function (input) {
      return input.checked;
    });
    const points = checked.reduce(function (sum, input) {
      return sum + Number(input.dataset.points || 0);
    }, 0);
    challengeCount.textContent = String(checked.length);
    challengePoints.textContent = String(points);
    challengeProgressBar.style.width = points + "%";
    challengeProgress.setAttribute("aria-valuenow", String(points));
    challengeMessage.textContent = challengeMessageFor(checked.length);

    if (shouldSave) {
      writeStorage(
        "cfl-challenges-v1",
        checked.map(function (input) {
          return input.value;
        })
      );
    }
  }

  if (challengeInputs.length) {
    const savedChallenges = readStorage("cfl-challenges-v1", []);
    if (Array.isArray(savedChallenges)) {
      challengeInputs.forEach(function (input) {
        input.checked = savedChallenges.includes(input.value);
      });
    }
    updateChallenges(false);

    challengeInputs.forEach(function (input) {
      input.addEventListener("change", function () {
        updateChallenges(true);
        if (input.checked) showToast("已記下這項行動，繼續保持！");
      });
    });
  }

  if (resetChallenges) {
    resetChallenges.addEventListener("click", function () {
      challengeInputs.forEach(function (input) {
        input.checked = false;
      });
      removeStorage("cfl-challenges-v1");
      updateChallenges(false);
      showToast("已清除本機挑戰紀錄");
    });
  }

  /* Knowledge quiz ------------------------------------------------------ */
  const quizStage = document.getElementById("quiz-stage");
  const quizStepLabel = document.getElementById("quiz-step-label");
  const quizScoreLive = document.getElementById("quiz-score-live");
  const quizProgress = document.querySelector(".quiz-progress");
  const quizProgressBar = document.getElementById("quiz-progress-bar");

  const quizQuestions = [
    {
      question: "以下哪一種出行方式，通常產生的碳排放最低？",
      options: ["步行或騎單車", "獨自駕駛私家車", "乘坐的士", "乘坐長途飛機"],
      answer: 0,
      explanation: "步行和騎單車主要依靠體力，使用時幾乎不直接產生碳排放，也是最容易開始的低碳出行方式。"
    },
    {
      question: "想減少即棄塑膠，以下哪個做法最直接有效？",
      options: ["把膠樽壓扁後丟進一般垃圾桶", "每次購買新的環保袋", "自備可重用的水樽和餐具", "只用標示可分解的即棄餐具"],
      answer: 2,
      explanation: "重複使用同一件物品可以避開一次又一次的製造和棄置。自備水樽與餐具，是最直接減少即棄用品的方法。"
    },
    {
      question: "為甚麼離開課室前要關燈和冷氣？",
      options: ["只會令課室看起來整齊", "可以減少不必要的用電和浪費", "因為冷氣一定會立刻壞掉", "只為方便下一位同學找開關"],
      answer: 1,
      explanation: "沒有人使用時仍開着電器，會白白消耗能源。離開前檢查電源，是最容易做到的節能習慣之一。"
    },
    {
      question: "比較兩份份量相同的餐點，哪一項通常碳足跡較高？",
      options: ["豆腐蔬菜餐", "全素沙律", "豆類燴菜", "牛肉漢堡餐"],
      answer: 3,
      explanation: "整體而言，牛肉等紅肉的生產需要較多土地、飼料和能源，排放通常高於豆類及蔬菜。多一餐蔬食是簡單的減碳選擇。"
    },
    {
      question: "看到網上聲稱「只要買某產品就能零污染」，第一步應該怎樣做？",
      options: ["立即大量購買", "查看有沒有可靠資料和證據", "只看產品顏色", "因為多人轉發便完全相信"],
      answer: 1,
      explanation: "低碳生活不能被動地靠購物解決。面對環保聲稱，應查看來源、數據和具體定義，避免把「買東西」誤當成減碳。"
    }
  ];

  let quizIndex = 0;
  let quizScore = 0;
  let quizLocked = false;

  function setQuizProgress(completed, total) {
    if (!quizProgress || !quizProgressBar) return;
    const percentage = total > 0 ? (completed / total) * 100 : 0;
    quizProgressBar.style.width = percentage + "%";
    quizProgress.setAttribute("aria-valuenow", String(completed));
  }

  function renderQuizStart() {
    if (!quizStage) return;
    quizStepLabel.textContent = "開始挑戰";
    quizScoreLive.textContent = "0 分";
    setQuizProgress(0, quizQuestions.length);
    quizStage.innerHTML =
      '<div class="quiz-start">' +
      '<div class="quiz-start-icon" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M9 24h14M11 20h10M12 16h8M16 4v3M8.3 6.3l2 2M23.7 6.3l-2 2M5 13h3M24 13h3"/><circle cx="16" cy="14" r="7"/></svg></div>' +
      '<h3>五個選擇，找出生活中的減碳關鍵</h3>' +
      '<p>每次只回答一題，選好後會立即看到解釋。你不需要背答案，只要理解背後的原因。</p>' +
      '<button class="quiz-next" id="quiz-start-button" type="button">開始問答</button>' +
      "</div>";
    document.getElementById("quiz-start-button").addEventListener("click", function () {
      quizIndex = 0;
      quizScore = 0;
      quizLocked = false;
      renderQuizQuestion();
    });
  }

  function renderQuizQuestion() {
    if (!quizStage) return;
    const item = quizQuestions[quizIndex];
    quizLocked = false;
    quizStepLabel.textContent = "第 " + (quizIndex + 1) + " / " + quizQuestions.length + " 題";
    quizScoreLive.textContent = quizScore + " 分";
    setQuizProgress(quizIndex, quizQuestions.length);

    const optionsHtml = item.options
      .map(function (option, index) {
        return (
          '<button class="quiz-option" type="button" data-index="' +
          index +
          '"><span class="option-key">' +
          String.fromCharCode(65 + index) +
          "</span><span>" +
          option +
          "</span></button>"
        );
      })
      .join("");

    quizStage.innerHTML =
      '<div class="quiz-question">' +
      '<p class="question-tag">減碳情境題</p>' +
      "<h3>" +
      item.question +
      "</h3>" +
      '<div class="quiz-options" role="group" aria-label="答案選項">' +
      optionsHtml +
      "</div>" +
      '<div id="quiz-feedback-slot"></div>' +
      "</div>";

    quizStage.querySelectorAll(".quiz-option").forEach(function (button) {
      button.addEventListener("click", function () {
        answerQuiz(Number(button.dataset.index));
      });
    });
  }

  function answerQuiz(selectedIndex) {
    if (quizLocked) return;
    quizLocked = true;
    const item = quizQuestions[quizIndex];
    const buttons = Array.prototype.slice.call(quizStage.querySelectorAll(".quiz-option"));
    const isCorrect = selectedIndex === item.answer;

    if (isCorrect) quizScore += 1;
    quizScoreLive.textContent = quizScore + " 分";
    setQuizProgress(quizIndex + 1, quizQuestions.length);

    buttons.forEach(function (button, index) {
      button.disabled = true;
      if (index === item.answer) button.classList.add("correct");
      if (index === selectedIndex && !isCorrect) button.classList.add("wrong");
      if (index !== selectedIndex && index !== item.answer) button.classList.add("dimmed");
    });

    const feedbackSlot = document.getElementById("quiz-feedback-slot");
    const finalQuestion = quizIndex === quizQuestions.length - 1;
    feedbackSlot.innerHTML =
      '<div class="quiz-feedback' +
      (isCorrect ? "" : " is-wrong") +
      '">' +
      "<strong>" +
      (isCorrect ? "答對了！" : "這題再想一次：") +
      "</strong>" +
      item.explanation +
      "</div>" +
      '<div class="quiz-actions"><button class="quiz-next" id="quiz-next-button" type="button">' +
      (finalQuestion ? "查看我的成績" : "下一題") +
      "</button></div>";

    document.getElementById("quiz-next-button").addEventListener("click", function () {
      if (finalQuestion) {
        renderQuizResult();
      } else {
        quizIndex += 1;
        renderQuizQuestion();
      }
    });
  }

  function resultCopyForScore(score) {
    if (score === 5) {
      return {
        badge: "五星減碳偵探",
        text: "五題全對！你已掌握交通、飲食、用電和辨別環保資訊的關鍵概念，現在把知識化成行動吧。"
      };
    }
    if (score === 4) {
      return {
        badge: "資深減碳偵探",
        text: "非常接近滿分。你已經理解大部分概念，只要再留意題目中的生活情境，就能做得更好。"
      };
    }
    if (score === 3) {
      return {
        badge: "見習減碳偵探",
        text: "基礎不錯！重看每題的解釋，再挑戰一次，你會更容易把知識連繫到日常選擇。"
      };
    }
    return {
      badge: "正在升級的小偵探",
      text: "分數不是終點。先記住一個最有印象的概念，回到計算機和七日挑戰試着實踐，再來挑戰。"
    };
  }

  function renderQuizResult() {
    if (!quizStage) return;
    const resultCopy = resultCopyForScore(quizScore);
    const angle = (quizScore / quizQuestions.length) * 360;
    quizStepLabel.textContent = "挑戰完成";
    quizScoreLive.textContent = quizScore + " / " + quizQuestions.length + " 分";
    setQuizProgress(quizQuestions.length, quizQuestions.length);
    quizStage.innerHTML =
      '<div class="quiz-result">' +
      '<div class="result-ring" style="--score-angle: ' +
      angle +
      'deg"><strong>' +
      quizScore +
      " / " +
      quizQuestions.length +
      "<small>答對題數</small></strong></div>" +
      '<span class="quiz-result-badge">' +
      resultCopy.badge +
      "</span>" +
      "<h3>" +
      (quizScore >= 4 ? "太棒了，你找到很多減碳線索！" : "每一次挑戰，都讓你更接近答案。") +
      "</h3>" +
      "<p>" +
      resultCopy.text +
      "</p>" +
      '<div class="quiz-result-actions">' +
      '<button class="quiz-next" id="quiz-restart-button" type="button">再挑戰一次</button>' +
      '<a class="button button-ghost" href="#challenge">前往七日挑戰</a>' +
      "</div>" +
      "</div>";

    document.getElementById("quiz-restart-button").addEventListener("click", function () {
      quizIndex = 0;
      quizScore = 0;
      quizLocked = false;
      renderQuizQuestion();
    });
  }

  if (quizStage) renderQuizStart();
}());
