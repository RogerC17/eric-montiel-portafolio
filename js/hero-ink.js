/* Hero «Tinta que revela» — Eric Montiel · Propuesta 0.2
   Metaballs WebGL2: manchas de las esquinas + rastro del cursor sumados en un FBO a 1/4 de resolución,
   umbral 0.5 con smoothstep + fwidth. Dentro de la tinta aparece un segundo texto (canvas 2D). */
(function(){
  "use strict";
  var hero = document.getElementById("hero");
  if (!hero) return;
  var root = document.documentElement;
  var copy = hero.querySelector(".copy");
  var scene = hero.querySelector(".scene");
  var title = hero.querySelector(".title");
  var l1 = title.querySelector(".l1"), l2 = title.querySelector(".l2");
  var tagEl = hero.querySelector(".tag");
  var ctas = hero.querySelector(".cta-layer");
  var ring = hero.querySelector(".ring");
  var canvas = document.getElementById("ink");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  // móvil / pantallas estrechas: WebGL más liviano (menos resolución y un shader simple que compila rápido)
  var LITE = coarse || Math.min(window.innerWidth, screen.width || 9999) < 820;

  var FW = 1440, FH = 968;
  var L = { s: 1, ox: 0, oy: 0, bs: 1, vw: 0, vh: 0, portrait: false };

  /* ---------- extrusión del titular: 66 sombras duras ---------- */
  (function(){
    var sh = [];
    for (var i = 1; i <= 22; i++){
      var x = -0.0028 * i, y = 0.0088 * i;
      sh.push(x.toFixed(4) + "em " + y.toFixed(4) + "em 0 #111");
      sh.push((x - 0.03).toFixed(4) + "em " + y.toFixed(4) + "em 0 #111");
      sh.push((x + 0.03).toFixed(4) + "em " + (y + 0.01).toFixed(4) + "em 0 #111");
    }
    title.style.setProperty("--extrude", sh.join(","));
  })();

  /* ---------- layout: marco 1440×968 escalado ---------- */
  function layout(){
    var vw = hero.clientWidth, vh = hero.clientHeight;
    L.vw = vw; L.vh = vh;
    L.portrait = vw < 820 || vh > vw * 1.05;
    hero.classList.toggle("portrait", L.portrait);
    var s, ox, oy, n;
    if (!L.portrait){
      s = Math.max(vw / FW * 0.88, vh / FH);
      s = Math.min(s, vw / FW);   // 0.13: en pantallas casi cuadradas (p. ej. 1024×768) el marco no se sale por los lados
      ox = (vw - FW * s) / 2;
      oy = Math.min(0, vh - FH * s) * 0.3;
      n = Math.min(1, Math.max(0.7, s));
      L.bs = s;
      hero.style.removeProperty("--ptop"); hero.style.removeProperty("--ctaTop"); hero.style.removeProperty("--creditTop");
    } else {
      n = Math.min(1, Math.max(0.62, vw / 760));
      L.bs = Math.min(0.75, vw * 0.6 / 411) * 0.9;
      // retrato: titular arriba · Eric y 3 diseños flotando en el centro · placa compacta abajo
      hero.style.setProperty("--ptop", Math.round(Math.max(78, Math.min(110, vh * 0.1))) + "px");
      var ab = 0, e = l2; ab = l2.offsetHeight; while (e && e !== hero){ ab += e.offsetTop; e = e.offsetParent; }
      var plateH = ctas.offsetHeight, plateTop = vh - 30 - plateH;
      hero.style.setProperty("--plateH", plateH + "px");
      var avail = Math.max(plateTop - ab - 14, vh * 0.22);
      s = Math.min(avail / 600, vw / 830);           // región útil: Eric + 3 diseños (x ≈ 585–1400, y 368–968)
      ox = vw / 2 - 994 * s;
      oy = ab + 6 + (avail - 600 * s) / 2 - 368 * s;
    }
    L.s = s; L.ox = ox; L.oy = oy;
    hero.style.setProperty("--s", s);
    hero.style.setProperty("--ox", ox + "px");
    hero.style.setProperty("--oy", oy + "px");
    hero.style.setProperty("--ring", Math.max(46, 70 * Math.min(s, 1.2)) + "px");
    root.style.setProperty("--n", n);
  }

  /* ---------- curvas exponenciales de la entrada ---------- */
  function expo(tau, D){ var k = 1 - Math.exp(-D / tau); return function(t){ t = Math.min(Math.max(t, 0), D); return (1 - Math.exp(-t / tau)) / k; }; }
  var INTRO = {
    eric:       { x: 0,   y: 140,  sc: 1.00, tau: 0.85, D: 2.6 },
    manga:      { x: 33,  y: -173, sc: 1.20, tau: 1.27, D: 3.65 },
    aries:      { x: 29,  y: -140, sc: 1.10, tau: 1.15, D: 3.3 },
    maneki:     { x: -20, y: -120, sc: 1.08, tau: 1.0,  D: 3.0 },
    ornamental: { x: 27,  y: -86,  sc: 1.06, tau: 1.3,  D: 3.6 },
    timon:      { x: 0,   y: -19,  sc: 1.00, tau: 0.4,  D: 1.3 }
  };
  var blobRide = [ null, { x: 13, y: -43, f: expo(1.3, 3.6), D: 3.6 }, { x: 0, y: -19, f: expo(0.4, 1.3), D: 1.3 } ];
  var introStart = -1, INTRO_DELAY = 0.15, INTRO_END = 3.85;

  function riseLetters(){
    var k = 0, anims = [];
    [l1, l2].forEach(function(line){
      var txt = line.textContent; line.textContent = "";
      Array.prototype.forEach.call(txt, function(ch){
        var i = document.createElement("i"); i.className = "ch"; i.textContent = ch === " " ? "\u00a0" : ch; line.appendChild(i);
        anims.push(i.animate([{ opacity: 0, transform: "translateY(.32em)", filter: "blur(12px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
          { duration: 720, delay: 260 + k * 45, easing: "cubic-bezier(.22,.8,.3,1)", fill: "backwards" }));
        k++;
      });
      line.dataset.txt = txt;
    });
    Promise.all(anims.map(function(a){ return a.finished; })).then(function(){ [l1, l2].forEach(function(line){ line.textContent = line.dataset.txt; }); }).catch(function(){});
  }

  function runIntro(){
    hero.classList.remove("pre");
    if (reduce || !Element.prototype.animate) return;
    introStart = performance.now() / 1000;
    riseLetters();
    scene.querySelectorAll(".obj").forEach(function(el){
      var k = el.dataset.obj, frames = [], i, t;
      if (k === "sirena"){
        var D = 2.8, jx = expo(0.38, D), jy = expo(0.6, D);
        for (i = 0; i <= 48; i++){ t = D * i / 48; var a = jx(t), b = jy(t);
          frames.push({ transform: "translate(" + (-560 * (1 - a)).toFixed(2) + "px," + (300 * (1 - b)).toFixed(2) + "px) scale(" + (0.5 + 0.5 * b).toFixed(4) + ")" }); }
        el.animate(frames, { duration: D * 1000, delay: 150, easing: "linear", fill: "backwards" });
        return;
      }
      var c = INTRO[k]; if (!c) return;
      var f = expo(c.tau, c.D);
      for (i = 0; i <= 48; i++){ t = c.D * i / 48; var p = 1 - f(t);
        frames.push({ transform: "translate(" + (c.x * p).toFixed(2) + "px," + (c.y * p).toFixed(2) + "px) scale(" + (1 + (c.sc - 1) * p).toFixed(4) + ")" }); }
      el.animate(frames, { duration: c.D * 1000, delay: 150, easing: "linear", fill: "backwards" });
    });
    requestTick();
  }

  /* ---------- WebGL2 ---------- */
  var gl = canvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl){ hero.classList.add("no-gl"); layout(); window.addEventListener("resize", layout); hero.classList.remove("pre"); return; }

  // compilación en paralelo (KHR_parallel_shader_compile): no bloquea el hilo principal mientras carga la página;
  // los estados de compilación se comprueban después, cuando el driver terminó
  var PSC = gl.getExtension("KHR_parallel_shader_compile"), progs = [];
  function sh(type, src){ var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  function prog(vs, fs){ var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); progs.push(p); return p; }
  function checkProgs(){
    if (PSC && progs.some(function(p){ return !gl.getProgramParameter(p, PSC.COMPLETION_STATUS_KHR); })){ setTimeout(checkProgs, 60); return; }
    if (progs.some(function(p){ return !gl.getProgramParameter(p, gl.LINK_STATUS); })){ if (window.console) console.error("hero-ink: error de shader"); hero.classList.add("no-gl"); }
  }

  var splatProg = prog(
    "#version 300 es\n" +
    "layout(location=0) in vec2 aCorner;\n" +
    "layout(location=1) in vec4 aInst;\n" +   // x, y (css px), sigma (css px), weight
    "layout(location=2) in float aGroup;\n" +
    "uniform vec2 uView; uniform vec2 uOff[3];\n" +
    "out vec2 vLocal; out float vW;\n" +
    "void main(){\n" +
    "  vec2 c = aInst.xy;\n" +
    "  if (aGroup > -0.5) c += uOff[int(aGroup)];\n" +
    "  vec2 p = c + aCorner * aInst.z * 2.4;\n" +
    "  vLocal = aCorner * 2.4; vW = aInst.w;\n" +
    "  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);\n" +
    "}",
    "#version 300 es\nprecision highp float;\n" +
    "in vec2 vLocal; in float vW; out vec4 o;\n" +
    "void main(){ float v = vW * exp(-dot(vLocal, vLocal)); o = vec4(v, v, v, v); }"
  );

  var LITE_FS = "#version 300 es\nprecision mediump float;\n" +
    "uniform sampler2D uField; uniform sampler2D uText; uniform vec2 uRes; uniform float uDpr;\n" +
    "out vec4 o;\n" +
    "float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n" +
    "float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);\n" +
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }\n" +
    "void main(){\n" +
    "  vec2 uv = gl_FragCoord.xy / uRes;\n" +
    "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;\n" +
    "  float fe = texture(uField, uv).r + (vn(p / 40.0) - 0.5) * 0.12;\n" +
    "  float aa = max(fwidth(fe) * 0.75, 0.002);\n" +
    "  float a = smoothstep(0.5 - aa, 0.5 + aa, fe);\n" +
    "  if (a <= 0.002){ o = vec4(0.0); return; }\n" +
    "  vec3 col = vec3(0.03, 0.028, 0.032);\n" +
    "  col = mix(col, vec3(0.941, 0.929, 0.898), texture(uText, uv).a);\n" +
    "  o = vec4(col * a, a);\n" +
    "}";
  var finalProg = prog(
    "#version 300 es\nlayout(location=0) in vec2 aCorner; void main(){ gl_Position = vec4(aCorner, 0.0, 1.0); }",
    LITE ? LITE_FS : "#version 300 es\nprecision highp float;\n" +
    "uniform sampler2D uField; uniform sampler2D uText; uniform vec2 uRes; uniform float uDpr;\n" +
    "out vec4 o;\n" +
    "float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n" +
    "float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);\n" +
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }\n" +
    "void main(){\n" +
    "  vec2 uv = gl_FragCoord.xy / uRes;\n" +
    "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;\n" +
    "  float f = texture(uField, uv).r;\n" +
    // borde irregular: dos octavas de ruido desplazan el umbral
    "  float n1 = vn(p / 42.0), n2 = vn(p / 10.0 + 17.3), n3 = vn(p / 2.7 + 5.1);\n" +
    "  float fe = f + (n1 - 0.5) * 0.11 + (n2 - 0.5) * 0.05;\n" +
    "  float aa = max(fwidth(fe) * 0.75, 0.002);\n" +
    "  float a = smoothstep(0.5 - aa, 0.5 + aa, fe);\n" +
    // sangrado: halo fibroso y tenue que se mete en el papel
    "  float bleed = smoothstep(0.33, 0.5, fe) * (1.0 - a) * (0.06 + 0.20 * n3 * n2);\n" +
    "  if (a + bleed <= 0.002){ o = vec4(0.0); return; }\n" +
    // densidad variable de la tinta + brillo húmedo junto al borde
    "  float dens = vn(p / 150.0 + 3.0) * 0.75 + n2 * 0.25;\n" +
    "  vec3 col = mix(vec3(0.018, 0.017, 0.02), vec3(0.075, 0.07, 0.078), dens);\n" +
    "  vec2 g = vec2(dFdx(fe), -dFdy(fe));\n" +
    "  float gl2 = length(g);\n" +
    "  float rimIn = smoothstep(0.5, 0.56, fe) * (1.0 - smoothstep(0.56, 0.8, fe));\n" +
    "  float facing = gl2 > 1e-5 ? clamp(dot(g / gl2, normalize(vec2(0.6, 0.8))), 0.0, 1.0) : 0.0;\n" +
    "  col += vec3(0.10) * rimIn * facing;\n" +
    "  float t = texture(uText, uv).a;\n" +
    "  col = mix(col, vec3(0.941, 0.929, 0.898), t);\n" +
    "  o = vec4(col * a + vec3(0.09, 0.085, 0.09) * bleed, a + bleed);\n" +
    "}"
  );

  setTimeout(checkProgs, 0);
  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

  var MAXP = 1400, NB = 48;
  var inst = new Float32Array((MAXP + NB) * 4), grp = new Float32Array(MAXP + NB);
  var instBuf = gl.createBuffer(), grpBuf = gl.createBuffer();

  var vaoSplat = gl.createVertexArray();
  gl.bindVertexArray(vaoSplat);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, grpBuf); gl.bufferData(gl.ARRAY_BUFFER, grp.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
  var vaoFinal = gl.createVertexArray();
  gl.bindVertexArray(vaoFinal);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  var fieldTex = gl.createTexture(), fbo = gl.createFramebuffer(), textTex = gl.createTexture();
  var fw = 1, fh = 1, dpr = 1;
  var textCanvas = document.createElement("canvas"), tctx = textCanvas.getContext("2d");

  function setupTex(t){ gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  setupTex(fieldTex); setupTex(textTex);

  function resizeGL(){
    dpr = Math.min(window.devicePixelRatio || 1, LITE ? 1.25 : 2);
    canvas.width = Math.max(1, Math.round(L.vw * dpr)); canvas.height = Math.max(1, Math.round(L.vh * dpr));
    fw = Math.max(1, Math.ceil(canvas.width / 4)); fh = Math.max(1, Math.ceil(canvas.height / 4));
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    drawText();
  }

  /* ---------- capa oculta: el segundo mensaje ---------- */
  var REVEAL_H = ["TU IDEA,", "MI STENCIL"];
  var REVEAL_B = ["Cada proyecto empieza con un boceto a mano. Lo paso a stencil, lo ajustamos sobre tu cuerpo y solo entonces tomo la máquina."];
  function wrap(ctx, lines, maxW){ var out = []; lines.forEach(function(line){ var words = line.split(" "), cur = "";
      words.forEach(function(w){ var test = cur ? cur + " " + w : w; if (ctx.measureText(test).width > maxW && cur){ out.push(cur); cur = w; } else cur = test; }); if (cur) out.push(cur); }); return out; }
  function drawText(){
    textCanvas.width = canvas.width; textCanvas.height = canvas.height;
    var c = tctx, hr = hero.getBoundingClientRect();
    c.clearRect(0, 0, textCanvas.width, textCanvas.height);
    c.save(); c.scale(dpr, dpr); c.fillStyle = "#fff"; c.textBaseline = "middle";
    var k = L.portrait ? 1 : L.s;
    // titular revelado: mismo tamaño, peso y posición que el titular visible
    [[l1, REVEAL_H[0]], [l2, REVEAL_H[1]]].forEach(function(pair){
      var el = pair[0], txt = pair[1], cs = getComputedStyle(el), r = el.getBoundingClientRect();
      var fs = parseFloat(cs.fontSize) * k;
      var ls = (parseFloat(cs.letterSpacing) || 0) * k;
      c.font = "900 " + fs + "px 'Big Shoulders Stencil Display', 'Arial Narrow', sans-serif";
      if ("letterSpacing" in c) c.letterSpacing = ls + "px";
      var w = c.measureText(txt).width, maxW = L.portrait ? L.vw - 40 : Math.max(r.width * 1.12, 10);
      if (w > maxW){ fs *= maxW / w; c.font = "900 " + fs + "px 'Big Shoulders Stencil Display', 'Arial Narrow', sans-serif"; }
      c.fillText(txt, r.left - hr.left, r.top - hr.top + r.height / 2);
    });
    if ("letterSpacing" in c) c.letterSpacing = "0px";
    c.restore();
    gl.bindTexture(gl.TEXTURE_2D, textTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  /* ---------- manchas de las esquinas (unidades de marco, ancladas a cada esquina) ---------- */
  var BLOBS = [
    // superior izquierda (detrás del nombre)
    [0, [[-20,-70,170],[160,-60,120],[290,-30,70],[30,10,85],[220,0,40],[380,-20,8]]],
    // inferior izquierda (viaja con el ornamental)
    [1, [[-10,20,200],[200,40,130],[30,-190,110],[310,20,70],[150,-110,85],[-20,-300,60],[330,-120,12],[250,-250,9]]],
    // inferior derecha (viaja con el timón)
    [2, [[20,20,220],[-230,40,130],[-30,-240,120],[-170,-130,90],[-370,20,62],[20,-380,70],[-430,-70,13],[-300,-290,10],[-130,-440,11]]]
  ];

  /* ---------- rastro ---------- */
  var pts = [];               // {x, y, t, w} en px CSS del hero
  var GROW = 0.35, HOLD = 4.0, SHRINK = 0.6;
  function life(age){
    if (age < 0) return 0;
    if (age < GROW){ var k = age / GROW; return 1 - Math.pow(1 - k, 3); }
    if (age < HOLD) return 1;
    if (age < HOLD + SHRINK){ var q = (age - HOLD) / SHRINK; return 1 - q * q * (3 - 2 * q); }
    return 0;
  }

  var raf = 0, dirty = true;
  function requestTick(){ if (!raf) raf = requestAnimationFrame(tick); }
  function tick(){
    raf = 0;
    var now = performance.now() / 1000;
    while (pts.length && now - pts[0].t > HOLD + SHRINK) pts.shift();
    render(now);
    var introOn = introStart >= 0 && now - introStart < INTRO_END;
    if (pts.length || introOn) requestTick();
  }

  function render(now){
    var n = 0, s = L.s, bs = L.bs, vw = L.vw, vh = L.vh;
    for (var b = 0; b < BLOBS.length; b++){
      var g = BLOBS[b][0], list = BLOBS[b][1];
      for (var j = 0; j < list.length; j++){
        var c = list[j], x, y;
        if (g === 0){ x = c[0] * bs; y = c[1] * bs; }
        else if (g === 1){ x = c[0] * bs; y = vh + c[1] * bs; }
        else { x = vw + c[0] * bs; y = vh + c[1] * bs; }
        inst[n*4] = x; inst[n*4+1] = y; inst[n*4+2] = c[2] * bs; inst[n*4+3] = 1; grp[n] = g; n++;
      }
    }
    var sig = 64 * 0.66 * s * (L.portrait ? 1.1 : 1);
    for (var i = 0; i < pts.length; i++){
      var p = pts[i], w = p.w * life(now - p.t); if (w <= 0.001) continue;
      inst[n*4] = p.x; inst[n*4+1] = p.y; inst[n*4+2] = p.sg || sig; inst[n*4+3] = w; grp[n] = -1; n++;
    }
    // desplazamiento de las manchas durante la entrada
    var off = [0,0, 0,0, 0,0];
    if (introStart >= 0){
      var t = now - introStart - INTRO_DELAY;
      for (var k = 1; k < 3; k++){ var r = blobRide[k]; var q = 1 - r.f(Math.max(0, t)); off[k*2] = r.x * q * s; off[k*2+1] = r.y * q * s; }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(splatProg);
    gl.uniform2f(gl.getUniformLocation(splatProg, "uView"), vw, vh);
    gl.uniform2fv(gl.getUniformLocation(splatProg, "uOff"), off);
    gl.bindVertexArray(vaoSplat);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.subarray(0, n * 4));
    gl.bindBuffer(gl.ARRAY_BUFFER, grpBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, grp.subarray(0, n));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(finalProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textTex);
    gl.uniform1i(gl.getUniformLocation(finalProg, "uField"), 0);
    gl.uniform1i(gl.getUniformLocation(finalProg, "uText"), 1);
    gl.uniform2f(gl.getUniformLocation(finalProg, "uRes"), canvas.width, canvas.height);
    gl.uniform1f(gl.getUniformLocation(finalProg, "uDpr"), dpr);
    gl.uniform1f(gl.getUniformLocation(finalProg, "uCell"), 22 * Math.max(bs, 0.6) * dpr);
    gl.uniform1f(gl.getUniformLocation(finalProg, "uScale"), Math.max(bs, 0.6));
    gl.bindVertexArray(vaoFinal);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  /* ---------- puntero: pintar + aro ---------- */
  var last = null, painting = false, painted = false;
  function local(e){ var r = hero.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function addPoint(x, y, w, sg){ pts.push({ x: x, y: y, t: performance.now() / 1000, w: w, sg: sg || 0 }); if (pts.length > MAXP) pts.splice(0, pts.length - MAXP); }
  function splatter(x, y){ // gotas pequeñas que saltan del trazo
    if (Math.random() > 0.11) return;
    var base = 64 * 0.66 * L.s, ang = Math.random() * Math.PI * 2, d = base * (1.7 + Math.random() * 1.1);
    addPoint(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 1.0, base * (0.09 + Math.random() * 0.1));
  }
  function paintTo(p){
    var step = 10.5 * L.s; if (!painted){ painted = true; hero.dispatchEvent(new Event("inkpaint")); }
    if (!last){ addPoint(p.x, p.y, 1.0); last = p; return; }
    var dx = p.x - last.x, dy = p.y - last.y, d = Math.sqrt(dx*dx + dy*dy);
    if (d < step) return;
    var nx = dx / d, ny = dy / d, cx = last.x, cy = last.y;
    while (d >= step){ cx += nx * step; cy += ny * step; d -= step; addPoint(cx, cy, 0.31); splatter(cx, cy); }
    last = { x: cx, y: cy };
  }
  function moveRing(p){ ring.style.transform = "translate(" + p.x + "px," + p.y + "px)"; }

  hero.addEventListener("pointermove", function(e){
    var p = local(e);
    if (e.pointerType === "mouse"){ ring.classList.add("on"); moveRing(p); }
    var allow = !reduce && (e.pointerType === "mouse" || painting);
    if (allow){ paintTo(p); requestTick(); }
    if (finePointer && !reduce && introStart >= 0 && performance.now() / 1000 - introStart > INTRO_END) parallax(p);
  });
  hero.addEventListener("pointerdown", function(e){ last = null; if (e.pointerType === "pen"){ painting = true; if (!reduce){ paintTo(local(e)); requestTick(); } } });
  // táctil: pinta con touchmove pasivo, así el scroll vertical de la página sigue funcionando
  function touchPt(t){ var r = hero.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; }
  hero.addEventListener("touchstart", function(e){ lastTouch = performance.now(); stopDrift(); last = null; if (!reduce && e.touches[0]){ paintTo(touchPt(e.touches[0])); requestTick(); } }, { passive: true });
  hero.addEventListener("touchmove", function(e){ lastTouch = performance.now(); if (!reduce && e.touches[0]){ paintTo(touchPt(e.touches[0])); requestTick(); } }, { passive: true });
  hero.addEventListener("touchend", function(){ last = null; }, { passive: true });
  // en pantallas táctiles, cuando nadie toca, un trazo suave recorre el hero de vez en cuando
  var lastTouch = 0, driftRaf = 0, driftT0 = 0, driftTimer = 0;
  function heroVisible(){ var r = hero.getBoundingClientRect(); return r.bottom > r.height * 0.4 && r.top < r.height * 0.6 && !document.hidden; }
  function stopDrift(){ if (driftRaf){ cancelAnimationFrame(driftRaf); driftRaf = 0; last = null; } }
  function drift(){
    if (reduce || !coarse) return;
    clearTimeout(driftTimer);
    if (performance.now() - lastTouch < 4000 || !heroVisible()){ driftTimer = setTimeout(drift, 2500); return; }
    driftT0 = performance.now(); last = null;
    var ph = Math.random() * 6.28, top = (L.portrait ? parseFloat(hero.style.getPropertyValue("--ptop")) || 90 : L.vh * 0.2);
    (function step(){
      var t = (performance.now() - driftT0) / 1000;
      if (t > 2.6){ driftRaf = 0; last = null; driftTimer = setTimeout(drift, 6500); return; }
      var x = L.vw * (0.5 + 0.36 * Math.sin(ph + t * 1.25)), y = top + L.vh * (0.12 + 0.1 * Math.sin(ph * 0.7 + t * 2.1));
      paintTo({ x: x, y: y }); requestTick();
      driftRaf = requestAnimationFrame(step);
    })();
  }
  hero.addEventListener("pointerup", function(e){ painting = false; if (e.pointerType !== "mouse") ring.classList.remove("on"); });
  hero.addEventListener("pointercancel", function(){ painting = false; last = null; });
  hero.addEventListener("pointerleave", function(){ last = null; ring.classList.remove("on"); painting = false; });

  /* ---------- parallax sutil de los recortes (tras la entrada) ---------- */
  var DEPTH = { eric: 0.35, manga: 1, aries: 0.9, sirena: 0.8, maneki: 0.7, timon: 0.6, ornamental: 0.5 };
  var objEls = scene.querySelectorAll(".obj");
  function parallax(p){
    var dx = (p.x / L.vw - 0.5), dy = (p.y / L.vh - 0.5);
    objEls.forEach(function(el){ var d = DEPTH[el.dataset.obj] || 0.5, img = el.firstElementChild;
      img.style.setProperty("--px", (-dx * 14 * d).toFixed(1) + "px"); img.style.setProperty("--py", (-dy * 10 * d).toFixed(1) + "px"); });
  }

  /* ---------- menú: banda de papel al salir del hero ---------- */
  var navEl = document.querySelector(".nav");
  function navState(){ if (navEl) navEl.classList.toggle("is-solid", hero.getBoundingClientRect().bottom < 72); }
  window.addEventListener("scroll", navState, { passive: true }); navState();

  /* ---------- arranque ---------- */
  function relayout(){ layout(); resizeGL(); render(performance.now() / 1000); }
  var rT = 0;
  window.addEventListener("resize", function(){ clearTimeout(rT); rT = setTimeout(relayout, 80); });

  hero.classList.add("pre");
  var failsafe = setTimeout(function(){ hero.classList.remove("pre"); }, 15000);
  var imgs = Array.prototype.map.call(scene.querySelectorAll("img"), function(im){ return im.decode ? im.decode().catch(function(){}) : Promise.resolve(); });
  Promise.all([document.fonts ? document.fonts.ready : Promise.resolve()].concat(imgs)).then(function(){
    relayout();
    var gate = window.__heroGate || Promise.resolve();
    return Promise.race([gate, new Promise(function(r){ setTimeout(r, 14000); })]);
  }).then(function(){
    clearTimeout(failsafe);
    relayout();
    runIntro();
    setTimeout(relayout, 1250);
    if (coarse) driftTimer = setTimeout(drift, 4200); // tras el zoom-out de la intro: re-medir el texto revelado sin escala
  });
  layout();

  // gancho para pruebas automatizadas (capturas)
  window.__inkPts = function(){ return pts.length; };
  window.__inkPaint = function(path){ path.forEach(function(p){ paintTo(p); }); last = null; requestTick(); };
})();
