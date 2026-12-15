/* Recorrido por el estudio — Eric Montiel · Propuesta 0.4
   Intro en video (zoom-out hacia el hero de tinta) → el hero se disuelve sobre el slider de 6 estaciones.
   Web Animations API + JS sin dependencias. Las fotos de obra son reales (@ericxmontiel);
   los escenarios y utensilios son ambientación generada. */
(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mq = window.matchMedia("(max-width: 760px), (max-aspect-ratio: 4/5)");
  var stage = document.getElementById("estudio"), hero = document.getElementById("hero"), tour = document.getElementById("tour");
  var intro = document.getElementById("intro");
  var root = document.documentElement;
  if (!stage || !tour) { if (window.__heroOpen) window.__heroOpen(); return; }
  var WA = "https://wa.me/message/PKCDBFROI527I1";
  var EASE = "cubic-bezier(.22,.8,.3,1)", SWEEP = "cubic-bezier(.62,.04,.3,1)";
  var now = function(){ return performance.now(); };
  var wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };

  /* ---------- datos: 6 estaciones ---------- */
  var ST = [
    { eb: "Recepción", title: "La idea", word: "IDEA", tag: "Todo empieza con una conversación.",
      p: "Me cuentas qué quieres llevar en la piel, la zona y el tamaño. Escucho la historia detrás y te digo cómo la veo en blackwork o ilustrativo.",
      obra: "obra-04", alt: "Tatuaje real de Eric: mujer con cuernos de Aries y un gato", rot: -3,
      props: [["cuaderno", "Cuaderno"], ["lapiz", "Lápiz"], ["tinta-negra", "Tinta negra"]] },
    { eb: "Mesa de dibujo", title: "El boceto", word: "BOCETO", tag: "Dibujo cada pieza para tu cuerpo.", dark: true,
      p: "No saco diseños de un catálogo. Ajustamos composición, tamaño y nivel de detalle hasta que el boceto se vea como lo imaginas.",
      obra: "obra-09", alt: "Tatuaje real de Eric: chica manga en negro y salmón", rot: 2.5,
      props: [["papel-transfer", "Papel transfer"], ["gris-lavado", "Gris lavado"], ["toallas-papel", "Toallas"]] },
    { eb: "Stencil", title: "La guía", word: "STENCIL", tag: "La guía exacta sobre tu piel.", dark: true,
      p: "Paso las líneas limpias al papel de transferencia y lo coloco sobre tu cuerpo. Si algo no encaja, lo movemos antes de empezar.",
      obra: "obra-07", alt: "Tatuaje real de Eric: timón con marinero y rosa", rot: -2,
      props: [["aplicador-stencil", "Aplicador"], ["cuchilla", "Cuchilla"], ["atomizador", "Atomizador"]] },
    { eb: "La estación", title: "La máquina", word: "MÁQUINA", tag: "Líneas firmes, negros profundos.", dark: true,
      p: "Preparo la estación para cada sesión y trabajo con calma. En los proyectos de gran escala avanzamos por sesiones.",
      obra: "obra-05", alt: "Foto real: Eric tatuando en su estación", rot: 3,
      props: [["maquina-bobinas", "Bobinas"], ["maquina-rotativa", "Rotativa"], ["cartucho", "Cartucho"]] },
    { eb: "La pieza", title: "Gran escala", word: "BLACKWORK", tag: "Piezas que se leen de lejos.",
      p: "Blackwork e ilustrativo en espalda, brazos y piernas. Más de 8 años haciendo piezas que funcionan de lejos y se disfrutan de cerca.",
      obra: "obra-01", alt: "Tatuaje real de Eric: pieza ornamental en blackwork en la espalda", rot: -2.5,
      props: [["capuchones", "Capuchones"], ["guantes", "Guantes"], ["fuente-poder", "Fuente"]] },
    { eb: "Cuidado", title: "El cuidado", word: "CUIDADO", tag: "La pieza termina cuando sana.",
      p: "Al terminar te explico paso a paso cómo cuidar el tatuaje en casa para que cicatrice bien y el negro se mantenga.",
      obra: "obra-03", alt: "Tatuaje real de Eric: sirena ilustrativa", rot: 2,
      props: [["papel-film", "Papel film"], ["balsamo", "Bálsamo"], ["jabon-verde", "Jabón verde"]] }
  ];
  var N = ST.length;
  var pad = function(n){ return (n < 10 ? "0" : "") + n; };

  /* ---------- construir capas ---------- */
  var layersEl = tour.querySelector(".tour__layers"), thumbsEl = tour.querySelector(".tour__thumbs");
  var lineEl = tour.querySelector(".tour__line"), curEl = tour.querySelector(".tour__cur");
  var layers = ST.map(function(d, i){
    var a = document.createElement("article");
    a.className = "st" + (d.dark ? " st--dark" : "");
    a.setAttribute("aria-roledescription", "estación"); a.setAttribute("aria-label", pad(i + 1) + " de 06: " + d.title);
    a.setAttribute("aria-hidden", "true");
    var t = Array.prototype.map.call(d.title.toUpperCase(), function(c){ return c === " " ? " " : "<span>" + c + "</span>"; }).join("");
    a.innerHTML =
      '<div class="st__mover"><div class="st__inner">' +
        '<img class="st__plate" src="assets/estudio/plate-' + pad(i + 1) + '.webp" alt="" decoding="async" draggable="false">' +
        '<div class="st__veil"></div>' +
        '<p class="st__word" aria-hidden="true">' + d.word + '</p>' +
        '<div class="st__head"><p class="st__eb">No. ' + pad(i + 1) + ' <i></i> ' + d.eb + '</p>' +
          '<h2 class="st__title" aria-label="' + d.title + '">' + t + '</h2><p class="st__tag">' + d.tag + '</p></div>' +
        d.props.map(function(p, k){ return '<div class="st__prop st__prop--' + (k + 1) + '"><img src="assets/estudio/props/' + p[0] + '.webp" alt="" decoding="async" draggable="false"><span>' + p[1] + '</span></div>'; }).join("") +
        '<figure class="st__obj" style="--rot:' + d.rot + 'deg"><span class="st__rings" aria-hidden="true"><i></i><i></i></span><span class="st__shadow" aria-hidden="true"></span>' +
          '<span class="st__photo"><img src="assets/obras/' + d.obra + '.webp" alt="' + d.alt + '" decoding="async" draggable="false"><span class="st__tape" aria-hidden="true"></span><span class="st__cap">Obra real · @ericxmontiel</span></span></figure>' +
        '<div class="st__side"><p>' + d.p + '</p><a class="btn btn--ink" href="' + WA + '" target="_blank" rel="noopener">Consultar mi proyecto</a></div>' +
      '</div></div>';
    layersEl.appendChild(a);
    var b = document.createElement("button");
    b.type = "button"; b.className = "tour__thumb"; b.setAttribute("role", "tab"); b.setAttribute("aria-label", "Estación " + pad(i + 1) + ": " + d.title);
    b.innerHTML = '<img src="assets/obras/' + d.obra + '.webp" alt="" loading="lazy" draggable="false">';
    b.addEventListener("click", function(){ userAct(); go(i); });
    thumbsEl.appendChild(b);
    return a;
  });
  var thumbs = Array.prototype.slice.call(thumbsEl.querySelectorAll(".tour__thumb"));
  var smear = document.createElement("div"); smear.className = "tour__smear"; smear.setAttribute("aria-hidden", "true"); layersEl.appendChild(smear);

  var idx = -1, busy = false, lastStep = -1e9, queued = 0, heroUp = !!hero, heroBusy = false, autoT = 0, heroAutoT = 0;

  function setUI(i){
    curEl.textContent = pad(i + 1);
    thumbs.forEach(function(t, k){ t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
    var t = thumbs[i];
    if (t) lineEl.style.translate = (t.offsetLeft + t.offsetWidth / 2 - 14) + "px 0";
    tour.classList.toggle("is-dark", !!ST[i].dark);
    layers.forEach(function(l, k){ l.setAttribute("aria-hidden", k === i ? "false" : "true"); l.inert = k !== i; });
  }

  /* ---------- entrada de una estación (7.3) ---------- */
  function enter(l){
    if (reduce || !l.animate) return;
    var q = function(s){ return l.querySelector(s); }, qa = function(s){ return l.querySelectorAll(s); };
    var o = function(el, kf, opt){ if (el) el.animate(kf, Object.assign({ fill: "backwards", easing: EASE }, opt)); };
    o(q(".st__plate"), [{ scale: 1.08 }, { scale: 1 }], { duration: 1400 });
    o(q(".st__word"), [{ opacity: 0, translate: "0 60px" }, { opacity: 1, translate: "0 0" }], { duration: 900, delay: 220 });
    o(q(".st__eb"), [{ opacity: 0, translate: "-24px 0" }, { opacity: 1, translate: "0 0" }], { duration: 600, delay: 300 });
    Array.prototype.forEach.call(qa(".st__title span"), function(s, k){ o(s, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 380 + k * 38, easing: "steps(1,end)" }); });
    o(q(".st__tag"), [{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 600, delay: 640 });
    o(q(".st__photo"), [{ opacity: 0, translate: "0 70px", scale: .9 }, { opacity: 1, translate: "0 0", scale: 1 }], { duration: 950, delay: 300 });
    o(q(".st__shadow"), [{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: 950, delay: 300 });
    Array.prototype.forEach.call(qa(".st__prop"), function(p, k){
      o(p, [{ opacity: 0, scale: .45, offset: 0 }, { opacity: 1, scale: 1.07, offset: .62 }, { opacity: 1, scale: 1 }], { duration: 560, delay: 620 + k * 120, easing: "cubic-bezier(.3,.7,.4,1)" });
    });
    o(q(".st__side"), [{ opacity: 0, translate: "0 22px" }, { opacity: 1, translate: "0 0" }], { duration: 700, delay: 760 });
  }

  function decoded(l){ // tope de 700 ms para decodificar (7.4)
    var ims = Array.prototype.map.call(l.querySelectorAll(".st__plate, .st__photo img"), function(im){ return im.decode ? im.decode().catch(function(){}) : Promise.resolve(); });
    return Promise.race([Promise.all(ims), wait(700)]);
  }

  /* ---------- cambio con barrido de tinta ---------- */
  function go(i, instant){
    i = (i + N) % N;
    if (i === idx || busy) { if (busy && i !== idx) queued = i - idx; return Promise.resolve(); }
    var prev = layers[idx], next = layers[i], first = idx < 0;
    idx = i; busy = true; lastStep = now();
    setUI(i);
    return decoded(next).then(function(){
      next.classList.add("is-in"); next.style.zIndex = 3;
      if (prev) prev.style.zIndex = 2;
      if (first || instant || reduce || !next.animate){
        finish(prev, next); if (!reduce) enter(next); return;
      }
      var W = tour.clientWidth, mover = next.querySelector(".st__mover"), inner = next.querySelector(".st__inner"), sw = smear.offsetWidth || W * .3;
      var opt = { duration: 900, easing: SWEEP };
      mover.animate([{ translate: "-100% 0" }, { translate: "0 0" }], opt);
      inner.animate([{ translate: "100% 0" }, { translate: "0 0" }], opt);
      smear.animate([{ translate: (-sw * .7) + "px 0", opacity: 1 }, { translate: (W - sw * .3) + "px 0", opacity: 1, offset: .9 }, { translate: (W - sw * .3) + "px 0", opacity: 0 }], opt);
      if (prev) prev.querySelector(".st__inner").animate([{ translate: "0 0", filter: "brightness(1)" }, { translate: "6% 0", filter: "brightness(.7)" }], opt);
      enter(next);
      return wait(900).then(function(){ finish(prev, next); });
    });
  }
  function finish(prev, next){
    if (prev && prev !== next){ prev.classList.remove("is-in"); prev.style.zIndex = ""; }
    next.style.zIndex = 2;
    busy = false;
    if (queued) flushLater();
  }
  var qT = 0;
  function flushLater(){ if (qT) return; qT = setTimeout(function(){ qT = 0; if (queued){ var q = queued > 0 ? 1 : -1; queued = 0; step(q); } }, Math.max(60, 1250 - (now() - lastStep))); }

  /* ---------- hero ⇄ estación 1 ---------- */
  function reveal(){
    if (!heroUp || heroBusy || !hero) return;
    heroUp = false; heroBusy = true; clearTimeout(heroAutoT);
    lastStep = now();
    if (idx < 0) go(0);
    else if (!reduce) enter(layers[idx]);
    var done = function(){ hero.classList.add("is-off"); heroBusy = false; tour.classList.add("is-live"); armAuto(); };
    if (reduce || !hero.animate){ done(); return; }
    hero.getAnimations().forEach(function(a){ if (a.id === "dissolve") a.cancel(); });
    var a = hero.animate([{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(6px)" }], { duration: 750, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards", id: "dissolve" });
    var sc = hero.querySelector(".scene"); if (sc) sc.animate([{ scale: 1 }, { scale: 1.035 }], { duration: 750, easing: "ease-in", fill: "forwards", id: "dissolve" });
    a.onfinish = done;
  }
  function backToHero(){
    if (heroUp || heroBusy || !hero) return;
    heroUp = true; heroBusy = true; stopAuto(); lastStep = now();
    tour.classList.remove("is-live");
    hero.classList.remove("is-off");
    hero.getAnimations({ subtree: true }).forEach(function(a){ if (a.id === "dissolve") a.cancel(); });
    if (reduce || !hero.animate){ heroBusy = false; return; }
    hero.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = function(){ heroBusy = false; };
  }

  function step(dir){
    var t = now();
    if (busy || heroBusy || t - lastStep < 1250){ queued = dir; flushLater(); return; }
    if (heroUp){ if (dir > 0) reveal(); return; }
    if (dir < 0 && idx === 0) { backToHero(); return; }
    if (dir > 0 && idx === N - 1) { snapNext(); return; }
    go(idx + dir);
  }

  /* ---------- scroll animado hacia la siguiente sección ---------- */
  function animScroll(y, D){
    var y0 = window.scrollY, t0 = now(); D = reduce ? 0 : (D || 900);
    if (!D){ window.scrollTo({ top: y, behavior: "instant" }); return; }
    (function f(){ var k = Math.min(1, (now() - t0) / D), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo({ top: y0 + (y - y0) * e, behavior: "instant" }); if (k < 1) requestAnimationFrame(f); })();
  }
  function snapNext(){ var nx = stage.nextElementSibling; if (nx){ lastStep = now(); stopAuto(); animScroll(nx.getBoundingClientRect().top + window.scrollY, 900); } }

  /* ---------- entradas: rueda (impulso / sostenido), teclado, arrastre ---------- */
  function captured(){ if (root.classList.contains("locked")) return false; var r = stage.getBoundingClientRect(); return Math.abs(r.top) < 6 && !document.querySelector(".detail:not([hidden])"); }
  var hist = [], lastWheel = 0, armed = true;
  window.addEventListener("wheel", function(e){
    if (root.classList.contains("locked")) { e.preventDefault(); return; }
    if (!captured() || e.ctrlKey) return;
    var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; if (Math.abs(e.deltaX) > Math.abs(d)) d = e.deltaX;
    if (!d) return;
    e.preventDefault();
    var t = now(), a = Math.abs(d);
    if (t - lastWheel > 180){ armed = true; hist.length = 0; }
    lastWheel = t;
    var avg = hist.length ? hist.reduce(function(s, v){ return s + v; }, 0) / hist.length : 0;
    hist.push(a); if (hist.length > 8) hist.shift();
    var impulse = armed && a > avg * 1.35 + 2;
    var sustained = a >= avg * .98 && a >= 8 && t - lastStep >= 1100;
    if (impulse || sustained){ armed = false; userAct(); step(d > 0 ? 1 : -1); }
  }, { passive: false });

  window.addEventListener("keydown", function(e){
    if (e.altKey || e.ctrlKey || e.metaKey || !captured()) return;
    var tg = e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return;
    var k = e.key, dir = 0;
    if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || (k === " " && !(tg && /^(A|BUTTON)$/.test(tg.tagName)))) dir = 1;
    if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") dir = -1;
    if (!dir) return;
    e.preventDefault(); userAct(); step(dir);
  });

  var drag = null;
  function onDown(e){ if (e.button > 0 || root.classList.contains("locked")) return; if (e.target.closest && e.target.closest("a,button")) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId, hero: heroUp }; }
  function onUp(e){
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, wasHero = drag.hero; drag = null;
    if (wasHero){ if (Math.max(Math.abs(dx), Math.abs(dy)) > 40 && e.pointerType !== "mouse") reveal(); else if (Math.abs(dx) > 40 && e.pointerType === "mouse" && !heroPainted) reveal(); return; }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)){ userAct(); step(dx < 0 ? 1 : -1); }
  }
  tour.addEventListener("pointerdown", onDown); window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", function(){ drag = null; });
  if (hero) hero.addEventListener("pointerdown", onDown);
  tour.querySelector(".tour__prev").addEventListener("click", function(){ userAct(); step(-1); });
  tour.querySelector(".tour__next").addEventListener("click", function(){ userAct(); step(1); });
  var enterBtn = hero && hero.querySelector(".hero__enter");
  if (enterBtn) enterBtn.addEventListener("click", function(){ reveal(); });
  document.querySelectorAll("a[data-tour]").forEach(function(a){ a.addEventListener("click", function(e){
    e.preventDefault(); animScroll(stage.getBoundingClientRect().top + window.scrollY, 700);
    setTimeout(function(){ if (heroUp) reveal(); else if (idx !== 0) go(0); }, reduce ? 0 : 720);
  }); });

  /* ---------- autoplay: 4,2 s solo con el slider llenando la pantalla (7.5) ---------- */
  var vis = 0;
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(es){ es.forEach(function(e){ vis = e.intersectionRatio; }); if (vis < .35) stopAuto(); else if (vis >= .65) armAuto(); },
      { threshold: [0, .35, .65, 1] }).observe(stage);
  } else vis = 1;
  function stopAuto(){ clearTimeout(autoT); autoT = 0; }
  function armAuto(){
    stopAuto();
    if (reduce || heroUp || vis < .65 || document.hidden) return;
    autoT = setTimeout(function(){ autoT = 0; if (!heroUp && vis >= .65 && !document.hidden && !busy){ go(idx + 1).then(armAuto); } else armAuto(); }, 4200);
  }
  function userAct(){ if (autoT) armAuto(); }
  document.addEventListener("visibilitychange", function(){ document.hidden ? stopAuto() : armAuto(); });

  /* ---------- partículas: gotas de tinta flotando (sutil) ---------- */
  function motes(cv, count, colorFn, activeFn){
    if (!cv || reduce) return;
    var c = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), P = [], w = 0, h = 0, run = false, t0 = now();
    function size(){ w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; }
    function spawn(p, any){ p.x = Math.random() * w; p.y = any ? Math.random() * h : h + 10; p.r = .8 + Math.random() * 2.4; p.vy = -(6 + Math.random() * 14); p.ph = Math.random() * 6.28; p.a = .12 + Math.random() * .3; p.flake = Math.random() < .35; return p; }
    size(); for (var i = 0; i < count; i++) P.push(spawn({}, true));
    window.addEventListener("resize", size);
    function frame(){
      if (!activeFn()){ run = false; c.clearRect(0, 0, cv.width, cv.height); return; }
      var t = now(), dt = Math.min(.05, (t - t0) / 1000); t0 = t;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); var col = colorFn();
      P.forEach(function(p){
        p.y += p.vy * dt; p.ph += dt * .9; var x = p.x + Math.sin(p.ph) * 8;
        if (p.y < -12) spawn(p, false);
        c.globalAlpha = p.a; c.fillStyle = col; c.beginPath();
        if (p.flake) c.ellipse(x, p.y, p.r * 1.8, p.r * .6, p.ph * .5, 0, 6.283); else c.arc(x, p.y, p.r, 0, 6.283);
        c.fill();
      });
      requestAnimationFrame(frame);
    }
    function wake(){ if (!run && activeFn()){ run = true; t0 = now(); requestAnimationFrame(frame); } }
    setInterval(wake, 500); wake();
  }
  var stageVisible = function(){ var r = stage.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight && !document.hidden; };
  motes(hero && hero.querySelector(".motes--hero"), mq.matches ? 14 : 26, function(){ return "#111"; }, function(){ return heroUp && stageVisible(); });
  motes(tour.querySelector(".motes--tour"), mq.matches ? 12 : 22, function(){ return idx >= 0 && ST[idx].dark ? "#F0EDE5" : "#111"; }, function(){ return !heroUp && stageVisible(); });

  /* ---------- intro: caminata hasta el estudio + zoom-out al hero ---------- */
  var heroPainted = false;
  if (hero) hero.addEventListener("inkpaint", function(){ heroPainted = true; clearTimeout(heroAutoT); });
  function afterIntro(){
    if (window.__heroOpen) window.__heroOpen();
    // disolución automática ~1,5 s después de que termina la entrada del hero, salvo que el usuario esté pintando
    if (!reduce) heroAutoT = setTimeout(function(){ if (!heroPainted && captured()) reveal(); }, 5400);
  }
  var ended = false;
  function endIntro(){
    if (ended) return; ended = true;
    var v = intro && intro.querySelector("video");
    var unlock = function(){ root.classList.remove("locked"); };
    afterIntro();
    if (!intro) { unlock(); return; }
    if (reduce || !intro.animate){ intro.style.display = "none"; unlock(); return; }
    var media = intro.querySelector(".intro__media"), D = 1100, E = "cubic-bezier(.22,.8,.3,1)";
    intro.classList.add("is-out");
    media.animate([{ scale: 1, "--vr": "240%" }, { scale: 1 / 1.4, "--vr": "60%" }], { duration: D, easing: E, fill: "forwards" });
    media.animate([{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: D, easing: "linear", fill: "forwards" });
    intro.animate([{ backgroundColor: "rgba(11,10,12,1)" }, { backgroundColor: "rgba(11,10,12,0)" }], { duration: D * .7, easing: "ease-out", fill: "forwards" });
    if (hero){ hero.style.transformOrigin = "50% 78%"; hero.animate([{ scale: 1.4 }, { scale: 1 }], { duration: D, easing: E }); }
    setTimeout(function(){ intro.style.display = "none"; if (v) { try { v.pause(); } catch(e){} } unlock(); }, D + 40);
  }
  function startIntro(){
    if (!intro || reduce){ if (intro) intro.style.display = "none"; endIntro(); return; }
    try { history.scrollRestoration = "manual"; } catch(e){}
    window.scrollTo(0, 0);
    root.classList.add("locked");
    var v = intro.querySelector("video"), poster = intro.querySelector(".intro__poster"), RATE = 2.5, started = false;
    v.defaultPlaybackRate = RATE; v.playbackRate = RATE;
    setTimeout(endIntro, 12000);
    var fail = function(ms){ return function(){ setTimeout(endIntro, ms); }; };
    v.addEventListener("error", fail(400));
    var src = v.querySelector("source"); if (src) src.addEventListener("error", fail(400));
    v.addEventListener("loadedmetadata", function(){ v.playbackRate = RATE; });
    v.addEventListener("playing", function(){ poster.classList.add("is-gone"); });
    v.addEventListener("timeupdate", function(){ if (v.duration && v.currentTime >= v.duration - .35 * RATE) endIntro(); });
    v.addEventListener("ended", endIntro);
    var play = function(){ if (started || ended) return; started = true; v.playbackRate = RATE;
      var p = v.play(); if (p && p.catch) p.catch(fail(600)); };
    v.addEventListener("canplaythrough", play);
    setTimeout(play, 3500);
    if (v.readyState >= 4) play();
    intro.querySelector(".intro__skip").addEventListener("click", endIntro);
    window.addEventListener("keydown", function(e){ if (e.key === "Escape" && !ended) endIntro(); });
  }

  /* ---------- arranque ---------- */
  if (!hero){ heroUp = false; go(0, true); }
  else { idx = -1; setUI(0); layers[0].classList.add("is-in"); layers[0].style.zIndex = 2; idx = 0; }
  window.addEventListener("resize", function(){ if (idx >= 0) setUI(idx); });
  startIntro();

  // ganchos para pruebas automatizadas
  window.__tour = { go: go, step: step, reveal: reveal, back: backToHero, state: function(){ return { idx: idx, heroUp: heroUp, busy: busy, locked: root.classList.contains("locked") }; } };
})();
