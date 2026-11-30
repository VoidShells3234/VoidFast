/* VoidFast — локальный сайт установки: анимации и свет за мышкой. */
(function () {
  "use strict";

  /* Класс html.js включает скрытие блоков до появления: если этот файл
     почему-то не выполнится, страница останется читаемой. */
  document.documentElement.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------ свет за мышкой */
  var glow = document.getElementById("pointer-glow");
  var dot = document.getElementById("pointer-dot");
  var tx = window.innerWidth / 2, ty = window.innerHeight / 3;
  var gx = tx, gy = ty;
  var dx = tx, dy = ty;

  if (glow && dot && !reduce) {
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add("on");
      dot.classList.add("on");
    });
    window.addEventListener("pointerleave", function () {
      glow.classList.remove("on");
      dot.classList.remove("on");
    });
    (function loop() {
      gx += (tx - gx) * 0.075;
      gy += (ty - gy) * 0.075;
      dx += (tx - dx) * 0.28;
      dy += (ty - dy) * 0.28;
      glow.style.transform = "translate3d(" + gx + "px," + gy + "px,0)";
      dot.style.transform = "translate3d(" + dx + "px," + dy + "px,0)";
      requestAnimationFrame(loop);
    })();
  }

  /* ------------------------------------ подсветка карточек под курсором */
  document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
      card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
    });
  });

  /* --------------------------------------------- плавное появление */
  var items = document.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 0.06 + "s";
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* Страховка: если наблюдатель почему-то не сработал (скрытая вкладка,
     отключённая отрисовка), показываем то, что уже в зоне видимости. */
  window.setTimeout(function () {
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) { el.classList.add("in"); }
    });
  }, 2500);

  /* ------------------------------------------- анимация счётчиков */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count") || "0");
    var suffix = el.getAttribute("data-suffix") || "";
    var decimals = (el.getAttribute("data-decimals") | 0);
    var t0 = performance.now(), dur = 1200;
    if (reduce) { el.textContent = target.toFixed(decimals) + suffix; return; }
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  var counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* --------------------------------------------- меню на телефоне */
  var burger = document.querySelector(".burger");
  var links = document.querySelector("nav.links");
  if (burger && links) {
    burger.addEventListener("click", function () { links.classList.toggle("open"); });
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { links.classList.remove("open"); });
    });
  }

  /* -------------------------------------------- лёгкий 3D-наклон */
  if (!reduce) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "perspective(900px) rotateY(" + (px * 10) +
          "deg) rotateX(" + (-py * 10) + "deg)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* --------------------------------- кнопка «скачать» — обратная связь */
  document.querySelectorAll("[data-download]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      /* Условия доступны по ссылке рядом, но галочка не нужна.
         Без innerHTML: страницы работают с политикой Trusted Types
         (DOM-XSS просто не сработает). */
      if (btn.dataset.busy === "1") return;
      btn.dataset.busy = "1";
      var kids = Array.prototype.slice.call(btn.childNodes);
      btn.textContent = "Готовим файл…";
      btn.style.pointerEvents = "none";
      setTimeout(function () {
        if (typeof btn.replaceChildren === "function") {
          btn.replaceChildren.apply(btn, kids);
        } else {
          while (btn.firstChild) btn.removeChild(btn.firstChild);
          kids.forEach(function (n) { btn.appendChild(n); });
        }
        btn.style.pointerEvents = "";
        delete btn.dataset.busy;
      }, 900);
    });
  });

  /* Год в подвале */
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------------------------------------- новогоднее оформление сайта */
  /* Снег: создаём DOM-узлы явно, без innerHTML — сайт работает с Trusted Types. */
  var snowLayer = document.getElementById("snow-layer");
  if (!snowLayer && !reduce) {
    snowLayer = document.createElement("div");
    snowLayer.className = "snow-layer";
    snowLayer.setAttribute("aria-hidden", "true");
    document.body.insertBefore(snowLayer, document.body.firstChild);
  }
  if (snowLayer && !reduce) {
    for (var s = 0; s < 30; s++) {
      var flake = document.createElement("i");
      flake.style.setProperty("--x", (Math.random() * 100).toFixed(2) + "%");
      flake.style.setProperty("--s", (1.6 + Math.random() * 5).toFixed(1) + "px");
      flake.style.setProperty("--d", (9 + Math.random() * 15).toFixed(1) + "s");
      flake.style.setProperty("--dl", (-Math.random() * 22).toFixed(1) + "s");
      flake.style.setProperty("--o", (0.18 + Math.random() * 0.6).toFixed(2));
      flake.style.setProperty("--drift", (-110 + Math.random() * 220).toFixed(0) + "px");
      snowLayer.appendChild(flake);
    }
  }

  /* Обратный отсчёт до Нового года (как на главной странице браузера). */
  var counter = document.getElementById("ny-count");
  if (counter) {
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    function tickNewYear() {
      var now = new Date();
      if (now.getMonth() === 0 && now.getDate() <= 10) {
        counter.textContent = "Новый год наступил!";
        return;
      }
      var target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
      var diff = Math.max(0, target - now);
      var days = Math.floor(diff / 86400000);
      var hours = Math.floor(diff / 3600000) % 24;
      var mins = Math.floor(diff / 60000) % 60;
      counter.textContent = "До Нового года: " + days + " дн " + pad(hours) + " ч " + pad(mins) + " мин";
    }
    tickNewYear();
    window.setInterval(tickNewYear, 1000);
  }

  /* Салют по клику на маскота и кнопку желаний. */
  var siteToast = document.createElement("div");
  siteToast.className = "site-toast";
  siteToast.setAttribute("role", "status");
  document.body.appendChild(siteToast);
  var toastTimer = 0;
  var phrases = [
    "С Новым годом! Пусть трекеры мёрзнут.",
    "Желание принято. Дед Мороз уже в пути.",
    "Снег идёт, а куки — нет.",
    "Ёлка наряжена, сборка подписана."
  ];
  var phraseIndex = 0;
  function showSiteToast(text) {
    siteToast.textContent = text;
    siteToast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { siteToast.classList.remove("show"); }, 3400);
  }
  function siteBurst(x, y) {
    if (reduce || !document.body.animate) return;
    var colors = ["#8b6cff", "#4b8bff", "#d17bff", "#bfe9ff", "#ffffff"];
    for (var i = 0; i < 70; i++) {
      (function () {
        var part = document.createElement("i");
        var size = 4 + Math.random() * 5;
        part.className = "confetti";
        part.style.width = size.toFixed(1) + "px";
        part.style.height = (size * 0.65).toFixed(1) + "px";
        part.style.background = colors[i % colors.length];
        part.style.left = x + "px";
        part.style.top = y + "px";
        document.body.appendChild(part);
        var angle = Math.random() * Math.PI * 2;
        var speed = 70 + Math.random() * 210;
        var anim = part.animate([
          { transform: "translate3d(0,0,0) rotate(0deg)", opacity: 1 },
          {
            transform: "translate3d(" + (Math.cos(angle) * speed).toFixed(0) + "px," +
              (Math.sin(angle) * speed + 190).toFixed(0) + "px,0) rotate(" +
              (Math.random() * 700 - 350).toFixed(0) + "deg)",
            opacity: 0
          }
        ], { duration: 1200 + Math.random() * 900, easing: "cubic-bezier(.2,.6,.3,1)" });
        var cleanup = function () { if (part.parentNode) part.remove(); };
        anim.onfinish = cleanup;
        anim.oncancel = cleanup;
      })();
    }
  }
  function siteCelebrate(x, y) {
    siteBurst(x, y);
    showSiteToast(phrases[phraseIndex++ % phrases.length]);
  }
  var wish = document.getElementById("wish-btn");
  if (wish) {
    wish.addEventListener("click", function () {
      var r = wish.getBoundingClientRect();
      siteCelebrate(r.left + r.width / 2, r.top + r.height / 2);
    });
  }
  var mascot = document.querySelector(".hero-art .mascot");
  if (mascot) {
    mascot.addEventListener("click", function () {
      var r = mascot.getBoundingClientRect();
      // data-tilt пишет инлайн-transform — на время салюта убираем его,
      // чтобы анимация прыжка не перекрывалась.
      mascot.style.transform = "";
      mascot.classList.remove("cheer");
      void mascot.offsetWidth;
      mascot.classList.add("cheer");
      window.setTimeout(function () { mascot.classList.remove("cheer"); }, 750);
      siteCelebrate(r.left + r.width / 2, r.top + r.height / 2);
    });
  }
})();
