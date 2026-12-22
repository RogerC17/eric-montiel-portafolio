/* 0.17 · volver arriba: logo del header, símbolo del pie y «Volver arriba».
   El destino #top es el header fijo, así que el salto nativo no mueve la página: se hace scroll a 0.
   Con Lenis (escritorio) se usa lenis.scrollTo; en táctil, scroll nativo. */
(function(){
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function toTop(){
    var smooth = !reduce.matches;
    if (window.lenis && typeof window.lenis.scrollTo === "function") {
      window.lenis.scrollTo(0, {
        immediate: !smooth,
        duration: smooth ? 1.1 : 0,
        easing: function(t){ return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      });
    } else if (window.gsap && window.ScrollToPlugin) {
      gsap.to(window, { duration: smooth ? 1.1 : 0, scrollTo: 0, ease: "power3.inOut" });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: smooth ? "smooth" : "auto" });
    }
  }
  document.addEventListener("click", function(e){
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href="#top"]');
    if (!a) return;
    e.preventDefault();
    toTop();
    if (location.hash === "#top") history.replaceState(null, "", location.pathname + location.search);
    /* foco al inicio para teclado y lectores de pantalla, sin volver a desplazar */
    var wm = document.querySelector(".wordmark");
    if (wm && a !== wm) { try { wm.focus({ preventScroll: true }); } catch (x) {} }
  });
  /* si se entra con la URL terminada en #top, también arriba */
  if (location.hash === "#top") window.addEventListener("load", function(){ window.scrollTo(0, 0); });
})();
