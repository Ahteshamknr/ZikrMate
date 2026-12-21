// Shared interactive & animated Masjid Prayer Card for Home, Finder, and Ramzan Hub.
(() => {
  'use strict';

  const zikrPrayerCardVersions = new WeakMap();
  const zikrPrayerCardState = new WeakMap();

  const PRAYER_SCENES = {
    Fajr: ['fajr', '#7c3aed', '#a78bfa', '#ddd8ff', '#070a1c', '#10133a', '#1b1754'],
    Sunrise: ['sunrise', '#ea580c', '#fb923c', '#ffd59e', '#150b05', '#422213', '#723d26'],
    Dhuhr: ['dhuhr', '#0284c7', '#38bdf8', '#fffde7', '#061322', '#133460', '#1b4783'],
    Asr: ['asr', '#0d9488', '#2dd4bf', '#ffe59e', '#091523', '#1e3f61', '#275475'],
    Maghrib: ['maghrib', '#db2777', '#f472b6', '#ffaaa6', '#100518', '#3c1352', '#64223c'],
    Isha: ['isha', '#4f46e5', '#818cf8', '#d8e2fe', '#020409', '#091122', '#0e1831']
  };

  const PRAYER_BG_IMAGE = {
    fajr: 'images/prayer-bg-fajr.jpg',
    sunrise: 'images/prayer-bg-maghrib.jpg',
    dhuhr: 'images/prayer-bg-day.jpg',
    asr: 'images/prayer-bg-day.jpg',
    maghrib: 'images/prayer-bg-maghrib.jpg',
    isha: 'images/prayer-bg-isha.jpg'
  };

  const PRAYER_ARABIC = {
    Fajr: 'الفجر',
    Sunrise: 'الشروق',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء'
  };

  const PRAYER_GREETINGS = {
    Fajr: 'Rise before the world awakens',
    Sunrise: 'A new day begins with Allah’s grace',
    Dhuhr: 'Pause the world and remember Allah',
    Asr: 'Turn towards your Lord before sunset',
    Maghrib: 'The sky glorifies Allah at dusk',
    Isha: 'End your day in worship and gratitude'
  };

  const DHIKR_PHRASES = [
    ['سُبْحَانَ اللَّهِ', 'SubhanAllah'],
    ['الْحَمْدُ لِلَّهِ', 'Alhamdulillah'],
    ['اللَّهُ أَكْبَرُ', 'Allahu Akbar'],
    ['أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah'],
    ['لَا إِلٰهَ إِلَّا اللَّهُ', 'La ilaha illallah']
  ];

  const clean = v => String(v || '').replaceAll('_', ' ').trim();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Subtle opt-in Web Audio chime (muted by default)
  let chimeEnabled = localStorage.getItem('zikrmateCardChime') === 'true';
  let audioCtx = null;
  function playGentleChime(freq = 528) {
    if (!chimeEnabled) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, audioCtx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, audioCtx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.48);
    } catch {}
  }

  let dhikrIdx = Number(localStorage.getItem('zikrmateCardDhikrIdx') || 0) % DHIKR_PHRASES.length;
  let dhikrCount = Number(localStorage.getItem('zikrmateCardDhikrCount') || 0);

  function parseMinutes(val) {
    const m = String(val || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!m) return null;
    let h = Number(m[1]);
    if (m[3]) h = (h % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
    return h * 60 + Number(m[2]);
  }

  function formatLiveCountdown(targetMin) {
    if (targetMin === null || !Number.isFinite(targetMin)) return null;
    const now = new Date();
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    let diff = targetMin * 60 - nowSec;
    if (diff <= -60) diff += 86400;
    if (diff <= 0) return 'Prayer time now';
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  }

  function buildLanternSvg(short = false) {
    const h = short ? 68 : 84;
    const cord = short ? 12 : 20;
    const ringY = cord + 2;
    const domeY = ringY + 10;
    const bodyBot = domeY + 23;
    return `<svg viewBox="0 0 44 ${h}" width="38" height="${h - 10}" aria-hidden="true">
      <line x1="22" y1="0" x2="22" y2="${cord}" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2" opacity=".75"/>
      <circle cx="22" cy="${ringY}" r="2.8" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <path d="M12 ${domeY} Q22 ${domeY - 11} 32 ${domeY} Z" fill="currentColor" opacity=".88"/>
      <rect x="11" y="${domeY}" width="22" height="3" rx="1.5" fill="currentColor"/>
      <path class="lantern-glass" d="M13 ${domeY + 3} L10 ${bodyBot} L34 ${bodyBot} L31 ${domeY + 3} Z" fill="#f0cf7b" opacity=".88"/>
      <path d="M13 ${domeY + 3} L10 ${bodyBot} L34 ${bodyBot} L31 ${domeY + 3} Z" fill="none" stroke="currentColor" stroke-width="1.7"/>
      <path d="M22 ${domeY + 3} V${bodyBot} M17 ${domeY + 3} L15.5 ${bodyBot} M27 ${domeY + 3} L28.5 ${bodyBot}" stroke="currentColor" stroke-width="1" opacity=".52"/>
      <ellipse class="lantern-flame" cx="22" cy="${domeY + 14}" rx="4.2" ry="6.2" fill="#fff7d6"/>
      <rect x="9" y="${bodyBot}" width="26" height="3.2" rx="1.5" fill="currentColor"/>
      <path d="M13 ${bodyBot + 3.2} L22 ${bodyBot + 12} L31 ${bodyBot + 3.2} Z" fill="currentColor" opacity=".86"/>
      <circle cx="22" cy="${bodyBot + 14.5}" r="2" fill="currentColor"/>
    </svg>`;
  }

  function buildProgressWalkerSvg() {
    return `<svg class="walker-svg" viewBox="0 0 36 40" width="32" height="36" aria-hidden="true">
      <ellipse class="walker-shadow" cx="17" cy="37.5" rx="7.5" ry="2" fill="rgba(0,0,0,.42)"/>
      <g class="walker-body">
        <line class="walker-leg leg-back" x1="15.5" y1="22.5" x2="11" y2="36" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
        <line class="walker-leg leg-front" x1="16.5" y1="22.5" x2="21.5" y2="36" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M12.5 13.5 Q16.5 10.5 20 13.8 L22 25.5 Q16.5 27.5 11.2 25.5 Z" fill="currentColor"/>
        <circle cx="16.6" cy="7.5" r="3.6" fill="currentColor"/>
        <path d="M13.2 6.3 Q16.6 2.8 20.1 6.3 Z" fill="currentColor"/>
        <g class="walker-arm-lantern">
          <path d="M18.6 15.2 L24.5 19.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
          <line x1="25" y1="19.5" x2="25" y2="23" stroke="#f0cf7b" stroke-width="1"/>
          <circle cx="25" cy="25.5" r="6" fill="#f0cf7b" opacity=".28" class="walker-halo"/>
          <rect x="23" y="23" width="4" height="4.8" rx="1" fill="#f0cf7b"/>
          <circle cx="25" cy="25.2" r="1.15" fill="#fffbe0"/>
        </g>
      </g>
    </svg>`;
  }

  function buildMasjidGoalSvg() {
    return `<svg class="masjid-goal-svg" viewBox="0 0 46 38" width="44" height="36" aria-hidden="true">
      <defs>
        <radialGradient id="zmMasjidGoalGlow" cx="50%" cy="62%" r="55%">
          <stop offset="0%" stop-color="#f0cf7b" stop-opacity=".55"/>
          <stop offset="100%" stop-color="#f0cf7b" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle class="masjid-aura" cx="23" cy="24" r="18" fill="url(#zmMasjidGoalGlow)"/>
      <g fill="currentColor">
        <!-- Side Minarets -->
        <rect x="5" y="13" width="3.6" height="22" rx="1"/>
        <path d="M4.2 13 L6.8 6.8 L9.4 13 Z"/>
        <rect x="37.4" y="13" width="3.6" height="22" rx="1"/>
        <path d="M36.6 13 L39.2 6.8 L41.8 13 Z"/>
        <!-- Main Courtyard & Side Domes -->
        <path d="M10 22 Q13.5 17 17 22 Z"/>
        <path d="M29 22 Q32.5 17 36 22 Z"/>
        <!-- Central Dome -->
        <path d="M14.5 22 Q23 7.5 31.5 22 Z"/>
        <rect x="22.4" y="6.8" width="1.2" height="3.2"/>
        <circle cx="23" cy="5.8" r="1.4" fill="#f0cf7b"/>
        <!-- Facade -->
        <rect x="9" y="22" width="28" height="13" rx="1.5"/>
        <!-- Glowing Doorway Arch -->
        <path d="M19.8 35 V28.5 Q23 24.5 26.2 28.5 V35 Z" fill="#f0cf7b"/>
        <!-- Tiny Lit Windows -->
        <rect x="12.3" y="26.2" width="2.4" height="3.8" rx="1" fill="#fff0b3" opacity=".88"/>
        <rect x="31.3" y="26.2" width="2.4" height="3.8" rx="1" fill="#fff0b3" opacity=".88"/>
        <!-- Ground Step -->
        <rect x="3" y="34.6" width="40" height="2.4" rx="1.2" opacity=".9"/>
      </g>
    </svg>`;
  }

  function skyArcOrbPos(progress) {
    const p = Math.max(0.04, Math.min(0.96, progress));
    const angle = Math.PI * (1 - p);
    return {
      cx: (120 - Math.cos(angle) * 102).toFixed(1),
      cy: (50 - Math.sin(angle) * 40).toFixed(1)
    };
  }

  function buildRealisticBirdSvg(i) {
    // Articulated left & right wing silhouettes + curved body for realistic 3D perspective wingbeats
    const configs = [
      { by: 16, scale: 1.00, dur: 22, delay: -2.0, op: 0.72, flapDur: 0.78 },
      { by: 20, scale: 0.82, dur: 25, delay: -6.4, op: 0.62, flapDur: 0.88 },
      { by: 13, scale: 0.64, dur: 30, delay: -11.2, op: 0.48, flapDur: 1.02 },
      { by: 24, scale: 0.76, dur: 27, delay: -15.8, op: 0.56, flapDur: 0.92 },
      { by: 18, scale: 0.54, dur: 34, delay: -20.5, op: 0.40, flapDur: 1.15 },
      { by: 28, scale: 0.68, dur: 29, delay: -9.1, op: 0.48, flapDur: 0.96 },
      { by: 11, scale: 0.46, dur: 38, delay: -26.0, op: 0.34, flapDur: 1.24 }
    ];
    const c = configs[i % configs.length];
    return `<div class="sky-bird-track" style="--by:${c.by}%;--bscale:${c.scale};--bdur:${c.dur}s;--bdelay:${c.delay}s;--bop:${c.op};--flap:${c.flapDur}s">
      <div class="sky-bird-bob">
        <svg class="sky-bird-svg" viewBox="0 0 40 18" width="32" height="15" aria-hidden="true">
          <g class="bird-wing wing-l">
            <path d="M20 9.6 Q13 3.2 2 6.8 Q11.5 7.4 18.8 10.6 Z" fill="currentColor"/>
          </g>
          <g class="bird-wing wing-r">
            <path d="M20 9.6 Q27 3.2 38 6.8 Q28.5 7.4 21.2 10.6 Z" fill="currentColor"/>
          </g>
          <ellipse cx="20" cy="10.4" rx="2.7" ry="1.15" fill="currentColor"/>
          <path d="M17.8 10.6 L15.3 12.2 L16.2 10.1 Z" fill="currentColor" opacity=".82"/>
        </svg>
      </div>
    </div>`;
  }

  function buildSceneArt(moon, sceneName, progress) {
    const bgUrl = PRAYER_BG_IMAGE[sceneName] || PRAYER_BG_IMAGE.isha;
    const stars = Array.from({ length: 30 }, (_, i) =>
      `<i style="--x:${(i * 31 + 7) % 97}%;--y:${(i * 19 + 4) % 52}%;--delay:${((i * 13) % 70) / 10}s;--sz:${i % 4 === 0 ? 3 : 2}px"></i>`
    ).join('');
    const shooting = Array.from({ length: 3 }, (_, i) =>
      `<span class="shooting-star s${i + 1}" style="--sd:${i * 4.6 + 1.1}s"></span>`
    ).join('');
    const fireflies = Array.from({ length: 12 }, (_, i) =>
      `<span class="firefly" style="--fx:${8 + (i * 8.1) % 86}%;--fd:${(i * 0.72).toFixed(2)}s;--dur:${(5.5 + (i % 4) * 1.4).toFixed(1)}s"></span>`
    ).join('');
    const birds = Array.from({ length: 7 }, (_, i) => buildRealisticBirdSvg(i)).join('');

    return `<div class="scene-art" aria-hidden="true">
      <img class="scene-masjid-bg" src="${bgUrl}" alt="">
      <div class="scene-bg-scrim"></div>
      <div class="scene-aurora"></div>
      <div class="scene-clouds">
        <span class="scene-cloud cloud-a"></span>
        <span class="scene-cloud cloud-b"></span>
        <span class="scene-cloud cloud-c"></span>
      </div>
      <div class="scene-sunbeams"></div>
      <div class="scene-stars">${stars}</div>
      <div class="shooting-stars">${shooting}</div>
      <div class="scene-birds">${birds}</div>
      <div class="scene-fireflies">${fireflies}</div>
    </div>`;
  }

  function spawnSparkBurst(host, x, y, count = 14) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'zm-spark';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 26 + Math.random() * 58;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--ty', `${Math.sin(angle) * dist - 14}px`);
      p.style.background = i % 2 === 0 ? '#f0cf7b' : '#fff7d6';
      host.append(p);
      setTimeout(() => p.remove(), 820);
    }
  }

  function bindInteractiveHero(hero) {
    if (!hero || hero.dataset.tiltBound === '1') return;
    hero.dataset.tiltBound = '1';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    hero.querySelectorAll('.hanging-lantern').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        btn.classList.toggle('is-lit');
        btn.classList.remove('is-swing-boost');
        void btn.offsetWidth;
        btn.classList.add('is-swing-boost');
        navigator.vibrate?.(15);
        playGentleChime(btn.classList.contains('is-lit') ? 587 : 392);
        const hr = hero.getBoundingClientRect();
        const br = btn.getBoundingClientRect();
        spawnSparkBurst(hero, br.left - hr.left + br.width / 2, br.top - hr.top + br.height * 0.58, 16);
      });
    });

    const chimeBtn = hero.querySelector('.chime-toggle');
    if (chimeBtn) {
      chimeBtn.onclick = e => {
        e.stopPropagation();
        chimeEnabled = !chimeEnabled;
        localStorage.setItem('zikrmateCardChime', String(chimeEnabled));
        chimeBtn.textContent = chimeEnabled ? '♪ Tone On' : '♪ Tone';
        chimeBtn.classList.toggle('is-on', chimeEnabled);
        if (chimeEnabled) playGentleChime(528);
      };
    }

    const dhikrBtn = hero.querySelector('.card-dhikr-pill');
    if (dhikrBtn) {
      dhikrBtn.onclick = e => {
        e.stopPropagation();
        dhikrCount++;
        if (dhikrCount % 33 === 0) {
          dhikrIdx = (dhikrIdx + 1) % DHIKR_PHRASES.length;
        }
        localStorage.setItem('zikrmateCardDhikrIdx', String(dhikrIdx));
        localStorage.setItem('zikrmateCardDhikrCount', String(dhikrCount));
        const [ar, en] = DHIKR_PHRASES[dhikrIdx];
        dhikrBtn.innerHTML = `<span class="dhikr-ar">${ar}</span><span>${en} · <b>${dhikrCount}</b></span>`;
        navigator.vibrate?.(12);
        playGentleChime(659);
        const hr = hero.getBoundingClientRect();
        const dr = dhikrBtn.getBoundingClientRect();
        spawnSparkBurst(hero, dr.left - hr.left + dr.width / 2, dr.top - hr.top + dr.height / 2, dhikrCount % 33 === 0 ? 22 : 8);
      };
    }

    if (reduceMotion) return;

    let rafId = 0;
    const setSpot = (rx, ry, px, py) => {
      hero.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      hero.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      hero.style.setProperty('--mx', `${px.toFixed(1)}%`);
      hero.style.setProperty('--my', `${py.toFixed(1)}%`);
      hero.style.setProperty('--px', `${((px - 50) * 0.24).toFixed(1)}px`);
      hero.style.setProperty('--py', `${((py - 50) * 0.16).toFixed(1)}px`);
    };

    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const py = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      const ry = ((px - 50) / 50) * 3.6;
      const rx = ((50 - py) / 50) * 2.6;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        hero.classList.add('is-tilting');
        setSpot(rx, ry, px, py);
      });
    });
    hero.addEventListener('pointerleave', () => {
      cancelAnimationFrame(rafId);
      hero.classList.remove('is-tilting');
      setSpot(0, 0, 50, 35);
    });
    hero.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      const rect = hero.getBoundingClientRect();
      const rip = document.createElement('span');
      rip.className = 'zm-card-ripple';
      rip.style.left = `${e.clientX - rect.left}px`;
      rip.style.top = `${e.clientY - rect.top}px`;
      hero.append(rip);
      setTimeout(() => rip.remove(), 680);
    });
  }

  const PREVIEW_ARC_PROGRESS = {
    fajr: 0.14,
    sunrise: 0.26,
    dhuhr: 0.50,
    asr: 0.68,
    maghrib: 0.84,
    isha: 0.94
  };

  let bgPreloaded = false;
  function preloadPrayerBgs() {
    if (bgPreloaded) return;
    bgPreloaded = true;
    const load = () => Object.values(PRAYER_BG_IMAGE).forEach(src => { const img = new Image(); img.src = src; });
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 400);
  }

  function applySceneToHero(hero, name, model, isPreview) {
    const sc = PRAYER_SCENES[name] || model.scene;
    const scName = sc[0];
    const entry = model.entries.find(e => e[0] === name);
    const val = entry ? entry[1] : (model.next?.value || '');
    const azan = entry ? entry[2] : (model.next?.azan || '');

    hero.className = `prayer-hero scene-${scName} scene-morph`;
    hero.style.setProperty('--accent', sc[1]);
    hero.style.setProperty('--secondary', sc[2]);
    hero.style.setProperty('--celestial', sc[3]);
    hero.style.setProperty('--sky1', sc[4]);
    hero.style.setProperty('--sky2', sc[5]);
    hero.style.setProperty('--sky3', sc[6]);

    // Sync sky arc orb + walking journey track progress smoothly
    const targetProgress = isPreview ? (PREVIEW_ARC_PROGRESS[scName] ?? model.progress) : model.progress;
    const arcOrb = skyArcOrbPos(targetProgress);
    hero.querySelectorAll('.hero-arc-badge svg circle').forEach(c => {
      c.setAttribute('cx', arcOrb.cx);
      c.setAttribute('cy', arcOrb.cy);
    });
    updateProgressJourney(hero, targetProgress);

    // Smoothly swap real masjid sky background illustration
    const bgImg = hero.querySelector('.scene-masjid-bg');
    const nextBg = PRAYER_BG_IMAGE[scName] || PRAYER_BG_IMAGE.isha;
    if (bgImg && bgImg.getAttribute('src') !== nextBg) {
      bgImg.style.opacity = '0.25';
      setTimeout(() => {
        bgImg.src = nextBg;
        bgImg.onload = () => { bgImg.style.opacity = '1'; };
        setTimeout(() => { bgImg.style.opacity = '1'; }, 180);
      }, 140);
    }

    const live = hero.querySelector('.hero-live');
    if (live) {
      const badge = live.querySelector('.makruh-status');
      live.innerHTML = `<i></i>${isPreview ? 'PREVIEWING' : 'NEXT PRAYER'} · ${esc(name.toUpperCase())}`;
      if (isPreview) {
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'preview-reset-pill';
        back.textContent = 'Back to live';
        live.append(back);
      } else if (badge) {
        live.append(badge);
      }
    }

    const greetEl = hero.querySelector('.hero-greeting');
    const nameEl = hero.querySelector('.hero-prayer-name');
    const arEl = hero.querySelector('.hero-arabic');
    const jamEl = hero.querySelector('.jamaat-time');
    const timesRow = hero.querySelector('.hero-times');

    if (greetEl) greetEl.textContent = PRAYER_GREETINGS[name] || model.greeting[name] || '';
    if (nameEl) nameEl.textContent = name;
    if (arEl) arEl.textContent = PRAYER_ARABIC[name] || '';
    if (jamEl) jamEl.textContent = val ? model.display(val) : '--';

    if (timesRow) {
      let azanPill = timesRow.querySelector('.azan-pill');
      if (azan) {
        if (!azanPill) {
          azanPill = document.createElement('span');
          azanPill.className = 'azan-pill';
          timesRow.insertBefore(azanPill, timesRow.querySelector('.hero-countdown'));
        }
        azanPill.textContent = `Azan ${model.display(azan)}`;
      } else if (azanPill) {
        azanPill.remove();
      }
    }

    const cdEl = hero.querySelector('.hero-countdown');
    if (cdEl) {
      if (isPreview) {
        cdEl.textContent = '✦ Tap Reset for live timer';
      } else {
        const liveStr = formatLiveCountdown(parseMinutes(model.next?.value));
        cdEl.textContent = `◷  ${liveStr || 'No times published'}`;
      }
    }

    void hero.offsetWidth;
    setTimeout(() => hero.classList.remove('scene-morph'), 520);
  }

  function clampJourneyPct(progress) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    return {
      raw: p,
      fillPct: (p * 100).toFixed(2),
      walkerPct: Math.min(91, Math.max(2, p * 91)).toFixed(2)
    };
  }

  function updateProgressJourney(hero, progress) {
    if (!hero) return;
    const j = clampJourneyPct(progress);
    const bar = hero.querySelector('.progress-track > i');
    const walker = hero.querySelector('.progress-walker');
    const goal = hero.querySelector('.progress-masjid-goal');
    if (bar) bar.style.width = `${j.fillPct}%`;
    if (walker) {
      walker.style.left = `${j.walkerPct}%`;
      walker.classList.toggle('is-arrived', j.raw >= 0.94);
    }
    if (goal) {
      goal.classList.toggle('is-near', j.raw >= 0.80);
      goal.classList.toggle('is-arrived', j.raw >= 0.94);
    }
  }

  function computeLiveProgress(model) {
    const now = new Date();
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const nextMin = parseMinutes(model.next?.azan || model.next?.value);
    const prevMin = parseMinutes(model.prev?.azan || model.prev?.value) ?? (nextMin !== null ? nextMin - 300 : null);
    if (nextMin === null || prevMin === null) return model.progress || 0;
    const spanSec = (nextMin > prevMin ? nextMin - prevMin : nextMin + 1440 - prevMin) * 60;
    const prevSec = prevMin * 60;
    const elapsedSec = nowSec >= prevSec ? nowSec - prevSec : nowSec + 86400 - prevSec;
    return Math.max(0, Math.min(1, elapsedSec / Math.max(1, spanSec)));
  }

  function startGlobalTicker() {
    if (window.__zmPrayerLiveTimerStarted) return;
    window.__zmPrayerLiveTimerStarted = true;
    setInterval(() => {
      document.querySelectorAll('#selectedMasjid, #homeMasjidCard, #ramadanPrayerCard').forEach(panel => {
        const st = zikrPrayerCardState.get(panel);
        if (!st || st.previewName) return;
        const hero = panel.querySelector('.prayer-hero');
        const cdEl = hero?.querySelector('.hero-countdown');
        if (!cdEl || !st.model.next) return;
        const targetMin = parseMinutes(st.model.next.value);
        const liveStr = formatLiveCountdown(targetMin);
        if (liveStr) {
          cdEl.textContent = `◷  ${liveStr}`;
          const nowSec = new Date().getHours() * 3600 + new Date().getMinutes() * 60 + new Date().getSeconds();
          const leftSec = targetMin !== null ? ((targetMin * 60 - nowSec + 86400) % 86400) : 9999;
          cdEl.classList.toggle('is-imminent', leftSec <= 900);
        }
        const liveProg = computeLiveProgress(st.model);
        updateProgressJourney(hero, liveProg);
        const pctEl = hero?.querySelector('.progress-percent');
        if (pctEl) pctEl.textContent = `${Math.round(liveProg * 100)}% elapsed`;
      });
    }, 1000);
  }

  window.renderZikrMatePrayerCard = function (panel, model) {
    if (!panel) return;
    const { m, sceneName, scene, moon, next, greeting, prayerArabic, display, left, progress, prev, use24, path, entries } = model;
    const version = JSON.stringify([m.name, m.areaId, m.cityId, m.stateId, sceneName, scene, moon, next, prev, use24, path, entries]);
    const liveCd = next ? (formatLiveCountdown(parseMinutes(next.value)) || (left === 0 ? 'Prayer time now' : `${Math.floor(left / 60)}h ${left % 60}m left`)) : 'No times published';

    zikrPrayerCardState.set(panel, { model, previewName: null });

    if (zikrPrayerCardVersions.get(panel) === version && panel.querySelector('.prayer-hero')) {
      const heroEl = panel.querySelector('.prayer-hero');
      const cd = heroEl?.querySelector('.hero-countdown');
      if (cd && !panel.dataset.previewing) cd.textContent = '◷  ' + liveCd;
      if (!panel.dataset.previewing) updateProgressJourney(heroEl, progress);
      const pct = heroEl?.querySelector('.progress-percent');
      if (pct && !panel.dataset.previewing) pct.textContent = Math.round(progress * 100) + '% elapsed';
      startGlobalTicker();
      return;
    }

    try {
      localStorage.setItem('zikrmateReminderSchedule', JSON.stringify({ path, id: m.id, name: m.name, cityId: m.cityId, stateId: m.stateId, times: m.manualTimes || {} }));
    } catch {}
    window.ZikrWebPush?.sync().catch(() => {});

    const cleanName = m.name || 'Masjid';
    const locStr = [clean(m.areaId), clean(m.cityId), clean(m.stateId)].filter(Boolean).join(', ');
    const pctNum = Math.round(progress * 100);
    const orb = skyArcOrbPos(progress);
    const [dAr, dEn] = DHIKR_PHRASES[dhikrIdx];

    panel.innerHTML = `<div class="prayer-hero scene-${sceneName} card-enter-anim" style="--accent:${scene[1]};--secondary:${scene[2]};--celestial:${scene[3]};--sky1:${scene[4]};--sky2:${scene[5]};--sky3:${scene[6]}">
      ${buildSceneArt(moon, sceneName, progress)}
      <button type="button" class="hanging-lantern left-lantern is-lit" aria-label="Tap lantern to swing and glow">${buildLanternSvg(true)}</button>
      <button type="button" class="hanging-lantern right-lantern" aria-label="Tap lantern to light up">${buildLanternSvg(false)}</button>
      <div class="hero-spotlight" aria-hidden="true"></div>
      <div class="hero-shimmer" aria-hidden="true"></div>
      <div class="selected-heading">
        <div>
          <div class="eyebrow">Your selected masjid</div>
          <h2>${esc(cleanName)}</h2>
          <div class="location">⌖ ${esc(locStr)}</div>
        </div>
        <div class="hero-controls">
          <button class="chime-toggle ${chimeEnabled ? 'is-on' : ''}" type="button" title="Toggle soft chime when tapping lanterns or dhikr">${chimeEnabled ? '♪ Tone On' : '♪ Tone'}</button>
          <button class="clock-toggle" type="button">${use24 ? '24-hour' : '12-hour'}</button>
          <button class="change-selection" type="button">Change masjid</button>
        </div>
      </div>
      <div class="hero-live-row">
        <div class="hero-live"><i></i>NEXT PRAYER${next ? ` · ${esc(next.name).toUpperCase()}` : ''}</div>
        <button type="button" class="card-dhikr-pill" title="Tap to count Dhikr"><span class="dhikr-ar">${dAr}</span><span>${dEn} · <b>${dhikrCount}</b></span></button>
      </div>
      <div class="hero-prayer">
        <div>
          <div class="hero-greeting">${esc(greeting[next?.name || 'Dhuhr'])}</div>
          <div class="hero-prayer-name">${next ? esc(next.name) : 'Timings pending'}</div>
        </div>
        <div class="hero-arc-badge" aria-hidden="true">
          <svg viewBox="0 0 240 60" width="136" height="36">
            <path d="M 18 50 A 102 40 0 0 1 222 50" fill="none" stroke="rgba(255,255,255,.26)" stroke-width="2" stroke-dasharray="4 4"/>
            <circle cx="${orb.cx}" cy="${orb.cy}" r="6" fill="var(--celestial)"/>
            <circle cx="${orb.cx}" cy="${orb.cy}" r="11" fill="var(--celestial)" opacity=".26"/>
          </svg>
          <div class="hero-arabic">${prayerArabic[next?.name || 'Dhuhr']}</div>
        </div>
      </div>
      <div class="hero-times">
        <div class="jamaat-time">${next ? display(next.value) : '--'}</div>
        ${next?.azan ? `<span class="azan-pill">Azan ${display(next.azan)}</span>` : ''}
        <span class="hero-countdown">◷ &nbsp;${esc(liveCd)}</span>
      </div>
      <div class="progress-journey" aria-label="Journey toward next prayer at the masjid">
        <div class="progress-walker ${progress >= 0.94 ? 'is-arrived' : ''}" style="left:${clampJourneyPct(progress).walkerPct}%" aria-hidden="true">${buildProgressWalkerSvg()}</div>
        <div class="progress-masjid-goal ${progress >= 0.80 ? 'is-near' : ''} ${progress >= 0.94 ? 'is-arrived' : ''}" title="Destination: Masjid" aria-hidden="true">
          <span class="masjid-motes" aria-hidden="true"><i></i><i></i><i></i></span>
          ${buildMasjidGoalSvg()}
        </div>
        <div class="progress-track">
          <div class="progress-footsteps" aria-hidden="true"></div>
          <i style="width:${(progress * 100).toFixed(2)}%"><span class="progress-beacon"></span></i>
        </div>
      </div>
      <div class="progress-labels">
        <span>${prev ? `${esc(prev.name)} ${display(prev.azan || prev.value)}` : 'Start'}</span>
        <span class="progress-percent">${pctNum}% elapsed</span>
        <span>${next ? `${esc(next.name)} ${display(next.azan || next.value)}` : 'Next prayer'}</span>
      </div>
      <div class="hero-footer">
        <span class="hero-footer-actions">
          <button class="directions-primary" type="button">↗ Get directions</button>
          <button class="fix-timing-action" type="button" data-fix-timings="${esc(path)}">Fix timings</button>
        </span>
        <span class="live-hint">TAP LANTERNS · DHIKR · OR ANY PRAYER</span>
      </div>
    </div>
    <div class="selected-prayers" role="group" aria-label="Preview prayer scenes">
      ${entries.map(([n, v, a], idx) => `<button type="button" class="selected-prayer ${next?.name === n ? 'is-next' : ''}" data-preview-prayer="${esc(n)}" style="--tile-delay:${idx * 55}ms" title="Tap to preview ${esc(n)} scene"><span>${esc(n)}</span><strong>${display(v)}</strong>${a ? `<small>Azan ${display(a)}</small>` : ''}</button>`).join('')}
    </div>`;

    const hero = panel.querySelector('.prayer-hero');
    bindInteractiveHero(hero);

    const tiles = panel.querySelectorAll('.selected-prayer[data-preview-prayer]');
    tiles.forEach(tile => {
      tile.addEventListener('click', () => {
        const chosen = tile.dataset.previewPrayer;
        const st = zikrPrayerCardState.get(panel);
        if (!st) return;

        if (st.previewName === chosen || (!st.previewName && chosen === next?.name)) {
          st.previewName = null;
          panel.dataset.previewing = '';
          tiles.forEach(t => t.classList.remove('is-preview'));
          applySceneToHero(hero, next?.name || 'Dhuhr', st.model, false);
          return;
        }

        playGentleChime(440);
        st.previewName = chosen;
        panel.dataset.previewing = '1';
        tiles.forEach(t => t.classList.toggle('is-preview', t === tile));
        applySceneToHero(hero, chosen, st.model, true);

        const resetBtn = hero.querySelector('.preview-reset-pill');
        if (resetBtn) {
          resetBtn.addEventListener('click', ev => {
            ev.stopPropagation();
            st.previewName = null;
            panel.dataset.previewing = '';
            tiles.forEach(t => t.classList.remove('is-preview'));
            applySceneToHero(hero, next?.name || 'Dhuhr', st.model, false);
          });
        }
      });
    });

    zikrPrayerCardVersions.set(panel, version);
    preloadPrayerBgs();
    startGlobalTicker();
  };
})();
