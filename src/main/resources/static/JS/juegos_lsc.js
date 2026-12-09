/**
 * HandApp Arcade — Motor de los 5 Juegos Interactivos LSC con Videos en Vivo
 *
 * Juegos incluidos:
 *   1. cine      -> Cine Señas LSC (Video + Cámara lenta 0.5x + Combos)
 *   2. relampago -> Seña Relámpago (Verdadero o Falso 45s con bono de tiempo)
 *   3. lluvia    -> Lluvia de Señas (Burbujas que caen + Monitor de video/seña + 3 vidas)
 *   4. memorama  -> Memorama LSC (Parejas con videos reales o tarjetas LSC en 3 niveles)
 *   5. frases    -> Arma la Frase LSC (Conversaciones reales en gramática LSC + video preview)
 */
(function () {
  'use strict';

  const arena = document.getElementById('arcadeArena');
  const videosCountBadge = document.getElementById('videosCountBadge');
  const xpTotalBadge = document.getElementById('xpTotalBadge');
  const soundBtn = document.getElementById('arcadeSoundBtn');

  let activeCategory = 'todos';
  let activeGame = 'cine';
  let soundOn = true;
  let audioCtx = null;
  let totalPoints = Number(localStorage.getItem('handapp_arcade_xp') || 0);
  let cleanupFns = [];

  function saveXP(delta) {
    totalPoints += delta;
    localStorage.setItem('handapp_arcade_xp', String(totalPoints));
    if (xpTotalBadge) xpTotalBadge.textContent = '🏆 Puntos Arcade: ' + totalPoints;
  }

  function playSfx(kind) {
    if (window.HandAppMascots3D) {
      if (kind === 'win') window.HandAppMascots3D.setMood('celebrate');
      else if (kind === 'good') window.HandAppMascots3D.setMood('happy');
      else if (kind === 'bad') window.HandAppMascots3D.setMood('sad');
    }
    if (!soundOn) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (kind === 'good') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(540, now);
        osc.frequency.setValueAtTime(760, now + 0.08);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.26);
      } else if (kind === 'bad') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.setValueAtTime(145, now + 0.1);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.26);
      } else if (kind === 'pop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(480, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.09);
      } else if (kind === 'win') {
        [523, 659, 784, 1046].forEach((f, idx) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.connect(g); g.connect(audioCtx.destination);
          o.type = 'sine';
          o.frequency.setValueAtTime(f, now + idx * 0.09);
          g.gain.setValueAtTime(0.11, now + idx * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.3);
          o.start(now + idx * 0.09); o.stop(now + idx * 0.09 + 0.31);
        });
      }
    } catch (e) {}
  }

  function registerCleanup(fn) {
    cleanupFns.push(fn);
  }

  function runCleanup() {
    cleanupFns.forEach((fn) => { try { fn(); } catch (e) {} });
    cleanupFns = [];
  }

  function shuffle(arr) {
    return [...arr].sort(() => Math.random() - 0.5);
  }

  function getPool() {
    const hv = window.HandAppVideos;
    if (!hv) return [];
    let list = hv.getByCategory(activeCategory);
    if (list.length < 4) list = hv.getAll();
    // Priorizar las señas que ya tienen video subido en la Biblioteca
    const withVid = shuffle(list.filter((s) => s.hasVideo));
    const withoutVid = shuffle(list.filter((s) => !s.hasVideo));
    return [...withVid, ...withoutVid];
  }

  function updateVideoBadge() {
    if (!window.HandAppVideos || !videosCountBadge) return;
    const all = window.HandAppVideos.getAll();
    const vids = all.filter((s) => s.hasVideo).length;
    videosCountBadge.textContent = `🎬 Videos en Biblioteca: ${vids} / ${all.length}`;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // JUEGO 1: CINE SEÑAS LSC (ADIVINA EL VIDEO + CÁMARA LENTA + COMBOS)
  // ══════════════════════════════════════════════════════════════════════════
  function startCineSenas() {
    const pool = getPool();
    const totalRounds = Math.min(8, pool.length);
    const deck = pool.slice(0, totalRounds);
    let round = 0;
    let score = 0;
    let combo = 0;
    let timerId = null;
    let timeLeft = 18;
    let locked = false;

    registerCleanup(() => { if (timerId) clearInterval(timerId); });

    function drawRound() {
      if (timerId) clearInterval(timerId);
      if (round >= deck.length) {
        playSfx('win');
        saveXP(score);
        arena.innerHTML = `
          <div style="text-align:center;padding:34px 16px;">
            <div style="font-size:3.2rem;margin-bottom:8px;">🎬🏆</div>
            <h2 class="hud-title" style="font-size:1.65rem;margin-bottom:6px;">¡Función Terminada en Cine Señas!</h2>
            <p style="color:var(--j-muted);margin-bottom:18px;">Ganaste <strong>${score} puntos</strong> reconociendo señas reales en LSC.</p>
            <button type="button" class="btn-pill primary" id="cineReplayBtn">🔄 Jugar otra vez</button>
          </div>
        `;
        document.getElementById('cineReplayBtn').addEventListener('click', startCineSenas);
        return;
      }

      locked = false;
      timeLeft = 18;
      const target = deck[round];
      const distractors = shuffle(pool.filter((s) => s.slug !== target.slug)).slice(0, 3);
      const options = shuffle([target, ...distractors]);

      arena.innerHTML = `
        <div class="arena-hud">
          <div>
            <div class="hud-title">🎬 Cine Señas LSC</div>
            <div style="font-size:0.8rem;color:var(--j-muted);">Observa el video/movimiento real en LSC y elige su significado</div>
          </div>
          <div class="hud-metrics">
            <div class="metric-box">Ronda: <span>${round + 1}/${deck.length}</span></div>
            <div class="metric-box">Combo: <span>x${Math.max(1, combo + 1)}</span></div>
            <div class="metric-box">Puntos: <span>${score}</span></div>
            <div class="metric-box">⏱️ <span id="cineTime">${timeLeft}s</span></div>
          </div>
        </div>
        <div class="timer-bar"><div class="timer-fill" id="cineTimerBar" style="width:100%;"></div></div>
        <div id="cineVideoSlot"></div>
        <div class="opt-grid">
          ${options.map((opt) => `
            <button type="button" class="opt-btn" data-slug="${opt.slug}">
              <span>${opt.icon}</span>
              <span>${opt.titulo}</span>
            </button>
          `).join('')}
        </div>
        <div class="feedback-banner" id="cineFeedback"></div>
      `;

      window.HandAppVideos.renderVideoSlot('#cineVideoSlot', target.slug, {
        compact: true,
        hideLabel: true,
        allowUpload: true,
        showGuideBelow: true
      });

      const fb = document.getElementById('cineFeedback');
      const btns = arena.querySelectorAll('.opt-btn');

      function resolveAnswer(chosenSlug, timedOut) {
        if (locked) return;
        locked = true;
        if (timerId) clearInterval(timerId);

        const ok = !timedOut && chosenSlug === target.slug;
        btns.forEach((b) => {
          b.disabled = true;
          if (b.dataset.slug === target.slug) b.classList.add('correct');
          else if (b.dataset.slug === chosenSlug) b.classList.add('wrong');
        });

        if (ok) {
          combo++;
          const pts = 20 * Math.min(4, combo);
          score += pts;
          playSfx('good');
          fb.className = 'feedback-banner show good';
          fb.innerHTML = `✅ ¡Exacto! Es <strong>${target.titulo}</strong> (+${pts} pts · Combo x${Math.min(4, combo)})`;
        } else {
          combo = 0;
          playSfx('bad');
          fb.className = 'feedback-banner show bad';
          fb.innerHTML = timedOut
            ? `⏰ ¡Se acabó el tiempo! La seña correcta era <strong>${target.titulo}</strong>.`
            : `❌ Casi… esa seña corresponde a <strong>${target.titulo}</strong>.`;
        }

        setTimeout(() => {
          round++;
          drawRound();
        }, 1450);
      }

      btns.forEach((b) => b.addEventListener('click', () => resolveAnswer(b.dataset.slug, false)));

      timerId = setInterval(() => {
        timeLeft--;
        const tEl = document.getElementById('cineTime');
        const bar = document.getElementById('cineTimerBar');
        if (tEl) tEl.textContent = timeLeft + 's';
        if (bar) bar.style.width = Math.max(0, (timeLeft / 18) * 100) + '%';
        if (timeLeft <= 0) resolveAnswer(null, true);
      }, 1000);
    }

    drawRound();
  }

  // ══════════════════════════════════════════════════════════════════════════
  // JUEGO 2: SEÑA RELÁMPAGO (VERDADERO O FALSO 45s CON TECLADO ← / →)
  // ══════════════════════════════════════════════════════════════════════════
  function startRelampago() {
    const pool = getPool();
    let timeLeft = 45;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let timerId = null;
    let currentTruth = true;
    let currentSign = null;
    let currentClaim = null;
    let finished = false;

    function onKey(e) {
      if (finished) return;
      if (e.key === 'ArrowLeft') answer(true);
      if (e.key === 'ArrowRight') answer(false);
    }
    document.addEventListener('keydown', onKey);
    registerCleanup(() => {
      if (timerId) clearInterval(timerId);
      document.removeEventListener('keydown', onKey);
    });

    function nextCard() {
      currentSign = pool[Math.floor(Math.random() * pool.length)];
      currentTruth = Math.random() >= 0.48;
      if (currentTruth) {
        currentClaim = currentSign;
      } else {
        const others = pool.filter((s) => s.slug !== currentSign.slug);
        currentClaim = others[Math.floor(Math.random() * others.length)];
      }

      const claimEl = document.getElementById('relClaim');
      if (claimEl) {
        claimEl.innerHTML = `¿Esta seña significa <span style="color:var(--j-purple);text-decoration:underline;">${currentClaim.titulo.toUpperCase()}</span>?`;
      }
      window.HandAppVideos.renderVideoSlot('#relVideoSlot', currentSign.slug, {
        compact: true,
        hideLabel: true,
        allowUpload: false,
        showGuideBelow: true
      });
    }

    function answer(userSaysTrue) {
      if (finished) return;
      const fb = document.getElementById('relFeedback');
      const ok = userSaysTrue === currentTruth;
      if (ok) {
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        score += 15 + streak * 3;
        playSfx('good');
        let bonusMsg = '';
        if (streak % 5 === 0) {
          timeLeft = Math.min(60, timeLeft + 5);
          bonusMsg = ' 🔥 ¡Racha x5: +5s extra!';
        }
        fb.className = 'feedback-banner show good';
        fb.textContent = `✅ ¡Correcto! Era ${currentSign.titulo}.${bonusMsg}`;
      } else {
        streak = 0;
        playSfx('bad');
        fb.className = 'feedback-banner show bad';
        fb.textContent = `❌ ¡Ups! La seña mostrada era "${currentSign.titulo}".`;
      }
      const scEl = document.getElementById('relScore');
      const stEl = document.getElementById('relStreak');
      if (scEl) scEl.textContent = score;
      if (stEl) stEl.textContent = streak;
      nextCard();
    }

    arena.innerHTML = `
      <div class="arena-hud">
        <div>
          <div class="hud-title">⚡ Seña Relámpago (Verdadero o Falso)</div>
          <div style="font-size:0.8rem;color:var(--j-muted);">Responde lo más rápido posible (también puedes usar las flechas ← y →)</div>
        </div>
        <div class="hud-metrics">
          <div class="metric-box">⏱️ <span id="relTime">${timeLeft}s</span></div>
          <div class="metric-box">🔥 Racha: <span id="relStreak">0</span></div>
          <div class="metric-box">Puntos: <span id="relScore">0</span></div>
        </div>
      </div>
      <div class="timer-bar"><div class="timer-fill" id="relTimerBar" style="width:100%;"></div></div>
      <div id="relVideoSlot"></div>
      <div id="relClaim" style="text-align:center;font-family:'Syne',sans-serif;font-size:1.3rem;font-weight:800;margin:16px 0 12px;"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
        <button type="button" class="btn-pill primary" id="relBtnTrue" style="justify-content:center;padding:16px;font-size:1.02rem;background:linear-gradient(135deg,#10b981,#0d9488);">
          ✅ VERDADERO (←)
        </button>
        <button type="button" class="btn-pill primary" id="relBtnFalse" style="justify-content:center;padding:16px;font-size:1.02rem;background:linear-gradient(135deg,#ef4444,#ec4899);">
          ❌ FALSO (→)
        </button>
      </div>
      <div class="feedback-banner" id="relFeedback"></div>
    `;

    document.getElementById('relBtnTrue').addEventListener('click', () => answer(true));
    document.getElementById('relBtnFalse').addEventListener('click', () => answer(false));
    nextCard();

    timerId = setInterval(() => {
      timeLeft--;
      const tEl = document.getElementById('relTime');
      const bar = document.getElementById('relTimerBar');
      if (tEl) tEl.textContent = timeLeft + 's';
      if (bar) bar.style.width = Math.max(0, (timeLeft / 45) * 100) + '%';
      if (timeLeft <= 0) {
        finished = true;
        clearInterval(timerId);
        playSfx('win');
        saveXP(score);
        arena.innerHTML = `
          <div style="text-align:center;padding:34px 16px;">
            <div style="font-size:3.2rem;margin-bottom:8px;">⚡🏆</div>
            <h2 class="hud-title" style="font-size:1.65rem;margin-bottom:6px;">¡Tiempo Agotado en Seña Relámpago!</h2>
            <p style="color:var(--j-muted);margin-bottom:18px;">Puntaje final: <strong>${score} pts</strong> · Mejor racha: <strong>${bestStreak}</strong> 🔥</p>
            <button type="button" class="btn-pill primary" id="relReplayBtn">⚡ Volver a jugar</button>
          </div>
        `;
        document.getElementById('relReplayBtn').addEventListener('click', startRelampago);
      }
    }, 1000);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // JUEGO 3: LLUVIA DE SEÑAS (ARCADE CATCHER CON MONITOR DE VIDEO + 3 VIDAS)
  // ══════════════════════════════════════════════════════════════════════════
  function startLluvia() {
    const pool = getPool();
    let lives = 3;
    let score = 0;
    let hits = 0;
    let level = 1;
    let target = pool[0];
    let animId = null;
    let spawnTimer = null;
    let bubbles = [];
    let running = true;

    function stopAll() {
      running = false;
      if (animId) cancelAnimationFrame(animId);
      if (spawnTimer) clearInterval(spawnTimer);
    }
    registerCleanup(stopAll);

    arena.innerHTML = `
      <div class="arena-hud">
        <div>
          <div class="hud-title">🌧️ Lluvia de Señas LSC</div>
          <div style="font-size:0.8rem;color:var(--j-muted);">Mira la seña en el monitor y atrapa la burbuja correcta antes de que caiga al suelo</div>
        </div>
        <div class="hud-metrics">
          <div class="metric-box">Vidas: <span id="rainLives">❤️❤️❤️</span></div>
          <div class="metric-box">Nivel: <span id="rainLevel">1</span></div>
          <div class="metric-box">Puntos: <span id="rainScore">0</span></div>
        </div>
      </div>
      <div id="rainTargetMonitor"></div>
      <div class="rain-stage" id="rainStage"></div>
    `;

    const stage = document.getElementById('rainStage');

    function pickNewTarget() {
      target = pool[Math.floor(Math.random() * pool.length)];
      window.HandAppVideos.renderVideoSlot('#rainTargetMonitor', target.slug, {
        compact: true,
        hideLabel: true,
        allowUpload: false,
        showGuideBelow: true
      });
    }

    function updateHUD() {
      const lEl = document.getElementById('rainLives');
      const lvEl = document.getElementById('rainLevel');
      const sEl = document.getElementById('rainScore');
      if (lEl) lEl.textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, 3 - lives));
      if (lvEl) lvEl.textContent = level;
      if (sEl) sEl.textContent = score;
    }

    function gameOver() {
      stopAll();
      playSfx('win');
      saveXP(score);
      arena.innerHTML = `
        <div style="text-align:center;padding:34px 16px;">
          <div style="font-size:3.2rem;margin-bottom:8px;">🌧️🏆</div>
          <h2 class="hud-title" style="font-size:1.65rem;margin-bottom:6px;">¡Fin de la Lluvia de Señas!</h2>
          <p style="color:var(--j-muted);margin-bottom:18px;">Atrapaste <strong>${hits} señas</strong> · Nivel <strong>${level}</strong> · Total: <strong>${score} pts</strong></p>
          <button type="button" class="btn-pill primary" id="rainReplayBtn">🌧️ Jugar otra vez</button>
        </div>
      `;
      document.getElementById('rainReplayBtn').addEventListener('click', startLluvia);
    }

    function spawnWave() {
      if (!running || !stage) return;
      const isTargetBubble = !bubbles.some((b) => b.slug === target.slug) || Math.random() < 0.42;
      const item = isTargetBubble ? target : pool[Math.floor(Math.random() * pool.length)];

      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'rain-bubble';
      el.textContent = `${item.icon} ${item.titulo}`;
      const maxX = Math.max(40, stage.clientWidth - 180);
      const x = 14 + Math.random() * maxX;
      el.style.left = x + 'px';
      el.style.top = '-44px';
      stage.appendChild(el);

      const bObj = {
        el,
        slug: item.slug,
        y: -44,
        speed: 0.9 + level * 0.28 + Math.random() * 0.45,
        alive: true
      };
      bubbles.push(bObj);

      el.addEventListener('click', () => {
        if (!running || !bObj.alive) return;
        bObj.alive = false;
        if (bObj.slug === target.slug) {
          el.classList.add('hit-good');
          playSfx('good');
          hits++;
          score += 25 * level;
          level = 1 + Math.floor(hits / 4);
          updateHUD();
          // Limpiar burbujas viejas suavemente y cambiar objetivo
          bubbles.forEach((other) => {
            if (other !== bObj && other.alive) {
              other.alive = false;
              other.el.remove();
            }
          });
          setTimeout(() => el.remove(), 220);
          pickNewTarget();
        } else {
          el.classList.add('hit-bad');
          playSfx('bad');
          lives--;
          updateHUD();
          setTimeout(() => el.remove(), 220);
          if (lives <= 0) gameOver();
        }
      });
    }

    function tick() {
      if (!running) return;
      const maxH = stage ? stage.clientHeight : 330;
      bubbles.forEach((b) => {
        if (!b.alive) return;
        b.y += b.speed;
        b.el.style.top = b.y + 'px';
        if (b.y > maxH - 28) {
          b.alive = false;
          b.el.remove();
          if (b.slug === target.slug) {
            playSfx('bad');
            lives--;
            updateHUD();
            if (lives <= 0) gameOver();
          }
        }
      });
      bubbles = bubbles.filter((b) => b.alive);
      animId = requestAnimationFrame(tick);
    }

    pickNewTarget();
    updateHUD();
    spawnWave();
    spawnTimer = setInterval(spawnWave, 1450);
    animId = requestAnimationFrame(tick);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // JUEGO 4: MEMORAMA LSC (CON VIDEOS REALES EN LAS CARTAS + 3 NIVELES)
  // ══════════════════════════════════════════════════════════════════════════
  function startMemorama(pairCount) {
    const pairsNum = pairCount || 4;
    const pool = getPool().slice(0, pairsNum);
    const deck = [];
    pool.forEach((sign) => {
      deck.push({ pairId: sign.slug, kind: 'sena', sign });
      deck.push({ pairId: sign.slug, kind: 'palabra', sign });
    });
    const shuffled = shuffle(deck);

    let flipped = [];
    let matched = new Set();
    let moves = 0;
    let locked = false;

    arena.innerHTML = `
      <div class="arena-hud">
        <div>
          <div class="hud-title">🃏 Memorama LSC (Seña ↔ Palabra)</div>
          <div style="font-size:0.8rem;color:var(--j-muted);">Encuentra cada pareja de video/gesto LSC con su palabra en español</div>
        </div>
        <div class="hud-metrics">
          <button type="button" class="cat-chip ${pairsNum === 4 ? 'active' : ''}" data-lvl="4">Fácil (4 pares)</button>
          <button type="button" class="cat-chip ${pairsNum === 6 ? 'active' : ''}" data-lvl="6">Medio (6 pares)</button>
          <button type="button" class="cat-chip ${pairsNum === 8 ? 'active' : ''}" data-lvl="8">Pro (8 pares)</button>
          <div class="metric-box">Intentos: <span id="memoMoves">0</span></div>
        </div>
      </div>
      <div class="memo-grid" id="memoGrid">
        ${shuffled.map((card, i) => `
          <div class="memo-card" data-idx="${i}">
            <div class="memo-inner">
              <div class="memo-front">🤟</div>
              <div class="memo-back">
                ${card.kind === 'sena'
                  ? (card.sign.hasVideo
                      ? `<video src="${card.sign.videoUrl}" autoplay loop muted playsinline></video><span style="font-size:0.68rem;color:var(--j-aqua-deep);">🎬 VIDEO LSC</span>`
                      : `<div style="font-size:1.9rem;margin-bottom:4px;">${card.sign.icon}</div><div style="font-size:0.72rem;font-weight:600;line-height:1.25;opacity:0.9;">${card.sign.movimiento.slice(0, 58)}...</div>`)
                  : `<span style="font-size:0.68rem;text-transform:uppercase;color:var(--j-purple);margin-bottom:4px;">Significado</span><span style="font-size:1.05rem;">${card.sign.titulo}</span>`
                }
              </div>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="feedback-banner" id="memoFeedback"></div>
    `;

    arena.querySelectorAll('[data-lvl]').forEach((b) => {
      b.addEventListener('click', () => startMemorama(Number(b.dataset.lvl)));
    });

    const cards = arena.querySelectorAll('.memo-card');
    cards.forEach((cardEl) => {
      cardEl.addEventListener('click', () => {
        if (locked) return;
        const idx = Number(cardEl.dataset.idx);
        const item = shuffled[idx];
        if (matched.has(item.pairId) || flipped.includes(idx)) return;

        playSfx('pop');
        cardEl.classList.add('flipped');
        flipped.push(idx);

        if (flipped.length === 2) {
          locked = true;
          moves++;
          const mEl = document.getElementById('memoMoves');
          if (mEl) mEl.textContent = moves;

          const [a, b] = flipped;
          if (shuffled[a].pairId === shuffled[b].pairId) {
            matched.add(shuffled[a].pairId);
            cards[a].classList.add('matched');
            cards[b].classList.add('matched');
            flipped = [];
            locked = false;
            playSfx('good');

            if (matched.size === pairsNum) {
              const pts = Math.max(40, pairsNum * 25 - moves * 2);
              saveXP(pts);
              playSfx('win');
              const fb = document.getElementById('memoFeedback');
              fb.className = 'feedback-banner show good';
              fb.innerHTML = `🏆 ¡Completaste el Memorama LSC en ${moves} intentos! Ganaste <strong>+${pts} puntos</strong>. <button type="button" class="btn-pill primary" id="memoAgain" style="margin-left:10px;padding:4px 12px;">🔄 Jugar de nuevo</button>`;
              document.getElementById('memoAgain').addEventListener('click', () => startMemorama(pairsNum));
            }
          } else {
            setTimeout(() => {
              cards[a].classList.remove('flipped');
              cards[b].classList.remove('flipped');
              flipped = [];
              locked = false;
            }, 850);
          }
        }
      });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // JUEGO 5: ARMA LA FRASE LSC (CONVERSACIONES REALES + PREVIEW EN VIDEO)
  // ══════════════════════════════════════════════════════════════════════════
  const PHRASE_CHALLENGES = [
    {
      goal: 'Saludas a un amigo en la mañana y le preguntas cómo está:',
      order: ['hola', 'buenos_dias', 'como_estas'],
      extra: ['adios', 'triste']
    },
    {
      goal: 'Pides ayuda con amabilidad para aprender Lengua de Señas:',
      order: ['por_favor', 'ayudar', 'aprender'],
      extra: ['enojado', 'negro']
    },
    {
      goal: 'Describes una casa blanca rodeada de verde (en LSC el color va después del objeto):',
      order: ['casa', 'blanco', 'verde'],
      extra: ['triste', 'diez']
    },
    {
      goal: 'Expresas que amas a tu familia feliz:',
      order: ['amor', 'familia', 'feliz'],
      extra: ['enojado', 'agua']
    },
    {
      goal: 'Agradeces con cortesía y respondes con mucho gusto:',
      order: ['gracias', 'con_mucho_gusto', 'adios'],
      extra: ['rojo', 'comer']
    }
  ];

  function startFrases() {
    let idx = 0;
    let score = 0;

    function drawChallenge() {
      if (idx >= PHRASE_CHALLENGES.length) {
        playSfx('win');
        saveXP(score);
        arena.innerHTML = `
          <div style="text-align:center;padding:34px 16px;">
            <div style="font-size:3.2rem;margin-bottom:8px;">💬🏆</div>
            <h2 class="hud-title" style="font-size:1.65rem;margin-bottom:6px;">¡Maestro de Conversación LSC!</h2>
            <p style="color:var(--j-muted);margin-bottom:18px;">Armaste todas las frases naturales en LSC y sumaste <strong>${score} puntos</strong>.</p>
            <button type="button" class="btn-pill primary" id="frasesReplay">💬 Jugar otra vez</button>
          </div>
        `;
        document.getElementById('frasesReplay').addEventListener('click', startFrases);
        return;
      }

      const ch = PHRASE_CHALLENGES[idx];
      const poolSlugs = shuffle([...ch.order, ...ch.extra]);
      let placed = [];
      let previewSlug = ch.order[0];

      function renderInner() {
        arena.innerHTML = `
          <div class="arena-hud">
            <div>
              <div class="hud-title">💬 Arma la Frase Natural en LSC</div>
              <div style="font-size:0.84rem;color:var(--j-muted);">${ch.goal}</div>
            </div>
            <div class="hud-metrics">
              <div class="metric-box">Reto: <span>${idx + 1}/${PHRASE_CHALLENGES.length}</span></div>
              <div class="metric-box">Puntos: <span>${score}</span></div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:18px;align-items:start;">
            <div>
              <div style="font-size:0.76rem;font-weight:800;text-transform:uppercase;color:var(--j-purple-deep);margin-bottom:8px;">
                1. Tu frase en LSC (clic para quitar):
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;min-height:60px;padding:12px;border-radius:16px;border:2px dashed rgba(46,221,207,0.55);background:var(--j-surface2);margin-bottom:16px;">
                ${placed.length
                  ? placed.map((slug, i) => {
                      const s = window.HandAppVideos.getSign(slug);
                      return `<button type="button" class="btn-pill primary" data-rem="${i}">${i + 1}. ${s.icon} ${s.titulo} ✕</button>`;
                    }).join('')
                  : '<span style="font-size:0.82rem;color:var(--j-muted);">Selecciona 3 señas en orden abajo...</span>'}
              </div>

              <div style="font-size:0.76rem;font-weight:800;text-transform:uppercase;color:var(--j-aqua-deep);margin-bottom:8px;">
                2. Señas disponibles (clic para agregar y ver video):
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${poolSlugs.map((slug) => {
                  const s = window.HandAppVideos.getSign(slug);
                  const used = placed.includes(slug);
                  return `<button type="button" class="btn-pill" data-add="${slug}" ${used ? 'disabled style="opacity:0.4;"' : ''}>${s.icon} ${s.titulo} ${s.hasVideo ? '🎬' : ''}</button>`;
                }).join('')}
              </div>
              <div class="feedback-banner" id="fraseFb"></div>
            </div>

            <div>
              <div style="font-size:0.76rem;font-weight:800;text-transform:uppercase;color:var(--j-purple-deep);margin-bottom:8px;">
                🎬 Video de la seña seleccionada:
              </div>
              <div id="fraseVideoSlot"></div>
            </div>
          </div>
        `;

        window.HandAppVideos.renderVideoSlot('#fraseVideoSlot', previewSlug, { compact: true, allowUpload: true });

        arena.querySelectorAll('[data-rem]').forEach((b) => {
          b.addEventListener('click', () => {
            placed.splice(Number(b.dataset.rem), 1);
            playSfx('pop');
            renderInner();
          });
        });

        arena.querySelectorAll('[data-add]').forEach((b) => {
          b.addEventListener('click', () => {
            const sl = b.dataset.add;
            previewSlug = sl;
            if (placed.length < ch.order.length && !placed.includes(sl)) {
              placed.push(sl);
              playSfx('pop');
              renderInner();
              if (placed.length === ch.order.length) {
                const ok = placed.every((s, i) => s === ch.order[i]);
                const fb = document.getElementById('fraseFb');
                if (ok) {
                  score += 35;
                  playSfx('good');
                  fb.className = 'feedback-banner show good';
                  fb.textContent = '✅ ¡Frase perfecta en LSC! +35 pts. Cargando siguiente reto...';
                  setTimeout(() => { idx++; drawChallenge(); }, 1300);
                } else {
                  playSfx('bad');
                  fb.className = 'feedback-banner show bad';
                  fb.textContent = '❌ El orden no coincide con la frase natural. Haz clic en las señas arriba para reordenarlas.';
                }
              }
            }
          });
        });
      }

      renderInner();
    }

    drawChallenge();
  }

  function launchGame(gameId) {
    runCleanup();
    activeGame = gameId;
    document.querySelectorAll('.game-launcher').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.game === gameId);
    });
    if (gameId === 'cine') startCineSenas();
    else if (gameId === 'relampago') startRelampago();
    else if (gameId === 'lluvia') startLluvia();
    else if (gameId === 'memorama') startMemorama(4);
    else if (gameId === 'frases') startFrases();
  }

  // Inicialización del Arcade
  document.addEventListener('DOMContentLoaded', async () => {
    saveXP(0);
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        soundOn = !soundOn;
        soundBtn.textContent = soundOn ? '🔊 Sonido' : '🔇 Silencio';
      });
    }

    document.querySelectorAll('.cat-chip[data-cat]').forEach((chip) => {
      chip.addEventListener('click', () => {
        activeCategory = chip.dataset.cat;
        document.querySelectorAll('.cat-chip[data-cat]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        launchGame(activeGame);
      });
    });

    document.querySelectorAll('.game-launcher').forEach((btn) => {
      btn.addEventListener('click', () => launchGame(btn.dataset.game));
    });

    if (window.HandAppVideos) {
      await window.HandAppVideos.ready();
      updateVideoBadge();
      window.addEventListener('handapp:video-updated', () => {
        updateVideoBadge();
      });
    }

    // Permitir abrir un juego directo por parámetro (?juego=lluvia, ?juego=memorama, etc.)
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('juego') || 'cine';
    const valid = ['cine', 'relampago', 'lluvia', 'memorama', 'frases'].includes(initial) ? initial : 'cine';
    launchGame(valid);
  });
})();
