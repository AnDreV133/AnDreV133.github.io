/**
 * Яндекс.Метрика + цели лендинга.
 * Счётчик подключается только при валидном metrikaId из config.js.
 */
(function () {
  "use strict";

  var cfg = window.PQ_CONFIG || {};
  var counterId = String(cfg.metrikaId || "").trim();
  var enabled = cfg.metrikaEnabled !== false;
  var isRealId = /^\d{6,10}$/.test(counterId);
  var loaded = false;

  // Всегда определяем pqGoal, чтобы остальной код не падал без счётчика.
  window.pqGoal = function (goal, params) {
    if (!goal || !loaded || typeof window.ym !== "function") return;
    try {
      window.ym(counterId, "reachGoal", goal, params || {});
    } catch (error) {
      // Аналитика не должна ломать интерфейс.
    }
  };

  if (!enabled || !isRealId) return;

  // Очередь команд до загрузки tag.js.
  window.ym =
    window.ym ||
    function () {
      (window.ym.a = window.ym.a || []).push(arguments);
    };
  window.ym.l = Date.now();

  var script = document.createElement("script");
  script.async = true;
  script.src = "https://mc.yandex.ru/metrika/tag.js";
  script.onload = function () {
    loaded = true;
    flushScrollGoals();
  };
  script.onerror = function () {
    // Если Метрика недоступна, сайт продолжает работать.
  };
  document.head.appendChild(script);

  window.ym(counterId, "init", {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    trackHash: true,
    // webvisor: true, // включите, если нужна запись сессий
  });

  // ---------- Цели ----------

  var goals = cfg.goals || {};
  var scrollMarks = {
    50: false,
    90: false,
  };
  var pendingScrollGoals = [];

  function flushScrollGoals() {
    pendingScrollGoals.forEach(function (goal) {
      window.pqGoal(goal);
    });
    pendingScrollGoals = [];
  }

  function trackScrollDepth() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return;

    var percent = Math.min(100, Math.round((window.scrollY / max) * 100));

    [
      [50, goals.scroll50],
      [90, goals.scroll90],
    ].forEach(function (pair) {
      var threshold = pair[0];
      var goal = pair[1];
      if (!goal || scrollMarks[threshold] || percent < threshold) return;
      scrollMarks[threshold] = true;
      if (loaded) {
        window.pqGoal(goal);
      } else {
        pendingScrollGoals.push(goal);
      }
    });
  }

  var scrollTick = false;
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(function () {
      trackScrollDepth();
      scrollTick = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  trackScrollDepth();

  // Клики по ссылкам и кнопкам с data-goal.
  document.addEventListener("click", function (event) {
    var target = event.target.closest("[data-goal]");
    if (!target) return;

    var goal = target.getAttribute("data-goal");
    var placement = target.getAttribute("data-placement") || "";

    if (goal === "bot_click" && goals.botClick) {
      window.pqGoal(goals.botClick, { placement: placement });
      return;
    }

    if (goal === "anchor_click" && goals.anchorClick) {
      window.pqGoal(goals.anchorClick, { placement: placement });
      return;
    }

    window.pqGoal(goal, { placement: placement });
  });

  // Открытие вопросов FAQ.
  document.addEventListener(
    "toggle",
    function (event) {
      var details = event.target;
      if (!details || details.tagName !== "DETAILS" || !details.open) return;
      if (!goals.faqOpen) return;

      var summary = details.querySelector("summary");
      window.pqGoal(goals.faqOpen, {
        question: summary ? summary.textContent.trim().slice(0, 120) : "",
      });
    },
    true
  );
})();
