(() => {
  'use strict';
  const header = document.querySelector('.sn-header');
  if (header) {
    // Ensure Ramzan Hub is linked across every page cleanly
    const navLinks = header.querySelector('.sn-links');
    if (navLinks && !navLinks.querySelector('a[href$="ramadan.html"]')) {
      const a = document.createElement('a');
      a.href = 'ramadan.html';
      a.textContent = 'Ramzan';
      const dropdown = navLinks.querySelector('.sn-dropdown');
      if (dropdown) navLinks.insertBefore(a, dropdown);
      else navLinks.append(a);
    }
    const mobileMenu = header.querySelector('.sn-mobile-menu');
    if (mobileMenu && !mobileMenu.querySelector('a[href$="ramadan.html"]')) {
      const ma = document.createElement('a');
      ma.href = 'ramadan.html';
      ma.textContent = 'Ramzan Hub';
      const tasbih = mobileMenu.querySelector('a[href$="tasbih.html"]');
      if (tasbih && tasbih.nextSibling) mobileMenu.insertBefore(ma, tasbih.nextSibling);
      else mobileMenu.append(ma);
    }

    const links = header.querySelectorAll('a[href]');
    const current = new URL(location.href);
    links.forEach(a => {
      const u = new URL(a.href);
      if (u.pathname === current.pathname && (!u.search || u.search === current.search)) {
        a.setAttribute('aria-current', 'page');
      }
    });

    const toggles = [...header.querySelectorAll('[aria-controls]')];
    function setOpen(b, open) {
      b.setAttribute('aria-expanded', String(open));
      const target = document.getElementById(b.getAttribute('aria-controls'));
      if (target) target.hidden = !open;
      if (b.classList.contains('sn-mobile')) {
        b.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        b.querySelector('path')?.setAttribute('d', open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16');
      }
    }
    function close(except) {
      for (const b of toggles) { if (b !== except) setOpen(b, false); }
    }
    toggles.forEach(b => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      close(b);
      setOpen(b, open);
    }));
    document.addEventListener('click', e => {
      if (!header.contains(e.target) || e.target.closest('a')) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        const active = toggles.find(b => b.getAttribute('aria-expanded') === 'true');
        close();
        active?.focus();
      }
    });
    window.matchMedia('(min-width:761px)').addEventListener('change', () => close());

    const tools = document.querySelector('.legacy-site-nav .header-tools');
    if (tools) {
      const bar = document.createElement('div');
      bar.className = 'sn-page-tools';
      bar.setAttribute('aria-label', 'Tasbih tools');
      bar.append(tools);
      header.after(bar);
    }

    // PWA Install Prompt button
    let deferredPrompt = null;
    const inner = header.querySelector('.sn-inner');
    if (inner && !window.matchMedia('(display-mode: standalone)').matches) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sn-install';
      btn.hidden = true;
      btn.textContent = 'Install App';
      const settingsBtn = inner.querySelector('.sn-settings');
      if (settingsBtn) inner.insertBefore(btn, settingsBtn);
      else inner.append(btn);
      window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        deferredPrompt = e;
        btn.hidden = false;
      });
      btn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice.catch(() => {});
        deferredPrompt = null;
        btn.hidden = true;
      });
      window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        btn.hidden = true;
      });
    }
  }

  // Global toast helper with animated checkmark
  let toastEl = null, toastTimer = 0;
  window.zmToast = msg => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'zm-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.append(toastEl);
    }
    toastEl.innerHTML = `<i>✓</i><span></span>`;
    toastEl.querySelector('span').textContent = String(msg || 'Done');
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2200);
  };

  // Site-wide interactive polish: top scroll beam, subtle rotating 8-pt geometric watermark,
  // magnetic primary buttons, pointer spotlight glow, and smooth scroll-in
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    // 1. Scroll progress beam + subtle rotating Islamic geometry watermark
    const bar = document.createElement('div');
    bar.className = 'zm-scroll-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.prepend(bar);

    const geo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    geo.setAttribute('viewBox', '0 0 200 200');
    geo.setAttribute('class', 'zm-geo-bg');
    geo.setAttribute('aria-hidden', 'true');
    geo.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="1.2">
      <rect x="40" y="40" width="120" height="120"/><rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)"/>
      <circle cx="100" cy="100" r="82"/><circle cx="100" cy="100" r="46"/>
      <rect x="68" y="68" width="64" height="64"/><rect x="68" y="68" width="64" height="64" transform="rotate(45 100 100)"/>
    </g>`;
    document.body.append(geo);

    let ticking = false;
    const updateScrollBar = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const pct = Math.max(0, Math.min(1, doc.scrollTop / max));
      bar.style.transform = `scaleX(${pct.toFixed(4)})`;
      geo.style.setProperty('--geo-rot', `${(pct * 90).toFixed(1)}deg`);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollBar);
      }
    }, { passive: true });
    updateScrollBar();

    // 2. Pointer glow across interactive cards + gentle magnetic pull on primary CTAs
    const CARD_SEL = '.feature-card,.home-tile,.home-stat,.resource-card,.team-card,.chart-row,.rm-card,.rm-dua-card,.card,.nearby-card,.surah-row,.juz-row';
    const MAG_SEL = '.rm-btn.primary,.button-primary,.directions-primary';
    let lastMag = null;
    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const card = e.target.closest?.(CARD_SEL);
      if (card) {
        const rect = card.getBoundingClientRect();
        if (rect.width && rect.height) {
          card.style.setProperty('--gx', `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
          card.style.setProperty('--gy', `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
        }
      }
      const mag = e.target.closest?.(MAG_SEL);
      if (lastMag && lastMag !== mag) { lastMag.style.transform = ''; lastMag = null; }
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = Math.max(-5, Math.min(5, (e.clientX - (r.left + r.width / 2)) * 0.14));
        const dy = Math.max(-4, Math.min(4, (e.clientY - (r.top + r.height / 2)) * 0.14));
        mag.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;
        lastMag = mag;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      if (lastMag) { lastMag.style.transform = ''; lastMag = null; }
    });

    // 3. Staggered entrance reveal for cards on pages with IntersectionObserver
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.classList.add('zm-revealed');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.01, rootMargin: '0px 0px -10px 0px' });

      requestAnimationFrame(() => {
        document.querySelectorAll('.feature-card,.resource-card,.team-card,.chart-row,.rm-card,.rm-dua-card,.home-block').forEach((el, i) => {
          if (!el.classList.contains('zm-revealed')) {
            el.style.setProperty('--zm-delay', `${Math.min(i % 6, 5) * 45}ms`);
            el.classList.add('zm-reveal-target');
            io.observe(el);
          }
        });
      });
    }
  }
})();
