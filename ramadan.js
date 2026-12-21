(() => {
  'use strict';

  const STORE_KEY = 'zikrmateRamadanTracker_v1';
  const TIME_KEY = 'zikrmateRamadanTimes_v1';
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

  const ODD_NIGHTS = new Set([21, 23, 25, 27, 29]);

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  let tracker = loadJson(STORE_KEY, {});
  let times = loadJson(TIME_KEY, { sehri: '05:10', iftar: '18:22' });
  let selectedDay = 1;
  let activeAshra = 0;
  let qadrCount = Number(localStorage.getItem('zikrmateQadrCount') || 0);

  // Detect current Ramadan day if we are inside Ramadan
  let startRamadanDate = new Date();
  if (window.ZikrHijriDate) {
    const today = new Date();
    const hNow = window.ZikrHijriDate.convert(today);
    if (hNow.month === 9) {
      selectedDay = Math.max(1, Math.min(30, hNow.day));
      activeAshra = selectedDay <= 10 ? 0 : selectedDay <= 20 ? 1 : 2;
      startRamadanDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (hNow.day - 1));
      const heroTitle = $('rmStatusLine');
      if (heroTitle) heroTitle.textContent = `Ramadan Mubarak · Day ${selectedDay} of ${hNow.year} AH`;
    } else {
      for (let i = 0; i <= 400; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
        const h = window.ZikrHijriDate.convert(d);
        if (h.month === 9 && h.day === 1) {
          startRamadanDate = d;
          const heroTitle = $('rmStatusLine');
          if (heroTitle) heroTitle.textContent = `Ramadan ${h.year} AH · Expected in ${i} day${i === 1 ? '' : 's'}`;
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
    $('rmSehriInput').onchange = e => { times.sehri = e.target.value; saveJson(TIME_KEY, times); updateLiveFastClock(); renderTimetable(); };
  }
  if ($('rmIftarInput')) {
    $('rmIftarInput').value = times.iftar;
    $('rmIftarInput').onchange = e => { times.iftar = e.target.value; saveJson(TIME_KEY, times); updateLiveFastClock(); renderTimetable(); };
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

  renderAshraDua();
  renderDaysGrid();
  renderChecklist();
  updateRings();
  renderTimetable();
  updateFitrah();
  updateLiveFastClock();
  setInterval(updateLiveFastClock, 1000);
})();
