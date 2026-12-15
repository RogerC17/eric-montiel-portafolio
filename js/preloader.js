/* Precarga con el símbolo de Eric Montiel — Propuesta 0.11
   El contorno violeta (papel de transferencia) se traza según la carga REAL de la portada (fuentes + recortes del hero);
   al completarse, la tinta rellena el símbolo y se retira en manchas para revelar la portada.
   Una vez por sesión · se puede saltar (botón, clic o Esc) · sin movimiento reducido no se muestra · tope duro de espera. */
(function(){
  "use strict";
  var root = document.documentElement, pl = document.getElementById("preloader");
  if (!pl) return;
  if (!root.classList.contains("pl-on")){ pl.parentNode.removeChild(pl); return; }
  try { sessionStorage.setItem("em-pl", "1"); } catch(e){}
  root.classList.add("pl-lock");
  var line = pl.querySelector(".pl__line"), count = pl.querySelector(".pl__count"), skip = pl.querySelector(".pl__skip");
  var inert = Array.prototype.slice.call(document.querySelectorAll("header, main, footer, .skip"));
  inert.forEach(function(el){ el.setAttribute("inert", ""); });
  var openGate; window.__heroGate = new Promise(function(r){ openGate = r; }); // la entrada de tinta del hero espera a la revelación

  /* progreso real: fuentes + cada recorte del hero */
  var total = 1, done = 0, real = 0;
  function tick(){ done++; real = Math.min(1, done / total); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tick, tick); else tick();
  function watchImgs(){
    var imgs = Array.prototype.slice.call(document.querySelectorAll(".scene img"));
    total += imgs.length;
    imgs.forEach(function(im){
      if (im.complete && im.naturalWidth) tick();
      else { im.addEventListener("load", tick, { once: true }); im.addEventListener("error", tick, { once: true }); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchImgs); else watchImgs();

  var t0 = performance.now(), last = t0, p = 0, phase = 0, over = false, raf = 0;
  var DRAW_MIN = 0.7, CAP = 6500;      // dibujo mínimo (s) y tope duro de espera (ms)
  function frame(now){
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var target = (now - t0 > CAP) ? 1 : real;
    if (target >= 1) openGate(); // la portada ya puede preparar su entrada (corre bajo el telón)
    if (p < target) p = Math.min(target, p + dt / DRAW_MIN);
    var e = p < 1 ? 1 - Math.pow(1 - p, 2.2) : 1;
    line.style.strokeDashoffset = (1 - e).toFixed(4);
    count.textContent = Math.round(p * 100) + "%";
    if (p >= 1 && !phase){
      phase = 1; pl.classList.add("is-fill"); openGate(); // la entrada de tinta del hero arranca junto con el relleno
      setTimeout(function(){ finish(false); }, 560);
    }
    if (!over) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  function finish(fast){
    if (over) return; over = true;
    cancelAnimationFrame(raf);
    pl.classList.add(fast ? "is-skip" : "is-exit");
    openGate();
    setTimeout(function(){
      if (pl.parentNode) pl.parentNode.removeChild(pl);
      root.classList.remove("pl-on", "pl-lock");
      inert.forEach(function(el){ el.removeAttribute("inert"); });
    }, fast ? 340 : 780);
  }
  skip.addEventListener("click", function(e){ e.stopPropagation(); finish(true); });
  pl.addEventListener("click", function(){ finish(true); });
  document.addEventListener("keydown", function(e){ if (!over && (e.key === "Escape" || e.key === "Esc")) finish(true); });
  skip.focus({ preventScroll: true });
})();
