/* Pared de obra — Eric Montiel · Propuesta 0.10
   Galería interactiva sobre una pared de estudio: fotos impresas en fila + archivo de carpetas en la repisa.
   Cada pieza se puede «sacar» del archivo: la foto sube y se despliega, y detrás asoma su stencil de referencia.
   Fotos reales de @ericxmontiel; los stencils son conversiones a líneas de esas fotos; la pared es una imagen generada con IA. */
(function(){
  "use strict";
  var sec = document.getElementById("portafolio");
  if (!sec || !sec.classList.contains("rw")) return;
  var vp = sec.querySelector(".rw__vp"), stage = sec.querySelector(".rw__stage");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 1600, H = 893, BASE = "assets/pared/";
  var PIECES = [
    { slug: "sirena",  name: "Sirena",           style: "Ilustrativo",        meta: "ILUSTRATIVO · OBRA REAL · @ERICXMONTIEL", alt: "Tatuaje real de Eric: sirena ilustrativa" },
    { slug: "espalda", name: "Ornamental",       style: "Blackwork",          meta: "BLACKWORK · ESPALDA · OBRA REAL · @ERICXMONTIEL", alt: "Tatuaje real de Eric: pieza ornamental en blackwork en la espalda" },
    { slug: "aries",   name: "Aries",            style: "Ilustrativo",        meta: "ILUSTRATIVO · OBRA REAL · @ERICXMONTIEL", alt: "Tatuaje real de Eric: mujer con cuernos de Aries y un gato" },
    { slug: "manga",   name: "Brazo en negro",   style: "Blackwork",          meta: "BLACKWORK · BRAZO · OBRA REAL · @ERICXMONTIEL", alt: "Tatuaje real de Eric: brazo trabajado en blackwork" },
    { slug: "timon",   name: "Timón y marinero", style: "Ilustrativo",        meta: "ILUSTRATIVO · OBRA REAL · @ERICXMONTIEL", alt: "Tatuaje real de Eric: timón con marinero y rosa" },
    { slug: "maneki",  name: "Maneki-neko",      style: "Ilustrativo · Color", meta: "ILUSTRATIVO · COLOR · OBRA REAL · @ERICXMONTIEL", alt: "Tatuaje real de Eric: maneki-neko a color" },
    { slug: "chica",   name: "Chica manga",      style: "Diseño · Ilustrativo", meta: "DISEÑO · OBRA REAL · @ERICXMONTIEL", alt: "Diseño real de Eric: chica estilo manga en negro y salmón" }
  ];
  var N = PIECES.length;
  var row = sec.querySelector(".rw__track"), cap = sec.querySelector(".rw__cap"), shelf = sec.querySelector(".rw__shelf");
  var tip = sec.querySelector(".rw__tip"), pull = sec.querySelector(".rw__pull"), pp = pull.querySelector(".rw__pp"), ppImg = pp.querySelector("img");
  var st = pull.querySelector(".rw__st"), stImg = st.querySelector("img");
  var tb = sec.querySelector(".rw__title"), card = sec.querySelector(".rw__card");
  var bWall = sec.querySelector('[data-view="pared"]'), bArch = sec.querySelector('[data-view="archivo"]');
  var L = { s: 1, vl: 0, vr: W, vt: 0, vb: H, narrow: false };
  var focus = 0, out = -1, busy = false, loaded = false;
  var rnd = function(i, k){ var x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

  /* ---------- construir fila y archivo ---------- */
  var prints = PIECES.map(function(p, i){
    var b = document.createElement("button");
    b.type = "button"; b.className = "rw__print"; b.setAttribute("aria-label", p.name + ", " + p.style);
    b.style.setProperty("--r", ((rnd(i, 1) - 0.5) * 5).toFixed(2) + "deg");
    b.innerHTML = '<span class="rw__paper"><img alt="" data-src="' + BASE + p.slug + '-s.webp" width="240" height="300" decoding="async"></span><i class="rw__' + (i % 3 ? "tape" : "pin") + '"></i>';
    b.addEventListener("click", function(){ if (moved) return; if (i === focus && out < 0) pullOut(i); else { setFocus(i); if (out >= 0) swap(i); } });
    row.appendChild(b); return b;
  });
  var KINDS = ["kraft", "binder", "env"], spines = [];
  // 7 carpetas reales al centro (visibles también en pantallas estrechas) y carpetas lisas de relleno a los lados
  var SW = 38, GAP = 7, realW = N * SW + (N - 1) * GAP, x0 = W / 2 - realW / 2;
  PIECES.forEach(function(p, i){
    var b = document.createElement("button");
    b.type = "button"; b.className = "rw__spine rw__spine--" + KINDS[i % 3];
    b.setAttribute("aria-label", p.name + " · " + p.style);
    var h = 132 + Math.round(rnd(i, 2) * 26);
    b.style.cssText = "left:" + Math.round(x0 + i * (SW + GAP)) + "px;width:" + SW + "px;height:" + h + "px;--lean:" + ((rnd(i, 3) - 0.5) * 2.4).toFixed(2) + "deg";
    b.innerHTML = '<span class="rw__lbl">' + p.name.toUpperCase() + " · " + p.style.toUpperCase() + "</span>";
    b.addEventListener("click", function(){ if (out === i) putBack(); else if (out >= 0) swap(i); else pullOut(i); });
    b.addEventListener("mouseenter", function(){ showTip(i); });
    b.addEventListener("focus", function(){ showTip(i); });
    b.addEventListener("mouseleave", hideTip); b.addEventListener("blur", hideTip);
    shelf.appendChild(b); spines.push({ el: b, x: x0 + i * (SW + GAP), w: SW, h: h });
  });
  function pad(xStart, dir, count){
    var x = xStart;
    for (var k = 0; k < count; k++){
      var w = 22 + Math.round(rnd(k + (dir > 0 ? 40 : 80), 4) * 20), h = 118 + Math.round(rnd(k + (dir > 0 ? 40 : 80), 5) * 40);
      if (dir < 0) x -= w + 5;
      var d = document.createElement("span");
      d.className = "rw__spine rw__spine--plain rw__spine--" + ["binder", "kraft", "env", "binder"][k % 4];
      d.setAttribute("aria-hidden", "true");
      d.style.cssText = "left:" + Math.round(x) + "px;width:" + w + "px;height:" + h + "px;--lean:" + ((rnd(k, 6) - 0.5) * 3).toFixed(2) + "deg";
      shelf.appendChild(d);
      if (dir > 0) x += w + 5;
    }
  }
  pad(x0 - 5, -1, 12); pad(x0 + realW + 5, 1, 12);

  /* ---------- encaje en la pantalla: lienzo 1600×893 a «cover», centrado ---------- */
  function layout(){
    var vw = vp.clientWidth, vh = vp.clientHeight;
    var s = Math.max(vw / W, vh / H), ox = (vw - W * s) / 2, oy = (vh - H * s) / 2;
    L.s = s; L.vl = Math.max(0, -ox / s); L.vr = Math.min(W, W - L.vl); L.vt = Math.max(0, -oy / s); L.vb = Math.min(H, H - L.vt);
    L.narrow = (L.vr - L.vl) < 820;
    stage.style.transform = "translate(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
    stage.style.setProperty("--rwl", L.vl.toFixed(1) + "px"); stage.style.setProperty("--rwr", L.vr.toFixed(1) + "px");
    var nav = document.querySelector(".nav"), nh = nav ? nav.offsetHeight / s : 0;
    stage.style.setProperty("--rwt", (L.vt + nh).toFixed(1) + "px"); // zona segura bajo la barra fija
    stage.style.setProperty("--rwb", L.vb.toFixed(1) + "px");
    stage.style.setProperty("--rwm", ((L.vl + L.vr) / 2).toFixed(1) + "px");
    sec.classList.toggle("rw--narrow", L.narrow);
    sec.classList.toggle("rw--wide", !L.narrow && L.vb < 875); // pantallas muy anchas: el borde inferior se recorta
    // en pantallas estrechas solo se muestran las carpetas que caben
    spines.forEach(function(sp){ sp.el.hidden = false; });
    shelf.querySelectorAll(".rw__spine--plain").forEach(function(d){ var x = parseFloat(d.style.left), w = parseFloat(d.style.width); d.style.display = (x < L.vl + 4 || x + w > L.vr - 4) ? "none" : ""; });
    placeRow(true);
    if (out >= 0) placePull();
  }
  function pullRect(){
    var m = (L.vl + L.vr) / 2;
    return L.narrow ? { x: m - 110 - 30, y: 208, w: 220, h: 271, off: 60 } : { x: m - 130 - 60, y: 120, w: 260, h: 320, off: 120 };
  }
  function placePull(){ var r = pullRect(); [pp, st].forEach(function(el){ el.style.left = r.x + "px"; el.style.top = r.y + "px"; el.style.width = r.w + "px"; el.style.height = r.h + "px"; }); st.style.setProperty("--off", r.off + "px"); }

  /* ---------- fila de fotos ---------- */
  var STEP = 120 + 9;
  function placeRow(instant){
    var m = (L.vl + L.vr) / 2;
    if (instant) row.style.transition = "none";
    row.style.transform = "translateX(" + (m - 60 - focus * STEP).toFixed(1) + "px)";
    if (instant){ row.offsetWidth; row.style.transition = ""; }
    prints.forEach(function(b, i){ b.classList.toggle("is-focus", i === focus); b.tabIndex = i === focus ? 0 : -1; });
    var p = PIECES[focus]; cap.innerHTML = "<b>" + p.name + "</b> " + p.style;
  }
  function setFocus(i){ focus = (i + N) % N; placeRow(false); }

  // arrastre: un paso por gesto; rueda horizontal: un paso por gesto (la rueda vertical sigue moviendo la página)
  var dragX = null, moved = false, wheelLock = 0;
  row.parentNode.addEventListener("pointerdown", function(e){ dragX = e.clientX; moved = false; });
  window.addEventListener("pointermove", function(e){
    if (dragX === null || moved) return;
    var dx = e.clientX - dragX;
    if (Math.abs(dx) > 36){ moved = true; setFocus(focus + (dx < 0 ? 1 : -1)); }
  });
  window.addEventListener("pointerup", function(){ dragX = null; setTimeout(function(){ moved = false; }, 0); });
  row.parentNode.addEventListener("wheel", function(e){
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 6) return;
    e.preventDefault();
    var now = performance.now(); if (now < wheelLock) { wheelLock = now + 220; return; }
    wheelLock = now + 450; setFocus(focus + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });
  sec.addEventListener("keydown", function(e){
    if (e.key === "ArrowRight" || e.key === "ArrowLeft"){
      if (out >= 0) swap((out + (e.key === "ArrowRight" ? 1 : -1) + N) % N);
      else { setFocus(focus + (e.key === "ArrowRight" ? 1 : -1)); if (sec.contains(document.activeElement) && document.activeElement.classList.contains("rw__print")) prints[focus].focus({ preventScroll: true }); }
      e.preventDefault();
    } else if (e.key === "Escape" && out >= 0){ putBack(); }
  });

  /* ---------- tooltip de las carpetas ---------- */
  function showTip(i){ var sp = spines[i]; tip.textContent = PIECES[i].name + " — " + PIECES[i].style; tip.style.left = (sp.x + sp.w / 2) + "px"; tip.style.top = (742 - sp.h - 46) + "px"; tip.classList.add("on"); }
  function hideTip(){ tip.classList.remove("on"); }

  /* ---------- sacar / guardar una pieza ---------- */
  var EASE_OUT = "cubic-bezier(.3,.7,.2,1)", EASE_IN = "cubic-bezier(.5,0,.75,.3)";
  function fill(i){
    var p = PIECES[i];
    ppImg.src = BASE + p.slug + "-l.webp"; ppImg.alt = p.alt;
    stImg.src = BASE + p.slug + "-st.webp";
    tb.querySelector(".rw__tstyle").textContent = p.style;
    tb.querySelector(".rw__tname").textContent = p.name;
    tb.querySelector(".rw__tmeta").textContent = p.meta;
    card.querySelector("img").src = BASE + p.slug + "-s.webp";
    card.querySelector(".rw__cname").textContent = p.name;
    card.querySelector(".rw__cstyle").textContent = p.style;
    spines.forEach(function(sp, k){ sp.el.classList.toggle("is-out", k === i); sp.el.setAttribute("aria-pressed", k === i ? "true" : "false"); });
  }
  function fromSpine(i){ var sp = spines[i], r = pullRect();
    return "translate(" + (sp.x - r.x).toFixed(1) + "px," + (742 - sp.h - r.y).toFixed(1) + "px) scale(" + (sp.w / r.w).toFixed(3) + "," + (sp.h / r.h).toFixed(3) + ")"; }
  function anim(el, kf, ms, ease){ if (reduce || !el.animate) return Promise.resolve(); return el.animate(kf, { duration: ms, easing: ease, fill: "both" }).finished.catch(function(){}); }
  function pullOut(i){
    if (busy) return; busy = true; out = i; setFocus(i); fill(i); placePull();
    sec.classList.add("is-pulled"); pull.hidden = false; tb.hidden = false; card.hidden = false;
    setView("pulled");
    st.style.transform = "none";
    anim(pp, [{ transform: fromSpine(i), filter: "brightness(.3)", opacity: .6 }, { transform: "none", filter: "brightness(1)", opacity: 1 }], 820, EASE_OUT)
      .then(function(){ return slideStencil(true); })
      .then(function(){ busy = false; pp.focus({ preventScroll: true }); });
  }
  function slideStencil(show){
    var outT = "translateX(var(--off)) rotate(2.5deg)";
    st.style.transform = "";
    return anim(st, show ? [{ transform: "none" }, { transform: outT }] : [{ transform: outT }, { transform: "none" }], show ? 480 : 260, show ? EASE_OUT : EASE_IN)
      .then(function(){ st.classList.toggle("is-out", show); });
  }
  function swap(i){
    if (busy || i === out) return;
    out = i; setFocus(i); fill(i);
    if (!reduce && pp.animate){ pp.animate([{ opacity: .4, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE_OUT }); }
  }
  function putBack(){
    if (busy || out < 0) return; busy = true;
    var i = out;
    slideStencil(false).then(function(){
      return anim(pp, [{ transform: "none", filter: "brightness(1)", opacity: 1 }, { transform: fromSpine(i), filter: "brightness(.3)", opacity: .6 }], 520, EASE_IN);
    }).then(function(){
      pull.hidden = true; tb.hidden = true; card.hidden = true; sec.classList.remove("is-pulled");
      pp.getAnimations && pp.getAnimations().forEach(function(a){ a.cancel(); });
      st.getAnimations && st.getAnimations().forEach(function(a){ a.cancel(); });
      st.classList.remove("is-out");
      spines[i].el.classList.remove("is-out"); spines[i].el.setAttribute("aria-pressed", "false");
      out = -1; busy = false; setView(lastView); spines[i].el.focus({ preventScroll: true });
    });
  }
  pp.addEventListener("click", putBack);
  card.querySelector(".rw__prev").addEventListener("click", function(){ swap((out - 1 + N) % N); });
  card.querySelector(".rw__next").addEventListener("click", function(){ swap((out + 1) % N); });

  /* ---------- vistas: Pared / Archivo ---------- */
  var lastView = "pared";
  function setView(v){
    if (v !== "pulled") lastView = v;
    sec.dataset.view = v;
    bWall.setAttribute("aria-pressed", v === "pared" ? "true" : "false");
    bArch.setAttribute("aria-pressed", v === "archivo" ? "true" : "false");
  }
  bWall.addEventListener("click", function(){ if (out >= 0) { lastView = "pared"; putBack(); } else setView("pared"); });
  bArch.addEventListener("click", function(){ if (out >= 0) return; setView("archivo"); });
  setView("pared");

  /* ---------- carga diferida de la sección ---------- */
  function load(){
    if (loaded) return; loaded = true;
    var wall = sec.querySelector(".rw__wall");
    if (wall && wall.dataset.srcset){ wall.sizes = Math.round(W * L.s) + "px"; wall.srcset = wall.dataset.srcset; }
    sec.querySelectorAll("img[data-src]").forEach(function(im){ im.src = im.getAttribute("data-src"); im.removeAttribute("data-src"); });
    sec.classList.add("is-loaded");
  }
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(es, io){ if (es.some(function(e){ return e.isIntersecting; })){ load(); io.disconnect(); } }, { rootMargin: "120% 0px" }).observe(sec);
  } else load();
  window.addEventListener("resize", layout);
  layout();
  window.__rw = { pull: pullOut, back: putBack, state: function(){ return { focus: focus, out: out, busy: busy, view: sec.dataset.view, s: L.s, vl: L.vl, vr: L.vr, narrow: L.narrow }; } };
})();
