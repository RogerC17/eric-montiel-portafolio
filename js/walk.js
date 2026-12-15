/* Recorrido por el estudio guiado por el scroll — Eric Montiel · Propuesta 0.5
   Secuencia de imágenes WebP dibujada en <canvas>: el progreso del scroll mueve la cámara desde la entrada
   hasta la estación de Eric. Carga progresiva (pasadas de 16 → 8 → 4 → 2 → 1 cuadros).
   El video es generado con IA; las fotos de obra son reales (@ericxmontiel). */
(function(){
  "use strict";
  var sec = document.getElementById("recorrido");
  if (!sec) return;
  var pin = sec.querySelector(".walk__pin"), canvas = sec.querySelector(".walk__canvas");
  var poster = sec.querySelector(".walk__poster");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mob = window.matchMedia("(max-width: 760px), (max-aspect-ratio: 4/5)").matches;
  var SET = mob ? { dir: "m", n: 96 } : { dir: "d", n: 160 };
  var N = SET.n, BASE_N = 160;
  var pad3 = function(i){ return ("00" + i).slice(-3); };
  var url = function(i){ return "assets/recorrido/" + SET.dir + "/f" + pad3(i + 1) + ".webp"; };
  var mapF = function(f){ return Math.round(f / (BASE_N - 1) * (N - 1)); };
  var beats = Array.prototype.slice.call(sec.querySelectorAll("[data-frame]"));

  if (reduce || !canvas.getContext){ // imágenes fijas con el texto, sin scrubbing
    beats.forEach(function(b){ b.style.setProperty("--bg", "url(" + new URL(url(mapF(+b.dataset.frame)), location.href).href + ")"); });
    return;
  }
  sec.classList.remove("walk--static");
  var ctx = canvas.getContext("2d", { alpha: false });
  var nav = document.querySelector(".nav");

  /* ---------- carga progresiva ---------- */
  var imgs = new Array(N), ok = new Array(N), queue = [], seen = {}, active = 0, started = false;
  [16, 8, 4, 2, 1].forEach(function(st){ for (var i = 0; i < N; i += st) if (!seen[i]){ seen[i] = 1; queue.push(i); } });
  if (!seen[N - 1]) queue.splice(1, 0, N - 1);
  else { queue.splice(queue.indexOf(N - 1), 1); queue.splice(1, 0, N - 1); }
  function pump(){
    while (active < 6 && queue.length){
      (function(i){
        active++;
        var im = new Image(); im.decoding = "async"; im.src = url(i);
        var done = function(good){ active--; if (good){ imgs[i] = im; ok[i] = true; dirty = true; kick(); } pump(); };
        (im.decode ? im.decode() : new Promise(function(r, j){ im.onload = r; im.onerror = j; })).then(function(){ done(true); }, function(){ done(false); });
      })(queue.shift());
    }
  }
  function start(){ if (started) return; started = true; pump(); }
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(es){ if (es.some(function(e){ return e.isIntersecting; })) start(); }, { rootMargin: "150% 0px" }).observe(sec);
  } else start();
  window.addEventListener("load", function(){ setTimeout(start, 1200); });

  /* ---------- lienzo ---------- */
  var cw = 0, ch = 0, dpr = 1;
  function size(){
    dpr = Math.min(window.devicePixelRatio || 1, mob ? 2 : 1.5);
    cw = pin.clientWidth; ch = pin.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    dirty = true; kick();
  }
  function nearest(i){ for (var d = 0; d < N; d++){ if (ok[i - d]) return i - d; if (ok[i + d]) return i + d; } return -1; }
  var drawn = -1;
  function draw(i){
    var k = nearest(i); if (k < 0) return;
    if (k === drawn && !dirty) return;
    var im = imgs[k], iw = im.naturalWidth, ih = im.naturalHeight;
    var s = Math.max(canvas.width / iw, canvas.height / ih), w = iw * s, h = ih * s;
    var ox = mob ? 0.5 : 0.5;
    ctx.drawImage(im, (canvas.width - w) * ox, (canvas.height - h) / 2, w, h);
    drawn = k; dirty = false;
    if (poster && poster.style.opacity !== "0") poster.style.opacity = "0";
  }

  /* ---------- capas sobre el video ---------- */
  var layers = Array.prototype.slice.call(sec.querySelectorAll("[data-in]")).map(function(el){
    return { el: el, a: +el.dataset.in, b: +el.dataset.out, d: +(el.dataset.depth || 40), kind: el.classList.contains("walk__prop") ? "prop" : el.classList.contains("walk__print") ? "print" : "text" };
  });
  var STOPS = [0, .15, .33, .51, .69, .89];
  var countEl = sec.querySelector(".walk__count b"), fillEl = sec.querySelector(".walk__fill");
  function overlay(p){
    layers.forEach(function(L){
      var t = (p - L.a) / (L.b - L.a), on = t > 0 && t < 1;
      if (L.a <= 0 && p <= 0) { t = 0.2; on = true; }
      var o = 0;
      if (on){ o = t < .16 ? t / .16 : (t > .84 && L.b <= 1) ? (1 - t) / .16 : 1; }
      L.el.style.opacity = o.toFixed(3);
      L.el.style.visibility = o > 0.01 ? "visible" : "hidden";
      var y = (0.5 - Math.min(Math.max(t, 0), 1)) * L.d;
      if (L.kind === "prop") L.el.style.translate = (y * -0.25).toFixed(1) + "px " + (y * 1.6).toFixed(1) + "px";
      else L.el.style.setProperty("--ty", y.toFixed(1) + "px");
    });
    var st = 0; STOPS.forEach(function(s, i){ if (p >= s - 0.005) st = i; });
    countEl.textContent = "0" + (st + 1);
    fillEl.style.scale = "1 " + p.toFixed(4);
    sec.classList.toggle("at-end", p > 0.965);
  }

  /* ---------- bucle ---------- */
  var target = 0, cur = 0, raf = 0, dirty = true, inView = false;
  function progress(){
    var r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight;
    inView = r.bottom > 0 && r.top < window.innerHeight;
    if (nav) nav.classList.toggle("is-walk", r.top <= 1 && r.bottom > 72);
    return Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
  }
  function kick(){ if (!raf) raf = requestAnimationFrame(tick); }
  function tick(){
    raf = 0;
    var p = progress();
    target = p * (N - 1);
    var diff = target - cur;
    cur = Math.abs(diff) < 0.02 ? target : cur + diff * 0.22;
    if (inView){ draw(Math.round(cur)); overlay(cur / (N - 1)); }
    if (Math.abs(target - cur) > 0.01) kick();
  }
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", function(){ size(); });
  size(); overlay(0);

  window.__walk = { state: function(){ return { n: N, loaded: ok.filter(Boolean).length, drawn: drawn, p: +(cur / (N - 1)).toFixed(3) }; } };
})();
