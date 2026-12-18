import {
  createIcons, Activity, ArrowRight, BrainCircuit, Building2, Calendar, CheckCircle2,
  ClipboardCheck, Code2, Compass, Cpu, ExternalLink, Globe, GraduationCap, HeartPulse,
  Info, Landmark, Laptop2, Leaf, Lightbulb, Mail, MapPin, Menu, MessageSquareCode,
  Network, Phone, Plus, Presentation, Puzzle, Radio, Share2, ShieldAlert, ShieldCheck,
  Terminal, Trophy, Users, Wrench
} from 'lucide';
import { EVENT } from './event-config.js';

const ICONS = {
  Activity, ArrowRight, BrainCircuit, Building2, Calendar, CheckCircle2,
  ClipboardCheck, Code2, Compass, Cpu, ExternalLink, Globe, GraduationCap, HeartPulse,
  Info, Landmark, Laptop2, Leaf, Lightbulb, Mail, MapPin, Menu, MessageSquareCode,
  Network, Phone, Plus, Presentation, Puzzle, Radio, Share2, ShieldAlert, ShieldCheck,
  Terminal, Trophy, Users, Wrench
};

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Initialize Lucide Icons
  function initIcons() {
    createIcons({ icons: ICONS });
  }

  // 1. Sticky Navbar & Active Link Highlight
  function initNav() {
    const navbar = document.getElementById('navbar');
    const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
    if (!navbar || !navLinks.length) return;
    const navIds = new Set(navLinks.map(a => (a.getAttribute('href') || '').slice(1)));
    const sections = Array.from(document.querySelectorAll('section[id]'));
    let offsets = [];

    function measureSections() {
      offsets = sections.map(sec => ({ id: sec.id, top: sec.offsetTop }));
    }

    const root = document.documentElement;
    let navScrolled = null;
    function syncNavHeight() {
      root.style.setProperty('--nav-height', `${navbar.getBoundingClientRect().height}px`);
    }

    function updateNav() {
      const scrolled = window.scrollY > 30;
      if (scrolled !== navScrolled) {
        navScrolled = scrolled;
        navbar.classList.toggle('scrolled', scrolled);
        syncNavHeight();
      }
      const scrollPos = window.scrollY + 120;
      let currentId = 'home';
      for (const { id, top } of offsets) {
        if (top <= scrollPos) currentId = id;
      }
      let navId = null;
      for (const { id, top } of offsets) {
        if (top > scrollPos) break;
        if (navIds.has(id)) navId = id;
      }
      navLinks.forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === '#' + (navId || currentId));
      });
      const cta = document.querySelector('.nav-cta');
      if (cta) cta.classList.toggle('active', currentId === 'register');
    }

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        updateNav();
        ticking = false;
      });
    }
    syncNavHeight();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { measureSections(); updateNav(); syncNavHeight(); });
    window.addEventListener('load', () => { measureSections(); updateNav(); syncNavHeight(); });
    navbar.addEventListener('transitionend', syncNavHeight);
    measureSections();
    updateNav();

    // Mobile Menu Toggle
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    if (!hamburger || !mobileMenu) return;

    function openMenu() {
      mobileMenu.removeAttribute('inert');
      mobileMenu.classList.add('open');
      hamburger.setAttribute('aria-expanded', 'true');
    }

    function closeMenu({ restoreFocus = true } = {}) {
      if (!mobileMenu.classList.contains('open')) return;
      mobileMenu.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('inert', '');
      if (restoreFocus) hamburger.focus();
    }

    hamburger.addEventListener('click', () => {
      if (mobileMenu.classList.contains('open')) closeMenu();
      else openMenu();
    });
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => closeMenu({ restoreFocus: false }));
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu();
    });
    document.addEventListener('click', event => {
      if (!mobileMenu.classList.contains('open')) return;
      if (mobileMenu.contains(event.target) || hamburger.contains(event.target)) return;
      closeMenu({ restoreFocus: false });
    });
  }

  // 2. Live Countdown to 19 February 2027, 09:00 AM IST
  function initCountdown() {
    const EVENT_START = new Date(EVENT.start).getTime();
    const EVENT_END = new Date(EVENT.end).getTime();
    const cdDays = document.getElementById('cdDays');
    const cdHours = document.getElementById('cdHours');
    const cdMins = document.getElementById('cdMins');
    const cdSecs = document.getElementById('cdSecs');
    const cdStatus = document.getElementById('cdStatus');
    const cdGrid = document.getElementById('cdGrid');
    if (!cdDays || !cdHours || !cdMins || !cdSecs || !cdStatus || !cdGrid) return;

    let intervalId = null;
    let finished = false;

    function updateCountdown() {
      const now = Date.now();
      if (now >= EVENT_END) {
        finished = true;
        stopTicking();
        cdStatus.textContent = 'EVENT CONCLUDED';
        cdGrid.innerHTML = '';
        const msg = document.createElement('div');
        msg.className = 'cd-concluded';
        msg.textContent = 'Hackathon concluded. Thanks to everyone who joined.';
        cdGrid.appendChild(msg);
        return;
      }
      if (now >= EVENT_START) {
        cdDays.textContent = '00';
        cdHours.textContent = '00';
        cdMins.textContent = '00';
        cdSecs.textContent = '00';
        cdStatus.textContent = 'HACKATHON IN PROGRESS';
        return;
      }
      const diff = EVENT_START - now;
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff / 3600000) % 24);
      const m = Math.floor((diff / 60000) % 60);
      const s = Math.floor((diff / 1000) % 60);
      cdDays.textContent = String(d).padStart(2, '0');
      cdHours.textContent = String(h).padStart(2, '0');
      cdMins.textContent = String(m).padStart(2, '0');
      cdSecs.textContent = String(s).padStart(2, '0');
    }

    function startTicking() {
      if (finished || intervalId !== null) return;
      updateCountdown();
      if (finished) return;
      intervalId = window.setInterval(updateCountdown, 1000);
    }

    function stopTicking() {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopTicking();
      else startTicking();
    });

    startTicking();
  }

  // 3. Scroll Reveal & Animated Counters
  function initReveal() {
    const revealEls = document.querySelectorAll('.reveal');
    const counterEls = document.querySelectorAll('[data-count]');
    if (!revealEls.length && !counterEls.length) return;

    if (prefersReducedMotion) {
      revealEls.forEach(el => el.classList.add('visible'));
      counterEls.forEach(el => {
        const target = Number(el.dataset.count);
        el.textContent = el.dataset.currency ? '₹' + target.toLocaleString('en-IN') : target;
      });
      return;
    }

    // Elements already on screen at first paint appear instantly (no fade
    // transition under a first-run audit or slow device).
    const pendingReveal = [];
    revealEls.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        el.classList.add('reveal--instant', 'visible');
      } else {
        pendingReveal.push(el);
      }
    });

    try {
      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      pendingReveal.forEach(el => revealObserver.observe(el));

      const counterObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.dataset.count);
          const isCurrency = el.dataset.currency === 'true';
          const duration = 1200;
          const start = performance.now();

          function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const val = Math.floor(eased * target);
            el.textContent = isCurrency ? '₹' + val.toLocaleString('en-IN') : val;
            if (progress < 1) requestAnimationFrame(step);
            else el.textContent = isCurrency ? '₹' + target.toLocaleString('en-IN') : target;
          }
          requestAnimationFrame(step);
          obs.unobserve(el);
        });
      }, { threshold: 0.35 });
      counterEls.forEach(el => counterObserver.observe(el));
    } catch {
      revealEls.forEach(el => el.classList.add('visible'));
    }

    // Failsafe: never leave content hidden if the observers fail silently
    setTimeout(() => {
      document.querySelectorAll('.reveal:not(.visible)').forEach(el => el.classList.add('visible'));
    }, 3000);
  }

  // 4. FAQ Accordion
  function initFaq() {
    const faqButtons = document.querySelectorAll('.faq-btn');
    if (!faqButtons.length) return;
    faqButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.parentElement;
        const isOpen = item.classList.contains('open');

        document.querySelectorAll('.faq-item.open').forEach(openItem => {
          openItem.classList.remove('open');
          openItem.querySelector('.faq-btn').setAttribute('aria-expanded', 'false');
        });

        if (!isOpen) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  // 7. Subtle Geometric Hero Canvas
  function initCanvas() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, dpr = 1;
    let rafId = null;
    let running = false;
    let heroVisible = true;
    let nodes = [];

    function clampNodes() {
      if (!w || !h) return;
      for (const n of nodes) {
        if (n.x < 0) { n.x = 0; if (n.vx < 0) n.vx *= -1; }
        else if (n.x > w) { n.x = w; if (n.vx > 0) n.vx *= -1; }
        if (n.y < 0) { n.y = 0; if (n.vy < 0) n.vy *= -1; }
        else if (n.y > h) { n.y = h; if (n.vy > 0) n.vy *= -1; }
      }
    }

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.offsetWidth;
      h = canvas.offsetHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      clampNodes();
    }
    window.addEventListener('resize', () => {
      resizeCanvas();
      if (prefersReducedMotion) drawHeroBg();
    });
    resizeCanvas();

    nodes = Array.from({ length: 28 }, () => ({
      x: Math.random() * (w || 1200),
      y: Math.random() * (h || 800),
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 1
    }));
    clampNodes();

    function drawHeroBg() {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(250, 248, 245, 0.05)';
      ctx.lineWidth = 1;
      const step = 64;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReducedMotion) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 107, 44, 0.6)' : 'rgba(250, 248, 245, 0.28)';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(m.x - n.x, m.y - n.y);
          if (dist < 140) {
            ctx.strokeStyle = `rgba(255, 107, 44, ${0.12 * (1 - dist / 140)})`;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
          }
        }
      }
    }

    function frame() {
      drawHeroBg();
      rafId = running ? window.requestAnimationFrame(frame) : null;
    }

    function start() {
      if (prefersReducedMotion || running) return;
      if (!heroVisible || document.hidden) return;
      running = true;
      rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    if (prefersReducedMotion) {
      drawHeroBg();
      return;
    }

    const heroSection = canvas.parentElement;
    if (heroSection && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        heroVisible = entries.some((entry) => entry.isIntersecting);
        if (heroVisible) start(); else stop();
      }).observe(heroSection);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else start();
    });

    start();
  }

  function formatEventDate(iso) {
    const date = iso.length <= 10 ? new Date(`${iso}T12:00:00+05:30`) : new Date(iso);
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata'
    }).format(date);
  }

  // 7. Event dates, registration links and structured data
  function initDates() {
    const dates = {
      round1: formatEventDate(EVENT.round1),
      round2: formatEventDate(EVENT.round2),
      rounds: EVENT.rounds,
      start: new Intl.DateTimeFormat('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata'
      }).format(new Date(EVENT.start)) + ' IST'
    };
    document.querySelectorAll('[data-event-date]').forEach(el => {
      const key = el.getAttribute('data-event-date');
      const text = dates[key];
      if (!text) return;
      const suffix = el.getAttribute('data-event-suffix') || '';
      el.textContent = `${text}${suffix}`;
    });

    if (EVENT.registerUrl) {
      document.querySelectorAll('a[data-register]').forEach(link => {
        link.setAttribute('href', EVENT.registerUrl);
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener');
      });
    } else {
      document.querySelectorAll('a[data-register], #regPortalBox').forEach(el => el.remove());
    }

    const emailRow = document.getElementById('contactEmailRow');
    const emailLink = document.getElementById('contactEmailLink');
    if (EVENT.email && emailRow && emailLink) {
      emailLink.setAttribute('href', `mailto:${EVENT.email}`);
      emailLink.textContent = EVENT.email;
      emailRow.hidden = false;
    } else if (emailRow) {
      emailRow.remove();
    }

    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema) {
      try {
        const data = JSON.parse(schema.textContent);
        data.startDate = EVENT.start.replace(/:00(\+05:30)$/, '$1');
        data.endDate = EVENT.end.replace(/:00(\+05:30)$/, '$1');
        schema.textContent = JSON.stringify(data);
      } catch {
        // Leave the static JSON-LD untouched when it cannot be parsed.
      }
    }
  }

  // 8. Contact form validation (progressive enhancement over the markup form)
  function initForms() {
    const contactForm = document.getElementById('contactForm');
    const contactFeedback = document.getElementById('contactFeedback');
    if (!contactForm || !contactFeedback) return;

    const fields = {
      name: document.getElementById('cName'),
      email: document.getElementById('cEmail'),
      subject: document.getElementById('cSubject'),
      message: document.getElementById('cMessage'),
      honeypot: document.getElementById('cWebsite')
    };

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (fields.honeypot && fields.honeypot.value.trim() !== '') {
        contactFeedback.className = 'form-feedback show info';
        contactFeedback.textContent = 'This form is not connected to a mail service yet, so nothing was sent.';
        return;
      }

      const name = fields.name.value.trim();
      const email = fields.email.value.trim();
      const subject = fields.subject.value.trim();
      const message = fields.message.value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

      const invalid = {
        name: !name,
        email: !emailOk,
        subject: !subject,
        message: !message
      };
      let hasError = false;
      for (const key of ['name', 'email', 'subject', 'message']) {
        const field = fields[key];
        if (invalid[key]) {
          hasError = true;
          field.setAttribute('aria-invalid', 'true');
          field.setAttribute('aria-describedby', 'contactFeedback');
        } else {
          field.removeAttribute('aria-invalid');
          field.removeAttribute('aria-describedby');
        }
      }

      contactFeedback.className = 'form-feedback show';
      if (hasError) {
        contactFeedback.classList.add('error');
        contactFeedback.textContent = 'Please complete all fields with a valid email address.';
        return;
      }
      contactFeedback.classList.add('info');
      contactFeedback.textContent = 'This form is not connected to a mail service yet, so nothing was sent. Please reach the coordinators listed on this page.';
    });
  }

  function boot() {
    initIcons();
    initNav();
    initCountdown();
    initReveal();
    initFaq();
    initCanvas();
    initDates();
    initForms();
  }

  boot();
})();
