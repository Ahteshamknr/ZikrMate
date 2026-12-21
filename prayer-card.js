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

  function buildLanternSvg() {
    return `<svg viewBox="0 0 44 92" width="44" height="92" aria-hidden="true">
      <line x1="22" y1="0" x2="22" y2="24" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2" opacity=".75"/>
      <circle cx="22" cy="26" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M12 36 Q22 25 32 36 Z" fill="currentColor" opacity=".88"/>
      <rect x="11" y="36" width="22" height="3" rx="1.5" fill="currentColor"/>
      <path class="lantern-glass" d="M13 39 L10 62 L34 62 L31 39 Z" fill="#f0cf7b" opacity=".85"/>
      <path d="M13 39 L10 62 L34 62 L31 39 Z" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M22 39 V62 M17 39 L15.5 62 M27 39 L28.5 62" stroke="currentColor" stroke-width="1" opacity=".55"/>
      <ellipse class="lantern-flame" cx="22" cy="52" rx="4.5" ry="7" fill="#fff7d6"/>
      <rect x="9" y="62" width="26" height="3.5" rx="1.5" fill="currentColor"/>
      <path d="M13 65.5 L22 76 L31 65.5 Z" fill="currentColor" opacity=".86"/>
      <circle cx="22" cy="79" r="2.2" fill="currentColor"/>
    </svg>`;
  }

  function buildCharacterSvg(mode) {
    if (mode === 'dua') {
      return `<svg class="scene-char char-dua" viewBox="0 0 110 110" aria-hidden="true">
        <path class="char-aura" d="M18 98 Q55 32 92 98 Z" fill="url(#zmCharGlow)" opacity=".45"/>
        <ellipse cx="55" cy="96" rx="28" ry="5" fill="#000" opacity=".32"/>
        <circle cx="55" cy="36" r="8.2" fill="currentColor"/>
        <path d="M47 32 Q55 24 63 32 Z" fill="currentColor"/>
        <path class="char-arm-left" d="M47 50 Q34 52 38 40" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" fill="none"/>
        <path class="char-arm-right" d="M63 50 Q76 52 72 40" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" fill="none"/>
        <path d="M42 94 L46 52 Q55 46 64 52 L68 94 Z" fill="currentColor"/>
        <path d="M32 95 H78 L75 100 H35 Z" fill="currentColor" opacity=".68"/>
      </svg>`;
    }
    if (mode === 'walker') {
      return `<svg class="scene-char char-walker" viewBox="0 0 110 110" aria-hidden="true">
        <ellipse cx="50" cy="97" rx="24" ry="4.5" fill="#000" opacity=".3"/>
        <circle cx="46" cy="32" r="8" fill="currentColor"/>
        <path d="M38 28 Q46 20 54 28 Z" fill="currentColor"/>
        <path d="M36 92 L40 46 Q46 41 53 46 L58 92 Z" fill="currentColor"/>
        <path d="M52 49 Q66 53 72 58" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" fill="none"/>
        <g class="char-lantern">
          <line x1="72" y1="58" x2="72" y2="66" stroke="#f0cf7b" stroke-width="1.6"/>
          <circle cx="72" cy="72" r="14" fill="#f0cf7b" opacity=".25" class="char-lantern-halo"/>
          <rect x="67.5" y="66" width="9" height="11" rx="2" fill="#f0cf7b"/>
          <ellipse cx="72" cy="71.5" rx="2.5" ry="3.8" fill="#fff9dd"/>
        </g>
      </svg>`;
    }
    return `<svg class="scene-char char-serene" viewBox="0 0 110 110" aria-hidden="true">
      <ellipse cx="55" cy="97" rx="24" ry="4.5" fill="#000" opacity=".28"/>
      <circle cx="55" cy="30" r="8" fill="currentColor"/>
      <path d="M47 26 Q55 18 63 26 Z" fill="currentColor"/>
      <path d="M43 93 L47 45 Q55 39 63 45 L67 93 Z" fill="currentColor"/>
      <path d="M45 48 Q41 64 47 72" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" fill="none"/>
      <path d="M65 48 Q69 64 63 72" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" fill="none"/>
    </svg>`;
  }

  function characterModeForScene(sceneName) {
    if (sceneName === 'fajr' || sceneName === 'isha') return 'walker';
    if (sceneName === 'maghrib' || sceneName === 'asr') return 'dua';
    return 'serene';
  }

  function skyArcOrbPos(progress) {
    const p = Math.max(0.04, Math.min(0.96, progress));
    const angle = Math.PI * (1 - p);
    return {
      cx: (120 - Math.cos(angle) * 102).toFixed(1),
      cy: (50 - Math.sin(angle) * 40).toFixed(1)
    };
  }

  function buildSceneArt(moon, sceneName, progress) {
    const bgUrl = PRAYER_BG_IMAGE[sceneName] || PRAYER_BG_IMAGE.isha;
    const stars = Array.from({ length: 28 }, (_, i) =>
      `<i style="--x:${(i * 31 + 7) % 97}%;--y:${(i * 19 + 4) % 52}%;--delay:${((i * 13) % 70) / 10}s;--sz:${i % 4 === 0 ? 3 : 2}px"></i>`
    ).join('');
    const shooting = Array.from({ length: 3 }, (_, i) =>
      `<span class="shooting-star s${i + 1}" style="--sd:${i * 4.6 + 1.1}s"></span>`
    ).join('');
    const fireflies = Array.from({ length: 12 }, (_, i) =>
      `<span class="firefly" style="--fx:${8 + (i * 8.1) % 86}%;--fd:${(i * 0.72).toFixed(2)}s;--dur:${(5.5 + (i % 4) * 1.4).toFixed(1)}s"></span>`
    ).join('');
    const birds = Array.from({ length: 5 }, (_, i) =>
      `<svg class="sky-bird b${i + 1}" viewBox="0 0 28 12" width="24" height="10" style="--bd:${(i * 1.6).toFixed(1)}s;--by:${14 + (i * 9) % 24}%"><path d="M1 7 Q7 1 14 6 Q21 1 27 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
    ).join('');
    const charMode = characterModeForScene(sceneName);

    return `<div class="scene-art" aria-hidden="true">
      <img class="scene-masjid-bg" src="${bgUrl}" alt="">
      <div class="scene-bg-scrim"></div>
      <div class="scene-aurora"></div>
      <div class="scene-sunbeams"></div>
      <div class="scene-stars">${stars}</div>
      <div class="shooting-stars">${shooting}</div>
      <div class="scene-birds">${birds}</div>
      <div class="scene-fireflies">${fireflies}</div>
      <div class="scene-character-wrap">${buildCharacterSvg(charMode)}</div>
      <svg width="0" height="0" style="position:absolute"><defs><radialGradient id="zmCharGlow" cx="50%" cy="60%" r="60%"><stop offset="0%" stop-color="#f0cf7b" stop-opacity=".7"/><stop offset="100%" stop-color="#f0cf7b" stop-opacity="0"/></radialGradient></defs></svg>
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

    // Update sky path arc orb to reflect previewed prayer or live progress
    const arcOrb = skyArcOrbPos(isPreview ? (PREVIEW_ARC_PROGRESS[scName] ?? model.progress) : model.progress);
    hero.querySelectorAll('.hero-arc-badge svg circle').forEach(c => {
      c.setAttribute('cx', arcOrb.cx);
      c.setAttribute('cy', arcOrb.cy);
    });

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

    const charWrap = hero.querySelector('.scene-character-wrap');
    if (charWrap) charWrap.innerHTML = buildCharacterSvg(characterModeForScene(scName));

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
      const cd = panel.querySelector('.hero-countdown');
      if (cd && !panel.dataset.previewing) cd.textContent = '◷  ' + liveCd;
      const bar = panel.querySelector('.progress-track i');
      if (bar) bar.style.width = (progress * 100).toFixed(1) + '%';
      const pct = panel.querySelector('.progress-percent');
      if (pct) pct.textContent = Math.round(progress * 100) + '% elapsed';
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
      <button type="button" class="hanging-lantern left-lantern is-lit" aria-label="Tap lantern to swing and glow">${buildLanternSvg()}</button>
      <button type="button" class="hanging-lantern right-lantern" aria-label="Tap lantern to light up">${buildLanternSvg()}</button>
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
      <div class="progress-track">
        <i style="width:${(progress * 100).toFixed(1)}%"><span class="progress-beacon"></span></i>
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
