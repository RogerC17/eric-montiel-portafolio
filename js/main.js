(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined";
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger, Flip); }
  var EASE = "power3.out";

  /* 1. ENTRADA: contorno violeta + revelado por máscara (≈1100 ms, una vez por visita) */
  function intro(){
    var seen = false;
    try { seen = sessionStorage.getItem("em-intro") === "1"; } catch(e){}
    if (!hasGsap || reduce || seen) return;
    try { sessionStorage.setItem("em-intro","1"); } catch(e){}
    var rect = document.querySelector(".hero__outline rect");
    var box = document.querySelector(".hero__outline").getBoundingClientRect();
    var len = Math.ceil(2 * (box.width + box.height)) + 4; // trazo sin escalar: longitud en px reales
    var tl = gsap.timeline({ defaults:{ ease: EASE } });
    tl.set(rect, { strokeDasharray: len, strokeDashoffset: len })
      .from(".hero__title .word", { yPercent: 105, duration: .7, stagger: .09 }, 0)
      .to(rect, { strokeDashoffset: 0, duration: .75, ease: "power2.inOut" }, .05)
      .from(".hero__frame", { clipPath: "inset(100% 0% 0% 0%)", duration: .65, ease: "power4.inOut" }, .4)
      .from(".hero__tape", { autoAlpha: 0, y: -12, rotate: -14, duration: .3 }, .85)
      .from([".hero__kicker", ".hero__lead", ".hero__ctas", ".hero__cap"], { autoAlpha: 0, y: 16, duration: .45, stagger: .05 }, .35)
      .from(".hero__sheet", { xPercent: 40, rotate: 4, autoAlpha: 0, duration: .6 }, .45)
      .from(".hero__sheet path, .hero__sheet circle", { strokeDashoffset: function(i, el){ var l = el.getTotalLength(); el.style.strokeDasharray = l; return l; }, duration: .55, stagger: .02, ease: "power2.out" }, .6);
    // contenido utilizable de inmediato: los botones no esperan a que termine la secuencia
    tl.duration() > 1.25 && tl.timeScale(tl.duration() / 1.2);
  }

  /* 2. Scroll: apariciones suaves y parallax leve del nombre (sin capturar el scroll) */
  function scrollFx(){
    if (!hasGsap || reduce) return;
    ScrollTrigger.batch(".card, [data-reveal]", {
      start: "top 90%", once: true,
      onEnter: function(els){ gsap.fromTo(els, { y: 32, autoAlpha: .001 }, { y: 0, autoAlpha: 1, duration: .4, ease: EASE, stagger: .06, overwrite: true }); }
    });
  }

  /* 3. Galería → detalle con apertura continua (Flip, 450 ms) */
  function gallery(){
    var dlg = document.getElementById("detail");
    var dFrame = dlg.querySelector(".detail__frame");
    var info = dlg.querySelector(".detail__info");
    var lastBtn = null, lastFrame = null;

    function open(btn){
      lastBtn = btn; lastFrame = btn.querySelector(".card__frame");
      dlg.querySelector(".detail__num").textContent = "P-" + btn.dataset.project;
      dlg.querySelector(".detail__title").textContent = btn.dataset.title;
      dlg.querySelector(".detail__tag").textContent = btn.dataset.tag + " · por confirmar";
      var state = hasGsap && !reduce ? Flip.getState(lastFrame) : null;
      dFrame.setAttribute("data-flip-id", lastFrame.getAttribute("data-flip-id"));
      dlg.hidden = false; document.body.classList.add("is-locked");
      if (state){
        Flip.from(state, { targets: dFrame, duration: .45, ease: "power3.inOut", absolute: true, zIndex: 90 });
        gsap.fromTo(dlg.querySelector(".detail__backdrop"), { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 });
        gsap.fromTo(info.children, { autoAlpha: .001, y: 16 }, { autoAlpha: 1, y: 0, duration: .3, stagger: .04, delay: .2, ease: EASE });
        gsap.fromTo([dlg.querySelector(".detail__panel")], { backgroundColor: "rgba(17,17,17,0)", borderColor: "rgba(51,51,51,0)" }, { backgroundColor: "rgba(17,17,17,1)", borderColor: "rgba(51,51,51,1)", duration: .3 });
      }
      dlg.querySelector(".detail__x").focus({ preventScroll: true });
    }
    function close(){
      if (dlg.hidden) return;
      var state = hasGsap && !reduce ? Flip.getState(dFrame) : null;
      dlg.hidden = true; document.body.classList.remove("is-locked");
      if (state && lastFrame){
        Flip.from(state, { targets: lastFrame, duration: .4, ease: "power3.inOut", absolute: true, zIndex: 90 });
      }
      if (lastBtn) lastBtn.focus({ preventScroll: true });
    }
    document.querySelectorAll(".card__btn").forEach(function(b){ b.addEventListener("click", function(){ open(b); }); });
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
    window.__emOpen = function(i){ open(document.querySelectorAll(".card__btn")[i || 0]); };
  }

  /* 4. Boceto → stencil → piel (pestañas etiquetadas, 300–600 ms) */
  function processToggle(){
    var stage = document.getElementById("pr-stage");
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".pr-controls [role=tab]"));
    var copy = {
      boceto: ["Boceto", "Primero dibujo la idea a mano y ajustamos composición y tamaño."],
      stencil: ["Stencil", "Paso las líneas limpias al papel de transferencia: es la guía exacta sobre tu piel."],
      piel: ["Piel", "Tatúo siguiendo el stencil. Aquí irá la foto real del resultado."]
    };
    function select(tab, focus){
      var s = tab.dataset.state;
      if (stage.dataset.state === s) return;
      tabs.forEach(function(t){ var on = t === tab; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      stage.setAttribute("aria-labelledby", tab.id);
      stage.dataset.state = s;
      stage.querySelector(".pr-cap-state").textContent = copy[s][0];
      stage.querySelector(".pr-cap-text").textContent = copy[s][1];
      if (focus) tab.focus();
      if (!hasGsap || reduce) return;
      if (s === "boceto"){
        var b = stage.querySelector(".pr-svg--boceto");
        gsap.fromTo(b, { autoAlpha: 0 }, { autoAlpha: 1, duration: .25 });
        b.querySelectorAll("path,circle").forEach(function(p){ var l = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: .55, ease: "power1.inOut" }); });
      } else if (s === "stencil"){
        var st = stage.querySelector(".pr-svg--stencil");
        gsap.fromTo(st, { autoAlpha: 0, x: 6, y: -4 }, { autoAlpha: 1, x: 0, y: 0, duration: .45, ease: EASE });
        st.querySelectorAll("path,circle").forEach(function(p){ var l = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: .5, ease: "power2.out" }); });
      } else {
        gsap.fromTo(stage.querySelector(".pr-skin"), { autoAlpha: 1, clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)", duration: .55, ease: "power3.inOut" });
        gsap.fromTo(stage.querySelector(".pr-svg--piel"), { autoAlpha: 0, scale: 1.04 }, { autoAlpha: 1, scale: 1, duration: .5, ease: EASE, transformOrigin: "50% 50%" });
      }
      gsap.fromTo(stage.querySelector(".pr-caption"), { autoAlpha: .3, y: 6 }, { autoAlpha: 1, y: 0, duration: .3 });
    }
    tabs.forEach(function(t, i){
      t.addEventListener("click", function(){ select(t); });
      t.addEventListener("keydown", function(e){
        var n = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") n = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") n = tabs[0];
        if (e.key === "End") n = tabs[tabs.length - 1];
        if (n){ e.preventDefault(); select(n, true); }
      });
    });
    window.__emState = function(s){ tabs.forEach(function(t){ if (t.dataset.state === s) select(t); }); };
  }

  scrollFx(); gallery(); processToggle();
})();
