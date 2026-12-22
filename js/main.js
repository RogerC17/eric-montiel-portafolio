(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined";
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger); }
  var EASE = "power3.out";

  /* 1. Apariciones suaves de secciones (sin capturar el scroll) */
  function scrollFx(){
    if (!hasGsap || reduce) return;
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%", once: true,
      onEnter: function(els){ gsap.fromTo(els, { y: 32, autoAlpha: .001 }, { y: 0, autoAlpha: 1, duration: .4, ease: EASE, stagger: .06, overwrite: true }); }
    });
  }

  /* 2. Portafolio: tarjetas con fotos reales, reveladas al hacer scroll (escalonado de 140 ms) */
  function cards(){
    var els = Array.prototype.slice.call(document.querySelectorAll(".pc"));
    if (reduce || !("IntersectionObserver" in window)){ els.forEach(function(e){ e.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function(es){
      var batch = es.filter(function(e){ return e.isIntersecting; }).map(function(e){ return e.target; });
      batch.sort(function(a, b){ return els.indexOf(a) - els.indexOf(b); });
      batch.forEach(function(el, k){ el.style.transitionDelay = (k * 140) + "ms"; el.classList.add("is-in"); io.unobserve(el);
        setTimeout(function(){ el.style.transitionDelay = ""; }, 900 + k * 140); });
    }, { threshold: .18, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function(e){ io.observe(e); });
  }

  /* 3. Galería → detalle con apertura continua (Flip, 450 ms) */
  function gallery(){
    var dlg = document.getElementById("detail");
    if (!dlg) return;
    var dFrame = dlg.querySelector(".detail__frame"), dImg = dlg.querySelector(".detail__img");
    var info = dlg.querySelector(".detail__info");
    var lastBtn = null, lastFrame = null;
    function open(btn){
      lastBtn = btn; lastFrame = btn.querySelector(".card__frame");
      dlg.querySelector(".detail__num").textContent = "P-" + btn.dataset.project;
      dlg.querySelector(".detail__title").textContent = btn.dataset.title;
      dlg.querySelector(".detail__tag").textContent = btn.dataset.tag;
      dImg.src = btn.dataset.img; dImg.alt = btn.dataset.alt || "";
      var state = hasGsap && !reduce ? Flip.getState(lastFrame) : null;
      dFrame.setAttribute("data-flip-id", lastFrame.getAttribute("data-flip-id"));
      dlg.hidden = false; document.body.classList.add("is-locked");
      if (state){
        Flip.from(state, { targets: dFrame, duration: .45, ease: "power3.inOut", absolute: true, zIndex: 90 });
        gsap.fromTo(dlg.querySelector(".detail__backdrop"), { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 });
        gsap.fromTo(info.children, { autoAlpha: .001, y: 16 }, { autoAlpha: 1, y: 0, duration: .3, stagger: .04, delay: .2, ease: EASE });
      }
      dlg.querySelector(".detail__x").focus({ preventScroll: true });
    }
    function close(){
      if (dlg.hidden) return;
      var state = hasGsap && !reduce ? Flip.getState(dFrame) : null;
      dlg.hidden = true; document.body.classList.remove("is-locked");
      if (state && lastFrame) Flip.from(state, { targets: lastFrame, duration: .4, ease: "power3.inOut", absolute: true, zIndex: 90 });
      if (lastBtn) lastBtn.focus({ preventScroll: true });
    }
    document.querySelectorAll(".pc .card__btn").forEach(function(b){ b.addEventListener("click", function(){ open(b); }); });
    dlg.querySelectorAll("[data-close]").forEach(function(el){ el.addEventListener("click", close); });
    document.addEventListener("keydown", function(e){
      if (dlg.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab"){
        var f = dlg.querySelectorAll("a[href], button");
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
      }
    });
    window.__emOpen = function(i){ open(document.querySelectorAll(".pc .card__btn")[i || 0]); };
  }

  /* 4. Pausar animaciones infinitas fuera de pantalla (menos trabajo en el compositor al scrollear) */
  function pauseOffscreen(){
    if (!("IntersectionObserver" in window)) return;
    var sels = [".ticker__track", ".lg--anim", ".st__rings", ".walk__end"];
    var nodes = [];
    sels.forEach(function(s){ Array.prototype.push.apply(nodes, document.querySelectorAll(s)); });
    if (!nodes.length) return;
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ e.target.classList.toggle("is-offscreen", !e.isIntersecting); });
    }, { rootMargin: "12% 0px", threshold: 0 });
    nodes.forEach(function(n){ io.observe(n); });
  }

  scrollFx(); cards(); pauseOffscreen();
})();

