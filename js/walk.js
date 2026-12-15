/* Recorrido por el estudio guiado por el scroll — Eric Montiel · Propuesta 0.9
   Secuencia de imágenes WebP dibujada en <canvas>. El progreso del scroll se suaviza con un lerp dependiente del
   tiempo (sin inercia perezosa) y se dibuja por índice fraccional: se mezclan los dos cuadros vecinos con globalAlpha.
   Memoria acotada: solo se mantienen decodificados (ImageBitmap) una ventana deslizante alrededor del cuadro actual
   y unos pocos cuadros gruesos fijos; el resto de los bytes se precalienta en la caché HTTP sin decodificar.
   El video es generado con IA; las fotos de obra son reales (@ericxmontiel). */
(function(){
  "use strict";
  var sec = document.getElementById("recorrido");
  if (!sec) return;
  var pin = sec.querySelector(".walk__pin"), canvas = sec.querySelector(".walk__canvas");
  var poster = sec.querySelector(".walk__poster");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mob = window.matchMedia("(max-width: 760px), (max-aspect-ratio: 4/5)").matches;
  var SET = mob ? { dir: "m", n: 140, win: 5, coarse: 20 } : { dir: "d", n: 240, win: 6, coarse: 24 };
  var N = SET.n, BASE_N = 160;
  var pad3 = function(i){ return ("00" + i).slice(-3); };
  var url = function(i){ return "assets/recorrido/" + SET.dir + "/f" + pad3(i + 1) + ".webp"; };
  var mapF = function(f){ return Math.round(f / (BASE_N - 1) * (N - 1)); };
  var beats = Array.prototype.slice.call(sec.querySelectorAll("[data-frame]"));
  // foto final en alta resolución (misma composición que el último cuadro); se pide solo cerca del final
  var endImg = sec.querySelector(".walk__end"), hdAsked = false;
  function loadHD(){
    if (hdAsked || !endImg) return; hdAsked = true;
    endImg.addEventListener("load", function(){ sec.classList.add("hd-ready"); }, { once: true });
    endImg.src = endImg.getAttribute(mob ? "data-hd-m" : "data-hd-d");
  }

  if (reduce || !canvas.getContext){ // imágenes fijas con el texto, sin scrubbing
    beats.forEach(function(b){ b.style.setProperty("--bg", "url(" + new URL(url(mapF(+b.dataset.frame)), location.href).href + ")"); });
    if (endImg){ endImg.loading = "lazy"; loadHD(); }
    return;
  }
  sec.classList.remove("walk--static");
  var ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingQuality = "high";
  var nav = document.querySelector(".nav");
  var HAS_BMP = typeof createImageBitmap === "function" && typeof fetch === "function";

  /* ---------- decodificación acotada ---------- */
  var bmp = {};            // índice -> ImageBitmap | HTMLImageElement (decodificado)
  var pending = {};        // índice -> true mientras se carga
  var pinned = {};         // cuadros gruesos que nunca se expulsan
  var coarse = [];
  for (var c = 0; c < N; c += SET.coarse) coarse.push(c);
  if (coarse[coarse.length - 1] !== N - 1) coarse.push(N - 1);
  coarse.forEach(function(i){ pinned[i] = true; });
  var active = 0, MAXA = mob ? 3 : 5, started = false, centre = 0, dirty = true, warmQ = [], warmStarted = false;
  var loadedCount = 0;

  function release(i){ var b = bmp[i]; if (b && b.close) { try { b.close(); } catch(e){} } delete bmp[i]; loadedCount--; }
  function load(i){
    if (bmp[i] || pending[i]) return; pending[i] = true; active++;
    var finish = function(b){ active--; delete pending[i];
      if (b){ bmp[i] = b; loadedCount++; dirty = true; kick(); } pump(); };
    if (HAS_BMP){
      fetch(url(i)).then(function(r){ return r.blob(); }).then(function(bl){ return createImageBitmap(bl); }).then(finish, function(){ finish(null); });
    } else {
      var im = new Image(); im.decoding = "async"; im.src = url(i);
      (im.decode ? im.decode() : new Promise(function(r, j){ im.onload = r; im.onerror = j; })).then(function(){ finish(im); }, function(){ finish(null); });
    }
  }
  function wanted(){ // pasada gruesa fija + ventana alrededor del cuadro actual, por cercanía
    var list = [], lo = Math.max(0, centre - SET.win), hi = Math.min(N - 1, centre + SET.win), d, i;
    for (d = 0; d <= SET.win; d++){ i = centre + d; if (i <= hi) list.push(i); if (d && centre - d >= lo) list.push(centre - d); }
    return list;
  }
  function pump(){
    if (!started) return;
    // primero la pasada gruesa (portada visible enseguida), luego la ventana
    var w = wanted(), i;
    if (coarse.some(function(k){ return !bmp[k]; }) && !bmp[nearestAny(centre)]){
      for (i = 0; i < coarse.length && active < MAXA; i++) load(coarse[i]);
    }
    for (i = 0; i < w.length && active < MAXA; i++) load(w[i]);
    for (i = 0; i < coarse.length && active < MAXA; i++) load(coarse[i]);
    evict();
    if (active === 0) warm();
  }
  function evict(){
    var lo = centre - SET.win - 3, hi = centre + SET.win + 3;
    Object.keys(bmp).forEach(function(k){ k = +k; if (!pinned[k] && (k < lo || k > hi)) release(k); });
  }
  function warm(){ // precalienta bytes en la caché HTTP (sin decodificar) con baja prioridad
    if (!warmStarted){ warmStarted = true; for (var i = 0; i < N; i++) warmQ.push(i); }
    var cn = navigator.connection;
    if (cn && (cn.saveData || /(^|slow-)2g|3g/.test(cn.effectiveType || ""))) return; // no precalentar con datos limitados
    if (!warmQ.length || active > 0 || !("fetch" in window)) return;
    var run = function(){
      var n = 0;
      while (warmQ.length && n < 2){ var i = warmQ.shift(); n++; fetch(url(i), { priority: "low" }).then(function(r){ return r.arrayBuffer(); }).catch(function(){}); }
      if (warmQ.length) setTimeout(run, mob ? 160 : 90);
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 }); else setTimeout(run, 300);
  }
  function start(){ if (started) return; started = true; pump(); }
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(es){ if (es.some(function(e){ return e.isIntersecting; })) start(); }, { rootMargin: "150% 0px" }).observe(sec);
  } else start();

  /* ---------- lienzo ---------- */
  var cw = 0, ch = 0, dpr = 1;
  function size(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = pin.clientWidth; ch = pin.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    lastKey = ""; dirty = true; kick();
  }
  function nearestAny(i){ for (var d = 0; d < N; d++){ if (bmp[i - d]) return i - d; if (bmp[i + d]) return i + d; } return -1; }
  function dims(b){ return { w: b.naturalWidth || b.width, h: b.naturalHeight || b.height }; }
  // mezcla de vecinos sutil: fuera de la franja central se muestra el cuadro más cercano (nítido)
  function mixW(a){ var lo = 0.3, hi = 0.7; if (a <= lo) return 0; if (a >= hi) return 1; var t = (a - lo) / (hi - lo); return t * t * (3 - 2 * t); }
  function cover(b){ var d = dims(b), s = Math.max(canvas.width / d.w, canvas.height / d.h), w = d.w * s, h = d.h * s;
    ctx.drawImage(b, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h); }
  var lastKey = "";
  function draw(x){
    var i0 = Math.min(N - 1, Math.max(0, Math.floor(x))), a = x - i0, i1 = Math.min(N - 1, i0 + 1);
    var k0 = nearestAny(i0); if (k0 < 0) return;
    var k1 = a > 0.004 ? nearestAny(i1) : k0;
    // si falta el vecino exacto, mezclar con lo más cercano cargado sin saltos
    var q = Math.round(mixW(a) * 24);
    var key = k0 + ":" + k1 + ":" + (k0 === k1 ? 0 : q) + ":" + canvas.width;
    if (key === lastKey) return;
    lastKey = key;
    ctx.globalAlpha = 1; cover(bmp[k0]);
    if (k1 !== k0 && q > 0 && q < 24){ ctx.globalAlpha = q / 24; cover(bmp[k1]); ctx.globalAlpha = 1; }
    else if (k1 !== k0 && q >= 24){ cover(bmp[k1]); }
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
      if (L.kind === "prop") L.el.style.translate = (y * -0.25).toFixed(1) + "px " + y.toFixed(1) + "px";
      else L.el.style.setProperty("--ty", y.toFixed(1) + "px");
      L.o = o;
    });
    guardProps();
    if (p > 0.72) loadHD();
    var st = 0; STOPS.forEach(function(s, i){ if (p >= s - 0.005) st = i; });
    countEl.textContent = "0" + (st + 1);
    fillEl.style.scale = "1 " + p.toFixed(4);
    sec.classList.toggle("at-end", p > 0.965);
  }
  // red de seguridad: un objeto de primer plano nunca tapa texto; si se cruza con un bloque visible, se desvanece
  var texts = layers.filter(function(L){ return L.kind === "text"; }), props = layers.filter(function(L){ return L.kind === "prop"; });
  function guardProps(){
    var live = props.filter(function(P){ return P.o > 0.01; });
    if (!live.length) return;
    var tr = texts.filter(function(T){ return T.o > 0.02; }).map(function(T){ return T.el.getBoundingClientRect(); });
    live.forEach(function(P){
      var r = P.el.getBoundingClientRect(), hit = tr.some(function(t){ return r.left < t.right + 12 && r.right > t.left - 12 && r.top < t.bottom + 12 && r.bottom > t.top - 12; });
      if (hit){ P.el.style.opacity = "0"; P.el.style.visibility = "hidden"; }
    });
  }

  /* ---------- bucle ---------- */
  var target = 0, cur = 0, raf = 0, inView = false, lastT = 0, lastOv = -1, TAU = 0.075;
  function progress(){
    var r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight;
    inView = r.bottom > 0 && r.top < window.innerHeight;
    if (nav) nav.classList.toggle("is-walk", r.top <= 1 && r.bottom > 72);
    return Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
  }
  function kick(){ if (!raf) raf = requestAnimationFrame(tick); }
  function tick(ts){
    raf = 0;
    var dt = lastT ? Math.min(0.05, Math.max(0.001, (ts - lastT) / 1000)) : 0.016; lastT = ts;
    target = progress() * (N - 1);
    var diff = target - cur;
    // lerp independiente de la tasa de cuadros: 1 - e^(-dt/τ)
    cur = Math.abs(diff) < 0.004 ? target : cur + diff * (1 - Math.exp(-dt / TAU));
    if (inView){
      var c = Math.round(cur);
      if (Math.abs(c - centre) >= 1){ centre = c; pump(); }
      draw(cur);
      var p = cur / (N - 1);
      if (Math.abs(p - lastOv) > 0.0004){ lastOv = p; overlay(p); }
    }
    if (Math.abs(target - cur) > 0.004 || dirty){ dirty = false; if (Math.abs(target - cur) > 0.004) kick(); else if (inView) draw(cur); }
    if (!raf && Math.abs(target - cur) <= 0.004) lastT = 0;
  }
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", function(){ size(); });
  size(); overlay(0);

  window.__walk = { state: function(){ return { n: N, decoded: loadedCount, pinned: coarse.length, drawn: lastKey, p: +(cur / (N - 1)).toFixed(3), centre: centre }; } };
})();
