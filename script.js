      (function () {
        "use strict";
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var finePointer = window.matchMedia("(pointer: fine)").matches;
        function $(id) { return document.getElementById(id); }
        function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

        /* ---------- scroll progress + reveals + rail ---------- */
        var progress = $("progress");
        function onScroll() {
          var h = document.documentElement;
          var max = h.scrollHeight - h.clientHeight;
          progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();

        var revealIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
          });
        }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
        document.querySelectorAll(".reveal, .rise").forEach(function (el) { revealIO.observe(el); });

        var railLinks = document.querySelectorAll("[data-rail]");
        var railIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              railLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-rail") === e.target.id); });
            }
          });
        }, { rootMargin: "-38% 0px -52% 0px" });
        ["start", "tracks", "ml-lab", "pipeline", "prompt-lab", "journey"].forEach(function (id) {
          var el = $(id); if (el) railIO.observe(el);
        });

        /* ---------- marquee ---------- */
        if ($("marqueeTrack")) {
          var words = ["Generative AI", "Prompt Engineering", "Machine Learning", "DevOps", "UI / UX", "Built in Pakistan", "Up to PKR 20,000"];
          var chunk = words.map(function (w) { return "<span>" + w + "<i></i></span>"; }).join("");
          $("marqueeTrack").innerHTML = chunk + chunk;
        }

        /* ---------- hero: parallax + constellation canvas ---------- */
        var hero = document.querySelector(".hero");
        var sky = $("sky");
        if (hero && sky) {
        var sctx = sky.getContext("2d");
        var W = 0, H = 0, nodes = [], sparks = [];
        var mouse = { x: -9999, y: -9999, active: false };
        var targetPX = 0, targetPY = 0, curPX = 0, curPY = 0;

        function sizeSky() {
          var r = hero.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          W = r.width; H = r.height;
          sky.width = W * dpr; sky.height = H * dpr;
          sky.style.width = W + "px"; sky.style.height = H + "px";
          sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          var count = clamp(Math.round(W * H / 26000), 34, 86);
          nodes = [];
          for (var i = 0; i < count; i++) {
            nodes.push({
              x: Math.random() * W, y: Math.random() * H * 0.82,
              vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.16,
              r: 1 + Math.random() * 1.9, tw: Math.random() * Math.PI * 2
            });
          }
        }
        sizeSky();
        window.addEventListener("resize", sizeSky);

        hero.addEventListener("pointermove", function (e) {
          var r = hero.getBoundingClientRect();
          mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true;
          targetPX = (mouse.x / r.width - 0.5) * 2;
          targetPY = (mouse.y / r.height - 0.5) * 2;
        });
        hero.addEventListener("pointerleave", function () {
          mouse.active = false; mouse.x = -9999; mouse.y = -9999; targetPX = 0; targetPY = 0;
        });
        hero.addEventListener("pointerdown", function (e) {
          if (e.target.closest("a, button")) return;
          var r = hero.getBoundingClientRect();
          var cx = e.clientX - r.left, cy = e.clientY - r.top;
          for (var i = 0; i < 16; i++) {
            var a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
            var sp = 1.2 + Math.random() * 2.6;
            sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
          }
        });

        var heroVisible = true;
        new IntersectionObserver(function (es) { heroVisible = es[0].isIntersecting; }).observe(hero);

        function drawSky(t) {
          requestAnimationFrame(drawSky);
          if (!heroVisible) return;
          curPX += (targetPX - curPX) * 0.045;
          curPY += (targetPY - curPY) * 0.045;
          hero.style.setProperty("--px", curPX.toFixed(3));
          hero.style.setProperty("--py", curPY.toFixed(3));

          sctx.clearRect(0, 0, W, H);
          var i, j, n, m, dx, dy, d;
          for (i = 0; i < nodes.length; i++) {
            n = nodes[i];
            if (!reduced) {
              n.x += n.vx; n.y += n.vy;
              if (mouse.active) {
                dx = n.x - mouse.x; dy = n.y - mouse.y; d = Math.hypot(dx, dy);
                if (d < 150 && d > 0.1) { n.x += (dx / d) * 0.55; n.y += (dy / d) * 0.55; }
              }
              if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
              if (n.y < -20) n.y = H * 0.85; if (n.y > H * 0.88) n.y = -10;
            }
          }
          sctx.lineWidth = 1;
          for (i = 0; i < nodes.length; i++) {
            for (j = i + 1; j < nodes.length; j++) {
              n = nodes[i]; m = nodes[j];
              dx = n.x - m.x; dy = n.y - m.y;
              if (Math.abs(dx) > 130 || Math.abs(dy) > 130) continue;
              d = Math.hypot(dx, dy);
              if (d < 130) {
                sctx.strokeStyle = "rgba(56, 199, 240," + (0.16 * (1 - d / 130)).toFixed(3) + ")";
                sctx.beginPath(); sctx.moveTo(n.x, n.y); sctx.lineTo(m.x, m.y); sctx.stroke();
              }
            }
            if (mouse.active) {
              n = nodes[i];
              d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
              if (d < 190) {
                sctx.strokeStyle = "rgba(103, 232, 249," + (0.5 * (1 - d / 190)).toFixed(3) + ")";
                sctx.beginPath(); sctx.moveTo(n.x, n.y); sctx.lineTo(mouse.x, mouse.y); sctx.stroke();
              }
            }
          }
          for (i = 0; i < nodes.length; i++) {
            n = nodes[i];
            var tw = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(t / 900 + n.tw);
            sctx.fillStyle = "rgba(165, 243, 252," + (0.75 * tw).toFixed(3) + ")";
            sctx.beginPath(); sctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); sctx.fill();
          }
          for (i = sparks.length - 1; i >= 0; i--) {
            var s = sparks[i];
            s.x += s.vx; s.y += s.vy; s.vx *= 0.94; s.vy *= 0.94; s.life -= 0.022;
            if (s.life <= 0) { sparks.splice(i, 1); continue; }
            sctx.fillStyle = "rgba(245, 180, 83," + (0.9 * s.life).toFixed(3) + ")";
            sctx.beginPath(); sctx.arc(s.x, s.y, 2.2 * s.life + 0.6, 0, Math.PI * 2); sctx.fill();
          }
        }
        requestAnimationFrame(drawSky);
        }

        /* ---------- hero terminal typing ---------- */
        var commands = [
          "megnitoo learn --track machine-learning",
          "megnitoo build --project first-app",
          "megnitoo deploy --to production",
          "megnitoo earn --from anywhere"
        ];
        var typed = $("typed");
        if (typed) {
          if (reduced) {
            typed.textContent = commands[0];
          } else {
            var ci = 0, pos = 0, deleting = false;
            (function typeLoop() {
              var word = commands[ci];
              pos += deleting ? -1 : 1;
              typed.textContent = word.slice(0, pos);
              var delay = deleting ? 26 : 52 + Math.random() * 46;
              if (!deleting && pos === word.length) { delay = 2100; deleting = true; }
              else if (deleting && pos === 0) { deleting = false; ci = (ci + 1) % commands.length; delay = 420; }
              setTimeout(typeLoop, delay);
            })();
          }
        }

        /* ---------- magnetic buttons ---------- */
        if (finePointer && !reduced) {
          document.querySelectorAll(".magnetic").forEach(function (el) {
            el.addEventListener("pointermove", function (e) {
              var r = el.getBoundingClientRect();
              var x = e.clientX - r.left - r.width / 2;
              var y = e.clientY - r.top - r.height / 2;
              el.style.transform = "translate(" + (x * 0.16).toFixed(1) + "px," + (y * 0.22).toFixed(1) + "px)";
            });
            el.addEventListener("pointerleave", function () { el.style.transform = ""; });
          });
        }

        /* ---------- tracks ---------- */
        var TRACKS = [
          {
            tag: "Track 01 Â· Create with models",
            title: "Generative AI, from magic trick to tool",
            desc: "What large language models actually do, where they shine, where they hallucinate â€” and how to build real things on top of them: chatbots, content pipelines, study assistants for your own mohalla.",
            chips: ["LLM fundamentals", "APIs & embeddings", "RAG basics", "AI product building"],
            hands: 82
          },
          {
            tag: "Track 02 Â· Talk to machines",
            title: "Prompt engineering that pays",
            desc: "The cheapest superpower in tech: describing exactly what you want. Structure, context, examples and evaluation â€” the craft behind every serious AI workflow, taught on real client-style briefs.",
            chips: ["Prompt structure", "Few-shot examples", "Evaluation", "Workflow automation"],
            hands: 90
          },
          {
            tag: "Track 03 Â· Teach the machine",
            title: "Machine learning without the gatekeeping",
            desc: "Data, models, loss curves and honest evaluation â€” in Python, on real datasets, with the maths explained like a story instead of a threat. You will train models, break them, and know why.",
            chips: ["Python & pandas", "scikit-learn", "Neural networks", "Model evaluation"],
            hands: 86
          },
          {
            tag: "Track 04 Â· Ship & scale",
            title: "DevOps: the people who keep the internet up",
            desc: "Linux, Git, Docker, CI/CD and cloud basics â€” the unglamorous skills every company on Earth is hiring for. You will deploy real apps and learn to fix them at 2 a.m. calmly.",
            chips: ["Linux & Git", "Docker", "CI/CD pipelines", "Cloud fundamentals"],
            hands: 88
          },
          {
            tag: "Track 05 Â· Design the surface",
            title: "UI/UX people actually enjoy using",
            desc: "Research, wireframes, Figma and design systems â€” plus the portfolio craft that turns taste into a job. Design for real users, including the ones on slow phones and slower networks.",
            chips: ["Figma", "Design systems", "User research", "Portfolio reviews"],
            hands: 84
          }
        ];
        var tabs = Array.prototype.slice.call(document.querySelectorAll(".track-tab"));
        var trackBody = $("trackBody"), trackStage = $("trackStage");
        if (trackBody && trackStage) {
        var currentTrack = 0, trackTimer = null;
        var TAB_MS = 5200;
        document.documentElement.style.setProperty("--tab-ms", TAB_MS + "ms");

        function renderTrack(i, animate) {
          var t = TRACKS[i];
          function apply() {
            $("trackTag").textContent = t.tag;
            $("trackTitle").textContent = t.title;
            $("trackDesc").textContent = t.desc;
            $("trackChips").innerHTML = t.chips.map(function (c) { return "<li>" + c + "</li>"; }).join("");
            $("trackGhost").textContent = "0" + (i + 1);
            $("trackMeterVal").textContent = t.hands + "%";
            $("trackMeter").style.width = t.hands + "%";
            trackStage.setAttribute("aria-labelledby", tabs[i].id);
            trackBody.classList.remove("switching");
          }
          if (animate && !reduced) {
            trackBody.classList.add("switching");
            setTimeout(apply, 180);
          } else { apply(); }
        }
        function selectTrack(i, animate) {
          currentTrack = i;
          tabs.forEach(function (tab, j) {
            tab.setAttribute("aria-selected", j === i ? "true" : "false");
            tab.tabIndex = j === i ? 0 : -1;
            if (j === i) { /* restart progress bar */
              var bar = tab.querySelector(".bar");
              bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
            }
          });
          renderTrack(i, animate);
          restartTrackTimer();
        }
        function restartTrackTimer() {
          clearInterval(trackTimer);
          if (reduced) return;
          trackTimer = setInterval(function () {
            selectTrack((currentTrack + 1) % TRACKS.length, true);
          }, TAB_MS);
        }
        tabs.forEach(function (tab, i) {
          tab.addEventListener("click", function () { selectTrack(i, true); });
          tab.addEventListener("keydown", function (e) {
            var next = null;
            if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % tabs.length;
            if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + tabs.length) % tabs.length;
            if (next !== null) { e.preventDefault(); selectTrack(next, true); tabs[next].focus(); }
          });
        });
        var tracksWrap = $("tracksWrap");
        tracksWrap.addEventListener("pointerenter", function () { tracksWrap.classList.add("paused"); clearInterval(trackTimer); });
        tracksWrap.addEventListener("pointerleave", function () { tracksWrap.classList.remove("paused"); selectTrack(currentTrack, false); });
        tracksWrap.addEventListener("focusin", function () { tracksWrap.classList.add("paused"); clearInterval(trackTimer); });
        tracksWrap.addEventListener("focusout", function () { tracksWrap.classList.remove("paused"); restartTrackTimer(); });
        renderTrack(0, false);
        restartTrackTimer();
        }

        /* ---------- range fill helper ---------- */
        function paintRange(input) {
          var pct = ((input.value - input.min) / (input.max - input.min)) * 100;
          input.style.setProperty("--fill", pct + "%");
        }
        document.querySelectorAll('input[type="range"]').forEach(function (r) {
          paintRange(r);
          r.addEventListener("input", function () { paintRange(r); });
        });

        /* ---------- ML lab ---------- */
        if ($("mlCanvas")) {
        var mlCanvas = $("mlCanvas"), mctx = mlCanvas.getContext("2d");
        var MW = 880, MH = 550;
        var lrRange = $("lrRange"), epochRange = $("epochRange");
        var training = false, trainRAF = null, pulses = [];
        var mlState = { epoch: 0, loss: 2.3, history: [] };

        function lrValue() {
          /* log scale: slider 0..100 -> 0.001 .. 0.60 */
          return Math.exp(Math.log(0.001) + (lrRange.value / 100) * (Math.log(0.6) - Math.log(0.001)));
        }
        function lossAt(epoch, lr) {
          var speed = lr * 9;
          var floor = 0.06 + Math.max(0, lr - 0.16) * 1.4;
          var base = floor + (2.3 - floor) * Math.exp(-speed * epoch / 14);
          var wobble = 0;
          if (lr > 0.14) {
            var amp = Math.min(1.5, (lr - 0.14) * 4.2) * (0.35 + epoch / 90);
            wobble = Math.abs(Math.sin(epoch * 1.7)) * amp * Math.exp(-epoch / 160);
          }
          if (lr > 0.34) { /* divergence */
            base += Math.pow(epoch / 26, 2) * (lr - 0.3) * 3.2;
          }
          return Math.max(0.03, base + wobble);
        }
        function accuracyFromLoss(loss) {
          return clamp(Math.round(97 - loss * 34), 8, 97);
        }

        var layers = [4, 6, 6, 3];
        var netNodes = [];
        (function buildNet() {
          var x0 = 78, x1 = 392, y0 = 92, y1 = 392;
          layers.forEach(function (count, li) {
            var col = [];
            for (var i = 0; i < count; i++) {
              col.push({
                x: x0 + (x1 - x0) * (li / (layers.length - 1)),
                y: count === 1 ? (y0 + y1) / 2 : y0 + (y1 - y0) * (i / (count - 1)),
                glow: 0
              });
            }
            netNodes.push(col);
          });
        })();

        function drawML(t) {
          mctx.clearRect(0, 0, MW, MH);
          var lr = lrValue(), epochs = +epochRange.value;
          var i, j, k;

          /* labels */
          mctx.font = "600 15px 'IBM Plex Mono', monospace";
          mctx.fillStyle = "#71869a";
          mctx.fillText("NEURAL NETWORK", 52, 48);
          mctx.fillText("LOSS CURVE", 508, 48);
          mctx.font = "13px 'IBM Plex Mono', monospace";
          mctx.fillStyle = "#4d6379";
          mctx.fillText("input", 52, 440);
          mctx.fillText("hidden", 168, 440);
          mctx.fillText("hidden", 282, 440);
          mctx.fillText("output", 366, 440);

          /* connections */
          for (i = 0; i < netNodes.length - 1; i++) {
            for (j = 0; j < netNodes[i].length; j++) {
              for (k = 0; k < netNodes[i + 1].length; k++) {
                var a = netNodes[i][j], b = netNodes[i + 1][k];
                var heat = Math.max(a.glow, b.glow);
                mctx.strokeStyle = "rgba(56,199,240," + (0.07 + heat * 0.5).toFixed(3) + ")";
                mctx.lineWidth = 1 + heat * 1.4;
                mctx.beginPath(); mctx.moveTo(a.x, a.y); mctx.lineTo(b.x, b.y); mctx.stroke();
              }
            }
          }
          /* pulses travelling along connections */
          for (i = pulses.length - 1; i >= 0; i--) {
            var p = pulses[i];
            p.t += p.speed;
            if (p.t >= 1) {
              p.to.glow = 1;
              if (p.layer < netNodes.length - 2 && Math.random() < 0.85) {
                var nextCol = netNodes[p.layer + 2];
                pulses.push({ from: p.to, to: nextCol[Math.floor(Math.random() * nextCol.length)], t: 0, speed: p.speed, layer: p.layer + 1 });
              }
              pulses.splice(i, 1);
              continue;
            }
            var px = p.from.x + (p.to.x - p.from.x) * p.t;
            var py = p.from.y + (p.to.y - p.from.y) * p.t;
            mctx.fillStyle = "rgba(165,243,252,0.95)";
            mctx.beginPath(); mctx.arc(px, py, 3, 0, Math.PI * 2); mctx.fill();
          }
          /* nodes */
          netNodes.forEach(function (col) {
            col.forEach(function (n) {
              n.glow *= 0.94;
              var r = 13 + n.glow * 5;
              mctx.fillStyle = "#0b1622";
              mctx.strokeStyle = "rgba(34,211,238," + (0.45 + n.glow * 0.55).toFixed(3) + ")";
              mctx.lineWidth = 2;
              mctx.beginPath(); mctx.arc(n.x, n.y, r, 0, Math.PI * 2); mctx.fill(); mctx.stroke();
              if (n.glow > 0.08) {
                mctx.fillStyle = "rgba(34,211,238," + (n.glow * 0.55).toFixed(3) + ")";
                mctx.beginPath(); mctx.arc(n.x, n.y, r - 4, 0, Math.PI * 2); mctx.fill();
              }
            });
          });

          /* chart */
          var cx0 = 508, cx1 = 836, cy0 = 76, cy1 = 424;
          var maxLoss = 2.6;
          function X(e) { return cx0 + (cx1 - cx0) * (e / epochs); }
          function Y(l) { return cy1 - (cy1 - cy0) * clamp(l / maxLoss, 0, 1); }
          mctx.strokeStyle = "rgba(148,184,214,0.14)";
          mctx.lineWidth = 1;
          [0, 0.5, 1, 1.5, 2, 2.5].forEach(function (g) {
            mctx.beginPath(); mctx.moveTo(cx0, Y(g)); mctx.lineTo(cx1, Y(g)); mctx.stroke();
            mctx.fillStyle = "#4d6379"; mctx.font = "12px 'IBM Plex Mono', monospace";
            mctx.fillText(g.toFixed(1), cx0 - 34, Y(g) + 4);
          });
          mctx.fillStyle = "#4d6379";
          mctx.fillText("epoch 0", cx0, cy1 + 26);
          var endLabel = "epoch " + epochs;
          mctx.fillText(endLabel, cx1 - mctx.measureText(endLabel).width, cy1 + 26);

          /* predicted (dashed amber) */
          mctx.strokeStyle = "rgba(245,180,83,0.75)";
          mctx.lineWidth = 2;
          mctx.setLineDash([7, 7]);
          mctx.beginPath();
          for (i = 0; i <= epochs; i++) {
            var lx = X(i), ly = Y(lossAt(i, lr));
            if (i === 0) mctx.moveTo(lx, ly); else mctx.lineTo(lx, ly);
          }
          mctx.stroke();
          mctx.setLineDash([]);

          /* actual history (cyan) */
          if (mlState.history.length > 1) {
            mctx.strokeStyle = "#22d3ee";
            mctx.lineWidth = 3;
            mctx.lineJoin = "round";
            mctx.beginPath();
            mlState.history.forEach(function (l, idx) {
              var hx = X(idx), hy = Y(l);
              if (idx === 0) mctx.moveTo(hx, hy); else mctx.lineTo(hx, hy);
            });
            mctx.stroke();
            var lastL = mlState.history[mlState.history.length - 1];
            mctx.fillStyle = "#a5f3fc";
            mctx.beginPath(); mctx.arc(X(mlState.history.length - 1), Y(lastL), 5, 0, Math.PI * 2); mctx.fill();
          }
        }

        function mlVerdict(lr, finalLoss) {
          if (lr > 0.34) return { cls: "bad", text: "Diverged. The steps are so large the model leaps over the valley and climbs the other side â€” loss ends higher than it started." };
          if (lr > 0.16) return { cls: "warn", text: "Unstable. It learns, but every step overshoots â€” see the loss bouncing instead of gliding. A smaller rate would land cleaner." };
          if (lr >= 0.035) return { cls: "good", text: "Converged beautifully. Big enough steps to learn fast, small enough to settle into the valley floor. This is the sweet spot." };
          return { cls: "warn", text: "Undertrained. The steps are tiny, so the model is still crawling downhill when epochs run out. Raise the rate or add epochs." };
        }
        function updateMLLabels() {
          var lr = lrValue();
          $("lrOut").textContent = lr.toFixed(3);
          $("epochOut").textContent = epochRange.value;
          if (!training) drawML(performance.now());
        }
        lrRange.addEventListener("input", updateMLLabels);
        epochRange.addEventListener("input", updateMLLabels);

        function resetML() {
          training = false;
          if (trainRAF) cancelAnimationFrame(trainRAF);
          mlState = { epoch: 0, loss: 2.3, history: [] };
          pulses = [];
          $("roEpoch").textContent = "0";
          $("roLoss").textContent = "2.30";
          $("roAcc").textContent = "â€”";
          $("trainBtn").disabled = false;
          $("mlStatus").innerHTML = "Drag the learning rate â€” the dashed curve previews the outcome before you train.";
          drawML(performance.now());
        }
        $("mlReset").addEventListener("click", resetML);

        $("trainBtn").addEventListener("click", function () {
          if (training) return;
          training = true;
          $("trainBtn").disabled = true;
          var lr = lrValue(), epochs = +epochRange.value;
          mlState = { epoch: 0, loss: lossAt(0, lr), history: [lossAt(0, lr)] };
          $("mlStatus").innerHTML = "Trainingâ€¦ watch the signals fire and the loss fall. <b>lr = " + lr.toFixed(3) + "</b>";
          var start = performance.now();
          var duration = reduced ? 60 : clamp(epochs * 42, 1400, 4200);
          var lastPulse = 0;
          function frame(now) {
            var p = clamp((now - start) / duration, 0, 1);
            var eased = 1 - Math.pow(1 - p, 1.6);
            var epoch = Math.floor(eased * epochs);
            while (mlState.epoch < epoch) {
              mlState.epoch++;
              mlState.history.push(lossAt(mlState.epoch, lr));
            }
            mlState.loss = lossAt(mlState.epoch, lr);
            $("roEpoch").textContent = mlState.epoch;
            $("roLoss").textContent = mlState.loss.toFixed(2);
            $("roAcc").innerHTML = accuracyFromLoss(mlState.loss) + "<small>%</small>";
            if (!reduced && now - lastPulse > 130) {
              lastPulse = now;
              for (var s = 0; s < 3; s++) {
                var from = netNodes[0][Math.floor(Math.random() * netNodes[0].length)];
                var to = netNodes[1][Math.floor(Math.random() * netNodes[1].length)];
                from.glow = 1;
                pulses.push({ from: from, to: to, t: 0, speed: 0.045 + Math.random() * 0.03, layer: 0 });
              }
            }
            drawML(now);
            if (p < 1) { trainRAF = requestAnimationFrame(frame); }
            else {
              training = false;
              $("trainBtn").disabled = false;
              var v = mlVerdict(lr, mlState.loss);
              $("mlStatus").innerHTML = "<span class=\"" + v.cls + "\">" + v.text + "</span>";
              (function settle(now2) {
                drawML(now2);
                if (pulses.length) requestAnimationFrame(settle);
              })(performance.now());
            }
          }
          trainRAF = requestAnimationFrame(frame);
        });
        updateMLLabels();
        /* ambient idle pulses so the network feels alive */
        setInterval(function () {
          if (training || reduced) return;
          var r = mlCanvas.getBoundingClientRect();
          if (r.bottom < 0 || r.top > window.innerHeight) return;
          var from = netNodes[0][Math.floor(Math.random() * netNodes[0].length)];
          var to = netNodes[1][Math.floor(Math.random() * netNodes[1].length)];
          from.glow = 0.8;
          pulses.push({ from: from, to: to, t: 0, speed: 0.03, layer: 0 });
          (function idle(now) {
            if (training) return;
            drawML(now);
            if (pulses.length) requestAnimationFrame(idle);
          })(performance.now());
        }, 2400);
        }

        /* ---------- pipeline ---------- */
        var STAGES = [
          { name: "Code", sub: "git push", icon: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>' },
          { name: "Test", sub: "42 checks", icon: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/>' },
          { name: "Build", sub: "docker image", icon: '<path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10"/>' },
          { name: "Scan", sub: "security", icon: '<path d="M12 3l8 3v6c0 4.5-3.4 7.7-8 9-4.6-1.3-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>' },
          { name: "Deploy", sub: "production", icon: '<path d="M5 15c-1.5 1.2-2 5-2 5s3.8-.5 5-2M14 4c3-2 7-2 7-2s0 4-2 7l-7 7-5-5z"/><circle cx="15" cy="9" r="2"/>' },
          { name: "Monitor", sub: "health checks", icon: '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>' }
        ];
        if ($("pipeStages")) {
        var pipeStagesEl = $("pipeStages");
        STAGES.forEach(function (s, i) {
          var div = document.createElement("div");
          div.className = "pipe-stage";
          div.id = "stage-" + i;
          div.innerHTML =
            '<div class="pipe-node"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + s.icon + "</svg></div>" +
            '<div class="label">' + s.name + '</div><div class="sub">' + s.sub + "</div>";
          pipeStagesEl.appendChild(div);
        });

        var pipeRunning = false, breakTest = false, pipeTimers = [], pipeClock = null;
        var logEl = $("pipeLog");
        function log(html) {
          var line = document.createElement("div");
          line.innerHTML = html;
          logEl.appendChild(line);
          logEl.scrollTop = logEl.scrollHeight;
        }
        function setStage(i, state) {
          var el = $("stage-" + i);
          el.classList.remove("running", "done", "failed");
          if (state) el.classList.add(state);
          if (state === "done") {
            el.querySelector(".pipe-node").innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5"/></svg>';
          } else if (state === "failed") {
            el.querySelector(".pipe-node").innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
          } else {
            el.querySelector(".pipe-node").innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + STAGES[i].icon + "</svg>";
          }
        }
        function fmtTime(ms) {
          var s = ms / 1000;
          var mm = String(Math.floor(s / 60)).padStart(2, "0");
          var ss = (s % 60).toFixed(1).padStart(4, "0");
          return mm + ":" + ss;
        }

        $("breakBtn").addEventListener("click", function () {
          if (pipeRunning) return;
          breakTest = !breakTest;
          this.setAttribute("aria-pressed", breakTest ? "true" : "false");
          $("pipeNote").textContent = breakTest
            ? "warning: a broken test is armed for the next run"
            : "branch: main Â· trigger: push";
        });

        var PIPE_SCRIPT = [
          { stage: 0, dur: 900, lines: [
            '<span class="dim">$</span> git push origin main',
            '<span class="dim">â†’</span> commit <span class="cy">a3f9c21</span> â€œadd student dashboardâ€ received'
          ]},
          { stage: 1, dur: 1500, lines: [
            '<span class="dim">$</span> npm test',
            '<span class="dim">running 42 checksâ€¦</span>'
          ], okLines: ['<span class="ok">âœ“ 42 passed</span> <span class="dim">in 1.84s â€” coverage 91%</span>'],
             failLines: [
               '<span class="err">âœ— 1 failed</span> <span class="dim">Â· 41 passed</span>',
               '<span class="err">FAIL</span> dashboard.test.js â€” expected total 1200, received 0',
               '<span class="am">pipeline halted â€” broken code never reaches production</span>'
             ]},
          { stage: 2, dur: 1300, lines: [
            '<span class="dim">$</span> docker build -t megnitoo/app:a3f9c21 .',
            '<span class="ok">âœ“ image built</span> <span class="dim">Â· 148 MB Â· layers cached</span>'
          ]},
          { stage: 3, dur: 1100, lines: [
            '<span class="dim">$</span> trivy scan megnitoo/app:a3f9c21',
            '<span class="ok">âœ“ 0 critical vulnerabilities</span> <span class="dim">Â· 2 low, accepted</span>'
          ]},
          { stage: 4, dur: 1400, lines: [
            '<span class="dim">$</span> deploy --strategy rolling --replicas 3',
            '<span class="ok">âœ“ live at megnitoo.com</span> <span class="dim">Â· zero downtime</span>'
          ]},
          { stage: 5, dur: 1000, lines: [
            '<span class="dim">$</span> healthcheck --watch 30s',
            '<span class="ok">âœ“ p95 latency 212ms</span> <span class="dim">Â· error rate 0.00%</span>'
          ]}
        ];

        $("pipeBtn").addEventListener("click", function () {
          if (pipeRunning) return;
          pipeRunning = true;
          $("pipeBtn").disabled = true;
          $("breakBtn").disabled = true;
          $("pipeBtnLabel").textContent = "Pipeline runningâ€¦";
          $("pipeStatus").textContent = "";
          logEl.innerHTML = "";
          STAGES.forEach(function (_, i) { setStage(i, null); });
          $("pipeProgress").style.width = "0%";

          var started = performance.now();
          clearInterval(pipeClock);
          pipeClock = setInterval(function () {
            $("pipeTimer").textContent = fmtTime(performance.now() - started);
          }, 90);

          var delay = reduced ? 30 : 350;
          var failed = false;
          PIPE_SCRIPT.forEach(function (step, idx) {
            pipeTimers.push(setTimeout(function () {
              if (failed) return;
              setStage(step.stage, "running");
              step.lines.forEach(log);
            }, delay));
            delay += reduced ? 60 : step.dur;
            pipeTimers.push(setTimeout(function () {
              if (failed) return;
              if (step.stage === 1 && breakTest) {
                failed = true;
                step.failLines.forEach(log);
                setStage(1, "failed");
                finish(false);
                return;
              }
              if (step.okLines) step.okLines.forEach(log);
              setStage(step.stage, "done");
              $("pipeProgress").style.width = ((idx + 1) / PIPE_SCRIPT.length * 100) + "%";
              if (idx === PIPE_SCRIPT.length - 1) finish(true);
            }, delay));
            delay += reduced ? 30 : 260;
          });

          function finish(success) {
            clearInterval(pipeClock);
            $("pipeTimer").textContent = fmtTime(performance.now() - started);
            pipeRunning = false;
            $("pipeBtn").disabled = false;
            $("breakBtn").disabled = false;
            if (success) {
              $("pipeBtnLabel").textContent = "Run it again";
              $("pipeStatus").innerHTML = '<span class="good">Deployed.</span> Six robot steps, zero â€œworks on my machineâ€. This is the DevOps track, end to end.';
            } else {
              $("pipeBtnLabel").textContent = "Fix the test & rerun";
              $("pipeStatus").innerHTML = '<span class="bad">Blocked at Test.</span> That red X just saved your users. Press the button â€” we fix the test and the pipeline goes green.';
              breakTest = false;
              $("breakBtn").setAttribute("aria-pressed", "false");
              $("pipeNote").textContent = "branch: main Â· trigger: push";
            }
          }
        });
        }

        /* ---------- prompt lab ---------- */
        var TASKS = {
          study: {
            base: "Make a study plan for learning Python.",
            vague: "Here is a plan: learn Python basics, then intermediate topics, then advanced topics. Practice regularly and watch tutorials. Good luck!",
            strong: {
              steps: "Your 6-week Python plan (45 min/day):\n1. Week 1 â€” variables, loops, conditionals. Build a marks calculator.\n2. Week 2 â€” functions and lists. Build a to-do list in the terminal.\n3. Weeks 3â€“4 â€” files, errors, and one small API project.\n4. Weeks 5â€“6 â€” a portfolio project you can show an employer.\nEach Sunday: revise the week in 20 minutes, no new topics.",
              table: "Week | Focus | You will build\n1 | Basics & loops | Marks calculator\n2 | Functions | Terminal to-do app\n3â€“4 | Files & APIs | Weather lookup tool\n5â€“6 | Portfolio | Project of your choice\nDaily: 45 minutes. Sundays: revision only.",
              short: "Six weeks, 45 minutes a day: basics and loops, then functions, then files and APIs, finishing with a portfolio project. Revise every Sunday; build something small every week.",
              none: "A realistic 6-week plan at 45 minutes a day: week 1 covers variables, loops and conditionals with a marks calculator as the project; week 2 adds functions; weeks 3â€“4 cover files and APIs; weeks 5â€“6 are a portfolio project. Sundays are for revision, not new topics â€” that is where the learning actually sticks."
            }
          },
          business: {
            base: "Write a pitch for a small chai stall going online.",
            vague: "Our chai stall is the best chai stall. We sell delicious chai to everyone. Order online now and enjoy great taste at great prices. We are committed to quality and customer satisfaction.",
            strong: {
              steps: "1. The hook: â€œThe same kadak chai from the corner of your street â€” now one tap away.â€\n2. The proof: brewed fresh every 20 minutes, delivered within 2 km in under 25 minutes.\n3. The offer: first order free delivery, office bundles from PKR 499.\n4. The close: â€œYour 4 p.m. chai break, without leaving your desk.â€",
              table: "Element | Your line\nHook | Street-corner kadak chai, one tap away\nProof | Fresh every 20 min Â· 25-min delivery\nOffer | Free first delivery Â· office bundles PKR 499\nClose | Your 4 p.m. break, without leaving your desk",
              short: "The same kadak chai from your street corner, delivered in 25 minutes. Brewed fresh every 20 minutes; first delivery free, office bundles from PKR 499.",
              none: "â€œThe same kadak chai from the corner of your street â€” now one tap away.â€ Brewed fresh every 20 minutes and delivered within 2 km in under 25, with free delivery on the first order and office bundles from PKR 499. It sells the ritual, not just the tea: your 4 p.m. break, without leaving your desk."
            }
          },
          cv: {
            base: "Turn my experience into a CV summary.",
            vague: "I am a hardworking and dedicated professional with experience in various fields. I am a team player with good communication skills seeking a challenging position in a reputed organization.",
            strong: {
              steps: "1. DevOps trainee with hands-on Docker and CI/CD experience from the Megnitoo incubator.\n2. Deployed three production-style apps with automated testing and monitoring.\n3. Seeking a junior DevOps role where reliability is treated as a feature.",
              table: "Strength | Evidence\nContainers | Dockerized 3 apps, images under 150 MB\nCI/CD | Pipelines with tests, scans, rolling deploys\nReliability | Health checks + latency monitoring on every release",
              short: "DevOps trainee (Megnitoo incubator) who has containerized and deployed three apps with automated tests, security scans and monitoring. Seeking a junior DevOps role.",
              none: "DevOps trainee from the Megnitoo incubator with hands-on Docker, CI/CD and cloud experience. Containerized and deployed three production-style applications with automated testing, vulnerability scanning and health monitoring. Looking for a junior DevOps role where shipping safely matters as much as shipping fast."
            }
          },
          lesson: {
            base: "Explain how the internet works.",
            vague: "The internet is a global network of interconnected computers that communicate using standardized protocols such as TCP/IP to exchange data packets across various network infrastructures.",
            strong: {
              steps: "1. Your phone asks for a page, like ordering food by name.\n2. A directory (DNS) finds the kitchen's address.\n3. Your request travels in small packets, like delivery riders taking different streets.\n4. The server sends the page back in packets; your phone reassembles them.\n5. If a packet gets lost, it is simply sent again.",
              table: "Step | What happens | Real-life version\n1 | You type a name | Ordering by dish name\n2 | DNS finds the address | Looking up the kitchen\n3 | Packets travel | Riders on different streets\n4 | Page reassembles | Food arrives, box by box",
              short: "Your device asks a directory for a website's address, sends the request in small packets across many networks, and reassembles the reply â€” resending anything that gets lost.",
              none: "Think of it as a postal system for tiny envelopes. When you open a website, your phone first asks a directory (DNS) for that site's address, then your request is chopped into small packets that travel across many networks â€” different streets, same destination. The server replies in packets too, your phone reassembles them into the page, and anything lost on the way is simply sent again."
            }
          }
        };
        var AUDIENCES = {
          none: "",
          beginner: " Explain it for an absolute beginner with no technical background.",
          employer: " Write it for a hiring manager who will skim it in 20 seconds.",
          kid: " Explain it so a curious 12-year-old in Pakistan would get it, with a local example."
        };
        var FORMATS = {
          none: "",
          steps: " Use numbered steps.",
          table: " Present it as a simple table.",
          short: " Keep it under 60 words."
        };
        if ($("taskSelect")) {
        var promptState = { aud: "none", fmt: "none" };

        function detailClause(v) {
          if (v < 25) return "";
          if (v < 55) return " Be specific and practical, not generic.";
          if (v < 82) return " Be specific: include realistic numbers, a timeline, and one concrete example. Avoid filler phrases.";
          return " Be specific: realistic numbers, a timeline, one concrete example, and a clear next action. No filler, no buzzwords, no â€œin today's fast-paced worldâ€.";
        }
        function buildPrompt() {
          var task = TASKS[$("taskSelect").value];
          var detail = +$("detailRange").value;
          return task.base + AUDIENCES[promptState.aud] + FORMATS[promptState.fmt] + detailClause(detail);
        }
        function promptScore() {
          var s = 18;
          if (promptState.aud !== "none") s += 26;
          if (promptState.fmt !== "none") s += 24;
          s += Math.round(+$("detailRange").value * 0.32);
          return clamp(s, 5, 100);
        }
        function refreshPrompt() {
          $("promptText").textContent = buildPrompt();
          var score = promptScore();
          $("qualityBar").style.width = score + "%";
          $("qualityVal").textContent = score + "/100" + (score < 40 ? " Â· vague" : score < 70 ? " Â· getting somewhere" : " Â· sharp");
          $("detailOut").textContent = $("detailRange").value + "%";
        }
        function wireSeg(id, key, attr) {
          var seg = $(id);
          seg.querySelectorAll("button").forEach(function (btn) {
            btn.addEventListener("click", function () {
              seg.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
              btn.setAttribute("aria-pressed", "true");
              promptState[key] = btn.getAttribute(attr);
              refreshPrompt();
            });
          });
        }
        wireSeg("audSeg", "aud", "data-aud");
        wireSeg("fmtSeg", "fmt", "data-fmt");
        $("taskSelect").addEventListener("change", refreshPrompt);
        $("detailRange").addEventListener("input", refreshPrompt);
        refreshPrompt();

        var typingTimer = null;
        $("genBtn").addEventListener("click", function () {
          var task = TASKS[$("taskSelect").value];
          var score = promptScore();
          var text = score < 45 ? task.vague : task.strong[promptState.fmt];
          var out = $("outputBody");
          clearInterval(typingTimer);
          if (reduced) { out.textContent = text; return; }
          out.textContent = "";
          var i = 0;
          typingTimer = setInterval(function () {
            i += 3;
            out.textContent = text.slice(0, i);
            if (i >= text.length) clearInterval(typingTimer);
          }, 14);
        });
        }

        if ($("counters")) {
        /* ---------- counters ---------- */
        var countersDone = false;
        var counterIO = new IntersectionObserver(function (entries) {
          if (!entries[0].isIntersecting || countersDone) return;
          countersDone = true;
          document.querySelectorAll("[data-count]").forEach(function (el) {
            var target = +el.getAttribute("data-count");
            if (reduced) { el.textContent = target.toLocaleString("en-US"); return; }
            var start = performance.now(), dur = 1500;
            (function tick(now) {
              var p = clamp((now - start) / dur, 0, 1);
              var eased = 1 - Math.pow(1 - p, 3);
              el.textContent = Math.round(target * eased).toLocaleString("en-US");
              if (p < 1) requestAnimationFrame(tick);
            })(start);
          });
        }, { threshold: 0.35 });
        counterIO.observe($("counters"));
        }
      })();
