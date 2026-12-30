/* ============================================================
   ambient.js — shared UI + per-page unique background animations
   ============================================================ */
(function () {
  "use strict";

  /* ---------- shared helpers ---------- */
  function $(id) { return document.getElementById(id); }

  /* ---------- scroll progress ---------- */
  var progress = $("progress");
  if (progress) {
    function onScroll() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- reveals + rail active state ---------- */
  if ("IntersectionObserver" in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".reveal, .rise").forEach(function (el) { revealIO.observe(el); });

    var railIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          document.querySelectorAll(".rail a").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-rail") === e.target.id); });
        }
      });
    }, { rootMargin: "-38% 0px -52% 0px" });
    ["start", "tracks", "ml-lab", "pipeline", "prompt-lab", "journey"].forEach(function (id) {
      var el = $(id); if (el) railIO.observe(el);
    });
  }

  /* ---------- ambient canvas ---------- */
  var canvas = document.getElementById("ambient-canvas");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, dpr = 1;

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize, { passive: true });
  resize();

  /* ---------- page detection ---------- */
  var path = window.location.pathname;
  var page = "index";
  if (path.includes("tracks")) page = "tracks";
  else if (path.includes("ml-lab")) page = "ml-lab";
  else if (path.includes("pipeline")) page = "pipeline";
  else if (path.includes("prompt-lab")) page = "prompt-lab";
  else if (path.includes("journey")) page = "journey";
  else if (path.includes("faq")) page = "faq";

  /* ---------- colors ---------- */
  var colors = {
    cyan: "#38c7f0",
    cyanBright: "#67e8f9",
    amber: "#f5b453",
    green: "#34d399",
    red: "#fb7185",
    purple: "#c084fc",
    faint: "rgba(113, 134, 154, 0.4)"
  };
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function hrgba(hex, a) {
    var m = String(hex).match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
    if (!m) return hex;
    return "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + a + ")";
  }

  /* ============================================================
     TRACKS — flowing track particles along 5 curved paths
     ============================================================ */
  var Tracks = {
    particles: [],
    trackColors: [colors.cyan, colors.amber, colors.green, colors.red, colors.purple],
    mouse: { x: -9999, y: -9999 },
    init: function () {
      this.particles = [];
      var startY = H * 0.15, endY = H * 0.85;
      for (var t = 0; t < 5; t++) {
        var trackY = startY + (endY - startY) * t / 4;
        var count = Math.round(W / 90);
        for (var i = 0; i < count; i++) {
          var x = rand(-60, W + 60);
          var progress = (x + 60) / (W + 120);
          var wave = Math.sin(progress * Math.PI * 4 + t * 1.2) * H * 0.02;
          this.particles.push({
            track: t, baseX: x, x: x, y: trackY + wave, baseY: trackY,
            speed: rand(0.15, 0.45), phase: rand(0, Math.PI * 2),
            r: rand(1.5, 3), color: this.trackColors[t]
          });
        }
      }
      document.addEventListener("pointermove", function (e) {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      }.bind(this));
      document.addEventListener("pointerleave", function () {
        this.mouse.x = -9999; this.mouse.y = -9999;
      }.bind(this));
    },
    step: function (t) {
      ctx.clearRect(0, 0, W, H);
      var time = t / 1000;
      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];
        p.x += p.speed;
        if (p.x > W + 60) {
          p.x = -60; p.baseX = -60;
        }
        var progress = (p.x + 60) / (W + 120);
        p.wave = Math.sin(progress * Math.PI * 4 + p.track * 1.2 + time * 0.5) * H * 0.03;
        p.y = p.baseY + p.wave;
        if (this.mouse.x > 0) {
          var dx = this.mouse.x - p.x, dy = this.mouse.y - p.y, dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 1) {
            var force = 0.3 * (1 - dist / 180);
            p.x += dx * force; p.y += dy * force;
          }
        }
        ctx.fillStyle = hrgba(p.color, Math.min(0.6, 0.2 + 0.4 * (p.r / 3)));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        var next = this.particles[i + 1];
        if (i % 4 === 0 && next && next.track === p.track) {
          ctx.strokeStyle = hrgba(p.color, 0.07);
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(next.x, next.y); ctx.stroke();
        }
      }
    }
  };

  /* ============================================================
     ML-LAB — neural pulse grid
     ============================================================ */
  var MlLab = {
    nodes: [], mouse: { x: -9999, y: -9999 },
    init: function () {
      this.nodes = [];
      var cols = Math.ceil(W / 60), rows = Math.ceil(H / 60);
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var cx = x * 60 + 30, cy = y * 60 + 30;
          this.nodes.push({
            x: cx, y: cy, baseX: cx, baseY: cy,
            phase: rand(0, Math.PI * 2), r: rand(1, 2.5), pulse: 0
          });
        }
      }
      document.addEventListener("pointermove", function (e) {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      }.bind(this));
    },
    step: function (t) {
      ctx.clearRect(0, 0, W, H);
      var time = t / 800, cx = W / 2, cy = H / 2;
      for (var n = 0; n < this.nodes.length; n++) {
        var nd = this.nodes[n];
        var dx = this.mouse.x - nd.x, dy = this.mouse.y - nd.y;
        var dist = Math.hypot(dx, dy);
        var influence = dist < 200 ? (1 - dist / 200) * 0.5 : 0;
        var dCenter = Math.hypot(nd.x - cx, nd.y - cy);
        var wave = Math.sin(dCenter * 0.01 - time) * 0.3;
        nd.pulse = Math.max(wave, influence);
        for (var m = 0; m < this.nodes.length; m++) {
          if (m === n) continue;
          var md = this.nodes[m];
          var dx = md.x - nd.x, dy = md.y - nd.y;
          if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue;
          var dd = Math.hypot(dx, dy);
          if (dd < 90) {
            var a = (0.05 * (1 - dd / 90)) * (nd.pulse + 0.3);
            ctx.strokeStyle = hrgba(colors.cyan, a);
            ctx.lineWidth = 0.5;
            ctx.beginPath(); ctx.moveTo(nd.x, nd.y); ctx.lineTo(md.x, md.y); ctx.stroke();
          }
        }
        var r = nd.r + nd.pulse * 2;
        var a = 0.15 + nd.pulse * 0.4;
        ctx.fillStyle = hrgba(colors.cyan, a);
        ctx.beginPath(); ctx.arc(nd.x, nd.y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  /* ============================================================
     PIPELINE — flowing pipeline particles
     ============================================================ */
  var Pipeline = {
    particles: [], mouse: { x: -9999, y: -9999 },
    init: function () {
      this.particles = [];
      var stageY = H * 0.5, stageCount = 4;
      var stageColors = [colors.cyan, colors.amber, colors.green, colors.purple];
      var spacing = W / (stageCount + 1);
      for (var s = 0; s < stageCount; s++) {
        var x = spacing * (s + 1);
        var count = Math.round(spacing / 50);
        for (var i = 0; i < count; i++) {
          this.particles.push({
            x: x + rand(-spacing * 0.35, spacing * 0.35),
            y: stageY + rand(-25, 25),
            vx: rand(-0.3, 0.3), vy: rand(-0.2, 0.2),
            r: rand(1.5, 3), color: stageColors[s]
          });
        }
      }
      document.addEventListener("pointermove", function (e) {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      }.bind(this));
    },
    step: function (t) {
      ctx.clearRect(0, 0, W, H);
      var time = t / 1000;
      var stageY = H * 0.5, stageCount = 4, spacing = W / (stageCount + 1);
      ctx.strokeStyle = "rgba(56, 199, 240, 0.05)";
      ctx.lineWidth = 1;
      ctx.setLineDash([10, 10]);
      for (var s = 0; s < stageCount; s++) {
        var x = spacing * (s + 1);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      ctx.setLineDash([]);
      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];
        var targetStage = Math.floor((time * 0.1) % stageCount);
        var targetX = spacing * (targetStage + 1);
        var dx = targetX - p.x;
        p.vx += dx * 0.001;
        p.vy += (stageY - p.y) * 0.0005;
        p.vx += rand(-0.02, 0.02); p.vy += rand(-0.02, 0.02);
        if (this.mouse.x > 0) {
          var mdx = this.mouse.x - p.x, mdy = this.mouse.y - p.y, mdist = Math.hypot(mdx, mdy);
          if (mdist < 150 && mdist > 1) {
            p.vx += (mdx / mdist) * 0.05; p.vy += (mdy / mdist) * 0.05;
          }
        }
        p.x += p.vx; p.y += p.vy; p.vx *= 0.98; p.vy *= 0.98;
        if (p.x < -50) p.x = W + 50; if (p.x > W + 50) p.x = -50;
        if (p.y < -50) p.y = H + 50; if (p.y > H + 50) p.y = -50;
        ctx.fillStyle = hrgba(p.color, 0.5);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hrgba(p.color, 0.15);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(p.x - p.vx * 5, p.y - p.vy * 5); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
    }
  };

  /* ============================================================
     PROMPT-LAB — thought ripple wave
     ============================================================ */
  var PromptLab = {
    ripples: [], particles: [],
    init: function () {
      this.ripples = [];
      this.particles = [];
      for (var i = 0; i < 3; i++) {
        this.ripples.push({
          x: rand(0.2, 0.8) * W, y: rand(0.2, 0.8) * H,
          r: rand(50, 200), maxR: rand(300, 500), auto: true
        });
      }
      for (var i = 0; i < 40; i++) {
        this.particles.push({
          x: rand(0, W), y: rand(0, H),
          vx: rand(-0.15, 0.15), vy: rand(-0.1, 0.1),
          r: rand(1, 2), life: 1, color: colors.cyan
        });
      }
      document.addEventListener("pointerdown", function (e) {
        this.ripples.push({ x: e.clientX, y: e.clientY, r: 0, maxR: Math.max(W, H) * 1.2 });
        for (var i = 0; i < 12; i++) {
          var a = rand(0, Math.PI * 2), s = rand(1, 3);
          this.particles.push({
            x: e.clientX, y: e.clientY,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            life: 1,
            color: [colors.cyan, colors.amber, colors.green, colors.purple][Math.floor(rand(0, 4))]
          });
        }
      }.bind(this));
    },
    step: function (t) {
      ctx.clearRect(0, 0, W, H);
      var time = t / 1000;
      for (var i = this.ripples.length - 1; i >= 0; i--) {
        var r = this.ripples[i];
        if (r.auto) r.r = Math.max(r.r, Math.sin(time * 0.5 + i) * 0.5 * r.maxR + r.maxR * 0.5);
        else { r.r += 3; }
        if (r.r > r.maxR && !r.auto) { this.ripples.splice(i, 1); continue; }
        var alpha = Math.max(0, 0.15 * (1 - r.r / r.maxR));
        ctx.strokeStyle = hrgba(colors.cyan, alpha);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      }
      for (var i = this.particles.length - 1; i >= 0; i--) {
        var p = this.particles[i];
        p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.vy *= 0.99;
        p.life -= 0.003;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        ctx.fillStyle = hrgba(p.color, p.life * 0.6);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
      }
      if (this.particles.length < 30 && Math.random() < 0.02) {
        this.particles.push({
          x: rand(0, W), y: rand(0, H),
          vx: rand(-0.1, 0.1), vy: rand(-0.1, 0.1),
          r: rand(1, 2), life: 1,
          color: [colors.cyan, colors.amber][Math.floor(rand(0, 2))]
        });
      }
    }
  };

  /* ============================================================
     JOURNEY — orbiting particles around journey cards
     ============================================================ */
  var Journey = {
    particles: [], mouse: { x: W / 2, y: H / 2 },
    init: function () {
      this.particles = [];
      var colors = [colors.cyan, colors.amber, colors.green];
      for (var o = 0; o < 3; o++) {
        for (var i = 0; i < 12; i++) {
          var angle = (i / 12) * Math.PI * 2;
          this.particles.push({
            orbit: o, angle: angle,
            radius: 120 + rand(-20, 20),
            speed: rand(0.0005, 0.0015) * (Math.random() > 0.5 ? 1 : -1),
            phase: rand(0, Math.PI * 2),
            r: rand(2, 4), color: colors[o]
          });
        }
      }
      document.addEventListener("pointermove", function (e) {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      }.bind(this));
    },
    step: function (t) {
      ctx.clearRect(0, 0, W, H);
      var time = t / 1000;
      var cardY = H * 0.55, centerX = W / 2;
      var centers = [
        { x: centerX - 320, y: cardY },
        { x: centerX, y: cardY },
        { x: centerX + 320, y: cardY }
      ];
      ctx.strokeStyle = "rgba(56, 199, 240, 0.04)";
      ctx.lineWidth = 1;
      for (var o = 0; o < 3; o++) {
        ctx.beginPath(); ctx.arc(centers[o].x, centers[o].y, 120, 0, Math.PI * 2); ctx.stroke();
      }
      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];
        var center = centers[p.orbit];
        var dx = this.mouse.x - center.x, dy = this.mouse.y - center.y;
        var dist = Math.hypot(dx, dy);
        var pull = dist < 400 ? 0.3 * (1 - dist / 400) : 0;
        p.angle += p.speed;
        var r = p.radius + Math.sin(time * 0.5 + p.phase) * 15;
        p.x = center.x + Math.cos(p.angle) * r + dx * pull * 0.5;
        p.y = center.y + Math.sin(p.angle) * r + dy * pull * 0.5;
        ctx.fillStyle = hrgba(p.color, 0.7);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hrgba(p.color, 0.08);
        ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(center.x, center.y); ctx.stroke();
      }
    }
  };

  /* ============================================================
     FAQ — gentle floating question particles
     ============================================================ */
  var Faq = {
    particles: [],
    init: function () {
      this.particles = [];
      for (var i = 0; i < 50; i++) {
        this.particles.push({
          x: rand(0, W), y: rand(0, H),
          vx: rand(-0.08, 0.08), vy: rand(-0.05, 0.02),
          r: rand(1, 3), alpha: rand(0.1, 0.4),
          color: [colors.cyan, "rgba(113,134,154,0.4)", colors.amber][Math.floor(rand(0, 3))],
          tw: rand(0, Math.PI * 2)
        });
      }
    },
    step: function (t) {
      ctx.clearRect(0, 0, W, H);
      var time = t / 2000;
      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];
        p.x += p.vx + Math.sin(time + p.tw) * 0.05;
        p.y += p.vy + Math.cos(time * 0.7 + p.tw) * 0.03;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        var tw = 0.5 + 0.5 * Math.sin(time * 2 + p.tw);
        ctx.fillStyle = hrgba(p.color, p.alpha * tw);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  /* ============================================================
     INDEX — ambient disabled (hero constellation handles index)
     ============================================================ */
  var Index = { step: function () { ctx.clearRect(0, 0, W, H); } };

  /* ============================================================
     Run loop
     ============================================================ */
  var animations = {
    "index": Index,
    "tracks": Tracks,
    "ml-lab": MlLab,
    "pipeline": Pipeline,
    "prompt-lab": PromptLab,
    "journey": Journey,
    "faq": Faq
  };
  var anim = animations[page];
  if (!anim) anim = animations["index"];
  if (anim.init) anim.init();

  function loop(t) {
    requestAnimationFrame(loop);
    if (!anim || !anim.step) return;
    anim.step(t);
  }
  requestAnimationFrame(loop);
})();
