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

  /* ---------------------- скачивание установщика прямо с сайта */
  /* Установщик лежит не одним файлом, а частями по ~4,6 МБ: у GitHub Pages
     есть ограничение на размер, поэтому сайт сам собирает VoidSetup.exe из
     частей в браузере, проверяет SHA-256 и только потом сохраняет файл. */
  var PARTS_URL = "download/VoidSetup.parts.json";
  var dlBusy = false;

  function dlEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function humanBytes(n) {
    var units = ["Б", "КБ", "МБ", "ГБ"];
    var i = 0;
    n = Number(n) || 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return (i ? n.toFixed(1) : String(Math.round(n))).replace(".", ",") + " " + units[i];
  }

  function sha256Hex(bytes) {
    return new Promise(function (resolve, reject) {
      if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest)) {
        reject(new Error("Браузер не умеет проверять SHA-256"));
        return;
      }
      window.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
        var out = "";
        var view = new Uint8Array(buf);
        for (var i = 0; i < view.length; i++) {
          out += (view[i] < 16 ? "0" : "") + view[i].toString(16);
        }
        resolve(out);
      }).catch(reject);
    });
  }

  function makeDownloadUI() {
    var root = dlEl("div", "dl-overlay");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    var card = dlEl("div", "dl-card");
    var title = dlEl("h3", null, "Скачиваем VoidFast 2.0");
    var sub = dlEl("p", "dl-sub",
      "Установщик собирается прямо в браузере из частей и проверяется по SHA-256.");
    var bar = dlEl("div", "dl-bar");
    var fill = dlEl("div", "dl-fill");
    bar.appendChild(fill);
    var meta = dlEl("div", "dl-meta");
    var pct = dlEl("b", null, "0%");
    var size = dlEl("span", null, "0 Б");
    meta.appendChild(pct);
    meta.appendChild(size);
    var line = dlEl("p", "dl-line", "Подготовка…");
    var actions = dlEl("div", "dl-actions");
    var cancel = dlEl("button", "btn btn-ghost", "Отмена");
    cancel.type = "button";
    actions.appendChild(cancel);
    card.appendChild(title);
    card.appendChild(sub);
    card.appendChild(bar);
    card.appendChild(meta);
    card.appendChild(line);
    card.appendChild(actions);
    root.appendChild(card);

    var api = {
      root: root,
      cancel: cancel,
      progress: function (done, total, label) {
        var frac = total ? Math.min(1, done / total) : 0;
        fill.style.width = (frac * 100).toFixed(2) + "%";
        pct.textContent = Math.round(frac * 100) + "%";
        size.textContent = humanBytes(done) + " из " + humanBytes(total);
        if (label) line.textContent = label;
      },
      status: function (text) { line.textContent = text; },
      success: function (total, hash) {
        card.classList.add("ok");
        title.textContent = "Готово";
        sub.textContent = "Файл VoidSetup.exe сохранён. Если браузер заблокировал сохранение, повторите в Chrome или Edge.";
        fill.style.width = "100%";
        pct.textContent = "100%";
        size.textContent = humanBytes(total);
        line.textContent = "SHA-256: " + (hash || "").toUpperCase();
        cancel.textContent = "Закрыть";
        cancel.onclick = function () { api.close(); };
      },
      fail: function (msg) {
        card.classList.add("error");
        title.textContent = "Не удалось скачать";
        sub.textContent = "Попробуйте ещё раз или обновите страницу.";
        line.textContent = String(msg);
        cancel.textContent = "Закрыть";
        cancel.onclick = function () { api.close(); };
      },
      close: function () {
        if (root.parentNode) root.parentNode.removeChild(root);
        document.removeEventListener("keydown", onKey);
      }
    };
    function onKey(e) {
      if (e.key === "Escape") {
        if (api.cancel.onclick) api.cancel.onclick();
      }
    }
    document.addEventListener("keydown", onKey);
    return api;
  }

  function fetchPart(url) {
    return fetch(url, { cache: "force-cache", credentials: "same-origin" });
  }

  function downloadInstaller() {
    if (dlBusy) return;
    dlBusy = true;
    var ui = makeDownloadUI();
    document.body.appendChild(ui.root);
    var cancelled = false;
    ui.cancel.onclick = function () {
      cancelled = true;
      ui.status("Отмена…");
    };

    var man;
    var bytes;
    var total = 0;

    fetch(PARTS_URL + "?t=" + Date.now(), { cache: "no-store", credentials: "same-origin" })
      .then(function (res) {
        if (!res.ok) throw new Error("Список частей недоступен (HTTP " + res.status + ")");
        return res.json();
      })
      .then(function (json) {
        man = json;
        var parts = man.parts || [];
        if (!parts.length) throw new Error("Пустой список частей");
        total = man.size || parts.reduce(function (a, p) { return a + (p.size || 0); }, 0);
        bytes = new Uint8Array(total);
        var off = 0;
        var chain = Promise.resolve();
        parts.forEach(function (part, index) {
          chain = chain.then(function () {
            if (cancelled) throw new Error("cancelled");
            ui.status("Часть " + (index + 1) + " из " + parts.length + " · " + humanBytes(off) + " из " + humanBytes(total));
            return fetchPart("download/" + part.name).then(function (r) {
              if (!r.ok) throw new Error("Часть " + part.name + " недоступна (HTTP " + r.status + ")");
              if (!r.body || !r.body.getReader) {
                return r.arrayBuffer().then(function (buf) {
                  var view = new Uint8Array(buf);
                  bytes.set(view, off);
                  off += view.length;
                  ui.progress(off, total);
                });
              }
              var reader = r.body.getReader();
              function pump() {
                return reader.read().then(function (step) {
                  if (cancelled) {
                    try { reader.cancel(); } catch (e) {}
                    throw new Error("cancelled");
                  }
                  if (step.done) return;
                  bytes.set(step.value, off);
                  off += step.value.length;
                  ui.progress(off, total, "Часть " + (index + 1) + " из " + parts.length);
                  return pump();
                });
              }
              return pump();
            });
          });
        });
        return chain.then(function () {
          if (cancelled) throw new Error("cancelled");
          if (off !== total) throw new Error("Размер файла не совпал с ожидаемым");
          ui.status("Проверяем SHA-256…");
          return sha256Hex(bytes).then(function (hash) {
            if (man.sha256 && hash.toLowerCase() !== String(man.sha256).toLowerCase()) {
              throw new Error("Контрольная сумма не совпала — файл повреждён");
            }
            ui.status("Сохраняем VoidSetup.exe…");
            var blob = new Blob([bytes], { type: "application/octet-stream" });
            var url = URL.createObjectURL(blob);
            var a = document.createElement("a");
            a.href = url;
            a.download = man.name || "VoidSetup.exe";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
            ui.success(total, man.sha256 || hash);
          });
        });
      })
      .catch(function (err) {
        if (String(err && err.message) === "cancelled") {
          ui.close();
          return;
        }
        ui.fail(err && err.message ? err.message : String(err));
      })
      .then(function () { dlBusy = false; });
  }

  /* Кнопки и ссылки с data-download запускают сборку файла. */
  document.querySelectorAll("[data-download]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      downloadInstaller();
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
