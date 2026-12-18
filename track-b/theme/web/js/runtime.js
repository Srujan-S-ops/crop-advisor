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
      if (p[0] === "rows") return '<dl class="rt-rows">' + p[1].map(function (r) { return "<div><dt>" + esc(t(r[0])) + "</dt><dd>" + esc(t(r[1])) + "</dd></div>"; }).join("") + "</dl>";
      if (p[0] === "groups") return p[1].map(function (g) {
        return '<div class="rt-grp"><h3>' + esc(t(g[0])) + " <span>" + g[1].length + '</span></h3><ul class="rt-tags">' + g[1].map(function (c) { return "<li>" + esc(cropName(c) || c) + "</li>"; }).join("") + "</ul></div>";
      }).join("");
      return '<ul class="rt-people">' + p[1].map(function (m) { return '<li><span class="rt-dot"></span>' + esc(m[0]) + (m[1] ? "<em>" + esc(t(m[1])) + "</em>" : "") + "</li>"; }).join("") + "</ul>";
    }).join("");
  }
  var STATS = [["%", 99.55, "%", 2, "Model accuracy"], ["#", 22, "", 0, "Crops covered"], ["*", 2200, "", 0, "Training records"], ["<", 7, "", 0, "Readings needed"]];

  // ------------------------------------------------------------ languages (home page only)
  // English, Kannada and Hindi. Crop names stay in English so they match the recommendation page.
  // [code, name in its own script]
  var LANGS = [["en", "English"], ["kn", "ಕನ್ನಡ"], ["hi", "हिन्दी"], ["te", "తెలుగు"], ["ta", "தமிழ்"], ["mr", "मराठी"]];
  var TR = {
    kn: {
      "Home": "ಮುಖಪುಟ", "Model": "ಮಾದರಿ", "Crops": "ಬೆಳೆಗಳು", "Team": "ತಂಡ", "Start": "ಪ್ರಾರಂಭಿಸಿ", "Menu": "ಮೆನು", "Close": "ಮುಚ್ಚಿ",
      "Which Crop": "ನಿಮ್ಮ ಹೊಲಕ್ಕೆ", "Fits Your Field?": "ಯಾವ ಬೆಳೆ ಸೂಕ್ತ?",
      "SUB": "ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನದ ಏಳು ಮಾಹಿತಿಗಳನ್ನು ನಮೂದಿಸಿ. 2,200 ಹೊಲಗಳ ದಾಖಲೆಗಳಿಂದ ತರಬೇತಿ ಪಡೆದ ಮಾದರಿ ಅವುಗಳನ್ನು ಕೆಲವೇ ಕ್ಷಣಗಳಲ್ಲಿ 22 ಬೆಳೆಗಳೊಂದಿಗೆ ಹೋಲಿಸುತ್ತದೆ.",
      "Get a recommendation": "ಶಿಫಾರಸು ಪಡೆಯಿರಿ",
      "Model accuracy": "ಮಾದರಿಯ ನಿಖರತೆ", "Crops covered": "ಒಳಗೊಂಡ ಬೆಳೆಗಳು", "Training records": "ತರಬೇತಿ ದಾಖಲೆಗಳು", "Readings needed": "ಬೇಕಾದ ಮಾಹಿತಿಗಳು",
      "99.55% accuracy": "99.55% ನಿಖರತೆ", "The model": "ಮಾದರಿ", "Algorithm": "ಅಲ್ಗಾರಿದಮ್", "Naive Bayes classifier": "Naive Bayes ವರ್ಗೀಕರಣ ಮಾದರಿ",
      "Built in": "ನಿರ್ಮಿಸಿದ್ದು", "RapidMiner (Track A)": "RapidMiner (ಟ್ರ್ಯಾಕ್ A)", "Trained on": "ತರಬೇತಿ", "2,200 field records": "2,200 ಹೊಲಗಳ ದಾಖಲೆಗಳು",
      "Accuracy": "ನಿಖರತೆ", "Inputs": "ಇನ್‌ಪುಟ್‌ಗಳು", "N, P, K, temperature, humidity, pH, rainfall": "N, P, K, ತಾಪಮಾನ, ಆರ್ದ್ರತೆ, pH, ಮಳೆ",
      "Output": "ಫಲಿತಾಂಶ", "Best crop, runner-up and match strength": "ಉತ್ತಮ ಬೆಳೆ, ಎರಡನೇ ಆಯ್ಕೆ ಮತ್ತು ಹೊಂದಾಣಿಕೆಯ ಮಟ್ಟ",
      "Covered by the model": "ಮಾದರಿ ಒಳಗೊಂಡಿರುವ", "22 crops": "22 ಬೆಳೆಗಳು", "Cereals": "ಧಾನ್ಯಗಳು", "Pulses": "ಬೇಳೆಕಾಳುಗಳು", "Fruits": "ಹಣ್ಣುಗಳು", "Cash crops": "ವಾಣಿಜ್ಯ ಬೆಳೆಗಳು",
      "Team lead": "ತಂಡದ ನಾಯಕ", "College": "ಕಾಲೇಜು", "Track A": "ಟ್ರ್ಯಾಕ್ A", "Track B": "ಟ್ರ್ಯಾಕ್ B",
      "Model in RapidMiner": "RapidMiner ನಲ್ಲಿ ಮಾದರಿ", "App in Mendix": "Mendix ನಲ್ಲಿ ಆ್ಯಪ್", "Language": "ಭಾಷೆ"
    },
    hi: {
      "Home": "होम", "Model": "मॉडल", "Crops": "फ़सलें", "Team": "टीम", "Start": "शुरू करें", "Menu": "मेन्यू", "Close": "बंद करें",
      "Which Crop": "आपके खेत के लिए", "Fits Your Field?": "कौन-सी फ़सल सही है?",
      "SUB": "मिट्टी और मौसम की सात जानकारियाँ भरें। 2,200 खेतों के रिकॉर्ड पर प्रशिक्षित मॉडल कुछ ही सेकंड में उन्हें 22 फ़सलों से मिलाता है।",
      "Get a recommendation": "सुझाव पाएँ",
      "Model accuracy": "मॉडल की सटीकता", "Crops covered": "शामिल फ़सलें", "Training records": "प्रशिक्षण रिकॉर्ड", "Readings needed": "ज़रूरी जानकारियाँ",
      "99.55% accuracy": "99.55% सटीकता", "The model": "मॉडल", "Algorithm": "एल्गोरिदम", "Naive Bayes classifier": "Naive Bayes क्लासिफ़ायर",
      "Built in": "किसमें बना", "RapidMiner (Track A)": "RapidMiner (ट्रैक A)", "Trained on": "प्रशिक्षण", "2,200 field records": "2,200 खेतों के रिकॉर्ड",
      "Accuracy": "सटीकता", "Inputs": "इनपुट", "N, P, K, temperature, humidity, pH, rainfall": "N, P, K, तापमान, नमी, pH, वर्षा",
      "Output": "परिणाम", "Best crop, runner-up and match strength": "सबसे उपयुक्त फ़सल, दूसरा विकल्प और मिलान की मज़बूती",
      "Covered by the model": "मॉडल में शामिल", "22 crops": "22 फ़सलें", "Cereals": "अनाज", "Pulses": "दालें", "Fruits": "फल", "Cash crops": "नकदी फ़सलें",
      "Team lead": "टीम लीडर", "College": "कॉलेज", "Track A": "ट्रैक A", "Track B": "ट्रैक B",
      "Model in RapidMiner": "RapidMiner में मॉडल", "App in Mendix": "Mendix में ऐप", "Language": "भाषा"
    },
    te: {
      "Home": "హోమ్", "Model": "మోడల్", "Crops": "పంటలు", "Team": "బృందం", "Start": "ప్రారంభించండి", "Menu": "మెనూ", "Close": "మూసివేయండి",
      "Which Crop": "మీ పొలానికి", "Fits Your Field?": "ఏ పంట సరైనది?",
      "SUB": "నేల మరియు వాతావరణానికి సంబంధించిన ఏడు వివరాలను నమోదు చేయండి. 2,200 పొలాల రికార్డులతో శిక్షణ పొందిన మోడల్ వాటిని క్షణాల్లో 22 పంటలతో పోలుస్తుంది.",
      "Get a recommendation": "సిఫార్సు పొందండి",
      "Model accuracy": "మోడల్ ఖచ్చితత్వం", "Crops covered": "చేర్చిన పంటలు", "Training records": "శిక్షణ రికార్డులు", "Readings needed": "అవసరమైన వివరాలు",
      "99.55% accuracy": "99.55% ఖచ్చితత్వం", "The model": "మోడల్", "Algorithm": "అల్గారిథం", "Naive Bayes classifier": "Naive Bayes వర్గీకరణ మోడల్",
      "Built in": "తయారైనది", "RapidMiner (Track A)": "RapidMiner (ట్రాక్ A)", "Trained on": "శిక్షణ", "2,200 field records": "2,200 పొలాల రికార్డులు",
      "Accuracy": "ఖచ్చితత్వం", "Inputs": "ఇన్‌పుట్‌లు", "N, P, K, temperature, humidity, pH, rainfall": "N, P, K, ఉష్ణోగ్రత, తేమ, pH, వర్షపాతం",
      "Output": "ఫలితం", "Best crop, runner-up and match strength": "ఉత్తమ పంట, రెండవ ఎంపిక మరియు సరిపోలిక స్థాయి",
      "Covered by the model": "మోడల్‌లో చేర్చినవి", "22 crops": "22 పంటలు", "Cereals": "ధాన్యాలు", "Pulses": "పప్పుధాన్యాలు", "Fruits": "పండ్లు", "Cash crops": "వాణిజ్య పంటలు",
      "Team lead": "బృంద నాయకుడు", "College": "కళాశాల", "Track A": "ట్రాక్ A", "Track B": "ట్రాక్ B",
      "Model in RapidMiner": "RapidMiner లో మోడల్", "App in Mendix": "Mendix లో యాప్", "Language": "భాష"
    },
    ta: {
      "Home": "முகப்பு", "Model": "மாதிரி", "Crops": "பயிர்கள்", "Team": "குழு", "Start": "தொடங்கு", "Menu": "பட்டி", "Close": "மூடு",
      "Which Crop": "உங்கள் வயலுக்கு", "Fits Your Field?": "எந்த பயிர் ஏற்றது?",
      "SUB": "மண் மற்றும் வானிலை தொடர்பான ஏழு அளவீடுகளை உள்ளிடுங்கள். 2,200 வயல் பதிவுகளில் பயிற்சி பெற்ற மாதிரி அவற்றை சில நொடிகளில் 22 பயிர்களுடன் ஒப்பிடுகிறது.",
      "Get a recommendation": "பரிந்துரை பெறுங்கள்",
      "Model accuracy": "மாதிரியின் துல்லியம்", "Crops covered": "உள்ளடக்கிய பயிர்கள்", "Training records": "பயிற்சி பதிவுகள்", "Readings needed": "தேவையான அளவீடுகள்",
      "99.55% accuracy": "99.55% துல்லியம்", "The model": "மாதிரி", "Algorithm": "அல்காரிதம்", "Naive Bayes classifier": "Naive Bayes வகைப்படுத்தி",
      "Built in": "உருவாக்கியது", "RapidMiner (Track A)": "RapidMiner (டிராக் A)", "Trained on": "பயிற்சி", "2,200 field records": "2,200 வயல் பதிவுகள்",
      "Accuracy": "துல்லியம்", "Inputs": "உள்ளீடுகள்", "N, P, K, temperature, humidity, pH, rainfall": "N, P, K, வெப்பநிலை, ஈரப்பதம், pH, மழையளவு",
      "Output": "முடிவு", "Best crop, runner-up and match strength": "சிறந்த பயிர், இரண்டாவது தேர்வு மற்றும் பொருத்த அளவு",
      "Covered by the model": "மாதிரியில் உள்ளவை", "22 crops": "22 பயிர்கள்", "Cereals": "தானியங்கள்", "Pulses": "பருப்பு வகைகள்", "Fruits": "பழங்கள்", "Cash crops": "பணப் பயிர்கள்",
      "Team lead": "குழுத் தலைவர்", "College": "கல்லூரி", "Track A": "டிராக் A", "Track B": "டிராக் B",
      "Model in RapidMiner": "RapidMiner இல் மாதிரி", "App in Mendix": "Mendix இல் செயலி", "Language": "மொழி"
    },
    mr: {
      "Home": "मुख्यपृष्ठ", "Model": "मॉडेल", "Crops": "पिके", "Team": "टीम", "Start": "सुरू करा", "Menu": "मेनू", "Close": "बंद करा",
      "Which Crop": "तुमच्या शेतासाठी", "Fits Your Field?": "कोणते पीक योग्य?",
      "SUB": "माती आणि हवामानाच्या सात नोंदी भरा. 2,200 शेतांच्या नोंदींवर प्रशिक्षित मॉडेल काही सेकंदांत त्यांची 22 पिकांशी तुलना करते.",
      "Get a recommendation": "शिफारस मिळवा",
      "Model accuracy": "मॉडेलची अचूकता", "Crops covered": "समाविष्ट पिके", "Training records": "प्रशिक्षण नोंदी", "Readings needed": "आवश्यक नोंदी",
      "99.55% accuracy": "99.55% अचूकता", "The model": "मॉडेल", "Algorithm": "अल्गोरिदम", "Naive Bayes classifier": "Naive Bayes वर्गीकरण मॉडेल",
      "Built in": "कशात बनवले", "RapidMiner (Track A)": "RapidMiner (ट्रॅक A)", "Trained on": "प्रशिक्षण", "2,200 field records": "2,200 शेतांच्या नोंदी",
      "Accuracy": "अचूकता", "Inputs": "इनपुट", "N, P, K, temperature, humidity, pH, rainfall": "N, P, K, तापमान, आर्द्रता, pH, पाऊस",
      "Output": "निकाल", "Best crop, runner-up and match strength": "सर्वोत्तम पीक, दुसरा पर्याय आणि जुळणीची ताकद",
      "Covered by the model": "मॉडेलमध्ये समाविष्ट", "22 crops": "22 पिके", "Cereals": "तृणधान्ये", "Pulses": "कडधान्ये", "Fruits": "फळे", "Cash crops": "नगदी पिके",
      "Team lead": "टीम लीडर", "College": "महाविद्यालय", "Track A": "ट्रॅक A", "Track B": "ट्रॅक B",
      "Model in RapidMiner": "RapidMiner मध्ये मॉडेल", "App in Mendix": "Mendix मध्ये ॲप", "Language": "भाषा"
    }
  };
  // Recommendation-page strings (from the Mendix page and microflow), merged into TR
  var TRW = {"kn": {"Crop recommendation": "ಬೆಳೆ ಶಿಫಾರಸು", "Field readings": "ಹೊಲದ ಮಾಹಿತಿ", "Soil test (N, P, K, pH) and local weather. Enter all seven, then get a recommendation.": "ಮಣ್ಣು ಪರೀಕ್ಷೆ (N, P, K, pH) ಮತ್ತು ಸ್ಥಳೀಯ ಹವಾಮಾನ. ಎಲ್ಲಾ ಏಳನ್ನೂ ನಮೂದಿಸಿ, ನಂತರ ಶಿಫಾರಸು ಪಡೆಯಿರಿ.", "Try a real field record": "ನಿಜವಾದ ಹೊಲದ ದಾಖಲೆ ಪ್ರಯತ್ನಿಸಿ", "Nitrogen (N)": "ಸಾರಜನಕ (N)", "Phosphorus (P)": "ರಂಜಕ (P)", "Potassium (K)": "ಪೊಟ್ಯಾಸಿಯಮ್ (K)", "Temperature (°C)": "ತಾಪಮಾನ (°C)", "Humidity (%)": "ಆರ್ದ್ರತೆ (%)", "Soil pH": "ಮಣ್ಣಿನ pH", "Rainfall (mm)": "ಮಳೆ (mm)", "Get recommendation": "ಶಿಫಾರಸು ಪಡೆಯಿರಿ", "Recommendation": "ಶಿಫಾರಸು", "Your result appears here. Try the rice example: N 90, P 42, K 43, 20.9 °C, 82% humidity, pH 6.5, 203 mm.": "ನಿಮ್ಮ ಫಲಿತಾಂಶ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ. ಭತ್ತದ ಉದಾಹರಣೆ ಪ್ರಯತ್ನಿಸಿ: N 90, P 42, K 43, 20.9 °C, 82% ಆರ್ದ್ರತೆ, pH 6.5, 203 mm.", "Recommended crop": "ಶಿಫಾರಸು ಮಾಡಿದ ಬೆಳೆ", "Second choice": "ಎರಡನೇ ಆಯ್ಕೆ", "Match quality": "ಹೊಂದಾಣಿಕೆಯ ಗುಣಮಟ್ಟ", "Strong match: your readings fit this crop well": "ಬಲವಾದ ಹೊಂದಾಣಿಕೆ: ನಿಮ್ಮ ಮಾಹಿತಿ ಈ ಬೆಳೆಗೆ ಚೆನ್ನಾಗಿ ಹೊಂದುತ್ತದೆ", "Closest match only: these conditions are unusual for all 22 crops": "ಹತ್ತಿರದ ಹೊಂದಾಣಿಕೆ ಮಾತ್ರ: ಈ ಪರಿಸ್ಥಿತಿಗಳು ಎಲ್ಲಾ 22 ಬೆಳೆಗಳಿಗೂ ಅಸಾಮಾನ್ಯ", "Typical temperature for this crop (C)": "ಈ ಬೆಳೆಯ ಸಾಮಾನ್ಯ ತಾಪಮಾನ (°C)", "Typical soil pH for this crop": "ಈ ಬೆಳೆಯ ಸಾಮಾನ್ಯ ಮಣ್ಣಿನ pH", "Typical humidity for this crop (%)": "ಈ ಬೆಳೆಯ ಸಾಮಾನ್ಯ ಆರ್ದ್ರತೆ (%)", "Typical rainfall for this crop (mm)": "ಈ ಬೆಳೆಯ ಸಾಮಾನ್ಯ ಮಳೆ (mm)", "FOOT": "Naive Bayes · 22 ಬೆಳೆಗಳು · 2,200 ಹೊಲಗಳ ದಾಖಲೆಗಳು · 99.55% ನಿಖರತೆ", "Back to home": "ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ"}, "hi": {"Crop recommendation": "फ़सल सुझाव", "Field readings": "खेत की जानकारी", "Soil test (N, P, K, pH) and local weather. Enter all seven, then get a recommendation.": "मिट्टी की जाँच (N, P, K, pH) और स्थानीय मौसम। सभी सात भरें, फिर सुझाव पाएँ।", "Try a real field record": "असली खेत का रिकॉर्ड आज़माएँ", "Nitrogen (N)": "नाइट्रोजन (N)", "Phosphorus (P)": "फ़ॉस्फ़ोरस (P)", "Potassium (K)": "पोटैशियम (K)", "Temperature (°C)": "तापमान (°C)", "Humidity (%)": "नमी (%)", "Soil pH": "मिट्टी का pH", "Rainfall (mm)": "वर्षा (mm)", "Get recommendation": "सुझाव पाएँ", "Recommendation": "सुझाव", "Your result appears here. Try the rice example: N 90, P 42, K 43, 20.9 °C, 82% humidity, pH 6.5, 203 mm.": "आपका परिणाम यहाँ दिखेगा। धान का उदाहरण आज़माएँ: N 90, P 42, K 43, 20.9 °C, 82% नमी, pH 6.5, 203 mm।", "Recommended crop": "सुझाई गई फ़सल", "Second choice": "दूसरा विकल्प", "Match quality": "मिलान की गुणवत्ता", "Strong match: your readings fit this crop well": "मज़बूत मिलान: आपकी जानकारी इस फ़सल से अच्छी तरह मेल खाती है", "Closest match only: these conditions are unusual for all 22 crops": "केवल निकटतम मिलान: ये परिस्थितियाँ सभी 22 फ़सलों के लिए असामान्य हैं", "Typical temperature for this crop (C)": "इस फ़सल का सामान्य तापमान (°C)", "Typical soil pH for this crop": "इस फ़सल के लिए मिट्टी का सामान्य pH", "Typical humidity for this crop (%)": "इस फ़सल के लिए सामान्य नमी (%)", "Typical rainfall for this crop (mm)": "इस फ़सल के लिए सामान्य वर्षा (mm)", "FOOT": "Naive Bayes · 22 फ़सलें · 2,200 खेतों के रिकॉर्ड · 99.55% सटीकता", "Back to home": "होम पर वापस जाएँ"}, "te": {"Crop recommendation": "పంట సిఫార్సు", "Field readings": "పొలం వివరాలు", "Soil test (N, P, K, pH) and local weather. Enter all seven, then get a recommendation.": "నేల పరీక్ష (N, P, K, pH) మరియు స్థానిక వాతావరణం. ఏడింటినీ నమోదు చేసి, ఆపై సిఫార్సు పొందండి.", "Try a real field record": "నిజమైన పొలం రికార్డును ప్రయత్నించండి", "Nitrogen (N)": "నత్రజని (N)", "Phosphorus (P)": "భాస్వరం (P)", "Potassium (K)": "పొటాషియం (K)", "Temperature (°C)": "ఉష్ణోగ్రత (°C)", "Humidity (%)": "తేమ (%)", "Soil pH": "నేల pH", "Rainfall (mm)": "వర్షపాతం (mm)", "Get recommendation": "సిఫార్సు పొందండి", "Recommendation": "సిఫార్సు", "Your result appears here. Try the rice example: N 90, P 42, K 43, 20.9 °C, 82% humidity, pH 6.5, 203 mm.": "మీ ఫలితం ఇక్కడ కనిపిస్తుంది. వరి ఉదాహరణను ప్రయత్నించండి: N 90, P 42, K 43, 20.9 °C, 82% తేమ, pH 6.5, 203 mm.", "Recommended crop": "సిఫార్సు చేసిన పంట", "Second choice": "రెండవ ఎంపిక", "Match quality": "సరిపోలిక నాణ్యత", "Strong match: your readings fit this crop well": "బలమైన సరిపోలిక: మీ వివరాలు ఈ పంటకు బాగా సరిపోతాయి", "Closest match only: these conditions are unusual for all 22 crops": "దగ్గరి సరిపోలిక మాత్రమే: ఈ పరిస్థితులు మొత్తం 22 పంటలకూ అసాధారణం", "Typical temperature for this crop (C)": "ఈ పంటకు సాధారణ ఉష్ణోగ్రత (°C)", "Typical soil pH for this crop": "ఈ పంటకు సాధారణ నేల pH", "Typical humidity for this crop (%)": "ఈ పంటకు సాధారణ తేమ (%)", "Typical rainfall for this crop (mm)": "ఈ పంటకు సాధారణ వర్షపాతం (mm)", "FOOT": "Naive Bayes · 22 పంటలు · 2,200 పొలాల రికార్డులు · 99.55% ఖచ్చితత్వం", "Back to home": "హోమ్‌కు తిరిగి వెళ్లండి"}, "ta": {"Crop recommendation": "பயிர் பரிந்துரை", "Field readings": "வயல் அளவீடுகள்", "Soil test (N, P, K, pH) and local weather. Enter all seven, then get a recommendation.": "மண் பரிசோதனை (N, P, K, pH) மற்றும் உள்ளூர் வானிலை. ஏழையும் உள்ளிட்டு, பிறகு பரிந்துரை பெறுங்கள்.", "Try a real field record": "உண்மையான வயல் பதிவை முயற்சிக்கவும்", "Nitrogen (N)": "நைட்ரஜன் (N)", "Phosphorus (P)": "பாஸ்பரஸ் (P)", "Potassium (K)": "பொட்டாசியம் (K)", "Temperature (°C)": "வெப்பநிலை (°C)", "Humidity (%)": "ஈரப்பதம் (%)", "Soil pH": "மண் pH", "Rainfall (mm)": "மழையளவு (mm)", "Get recommendation": "பரிந்துரை பெறுங்கள்", "Recommendation": "பரிந்துரை", "Your result appears here. Try the rice example: N 90, P 42, K 43, 20.9 °C, 82% humidity, pH 6.5, 203 mm.": "உங்கள் முடிவு இங்கே தோன்றும். நெல் உதாரணத்தை முயற்சிக்கவும்: N 90, P 42, K 43, 20.9 °C, 82% ஈரப்பதம், pH 6.5, 203 mm.", "Recommended crop": "பரிந்துரைக்கப்பட்ட பயிர்", "Second choice": "இரண்டாவது தேர்வு", "Match quality": "பொருத்தத்தின் தரம்", "Strong match: your readings fit this crop well": "வலுவான பொருத்தம்: உங்கள் அளவீடுகள் இந்த பயிருக்கு நன்றாகப் பொருந்துகின்றன", "Closest match only: these conditions are unusual for all 22 crops": "அருகிலுள்ள பொருத்தம் மட்டுமே: இந்த நிலைமைகள் 22 பயிர்களுக்கும் அசாதாரணமானவை", "Typical temperature for this crop (C)": "இந்த பயிருக்கான வழக்கமான வெப்பநிலை (°C)", "Typical soil pH for this crop": "இந்த பயிருக்கான வழக்கமான மண் pH", "Typical humidity for this crop (%)": "இந்த பயிருக்கான வழக்கமான ஈரப்பதம் (%)", "Typical rainfall for this crop (mm)": "இந்த பயிருக்கான வழக்கமான மழையளவு (mm)", "FOOT": "Naive Bayes · 22 பயிர்கள் · 2,200 வயல் பதிவுகள் · 99.55% துல்லியம்", "Back to home": "முகப்புக்குத் திரும்பு"}, "mr": {"Crop recommendation": "पीक शिफारस", "Field readings": "शेताच्या नोंदी", "Soil test (N, P, K, pH) and local weather. Enter all seven, then get a recommendation.": "माती परीक्षण (N, P, K, pH) आणि स्थानिक हवामान. सर्व सात भरा, मग शिफारस मिळवा.", "Try a real field record": "खऱ्या शेताची नोंद वापरून पाहा", "Nitrogen (N)": "नायट्रोजन (N)", "Phosphorus (P)": "फॉस्फरस (P)", "Potassium (K)": "पोटॅशियम (K)", "Temperature (°C)": "तापमान (°C)", "Humidity (%)": "आर्द्रता (%)", "Soil pH": "मातीचा pH", "Rainfall (mm)": "पाऊस (mm)", "Get recommendation": "शिफारस मिळवा", "Recommendation": "शिफारस", "Your result appears here. Try the rice example: N 90, P 42, K 43, 20.9 °C, 82% humidity, pH 6.5, 203 mm.": "तुमचा निकाल येथे दिसेल. भाताचे उदाहरण वापरून पाहा: N 90, P 42, K 43, 20.9 °C, 82% आर्द्रता, pH 6.5, 203 mm.", "Recommended crop": "शिफारस केलेले पीक", "Second choice": "दुसरा पर्याय", "Match quality": "जुळणीची गुणवत्ता", "Strong match: your readings fit this crop well": "चांगली जुळणी: तुमच्या नोंदी या पिकाशी चांगल्या जुळतात", "Closest match only: these conditions are unusual for all 22 crops": "फक्त जवळची जुळणी: या परिस्थिती सर्व 22 पिकांसाठी असामान्य आहेत", "Typical temperature for this crop (C)": "या पिकासाठी सामान्य तापमान (°C)", "Typical soil pH for this crop": "या पिकासाठी सामान्य मातीचा pH", "Typical humidity for this crop (%)": "या पिकासाठी सामान्य आर्द्रता (%)", "Typical rainfall for this crop (mm)": "या पिकासाठी सामान्य पाऊस (mm)", "FOOT": "Naive Bayes · 22 पिके · 2,200 शेतांच्या नोंदी · 99.55% अचूकता", "Back to home": "मुख्यपृष्ठावर परत जा"}};
  Object.keys(TRW).forEach(function (l) { for (var k in TRW[l]) TR[l][k] = TRW[l][k]; });
  var EN = { FOOT: "Naive Bayes · 22 crops · 2,200 field records · 99.55% accuracy" };
  // crop label -> [English, kn, hi, te, ta, mr]
  var CROPS = {"rice": ["Rice", "ಭತ್ತ", "धान", "వరి", "நெல்", "भात"], "maize": ["Maize", "ಮೆಕ್ಕೆಜೋಳ", "मक्का", "మొక్కజొన్న", "மக்காச்சோளம்", "मका"], "chickpea": ["Chickpea", "ಕಡಲೆ", "चना", "శనగలు", "கொண்டைக்கடலை", "हरभरा"], "kidneybeans": ["Kidney beans", "ರಾಜ್ಮಾ", "राजमा", "రాజ్మా", "ராஜ்மா", "राजमा"], "pigeonpeas": ["Pigeon peas", "ತೊಗರಿ", "अरहर", "కందులు", "துவரை", "तूर"], "mothbeans": ["Moth beans", "ಮಡಕೆ ಕಾಳು", "मोठ", "మోత్ బీన్స్", "நரிப்பயறு", "मटकी"], "mungbean": ["Mung bean", "ಹೆಸರು ಕಾಳು", "मूंग", "పెసలు", "பாசிப்பயறு", "मूग"], "blackgram": ["Black gram", "ಉದ್ದು", "उड़द", "మినుములు", "உளுந்து", "उडीद"], "lentil": ["Lentil", "ಮಸೂರ", "मसूर", "మసూర్", "மசூர்", "मसूर"], "pomegranate": ["Pomegranate", "ದಾಳಿಂಬೆ", "अनार", "దానిమ్మ", "மாதுளை", "डाळिंब"], "banana": ["Banana", "ಬಾಳೆ", "केला", "అరటి", "வாழை", "केळी"], "mango": ["Mango", "ಮಾವು", "आम", "మామిడి", "மாம்பழம்", "आंबा"], "grapes": ["Grapes", "ದ್ರಾಕ್ಷಿ", "अंगूर", "ద్రాక్ష", "திராட்சை", "द्राक्षे"], "watermelon": ["Watermelon", "ಕಲ್ಲಂಗಡಿ", "तरबूज", "పుచ్చకాయ", "தர்பூசணி", "कलिंगड"], "muskmelon": ["Muskmelon", "ಕರಬೂಜ", "खरबूजा", "ఖర్బూజ", "முலாம்பழம்", "खरबूज"], "apple": ["Apple", "ಸೇಬು", "सेब", "ఆపిల్", "ஆப்பிள்", "सफरचंद"], "orange": ["Orange", "ಕಿತ್ತಳೆ", "संतरा", "నారింజ", "ஆரஞ்சு", "संत्री"], "papaya": ["Papaya", "ಪಪ್ಪಾಯಿ", "पपीता", "బొప్పాయి", "பப்பாளி", "पपई"], "coconut": ["Coconut", "ತೆಂಗು", "नारियल", "కొబ్బరి", "தென்னை", "नारळ"], "cotton": ["Cotton", "ಹತ್ತಿ", "कपास", "పత్తి", "பருத்தி", "कापूस"], "jute": ["Jute", "ಸೆಣಬು", "जूट", "జనపనార", "சணல்", "ताग"], "coffee": ["Coffee", "ಕಾಫಿ", "कॉफ़ी", "కాఫీ", "காபி", "कॉफी"]};
  var LI = { en: 0, kn: 1, hi: 2, te: 3, ta: 4, mr: 5 };
  function cropKey(x) { return String(x).toLowerCase().replace(/[^a-z]/g, ""); }
  // a crop name in the current language, or null when x is not one crop name
  function cropName(x) { var c = CROPS[cropKey(x)]; return c && !/\s{2,}/.test(x) ? c[LI[LANG] || 0] : null; }
  var SUB_EN = "Enter seven soil and weather readings. A model trained on 2,200 field records matches them against 22 crops in seconds.";
  var LANG = (function () { try { var l = localStorage.getItem("ca-lang"); return TR[l] ? l : "en"; } catch (e) { return "en"; } })();
  // translate an English string; "SUB" is the long sub-headline
  function t(en) { var d = TR[LANG]; if (en === "SUB") return d ? d.SUB : SUB_EN; return (d && d[en]) || EN[en] || en; }
  function langName(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i][1]; return "English"; }
  var GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z"/></g></svg>';
  var CHEV = '<svg class="rt-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function langSwitch() {
    return '<div class="rt-lang"><button type="button" class="rt-lang-btn" aria-haspopup="true" aria-expanded="false">' + GLOBE +
      '<span class="rt-lang-cur" lang="' + LANG + '">' + langName(LANG) + "</span>" + CHEV + "</button>" +
      '<ul class="rt-lang-list" role="menu" hidden>' + LANGS.map(function (l) {
        return '<li role="none"><button type="button" role="menuitemradio" lang="' + l[0] + '" data-lang="' + l[0] + '" aria-checked="' + (l[0] === LANG) + '">' + l[1] + "</button></li>";
      }).join("") + "</ul></div>";
  }


  function navLinks(cls) {
    return NAV.map(function (n) { return '<a href="#" data-nav="' + n[0] + '"' + (n[0] === "home" ? ' class="active" aria-current="page"' : "") + ' data-i18n="' + n[1] + '">' + t(n[1]) + "</a>"; }).join("");
  }
  function build() {
    var el = document.createElement("div");
    el.className = "rt"; el.lang = LANG;
    el.innerHTML =
      '<div class="rt-bg"><canvas class="rt-gl" aria-hidden="true"></canvas></div>' +
      '<div class="rt-page">' +
        '<header class="rt-header">' +
          '<a class="rt-logo" href="#" data-nav="home" aria-label="Crop Advisor home">' + LOGO + "</a>" +
          '<nav class="rt-nav" aria-label="Primary">' + navLinks() + "</nav>" +
          '<a class="rt-signin" href="#" data-cta data-i18n="Start">' + t("Start") + '</a>' + langSwitch() +
          '<button class="rt-burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="rt-menu"><span></span><span></span><span></span></button>' +
        "</header>" +
        '<div class="rt-overlay" hidden></div>' +
        '<div class="rt-menu" id="rt-menu" hidden><nav class="rt-mlinks">' + navLinks() + '</nav><a class="rt-signin" href="#" data-cta data-i18n="Start">' + t("Start") + '</a></div>' +
        '<div class="rt-sheet" role="dialog" aria-modal="false" hidden><button class="rt-x" type="button" aria-label="Close">&times;</button><p class="rt-sk"></p><h2></h2><div class="rt-sb"></div></div>' +
        '<main class="rt-hero">' +
          '<div class="rt-trust rt-anim" style="--d:.05s">' +
            '<span class="rt-av a1"><i class="fa-solid fa-seedling"></i></span>' +
            '<span class="rt-av a2"><i class="fa-solid fa-wheat-awn"></i></span>' +
            '<span class="rt-av a3"><i class="fa-solid fa-droplet"></i></span>' +
            '<span class="rt-pill">AI Datathon 2026 · BMSCE</span>' +
          "</div>" +
          '<h1 class="rt-headline"><span data-i18n="Which Crop">' + t("Which Crop") + '</span><span data-i18n="Fits Your Field?">' + t("Fits Your Field?") + '</span></h1>' +
          '<p class="rt-sub rt-anim" style="--d:.28s" data-i18n="SUB">' + t("SUB") + '</p>' +
          '<a class="rt-cta rt-anim" style="--d:.4s" href="#" data-cta data-i18n="Get a recommendation">' + t("Get a recommendation") + '</a>' +
        "</main>" +
        '<footer class="rt-stats">' + STATS.map(function (s, i) {
          return '<div class="rt-stat rt-anim" style="--d:' + (0.5 + i * 0.08).toFixed(2) + 's"><div class="rt-ico">' + s[0].replace("<", "&lt;") + '</div>' +
            '<div class="rt-val" data-t="' + s[1] + '" data-s="' + s[2] + '" data-d="' + s[3] + '">' + fmt(0, s[3], s[2]) + '</div><div class="rt-lbl" data-i18n="' + s[4] + '">' + t(s[4]) + "</div></div>";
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
      if (!key || key === "home") { S.sheetKey = null; sheet.hidden = true; overlay.hidden = menu.hidden; mark("home"); return; }
      var d = INFO[key]; S.sheetKey = key;
      sheet.querySelector(".rt-sk").textContent = t(d[0]);
      sheet.querySelector("h2").textContent = t(d[1]);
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
    function setLang(l) {
      LANG = TR[l] ? l : "en"; el.lang = LANG; document.body.setAttribute("data-ca-lang", LANG);
      try { localStorage.setItem("ca-lang", LANG); } catch (e) {}
      [].forEach.call(el.querySelectorAll("[data-i18n]"), function (n) { n.textContent = t(n.getAttribute("data-i18n")); });
      [].forEach.call(el.querySelectorAll("[data-lang]"), function (b) { b.setAttribute("aria-checked", b.getAttribute("data-lang") === LANG ? "true" : "false"); });
      var cur = q(".rt-lang-cur"); cur.textContent = langName(LANG); cur.lang = LANG;
      q(".rt-lang-btn").setAttribute("aria-label", t("Language") + ": " + langName(LANG));
      burger.setAttribute("aria-label", t("Menu")); q(".rt-x").setAttribute("aria-label", t("Close"));
      if (S.sheetKey) setSheet(S.sheetKey);
    }
    S.setLang = setLang;
    var langList = q(".rt-lang-list");
    function setLangMenu(open) {
      langList.hidden = !open; q(".rt-lang-btn").setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var c = langList.querySelector('[aria-checked="true"]'); if (c) c.focus(); }
    }
    S.onDocClick = function (e) { if (!langList.hidden && !e.target.closest(".rt-lang")) setLangMenu(false); };
    document.addEventListener("click", S.onDocClick);
    langList.addEventListener("keydown", function (e) {
      var items = [].slice.call(langList.querySelectorAll("button")), i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
      if (e.key === "Tab") setLangMenu(false);
    });
    setLang(LANG);
    el.addEventListener("click", function (e) {
      if (e.target.closest(".rt-lang-btn")) { e.preventDefault(); setLangMenu(langList.hidden); return; }
      var lb = e.target.closest("[data-lang]");
      if (lb) { e.preventDefault(); setLang(lb.getAttribute("data-lang")); setLangMenu(false); q(".rt-lang-btn").focus(); return; }
      var t = e.target.closest("[data-cta], [data-nav]");
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute("data-cta")) { S.close(); var real = document.querySelector(".ca-start"); if (real) real.click(); return; }
      setMenu(false); setSheet(t.getAttribute("data-nav"));
    });
    S.onKey = function (e) {
      if (e.key !== "Escape" || !S) return;
      if (!langList.hidden) { setLangMenu(false); q(".rt-lang-btn").focus(); return; }
      S.close();
    };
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
    if (S.onDocClick) document.removeEventListener("click", S.onDocClick);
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
      var t = (l.getAttribute("data-en") || l.textContent).toLowerCase();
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
      box.innerHTML = '<span class="control-label" aria-hidden="true">&nbsp;</span><button type="button" class="rt-go"><span class="rt-go-t">Get recommendation</span>' +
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

  // ------------------------------------------------------------ recommendation page languages
  // Mendix keeps redrawing labels and results, so translate leaf text each time the page changes,
  // keeping the English original in data-en (fieldFor and later re-translation read it).
  var WS_SEL = ".ca-ws .control-label, .ca-ws h3.mx-text, .ca-ws p.mx-text, .ca-ws .form-control-static, .rt-ex > span, .rt-ex button, .rt-go-t";
  function trText(en) {
    if (LANG === "en") return en;
    var d = TR[LANG]; if (d && d[en]) return d[en];
    return en.indexOf(" ") < 0 ? (cropName(en) || en) : en;
  }
  function translateWs() {
    var ws = document.querySelector(".ca-ws"); if (!ws) return;
    [].forEach.call(document.querySelectorAll(WS_SEL), function (n) {
      if (n.children.length) return;
      var cur = n.textContent.trim(); if (!cur) return;
      if (n.getAttribute("data-tr") !== cur) n.setAttribute("data-en", cur);
      var out = trText(n.getAttribute("data-en"));
      if (cur !== out) n.textContent = out;
      n.setAttribute("data-tr", out);
    });
    ws.style.setProperty("--ca-title", JSON.stringify(t("Crop recommendation")));
    ws.style.setProperty("--ca-foot", JSON.stringify(t("FOOT")));
    var back = ws.querySelector(".rt-back"); if (back) back.setAttribute("aria-label", t("Back to home"));
  }
  function setLangAll(l) {
    LANG = TR[l] ? l : "en";
    try { localStorage.setItem("ca-lang", LANG); } catch (e) {}
    document.body.setAttribute("data-ca-lang", LANG);
    if (S && S.setLang) S.setLang(LANG);
    [].forEach.call(document.querySelectorAll(".rt-wslang [data-lang]"), function (b) { b.setAttribute("aria-checked", b.getAttribute("data-lang") === LANG ? "true" : "false"); });
    var cur = document.querySelector(".rt-wslang .rt-lang-cur"); if (cur) { cur.textContent = langName(LANG); cur.lang = LANG; }
    translateWs();
  }
  var WL = null;
  function wsLangMount() {
    if (WL) return;
    WL = document.createElement("div");
    WL.className = "rt-wslang"; WL.innerHTML = langSwitch();
    document.body.appendChild(WL);
    var btn = WL.querySelector(".rt-lang-btn"), list = WL.querySelector(".rt-lang-list");
    function open(o) { list.hidden = !o; btn.setAttribute("aria-expanded", o ? "true" : "false"); if (o) { var c = list.querySelector('[aria-checked="true"]'); if (c) c.focus(); } }
    btn.setAttribute("aria-label", t("Language") + ": " + langName(LANG));
    WL.addEventListener("click", function (e) {
      if (e.target.closest(".rt-lang-btn")) { open(list.hidden); return; }
      var b = e.target.closest("[data-lang]");
      if (b) { setLangAll(b.getAttribute("data-lang")); open(false); btn.setAttribute("aria-label", t("Language") + ": " + langName(LANG)); btn.focus(); }
    });
    WL.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { open(false); btn.focus(); return; }
      var items = [].slice.call(list.querySelectorAll("button")), i = items.indexOf(document.activeElement);
      if (i >= 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
    });
    WL.onDoc = function (e) { if (!list.hidden && !e.target.closest(".rt-wslang")) open(false); };
    document.addEventListener("click", WL.onDoc);
  }
  function wsLangUnmount() { if (!WL) return; document.removeEventListener("click", WL.onDoc); WL.remove(); WL = null; }
  document.body.setAttribute("data-ca-lang", LANG);

  // Mount while the Mendix home page is showing; remove once another page is showing.
  function sync() {
    var home = !!document.querySelector(".ca-content .ca-start");
    if (home && !S) mount();
    else if (!home && S && document.querySelector(".ca-ws, .mx-window, .mx-page:not(:has(.ca-content))")) unmount();
    var ws = !!document.querySelector(".ca-ws");
    if (ws && !W) wsMount(); else if (!ws && W) wsUnmount();
    if (ws) { addExamples(); addControls(); wsLangMount(); translateWs(); } else { document.body.classList.remove("rt-wsctl"); wsLangUnmount(); }
  }
  var queued = 0;
  new MutationObserver(function () {
    if (queued) return;
    queued = requestAnimationFrame(function () { queued = 0; sync(); });
  }).observe(document.getElementById("root") || document.body, { childList: true, subtree: true, characterData: true });
  sync();
})();
