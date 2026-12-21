// Shared interactive & animated selected masjid card for Home, Finder, and Ramzan Hub.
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

  const clean = v => String(v || '').replaceAll('_', ' ').trim();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

  function buildSceneArt(moon) {
    const stars = Array.from({ length: 32 }, (_, i) =>
      `<i style="--x:${(i * 31 + 7) % 97}%;--y:${(i * 19 + 4) % 58}%;--delay:${((i * 13) % 70) / 10}s;--sz:${i % 4 === 0 ? 3 : 2}px"></i>`
    ).join('');
    const shooting = Array.from({ length: 3 }, (_, i) =>
      `<span class="shooting-star s${i + 1}" style="--sd:${i * 4.5 + 1.2}s"></span>`
    ).join('');
    const lanterns = Array.from({ length: 7 }, (_, i) =>
      `<span class="minaret-light" style="--lx:${12 + i * 12.6}%;--ly:${74 + (i % 3) * 4}%;--ld:${(i * 0.45).toFixed(2)}s"></span>`
    ).join('');

    return `<div class="scene-art" aria-hidden="true">
      <div class="scene-aurora"></div>
      <div class="scene-stars">${stars}</div>
      <div class="shooting-stars">${shooting}</div>
      <div class="scene-celestial ${moon ? 'moon' : 'sun'}">
        <span class="celestial-core"></span>
      </div>
      <div class="scene-cloud cloud-a"></div>
      <div class="scene-cloud cloud-b"></div>
      <div class="scene-cloud cloud-c"></div>
      <div class="geometry"></div>
      <div class="horizon-glow"></div>
      <div class="mosque-lights">${lanterns}</div>
      <svg class="mosque-silhouette" viewBox="0 0 1000 270" preserveAspectRatio="none"><path d="M0 270V230h140v-45h58v45h76V155h32v-40h9V88h6V59h8v29h6v27h9v40h38v-54h7V80h7V50h8V30h7v20h8v30h7v49h38v54h47v-37h18v-42h7V95h7V62h8v33h7v29h18v37h55v-45h9v-35h7V59h8v17h7v27h9v75h50v47h58v-56h28v-36h7v-30h8v30h7v36h31v56h48v-70h8v-40h8V92h8v24h8v40h8v74h70v40z"/></svg>
    </div>`;
  }

  function bindPointerTilt(hero) {
    if (!hero || hero.dataset.tiltBound === '1') return;
    hero.dataset.tiltBound = '1';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    let rafId = 0;
    const setSpot = (rx, ry, px, py) => {
      hero.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      hero.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      hero.style.setProperty('--mx', `${px.toFixed(1)}%`);
      hero.style.setProperty('--my', `${py.toFixed(1)}%`);
      hero.style.setProperty('--px', `${((px - 50) * 0.22).toFixed(1)}px`);
      hero.style.setProperty('--py', `${((py - 50) * 0.16).toFixed(1)}px`);
    };

    const handleMove = (clientX, clientY) => {
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const py = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
      const ry = ((px - 50) / 50) * 3.8;
      const rx = ((50 - py) / 50) * 2.8;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        hero.classList.add('is-tilting');
        setSpot(rx, ry, px, py);
      });
    };

    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      handleMove(e.clientX, e.clientY);
    });
    hero.addEventListener('pointerleave', () => {
      cancelAnimationFrame(rafId);
      hero.classList.remove('is-tilting');
      setSpot(0, 0, 50, 35);
    });
    hero.addEventListener('click', e => {
      const rect = hero.getBoundingClientRect();
      const rip = document.createElement('span');
      rip.className = 'zm-card-ripple';
      rip.style.left = `${e.clientX - rect.left}px`;
      rip.style.top = `${e.clientY - rect.top}px`;
      hero.append(rip);
      setTimeout(() => rip.remove(), 680);
    });
  }

  function applySceneToHero(hero, name, model, isPreview) {
    const sc = PRAYER_SCENES[name] || model.scene;
    const scName = sc[0];
    const isMoon = scName === 'fajr' || scName === 'isha';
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

    const cel = hero.querySelector('.scene-celestial');
    if (cel) {
      cel.className = `scene-celestial ${isMoon ? 'moon' : 'sun'}`;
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
        const targetMin = parseMinutes(model.next?.value);
        const liveStr = formatLiveCountdown(targetMin);
        cdEl.textContent = `◷  ${liveStr || 'No times published'}`;
      }
    }

    // Re-trigger morph animation cleanly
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
          cdEl.classList.toggle('is-imminent', targetMin !== null && ((targetMin * 60 - (new Date().getHours() * 3600 + new Date().getMinutes() * 60 + new Date().getSeconds()) + 86400) % 86400) <= 900);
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

    panel.innerHTML = `<div class="prayer-hero scene-${sceneName} card-enter-anim" style="--accent:${scene[1]};--secondary:${scene[2]};--celestial:${scene[3]};--sky1:${scene[4]};--sky2:${scene[5]};--sky3:${scene[6]}">
      ${buildSceneArt(moon)}
      <div class="hero-spotlight" aria-hidden="true"></div>
      <div class="hero-shimmer" aria-hidden="true"></div>
      <div class="selected-heading">
        <div>
          <div class="eyebrow">Your selected masjid</div>
          <h2>${esc(cleanName)}</h2>
          <div class="location">⌖ ${esc(locStr)}</div>
        </div>
        <div class="hero-controls">
          <button class="clock-toggle" type="button">${use24 ? '24-hour' : '12-hour'}</button>
          <button class="change-selection" type="button">Change masjid</button>
        </div>
      </div>
      <div class="hero-live"><i></i>NEXT PRAYER${next ? ` · ${esc(next.name).toUpperCase()}` : ''}</div>
      <div class="hero-prayer">
        <div>
          <div class="hero-greeting">${esc(greeting[next?.name || 'Dhuhr'])}</div>
          <div class="hero-prayer-name">${next ? esc(next.name) : 'Timings pending'}</div>
        </div>
        <div class="hero-arabic">${prayerArabic[next?.name || 'Dhuhr']}</div>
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
        <span class="live-hint">TAP ANY PRAYER BELOW TO PREVIEW</span>
      </div>
    </div>
    <div class="selected-prayers" role="group" aria-label="Preview prayer scenes">
      ${entries.map(([n, v, a], idx) => `<button type="button" class="selected-prayer ${next?.name === n ? 'is-next' : ''}" data-preview-prayer="${esc(n)}" style="--tile-delay:${idx * 55}ms" title="Tap to preview ${esc(n)} scene"><span>${esc(n)}</span><strong>${display(v)}</strong>${a ? `<small>Azan ${display(a)}</small>` : ''}</button>`).join('')}
    </div>`;

    const hero = panel.querySelector('.prayer-hero');
    bindPointerTilt(hero);

    // Interactive Prayer Tile Previewer
    const tiles = panel.querySelectorAll('.selected-prayer[data-preview-prayer]');
    tiles.forEach(tile => {
      tile.addEventListener('click', () => {
        const chosen = tile.dataset.previewPrayer;
        const st = zikrPrayerCardState.get(panel);
        if (!st) return;

        // Clicking active preview or live next prayer resets back to live mode
        if (st.previewName === chosen || (!st.previewName && chosen === next?.name)) {
          st.previewName = null;
          panel.dataset.previewing = '';
          tiles.forEach(t => t.classList.toggle('is-preview', false));
          applySceneToHero(hero, next?.name || 'Dhuhr', st.model, false);
          return;
        }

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
    startGlobalTicker();
  };
})();
