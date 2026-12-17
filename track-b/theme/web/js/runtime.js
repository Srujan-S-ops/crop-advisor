/* Crop Advisor home page: single-viewport landing over WebGL rolling dunes.
   Layout follows the "Intelligence Designed To Evolve" brief the team supplied; the
   background, logo, copy and code here are our own (no template video or assets). */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------ rolling dunes shader
  // Soft, grainy hills drifting under a glowing sky, in one muted silver-lilac family,
  // under a grid of black pixels that light up white around the cursor.
  var VS = "attribute vec2 aQ; void main(){ gl_Position = vec4(aQ, 0.0, 1.0); }";
  var FS = [
    "precision highp float;",
    "uniform vec2 uRes, uMouse; uniform float uTime, uCell, uIntro, uMouseOn;",
    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float noise(float x){ float i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f); return mix(hash(vec2(i, 3.1)), hash(vec2(i + 1.0, 3.1)), f); }",
    "float ridge(float x, float base, float a1, float f1, float s1, float a2, float f2, float s2, float ph, float t, float mx){",
    "  return base + a1*sin(x*f1 + t*s1 + ph) + a2*sin(x*f2 - t*s2 + ph*1.7) + 0.025*(noise(x*2.0 + t*0.1 + ph) - 0.5) + mx; }",
    // shade one dune: soft blurred edge, rim light on the crest, darker body, light falling from the upper left
    "vec3 dune(vec3 col, float y, float r, float slope, vec3 body, vec3 rim, float blur){",
    "  float inside = smoothstep(r + blur, r - blur, y);",
    "  float dep = max(r - y, 0.0);",
    "  float lit = clamp(0.55 - slope*1.6, 0.0, 1.0);",
    "  vec3 c = mix(rim, body, smoothstep(0.0, 0.11, dep));",
    "  c = mix(c, c*1.35 + 0.03, lit * exp(-dep*9.0));",
    "  return mix(col, c, inside); }",
    "void main(){",
    "  vec2 uv = gl_FragCoord.xy / uRes;",
    "  float asp = uRes.x / uRes.y, x = (uv.x - 0.5) * asp, y = uv.y, t = uTime;",
    "  vec2 m = uMouse / uRes; float mx = (m.x - 0.5) * asp;",
    "  float lift = uMouseOn * 0.035 * exp(-(x - mx)*(x - mx)*6.0);",
    // sky: deep grey at the top warming to a pale lilac glow above the dunes
    "  vec3 top = vec3(0.05, 0.05, 0.06), glow = vec3(0.40, 0.39, 0.45);",
    "  vec3 col = mix(glow, top, smoothstep(0.52, 1.05, y));",
    "  col += vec3(0.10, 0.09, 0.12) * exp(-pow((y - 0.58) * 5.0, 2.0)) * (0.8 + 0.2*sin(t*0.3));",
    "  float e = 0.004;",
    "  float r1 = ridge(x, 0.56, 0.045, 2.6, 0.13, 0.022, 6.1, 0.17, 0.0, t, lift*0.4);",
    "  float r2 = ridge(x, 0.45, 0.075, 1.9, 0.10, 0.030, 4.7, 0.14, 2.0, t, lift*0.7);",
    "  float r3 = ridge(x, 0.29, 0.10, 1.35, 0.08, 0.040, 3.6, 0.12, 4.1, t, lift);",
    "  float s1 = (ridge(x + e, 0.56, 0.045, 2.6, 0.13, 0.022, 6.1, 0.17, 0.0, t, lift*0.4) - r1) / e;",
    "  float s2 = (ridge(x + e, 0.45, 0.075, 1.9, 0.10, 0.030, 4.7, 0.14, 2.0, t, lift*0.7) - r2) / e;",
    "  float s3 = (ridge(x + e, 0.29, 0.10, 1.35, 0.08, 0.040, 3.6, 0.12, 4.1, t, lift) - r3) / e;",
    "  col = dune(col, y, r1, s1, vec3(0.11, 0.105, 0.125), vec3(0.42, 0.41, 0.46), 0.014);",
    "  col = dune(col, y, r2, s2, vec3(0.035, 0.033, 0.042), vec3(0.37, 0.36, 0.41), 0.010);",
    "  col = dune(col, y, r3, s3, vec3(0.006, 0.006, 0.008), vec3(0.32, 0.31, 0.36), 0.008);",
    // calm patch behind the headline, black floor for the stats
    "  vec2 q = (uv - vec2(0.5, 0.52)) * vec2(asp*0.5, 1.35);",
    "  col *= mix(0.42, 1.0, smoothstep(0.12, 0.75, length(q)));",
    "  col *= smoothstep(0.0, 0.22, y) * 0.85 + 0.15;",
    // black pixel grid over everything; dots near the cursor grow and turn white
    "  vec2 cc = (floor(gl_FragCoord.xy / uCell) + 0.5) * uCell;",
    "  float md = length(cc - uMouse) / uRes.y;",
    "  float lite = uMouseOn * exp(-md*md*110.0);",
    // dots swell under the cursor until they merge into solid light; the hero text inverts over it (CSS difference blend)
    "  float on = smoothstep(0.3, 0.42, lite);",
    "  float rad = uCell * (0.2 + 0.56*on);",
    "  float dotm = 1.0 - smoothstep(rad - 0.6, rad + 0.6, length(gl_FragCoord.xy - cc));",
    "  col = mix(col, col*0.18, dotm * 0.9);",
    "  col = mix(col, vec3(1.0), dotm * smoothstep(0.02, 0.2, lite));",
    // film grain
    "  float g = hash(gl_FragCoord.xy + fract(t*7.0)*97.0) - 0.5;",
    "  col += g * 0.11 * (0.35 + col.r);",
    "  gl_FragColor = vec4(col * uIntro, 1.0);",
    "}"].join("\n");

  function makeGL(canvas) {
    var gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!gl) return null;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, "aQ"); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ["uRes", "uMouse", "uTime", "uCell", "uIntro", "uMouseOn"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    return function (st) {
      var w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uMouse, st.mx * st.dpr, h - st.my * st.dpr);
      gl.uniform1f(U.uTime, st.time); gl.uniform1f(U.uCell, (innerWidth < 720 ? 7 : 8) * st.dpr);
      gl.uniform1f(U.uIntro, st.intro); gl.uniform1f(U.uMouseOn, st.mouseOn);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }

  // ------------------------------------------------------------ page
  var LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#000" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M20 33V17"/><path d="M20 22c-7 0-10-4-10-10 6 0 10 3 10 10z" fill="#000"/><path d="M20 19c0-6 3-10 10-10 0 7-4 10-10 10z" fill="#000"/><path d="M11 33h18"/></g></svg>';
  var NAV = [["home", "Home"], ["model", "Model"], ["crops", "Crops"], ["team", "Team"]];
  // Info panels: [kicker, title, body]. Body parts: ["rows", [[label, value], ...]],
  // ["groups", [[group, [items]], ...]], ["list", [[name, note], ...]]. All text is our own fixed copy.
  var INFO = {
    model: ["99.55% accuracy", "The model", [
      ["rows", [["Algorithm", "Naive Bayes classifier"], ["Built in", "RapidMiner (Track A)"], ["Trained on", "2,200 field records"],
        ["Accuracy", "99.55%"], ["Inputs", "N, P, K, temperature, humidity, pH, rainfall"], ["Output", "Best crop, runner-up and match strength"]]]
    ]],
    crops: ["Covered by the model", "22 crops", [
      ["groups", [["Cereals", ["Rice", "Maize"]],
        ["Pulses", ["Chickpea", "Kidney beans", "Pigeon peas", "Moth beans", "Mung bean", "Black gram", "Lentil"]],
        ["Fruits", ["Pomegranate", "Banana", "Mango", "Grapes", "Watermelon", "Muskmelon", "Apple", "Orange", "Papaya", "Coconut"]],
        ["Cash crops", ["Cotton", "Jute", "Coffee"]]]]
    ]],
    team: ["AI Datathon 2026", "Public Static Void Main", [
      ["list", [["Niranjan K", "Team lead"], ["Srujan S", ""], ["Tushar Jain", ""]]],
      ["rows", [["College", "BMS College of Engineering"], ["Track A", "Model in RapidMiner"], ["Track B", "App in Mendix"]]]
    ]]
  };
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function infoHTML(parts) {
    return parts.map(function (p) {
      if (p[0] === "rows") return '<dl class="rt-rows">' + p[1].map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";
      if (p[0] === "groups") return p[1].map(function (g) {
        return '<div class="rt-grp"><h3>' + esc(g[0]) + " <span>" + g[1].length + '</span></h3><ul class="rt-tags">' + g[1].map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></div>";
      }).join("");
      return '<ul class="rt-people">' + p[1].map(function (m) { return '<li><span class="rt-dot"></span>' + esc(m[0]) + (m[1] ? "<em>" + esc(m[1]) + "</em>" : "") + "</li>"; }).join("") + "</ul>";
    }).join("");
  }
  var STATS = [["%", 99.55, "%", 2, "Model accuracy"], ["#", 22, "", 0, "Crops covered"], ["*", 2200, "", 0, "Training records"], ["<", 7, "", 0, "Readings needed"]];

  function navLinks(cls) {
    return NAV.map(function (n) { return '<a href="#" data-nav="' + n[0] + '"' + (n[0] === "home" ? ' class="active" aria-current="page"' : "") + ">" + n[1] + "</a>"; }).join("");
  }
  function build() {
    var el = document.createElement("div");
    el.className = "rt";
    el.innerHTML =
      '<div class="rt-bg"><canvas class="rt-gl" aria-hidden="true"></canvas></div>' +
      '<div class="rt-page">' +
        '<header class="rt-header">' +
          '<a class="rt-logo" href="#" data-nav="home" aria-label="Crop Advisor home">' + LOGO + "</a>" +
          '<nav class="rt-nav" aria-label="Primary">' + navLinks() + "</nav>" +
          '<a class="rt-signin" href="#" data-cta>Start</a>' +
          '<button class="rt-burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="rt-menu"><span></span><span></span><span></span></button>' +
        "</header>" +
        '<div class="rt-overlay" hidden></div>' +
        '<div class="rt-menu" id="rt-menu" hidden><nav class="rt-mlinks">' + navLinks() + '</nav><a class="rt-signin" href="#" data-cta>Start</a></div>' +
        '<div class="rt-sheet" role="dialog" aria-modal="false" hidden><button class="rt-x" type="button" aria-label="Close">&times;</button><p class="rt-sk"></p><h2></h2><div class="rt-sb"></div></div>' +
        '<main class="rt-hero">' +
          '<div class="rt-trust rt-anim" style="--d:.05s">' +
            '<span class="rt-av a1"><i class="fa-solid fa-seedling"></i></span>' +
            '<span class="rt-av a2"><i class="fa-solid fa-wheat-awn"></i></span>' +
            '<span class="rt-av a3"><i class="fa-solid fa-droplet"></i></span>' +
            '<span class="rt-pill">AI Datathon 2026 · BMSCE</span>' +
          "</div>" +
          '<h1 class="rt-headline"><span>Which Crop</span><span>Fits Your Field?</span></h1>' +
          '<p class="rt-sub rt-anim" style="--d:.28s">Enter seven soil and weather readings. A model trained on 2,200 field records matches them against 22 crops in seconds.</p>' +
          '<a class="rt-cta rt-anim" style="--d:.4s" href="#" data-cta>Get a recommendation</a>' +
        "</main>" +
        '<footer class="rt-stats">' + STATS.map(function (s, i) {
          return '<div class="rt-stat rt-anim" style="--d:' + (0.5 + i * 0.08).toFixed(2) + 's"><div class="rt-ico">' + s[0].replace("<", "&lt;") + '</div>' +
            '<div class="rt-val" data-t="' + s[1] + '" data-s="' + s[2] + '" data-d="' + s[3] + '">' + fmt(0, s[3], s[2]) + '</div><div class="rt-lbl">' + s[4] + "</div></div>";
        }).join("") + "</footer>" +
      "</div>";
    return el;
  }
  function fmt(v, d, s) { return (d ? v.toFixed(d) : Math.round(v).toLocaleString("en-IN")) + s; }

  var S = null;
  function mount() {
    var el = build();
    document.body.appendChild(el);
    document.body.classList.add("rt-on");
    var q = function (s) { return el.querySelector(s); };
    S = bgState(q(".rt-gl")); S.el = el; S.timers = [];
    try { S.draw = makeGL(S.cv); } catch (e) { S.draw = null; if (window.console) console.warn("runtime:", e); }
    if (!S.draw) el.classList.add("rt-nogl");
    S.onSize = function () { sizeBg(S); }; sizeBg(S); addEventListener("resize", S.onSize);

    var burger = q(".rt-burger"), menu = q(".rt-menu"), overlay = q(".rt-overlay"), sheet = q(".rt-sheet");
    function setMenu(open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      menu.hidden = !open; overlay.hidden = !open && sheet.hidden;
      el.classList.toggle("rt-menu-open", open);
    }
    function setSheet(key) {
      if (!key || key === "home") { sheet.hidden = true; overlay.hidden = menu.hidden; mark("home"); return; }
      var d = INFO[key];
      sheet.querySelector(".rt-sk").textContent = d[0];
      sheet.querySelector("h2").textContent = d[1];
      sheet.querySelector(".rt-sb").innerHTML = infoHTML(d[2]);
      sheet.scrollTop = 0;
      sheet.hidden = false; overlay.hidden = false; mark(key);
    }
    function mark(key) {
      [].forEach.call(el.querySelectorAll("[data-nav]"), function (a) {
        if (a.classList.contains("rt-logo")) return;
        var on = a.getAttribute("data-nav") === key;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
    }
    S.close = function () { setMenu(false); setSheet(null); };
    burger.addEventListener("click", function () { var open = burger.getAttribute("aria-expanded") !== "true"; if (open) setSheet(null); setMenu(open); });
    overlay.addEventListener("click", S.close);
    q(".rt-x").addEventListener("click", function () { setSheet(null); });
    el.addEventListener("click", function (e) {
      var t = e.target.closest("[data-cta], [data-nav]");
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute("data-cta")) { S.close(); var real = document.querySelector(".ca-start"); if (real) real.click(); return; }
      setMenu(false); setSheet(t.getAttribute("data-nav"));
    });
    S.onKey = function (e) { if (e.key === "Escape" && S) S.close(); };
    document.addEventListener("keydown", S.onKey);
    S.onResize = function () { if (innerWidth > 720 && S) setMenu(false); };
    addEventListener("resize", S.onResize);
    el.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; S.tmx = e.clientX; S.tmy = e.clientY; S.tMouseOn = 1; });
    el.addEventListener("pointerleave", function () { S.tMouseOn = 0; });

    // count-up, once, when the stats are on screen
    var vals = [].slice.call(el.querySelectorAll(".rt-val")), done = false;
    function go() {
      if (done) return; done = true;
      vals.forEach(function (v, i) {
        var t = +v.dataset.t, d = +v.dataset.d, s = v.dataset.s, dur = 1500 + i * 80;
        if (reduce) { v.textContent = fmt(t, d, s); return; }
        S.timers.push(setTimeout(function () {
          var st = performance.now();
          (function f(n) {
            var p = Math.min(1, (n - st) / dur), k = 1 - Math.pow(1 - p, 3);
            v.textContent = fmt(p < 1 ? t * k : t, d, s);
            if (p < 1 && S) requestAnimationFrame(f);
          })(st);
        }, 480 + i * 90));
      });
    }
    if ("IntersectionObserver" in window) {
      S.io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { go(); S.io.disconnect(); } }); }, { threshold: .25 });
      S.io.observe(q(".rt-stats"));
    } else go();
    tick(S);
  }
  function unmount() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    S.timers.forEach(clearTimeout);
    if (S.io) S.io.disconnect();
    removeEventListener("resize", S.onSize); removeEventListener("resize", S.onResize);
    document.removeEventListener("keydown", S.onKey);
    S.el.remove(); S = null;
    document.body.classList.remove("rt-on");
  }
  function sizeBg(o) {
    o.dpr = Math.min(devicePixelRatio || 1, 1.5);
    o.cv.width = Math.round(innerWidth * o.dpr); o.cv.height = Math.round(innerHeight * o.dpr);
  }
  function tick(o) {
    var now = performance.now(), dt = Math.min(.064, (now - o.last) / 1000); o.last = now;
    var k = function (rate) { return Math.min(1, dt * rate); };
    o.intro = Math.min(1, o.intro + dt / 1.6);
    o.mx += (o.tmx - o.mx) * k(10); o.my += (o.tmy - o.my) * k(10); o.mouseOn += (o.tMouseOn - o.mouseOn) * k(4);
    if (o.draw && !document.hidden) o.draw({ time: reduce ? 4 : (now - o.t0) / 1000, intro: 1 - Math.pow(1 - o.intro, 3), mx: o.mx, my: o.my, mouseOn: o.mouseOn, dpr: o.dpr });
    o.raf = requestAnimationFrame(function () { tick(o); });
  }
  function bgState(cv) {
    return { cv: cv, raf: 0, t0: performance.now(), last: performance.now(), intro: 0, dpr: 1,
      mx: innerWidth / 2, my: innerHeight / 2, tmx: innerWidth / 2, tmy: innerHeight / 2, mouseOn: 0, tMouseOn: 0 };
  }

  // ------------------------------------------------------------ recommendation page
  // Same waves, dimmed, behind glass cards, plus one-click real field records from the dataset.
  var EX = [
    ["Rice", [90, 42, 43, 20.9, 82, 6.5, 203]],
    ["Coffee", [108, 24, 31, 24.1, 56.2, 6.4, 147.3]],
    ["Chickpea", [22, 72, 85, 18.9, 15.7, 6.4, 88.5]],
    ["Mango", [25, 22, 25, 33.6, 45.5, 6, 95.7]]
  ];
  var KEYS = ["nitrogen", "phosphorus", "potassium", "temperature", "humidity", "ph", "rainfall"];
  var W = null;
  function wsMount() {
    var wrap = document.createElement("div");
    wrap.className = "rt-wsbg";
    wrap.innerHTML = '<canvas aria-hidden="true"></canvas>';
    document.body.insertBefore(wrap, document.body.firstChild);
    document.body.classList.add("rt-ws");
    W = bgState(wrap.firstChild); W.el = wrap;
    try { W.draw = makeGL(W.cv); } catch (e) { W.draw = null; }
    W.onMove = function (e) { if (e.pointerType === "touch") return; W.tmx = e.clientX; W.tmy = e.clientY; W.tMouseOn = 1; };
    W.onOut = function (e) { if (!e.relatedTarget) W.tMouseOn = 0; };
    W.onSize = function () { sizeBg(W); };
    addEventListener("pointermove", W.onMove); document.addEventListener("pointerout", W.onOut); addEventListener("resize", W.onSize);
    sizeBg(W); tick(W);
  }
  function wsUnmount() {
    cancelAnimationFrame(W.raf);
    removeEventListener("pointermove", W.onMove); document.removeEventListener("pointerout", W.onOut); removeEventListener("resize", W.onSize);
    W.el.remove(); W = null;
    document.body.classList.remove("rt-ws");
  }
  function fieldFor(key) {
    var groups = document.querySelectorAll(".ca-col-in .form-group");
    for (var i = 0; i < groups.length; i++) {
      var l = groups[i].querySelector(".control-label"), inp = groups[i].querySelector("input");
      if (!l || !inp) continue;
      var t = l.textContent.toLowerCase();
      if (key === "ph" ? /\bph\b/.test(t) : t.indexOf(key) >= 0) return inp;
    }
    return null;
  }
  // Mendix commits a text box on blur and needs a moment per field, so fill them one at a time.
  function fill(vals, done) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set, i = 0;
    (function next() {
      if (i >= KEYS.length) { if (done) setTimeout(done, 150); return; }
      var inp = fieldFor(KEYS[i]), v = vals[i]; i++;
      if (!inp) return next();
      inp.focus();
      // if the window lacks focus, focus() fires no events, so send them ourselves
      var real = document.activeElement === inp && document.hasFocus();
      if (!real) { inp.dispatchEvent(new FocusEvent("focus")); inp.dispatchEvent(new FocusEvent("focusin", { bubbles: true })); }
      set.call(inp, String(v)); inp.dispatchEvent(new Event("input", { bubbles: true }));
      setTimeout(function () {
        inp.dispatchEvent(new Event("change", { bubbles: true })); inp.blur();
        if (!real) { inp.dispatchEvent(new FocusEvent("blur")); inp.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); }
        setTimeout(next, 80);
      }, 40);
    })();
  }
  function addExamples() {
    var col = document.querySelector(".ca-col-in");
    if (!col || col.querySelector(".rt-ex")) return;
    var box = document.createElement("div");
    box.className = "rt-ex";
    box.innerHTML = "<span>Try a real field record</span>" + EX.map(function (e, i) { return '<button type="button" data-ex="' + i + '">' + e[0] + "</button>"; }).join("");
    var sub = col.querySelector(".ca-sub");
    col.insertBefore(box, sub ? sub.nextSibling : col.firstChild);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ex]");
      if (!b || box.classList.contains("busy")) return;
      box.classList.add("busy");
      fill(EX[+b.getAttribute("data-ex")][1], function () { box.classList.remove("busy"); });
    });
  }

  // A back arrow by the heading and a "Get recommendation" button beside Rainfall, so nothing
  // needs scrolling. They press the page's own Mendix buttons, which stay hidden in the page.
  function realBtn(cls) { return document.querySelector(".ca-ws .mx-dataview-controls ." + cls); }
  function addControls() {
    var ws = document.querySelector(".ca-ws"), col = document.querySelector(".ca-col-in");
    if (!ws || !col || !realBtn("btn-success") || !realBtn("btn-default")) return;
    if (!ws.querySelector(".rt-back")) {
      var back = document.createElement("button");
      back.type = "button"; back.className = "rt-back"; back.setAttribute("aria-label", "Back to home"); back.title = "Back";
      back.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
      back.addEventListener("click", function () { var b = realBtn("btn-default"); if (b) b.click(); });
      ws.insertBefore(back, ws.firstChild);
    }
    if (!col.querySelector(".rt-go")) {
      var box = document.createElement("div");
      box.className = "rt-gobox";
      box.innerHTML = '<span class="control-label" aria-hidden="true">&nbsp;</span><button type="button" class="rt-go">Get recommendation' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>';
      col.appendChild(box);
      var go = box.lastChild;
      go.addEventListener("click", function () {
        var a = document.activeElement;
        if (a && a.tagName === "INPUT") a.blur(); // commit the field being typed in first
        go.classList.add("busy");
        setTimeout(function () { var b = realBtn("btn-success"); if (b) b.click(); setTimeout(function () { go.classList.remove("busy"); }, 400); }, 120);
      });
    }
    document.body.classList.add("rt-wsctl");
  }

  // Font Awesome for the three small icons in the trust row
  if (!document.querySelector('link[href*="font-awesome"]')) {
    var fa = document.createElement("link");
    fa.rel = "stylesheet";
    fa.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css";
    fa.integrity = "sha512-SnH5WK+bZxgPHs44uWIX+LLJAJ9/2PkPKZ5QiAj6Ta86w+fsb2TkcmfRyVX3pBnMFcV7oQPJkl9QevSCWr3W6A==";
    fa.crossOrigin = "anonymous"; fa.referrerPolicy = "no-referrer";
    document.head.appendChild(fa);
  }

  // Mount while the Mendix home page is showing; remove once another page is showing.
  function sync() {
    var home = !!document.querySelector(".ca-content .ca-start");
    if (home && !S) mount();
    else if (!home && S && document.querySelector(".ca-ws, .mx-window, .mx-page:not(:has(.ca-content))")) unmount();
    var ws = !!document.querySelector(".ca-ws");
    if (ws && !W) wsMount(); else if (!ws && W) wsUnmount();
    if (ws) { addExamples(); addControls(); } else document.body.classList.remove("rt-wsctl");
  }
  var queued = 0;
  new MutationObserver(function () {
    if (queued) return;
    queued = requestAnimationFrame(function () { queued = 0; sync(); });
  }).observe(document.getElementById("root") || document.body, { childList: true, subtree: true });
  sync();
})();
