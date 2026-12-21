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

  // Site-wide interactive polish: top scroll beam, pointer spotlight glow, and smooth scroll-in
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    // 1. Scroll progress beam
    const bar = document.createElement('div');
    bar.className = 'zm-scroll-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.prepend(bar);
    let ticking = false;
    const updateScrollBar = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const pct = Math.max(0, Math.min(1, doc.scrollTop / max));
      bar.style.transform = `scaleX(${pct.toFixed(4)})`;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollBar);
      }
    }, { passive: true });
    updateScrollBar();

    // 2. Pointer glow across interactive cards on every page
    const CARD_SEL = '.feature-card,.home-tile,.home-stat,.resource-card,.team-card,.chart-row,.rm-card,.rm-dua-card,.card,.nearby-card,.surah-row,.juz-row';
    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const card = e.target.closest?.(CARD_SEL);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--gx', `${x.toFixed(1)}%`);
      card.style.setProperty('--gy', `${y.toFixed(1)}%`);
    }, { passive: true });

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
