(() => {
  'use strict';

  const STORE_KEY = 'zikrmateRamadanTracker_v1';
  const TIME_KEY = 'zikrmateRamadanTimes_v1';
  const DEED_KEY = 'zikrmateRamadanDeeds_v1';
  const LANTERN_KEY = 'zikrmateRamadanLanterns_v1';
  const $ = id => document.getElementById(id);

  const ASHRA_DUAS = [
    {
      key: 0,
      label: '1st Ashra · Rehmat (Days 1–10)',
      tag: 'Days 1–10 · Mercy',
      arabic: 'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ',
      translit: 'Rabbighfir warham wa Anta Khairur-Raahimeen',
      meaning: 'O my Lord! Forgive and have mercy, for You are the Best of those who show mercy.'
    },
    {
      key: 1,
      label: '2nd Ashra · Maghfirat (Days 11–20)',
      tag: 'Days 11–20 · Forgiveness',
      arabic: 'أَسْتَغْفِرُ اللهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ',
      translit: 'Astaghfirullaha Rabbi min kulli zambin wa atoobu ilaihi',
      meaning: 'I seek forgiveness from Allah, my Lord, from every sin and turn to Him in repentance.'
    },
    {
      key: 2,
      label: '3rd Ashra · Nijat (Days 21–30)',
      tag: 'Days 21–30 · Refuge',
      arabic: 'اللَّهُمَّ أَجِرْنِي مِنَ النَّارِ',
      translit: 'Allahumma ajirni minan-naar',
      meaning: 'O Allah, save me from the Fire.'
    }
  ];

  const CHECK_FIELDS = [
    ['roza', 'Roza Kept'],
    ['fajr', 'Fajr'],
    ['dhuhr', 'Dhuhr'],
    ['asr', 'Asr'],
    ['maghrib', 'Maghrib'],
    ['isha', 'Isha'],
    ['taraweeh', 'Taraweeh'],
    ['juz', 'Quran Juz Read'],
    ['tahajjud', 'Tahajjud'],
    ['sadaqah', 'Sadaqah / Charity']
  ];

  const DAILY_DEEDS = [
    ['salawat', 'Send Salawat (10×)'],
    ['kindness', 'Speak Kindness'],
    ['quran2p', 'Read 2+ Pages'],
    ['parents', 'Call / Help Parents'],
    ['charity', 'Small Sadaqah']
  ];

  const ODD_NIGHTS = new Set([21, 23, 25, 27, 29]);

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  let tracker = loadJson(STORE_KEY, {});
  let times = loadJson(TIME_KEY, { sehri: '05:10', iftar: '18:22' });
  let deeds = loadJson(DEED_KEY, {});
  let litLanterns = loadJson(LANTERN_KEY, [true, false, true, false, true]);
  let selectedDay = 1;
  let activeAshra = 0;
  let qadrCount = Number(localStorage.getItem('zikrmateQadrCount') || 0);

  function burstStars(x, y, count = 16) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'rm-star-pop';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 34 + Math.random() * 88;
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      s.style.setProperty('--ty', `${Math.sin(angle) * dist - 20}px`);
      s.style.background = i % 3 === 0 ? '#40d5ce' : i % 2 === 0 ? '#f0cf7b' : '#fff8dc';
      document.body.append(s);
      setTimeout(() => s.remove(), 900);
    }
  }

  // Interactive Garland of 5 Fanous Lanterns
  function buildLanternGarland() {
    const wrap = $('rmGarland');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rm-g-lantern' + (litLanterns[i] ? ' is-lit' : '');
      btn.style.setProperty('--gd', `${(-i * 0.7).toFixed(1)}s`);
      btn.setAttribute('aria-label', `Tap lantern ${i + 1} to glow`);
      btn.innerHTML = `<svg viewBox="0 0 40 80" aria-hidden="true">
        <line x1="20" y1="0" x2="20" y2="20" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2" opacity=".75"/>
        <circle cx="20" cy="22" r="2.8" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <path d="M11 32 Q20 22 29 32 Z" fill="currentColor"/>
        <rect x="10" y="32" width="20" height="3" rx="1.5" fill="currentColor"/>
        <path class="g-glass" d="M12 35 L9 56 L31 56 L28 35 Z" fill="#f0cf7b" opacity=".88"/>
        <path d="M12 35 L9 56 L31 56 L28 35 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
        <ellipse class="g-flame" cx="20" cy="46" rx="4" ry="6.5" fill="#fff9dd"/>
        <rect x="8.5" y="56" width="23" height="3" rx="1.5" fill="currentColor"/>
        <path d="M12 59 L20 69 L28 59 Z" fill="currentColor"/>
      </svg>`;
      btn.onclick = () => {
        litLanterns[i] = !litLanterns[i];
        saveJson(LANTERN_KEY, litLanterns);
        btn.classList.toggle('is-lit', litLanterns[i]);
        btn.classList.remove('is-boost');
        void btn.offsetWidth;
        btn.classList.add('is-boost');
        navigator.vibrate?.(16);
        const r = btn.getBoundingClientRect();
        burstStars(r.left + r.width / 2, r.top + r.height * 0.62, litLanterns[i] ? 18 : 8);
      };
      wrap.append(btn);
    }
  }

  // Hero floating embers + gentle pointer parallax
  function initHeroAtmosphere() {
    const embers = $('rmHeroEmbers');
    if (embers) {
      embers.innerHTML = Array.from({ length: 16 }, (_, i) =>
        `<span class="rm-ember" style="--ex:${46 + (i * 3.4) % 50}%;--es:${3 + (i % 3)}px;--edur:${(5.8 + (i % 5) * 1.1).toFixed(1)}s;--edelay:${(i * 0.55).toFixed(2)}s"></span>`
      ).join('');
    }
    const hero = $('rmHeroBanner');
    if (hero && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      hero.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = hero.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * -14;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * -10;
        hero.style.setProperty('--hx', `${dx.toFixed(1)}px`);
        hero.style.setProperty('--hy', `${dy.toFixed(1)}px`);
      });
      hero.addEventListener('pointerleave', () => {
        hero.style.setProperty('--hx', '0px');
        hero.style.setProperty('--hy', '0px');
      });
    }
  }

  // Time-aware Ramzan Companion Greeting & Daily Deeds
  function updateCompanionMood() {
    const now = new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    const sehriMin = toMinutes(times.sehri);
    const iftarMin = toMinutes(times.iftar);
    let badge, headline, msg;

    if (curMin < sehriMin) {
      badge = 'Sehri Mubarak · Pre-Dawn';
      headline = 'Calm moments before Fajr.';
      msg = 'Make your intention for the fast, drink plenty of water, and pause for a quiet dua — Allah is closest in the final part of the night.';
    } else if (curMin < iftarMin - 45) {
      badge = 'Fasting · Stay Steadfast';
      headline = 'Every patient breath is rewarded.';
      msg = 'Keep your tongue moist with dhikr, read a page or two of the Qur’an, and choose gentleness in every conversation today.';
    } else if (curMin < iftarMin) {
      badge = 'Almost Iftar · Golden Hour';
      headline = 'The dua of a fasting person is answered.';
      msg = 'Prepare your dates and water, slow down for the last minutes before Maghrib, and raise your hands for yourself, family, and the Ummah.';
    } else {
      badge = 'Blessed Night · Taraweeh & Reflection';
      headline = 'May Allah accept today’s fast.';
      msg = 'Rest your heart with Isha and Taraweeh, remember the forgiveness of the Ashra, and keep the night peaceful with Qur’an and Salawat.';
    }

    if ($('rmMoodBadge')) $('rmMoodBadge').textContent = badge;
    if ($('rmMoodTitle')) $('rmMoodTitle').textContent = headline;
    if ($('rmMoodText')) $('rmMoodText').textContent = msg;
  }

  function renderDailyDeeds() {
    const wrap = $('rmDeedsRow');
    if (!wrap) return;
    wrap.innerHTML = '';
    let done = 0;
    DAILY_DEEDS.forEach(([key, lbl]) => {
      const isDone = !!deeds[key];
      if (isDone) done++;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rm-deed-chip' + (isDone ? ' done' : '');
      btn.textContent = (isDone ? '✦ ' : '+ ') + lbl;
      btn.onclick = () => {
        deeds[key] = !deeds[key];
        saveJson(DEED_KEY, deeds);
        navigator.vibrate?.(14);
        if (deeds[key]) {
          const r = btn.getBoundingClientRect();
          burstStars(r.left + r.width / 2, r.top + r.height / 2, 16);
        }
        renderDailyDeeds();
      };
      wrap.append(btn);
    });
    const pct = Math.round((done / DAILY_DEEDS.length) * 100);
    if ($('rmNoorFill')) $('rmNoorFill').style.width = `${pct}%`;
    if ($('rmNoorText')) $('rmNoorText').textContent = `${done}/${DAILY_DEEDS.length} Sunnah deeds (${pct}%)`;
  }

  // Detect current Ramadan day if inside Ramadan
  let startRamadanDate = new Date();
  if (window.ZikrHijriDate) {
    const today = new Date();
    const hNow = window.ZikrHijriDate.convert(today);
    if (hNow.month === 9) {
      selectedDay = Math.max(1, Math.min(30, hNow.day));
      activeAshra = selectedDay <= 10 ? 0 : selectedDay <= 20 ? 1 : 2;
      startRamadanDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (hNow.day - 1));
      if ($('rmStatusLine')) $('rmStatusLine').textContent = `Ramadan Mubarak · Day ${selectedDay} of ${hNow.year} AH`;
    } else {
      for (let i = 0; i <= 400; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
        const h = window.ZikrHijriDate.convert(d);
        if (h.month === 9 && h.day === 1) {
          startRamadanDate = d;
          if ($('rmStatusLine')) $('rmStatusLine').textContent = `Ramadan ${h.year} AH · Expected in ${i} day${i === 1 ? '' : 's'}`;
          break;
        }
      }
    }
  }

  function toMinutes(hhmm) {
    const [h, m] = String(hhmm || '05:10').split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return 310;
    return h * 60 + m;
  }

  function format12h(hhmm) {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${ap}`;
  }

  function updateLiveFastClock() {
    const now = new Date();
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const sehriSec = toMinutes(times.sehri) * 60;
    const iftarSec = toMinutes(times.iftar) * 60;

    let label, targetTime, diffSec;
    if (nowSec < sehriSec) {
      label = 'Sehri Ends In';
      targetTime = format12h(times.sehri);
      diffSec = sehriSec - nowSec;
    } else if (nowSec < iftarSec) {
      label = 'Time Until Iftar';
      targetTime = format12h(times.iftar);
      diffSec = iftarSec - nowSec;
    } else {
      label = 'Tomorrow’s Sehri Ends';
      targetTime = format12h(times.sehri);
      diffSec = (86400 - nowSec) + sehriSec;
    }

    const h = Math.floor(diffSec / 3600);
    const m = Math.floor((diffSec % 3600) / 60);
    const s = diffSec % 60;

    if ($('rmFastLabel')) $('rmFastLabel').textContent = label;
    if ($('rmFastTime')) $('rmFastTime').textContent = targetTime;
    if ($('rmFastCountdown')) {
      $('rmFastCountdown').textContent = `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    }
  }

  // Render the shared interactive Prayer Card inside Ramzan Hub too!
  function renderEmbeddedPrayerCard() {
    const panel = $('ramadanPrayerCard');
    if (!panel || !window.renderZikrMatePrayerCard) return;

    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('zikrmateReminderSchedule') || 'null'); } catch {}

    const t = saved?.times || {
      fajr: format12h(times.sehri),
      azanFajr: format12h(times.sehri),
      sunrise: '06:28 AM',
      dhuhr: '12:35 PM',
      asr: '04:05 PM',
      maghrib: format12h(times.iftar),
      isha: '08:00 PM'
    };

    const entries = [
      ['Fajr', t.fajr || format12h(times.sehri), t.azanFajr || ''],
      ['Sunrise', t.sunrise || '06:28 AM', ''],
      ['Dhuhr', t.dhuhr || '12:35 PM', t.azanDhuhr || ''],
      ['Asr', t.asr || '04:05 PM', t.azanAsr || ''],
      ['Maghrib', t.maghrib || format12h(times.iftar), t.azanMaghrib || ''],
      ['Isha', t.isha || '08:00 PM', t.azanIsha || '']
    ].filter(x => x[1]);

    const parseMin = val => {
      const m = String(val || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (!m) return null;
      let h = Number(m[1]);
      if (m[3]) h = (h % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
      return h * 60 + Number(m[2]);
    };

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const avail = entries.map(([name, value, azan]) => ({ name, value, azan, min: parseMin(value), progressMin: parseMin(azan || value) })).filter(x => x.min !== null);
    const next = avail.find(x => x.min > nowMin) || avail[0];
    const currentIndex = next ? avail.indexOf(next) : 0;
    const prev = avail.length > 1 ? avail[(currentIndex - 1 + avail.length) % avail.length] : null;
    const nextMin = next?.progressMin;
    const prevMin = prev?.progressMin ?? (nextMin !== undefined ? nextMin - 300 : null);
    const span = Number.isFinite(nextMin) && Number.isFinite(prevMin) ? (nextMin > prevMin ? nextMin - prevMin : nextMin + 1440 - prevMin) : 1;
    const elapsed = Number.isFinite(prevMin) ? (nowMin >= prevMin ? nowMin - prevMin : nowMin + 1440 - prevMin) : 0;
    const progress = Number.isFinite(nextMin) ? Math.max(0, Math.min(1, elapsed / Math.max(1, span))) : 0;
    const left = next ? (next.min - nowMin + 1440) % 1440 : null;
    const scenes = {
      Fajr: ['fajr', '#7c3aed', '#a78bfa', '#ddd8ff', '#070a1c', '#10133a', '#1b1754'],
      Sunrise: ['sunrise', '#ea580c', '#fb923c', '#ffd59e', '#150b05', '#422213', '#723d26'],
      Dhuhr: ['dhuhr', '#0284c7', '#38bdf8', '#fffde7', '#061322', '#133460', '#1b4783'],
      Asr: ['asr', '#0d9488', '#2dd4bf', '#ffe59e', '#091523', '#1e3f61', '#275475'],
      Maghrib: ['maghrib', '#db2777', '#f472b6', '#ffaaa6', '#100518', '#3c1352', '#64223c'],
      Isha: ['isha', '#4f46e5', '#818cf8', '#d8e2fe', '#020409', '#091122', '#0e1831']
    };
    const scene = scenes[next?.name || 'Maghrib'];
    const sceneName = scene[0];
    const prayerArabic = { Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' };
    const greeting = {
      Fajr: 'Rise before the world awakens',
      Sunrise: 'A new day begins with Allah’s grace',
      Dhuhr: 'Pause the world and remember Allah',
      Asr: 'Turn towards your Lord before sunset',
      Maghrib: 'The sky glorifies Allah at dusk',
      Isha: 'End your day in worship and gratitude'
    };
    const use24 = localStorage.getItem('zikrmate24Hour') === 'true';
    const display = val => {
      if (!val) return '—';
      const min = parseMin(val);
      if (min === null) return val;
      if (use24) return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
      const h = Math.floor(min / 60);
      return `${h % 12 || 12}:${String(min % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
    };

    const mObj = {
      id: saved?.id || 'ramadan-preview',
      name: saved?.name || 'Ramzan Prayer Companion',
      areaId: saved?.cityId || 'Preview Mode',
      cityId: saved?.stateId || 'Select masjid anytime',
      stateId: '',
      manualTimes: t
    };

    window.renderZikrMatePrayerCard(panel, {
      m: mObj,
      sceneName,
      scene,
      moon: sceneName === 'fajr' || sceneName === 'isha',
      next,
      greeting,
      prayerArabic,
      display,
      left,
      progress,
      prev,
      use24,
      path: saved?.path || '',
      entries
    });

    panel.querySelector('.change-selection')?.addEventListener('click', () => { location.href = 'masjid-timings.html'; });
    panel.querySelector('.directions-primary')?.addEventListener('click', () => { location.href = 'masjid-timings.html'; });
    panel.querySelector('.fix-timing-action')?.addEventListener('click', () => { location.href = 'masjid-timings.html?fix=selected'; });
    panel.querySelector('.clock-toggle')?.addEventListener('click', () => {
      localStorage.setItem('zikrmate24Hour', String(!use24));
      renderEmbeddedPrayerCard();
    });
  }

  function updateRings() {
    let rozaCnt = 0, juzCnt = 0, tarCnt = 0;
    for (let d = 1; d <= 30; d++) {
      const rec = tracker[d] || {};
      if (rec.roza) rozaCnt++;
      if (rec.juz) juzCnt++;
      if (rec.taraweeh) tarCnt++;
    }
    const circ = 2 * Math.PI * 36;
    const setRing = (id, numId, val) => {
      const fg = $(id), num = $(numId);
      if (fg) fg.style.strokeDashoffset = String(circ * (1 - val / 30));
      if (num) num.textContent = `${val}/30`;
    };
    setRing('ringRoza', 'numRoza', rozaCnt);
    setRing('ringJuz', 'numJuz', juzCnt);
    setRing('ringTaraweeh', 'numTaraweeh', tarCnt);
  }

  function renderDaysGrid() {
    const grid = $('rmDayGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let d = 1; d <= 30; d++) {
      const rec = tracker[d] || {};
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rm-day-btn' + (d === selectedDay ? ' active' : '') + (rec.roza ? ' done' : '') + (ODD_NIGHTS.has(d) ? ' odd-night' : '');
      const doneCount = CHECK_FIELDS.filter(([k]) => rec[k]).length;
      btn.innerHTML = `<span>${d}</span><small>${doneCount}/${CHECK_FIELDS.length}</small>`;
      btn.onclick = () => {
        selectedDay = d;
        renderDaysGrid();
        renderChecklist();
      };
      grid.append(btn);
    }
  }

  function renderChecklist() {
    const title = $('rmDayTitle');
    const wrap = $('rmCheckGrid');
    const juzLink = $('rmOpenJuz');
    if (!wrap) return;
    if (title) {
      const nightNote = ODD_NIGHTS.has(selectedDay) ? ' · ✦ Odd Night (Laylatul Qadr)' : '';
      title.textContent = `Day ${selectedDay}${nightNote}`;
    }
    if (juzLink) juzLink.href = `quran.html?surah=${Math.min(114, selectedDay)}`;
    const rec = tracker[selectedDay] || {};
    wrap.innerHTML = '';
    CHECK_FIELDS.forEach(([key, lbl]) => {
      const label = document.createElement('label');
      label.className = 'rm-check-item';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!rec[key];
      input.onchange = () => {
        tracker[selectedDay] = { ...(tracker[selectedDay] || {}), [key]: input.checked };
        saveJson(STORE_KEY, tracker);
        if (input.checked) {
          const r = label.getBoundingClientRect();
          burstStars(r.left + 20, r.top + r.height / 2, 12);
        }
        renderDaysGrid();
        updateRings();
      };
      const span = document.createElement('span');
      span.textContent = lbl;
      label.append(input, span);
      wrap.append(label);
    });
  }

  function renderAshraDua() {
    document.querySelectorAll('[data-ashra]').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.ashra) === activeAshra);
    });
    const d = ASHRA_DUAS[activeAshra] || ASHRA_DUAS[0];
    if ($('rmAshraTag')) $('rmAshraTag').textContent = d.tag;
    if ($('rmAshraAr')) $('rmAshraAr').textContent = d.arabic;
    if ($('rmAshraTr')) $('rmAshraTr').textContent = d.translit;
    if ($('rmAshraEn')) $('rmAshraEn').textContent = d.meaning;
  }

  function renderTimetable() {
    const body = $('rmTableBody');
    if (!body) return;
    body.innerHTML = '';
    const baseSehri = toMinutes(times.sehri);
    const baseIftar = toMinutes(times.iftar);
    const fmtMin = total => {
      const norm = ((total % 1440) + 1440) % 1440;
      const h = Math.floor(norm / 60), m = norm % 60;
      const ap = h >= 12 ? 'PM' : 'AM';
      return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ap}`;
    };
    for (let d = 1; d <= 30; d++) {
      const dateObj = new Date(startRamadanDate.getFullYear(), startRamadanDate.getMonth(), startRamadanDate.getDate() + (d - 1));
      const gStr = dateObj.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
      const ashra = d <= 10 ? 'Rehmat' : d <= 20 ? 'Maghfirat' : 'Nijat';
      const tr = document.createElement('tr');
      if (ODD_NIGHTS.has(d)) tr.className = 'odd-row';
      tr.innerHTML = `<td><b>${d}${ODD_NIGHTS.has(d) ? ' ✦' : ''}</b></td><td>${gStr}</td><td>${fmtMin(baseSehri)}</td><td>${fmtMin(baseIftar)}</td><td>${ashra}</td>`;
      body.append(tr);
    }
  }

  function updateFitrah() {
    const people = Math.max(1, Number($('rmPeople')?.value || 1));
    const rate = Math.max(0, Number($('rmRate')?.value || 0));
    const cur = $('rmCurrency')?.value || '₹';
    const total = people * rate;
    if ($('rmFitrahTotal')) $('rmFitrahTotal').textContent = `${cur}${total.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }

  // Pull selected masjid Fajr / Maghrib if saved
  try {
    const rem = JSON.parse(localStorage.getItem('zikrmateReminderSchedule') || 'null');
    if (rem?.times) {
      const parseTo24 = s => {
        const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
        if (!m) return '';
        let h = Number(m[1]);
        if (m[3]) h = (h % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
        return `${String(h).padStart(2, '0')}:${m[2]}`;
      };
      const f = parseTo24(rem.times.azanFajr || rem.times.fajr);
      const mg = parseTo24(rem.times.maghrib || rem.times.azanMaghrib);
      if (f && mg) {
        times = { sehri: f, iftar: mg };
        saveJson(TIME_KEY, times);
        if ($('rmMasjidNote')) $('rmMasjidNote').textContent = `Synced from ${rem.name || 'your selected masjid'}`;
      }
    }
  } catch {}

  if ($('rmSehriInput')) {
    $('rmSehriInput').value = times.sehri;
    $('rmSehriInput').onchange = e => { times.sehri = e.target.value; saveJson(TIME_KEY, times); updateLiveFastClock(); updateCompanionMood(); renderTimetable(); renderEmbeddedPrayerCard(); };
  }
  if ($('rmIftarInput')) {
    $('rmIftarInput').value = times.iftar;
    $('rmIftarInput').onchange = e => { times.iftar = e.target.value; saveJson(TIME_KEY, times); updateLiveFastClock(); updateCompanionMood(); renderTimetable(); renderEmbeddedPrayerCard(); };
  }

  document.querySelectorAll('[data-ashra]').forEach(btn => {
    btn.onclick = () => { activeAshra = Number(btn.dataset.ashra); renderAshraDua(); };
  });

  document.querySelectorAll('[data-copy-dua]').forEach(btn => {
    btn.onclick = async () => {
      const target = $(btn.dataset.copyDua);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        const old = btn.textContent;
        btn.textContent = '✓ Copied';
        setTimeout(() => { btn.textContent = old; }, 1600);
      } catch {}
    };
  });

  if ($('rmQadrTap')) {
    const paint = () => { $('rmQadrCount').textContent = String(qadrCount); };
    paint();
    $('rmQadrTap').onclick = () => {
      qadrCount++;
      localStorage.setItem('zikrmateQadrCount', String(qadrCount));
      navigator.vibrate?.(18);
      paint();
      if (qadrCount % 10 === 0) {
        const r = $('rmQadrTap').getBoundingClientRect();
        burstStars(r.left + r.width / 2, r.top, 20);
      }
    };
    $('rmQadrReset').onclick = () => {
      qadrCount = 0;
      localStorage.setItem('zikrmateQadrCount', '0');
      paint();
    };
  }

  ['rmPeople', 'rmRate', 'rmCurrency'].forEach(id => $(id)?.addEventListener('input', updateFitrah));
  $('rmPreset')?.addEventListener('change', e => {
    if ($('rmRate')) { $('rmRate').value = e.target.value; updateFitrah(); }
  });

  $('rmShareBtn')?.addEventListener('click', async () => {
    const url = 'https://zikrmate.com/ramadan.html';
    if (navigator.share) {
      try { await navigator.share({ title: 'ZikrMate Ramzan Hub', text: 'Track Rozas, Sehri/Iftar, Ashra Duas, Quran Juz & Fitrah on ZikrMate.', url }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      $('rmShareBtn').textContent = '✓ Link Copied';
      setTimeout(() => { $('rmShareBtn').textContent = '↗ Share Hub'; }, 1800);
    } catch {}
  });

  $('rmPrintBtn')?.addEventListener('click', () => window.print());

  buildLanternGarland();
  initHeroAtmosphere();
  updateCompanionMood();
  renderDailyDeeds();
  renderEmbeddedPrayerCard();
  renderAshraDua();
  renderDaysGrid();
  renderChecklist();
  updateRings();
  renderTimetable();
  updateFitrah();
  updateLiveFastClock();
  setInterval(updateLiveFastClock, 1000);
  setInterval(updateCompanionMood, 60000);
})();
