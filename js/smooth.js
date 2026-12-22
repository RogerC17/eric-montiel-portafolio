/* Scroll suave con Lenis — solo escritorio / puntero fino.
   En táctil e iOS se deja el scroll nativo (Lenis sumaría retraso a la inercia). */
(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(pointer: fine) and (hover: hover)");
  if (reduce.matches || !fine.matches || typeof Lenis === "undefined") return;

  var lenis = new Lenis({
    lerp: 0.09,
    wheelMultiplier: 1,
    touchMultiplier: 1,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false,
    anchors: false,
    prevent: function(node){
      return !!(node && node.closest && (node.closest(".menu") || node.closest("[data-lenis-prevent]")));
    }
  });
  window.lenis = lenis;

  if (window.ScrollTrigger){
    lenis.on("scroll", ScrollTrigger.update);
  }

  if (window.gsap){
    gsap.ticker.add(function(t){ lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  } else {
    function raf(time){ lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }

  // anclas internas (#recorrido, #portafolio, …); #top lo maneja top.js
  document.addEventListener("click", function(e){
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (!id || id === "#" || id === "#top") return;
    var el = document.getElementById(id.slice(1));
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, {
      offset: 0,
      duration: 1.15,
      easing: function(t){ return 1 - Math.pow(1 - t, 3); }
    });
    if (history.pushState) history.pushState(null, "", id);
  });

  function shouldStop(){
    return reduce.matches
      || document.documentElement.classList.contains("menu-open")
      || document.body.classList.contains("is-locked")
      || document.documentElement.classList.contains("pl-lock");
  }
  function syncStop(){
    if (shouldStop()) lenis.stop();
    else lenis.start();
  }
  if (reduce.addEventListener) reduce.addEventListener("change", syncStop);
  else if (reduce.addListener) reduce.addListener(syncStop);
  if (window.MutationObserver){
    new MutationObserver(syncStop).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(syncStop).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
})();
