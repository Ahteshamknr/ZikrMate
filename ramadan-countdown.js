(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const banner = document.querySelector('.event-banner');
  if (!banner || !window.ZikrHijriDate) return;

  // Make the entire banner link gracefully to the Ramzan Hub
  if (!banner.dataset.rmLinked) {
    banner.dataset.rmLinked = '1';
    const note = banner.querySelector('.event-note');
    if (note && !banner.querySelector('.event-banner-cta')) {
      const link = document.createElement('a');
      link.href = 'ramadan.html';
      link.className = 'event-banner-cta';
      link.textContent = 'Open Ramzan Hub →';
      note.after(link);
    }
    banner.addEventListener('click', e => {
      if (!e.target.closest('a,button')) location.href = 'ramadan.html';
    });
  }

  let target = null;
  let dayKey = '';
  let inRamadan = false;

  function findTarget(now) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    dayKey = today.toDateString();
    const hNow = ZikrHijriDate.convert(today);
    if (hNow.month === 9) {
      inRamadan = true;
      const ashra = hNow.day <= 10 ? '1st Ashra · Rehmat' : hNow.day <= 20 ? '2nd Ashra · Maghfirat' : '3rd Ashra · Nijat';
      $('eventTitle').textContent = `Ramadan Mubarak · Day ${hNow.day} (${ashra})`;
      banner.setAttribute('aria-label', `Ramadan Day ${hNow.day}`);
      // Count down to Eid al-Fitr (approx 30 days)
      target = new Date(today.getFullYear(), today.getMonth(), today.getDate() + Math.max(1, 30 - hNow.day + 1));
      return;
    }
    inRamadan = false;
    for (let i = 0; i <= 400; i++) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const h = ZikrHijriDate.convert(date);
      if (h.month === 9 && h.day === 1) {
        target = date;
        $('eventTitle').textContent = `Ramadan ${h.year} AH · expected`;
        banner.setAttribute('aria-label', `Estimated countdown to Ramadan ${h.year}`);
        return;
      }
    }
  }

  function update() {
    const now = new Date();
    if (dayKey !== new Date(now.getFullYear(), now.getMonth(), now.getDate()).toDateString()) findTarget(now);
    if (!target) return;
    const ms = Math.max(0, target - now);
    const values = [
      Math.floor(ms / 86400000),
      Math.floor((ms % 86400000) / 3600000),
      Math.floor((ms % 3600000) / 60000),
      Math.floor((ms % 60000) / 1000)
    ];
    ['cdDays', 'cdHours', 'cdMins', 'cdSecs'].forEach((id, i) => {
      const el = $(id);
      if (!el) return;
      const value = String(values[i]).padStart(2, '0');
      if (el.textContent !== value) el.textContent = value;
    });
  }

  let timer;
  function resume() {
    clearInterval(timer);
    if (!document.hidden) {
      update();
      timer = setInterval(update, 1000);
    }
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  resume();
})();
