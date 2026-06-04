/* ═══════════════════════════════════════════════════
   AQUA SALÓN — Main JavaScript
   Animations, interactions, forms
═══════════════════════════════════════════════════ */

'use strict';

// ─── NAVBAR ──────────────────────────────────────────────────────
const navbar = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar?.classList.add('scrolled');
  } else {
    navbar?.classList.remove('scrolled');
  }
}, { passive: true });

hamburger?.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  mobileMenu?.classList.toggle('open');
  document.body.style.overflow = mobileMenu?.classList.contains('open') ? 'hidden' : '';
});

// Close mobile menu on link click
mobileMenu?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    hamburger?.classList.remove('open');
    mobileMenu?.classList.remove('open');
    document.body.style.overflow = '';
  });
});

// Close mobile menu clicking outside
document.addEventListener('click', (e) => {
  if (mobileMenu?.classList.contains('open') &&
      !mobileMenu.contains(e.target) &&
      !hamburger?.contains(e.target)) {
    hamburger?.classList.remove('open');
    mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  }
});

// Active nav link
const currentPath = window.location.pathname;
document.querySelectorAll('.navbar-links a, .mobile-menu a').forEach(link => {
  const href = link.getAttribute('href');
  if (href === currentPath || (href !== '/' && currentPath.startsWith(href))) {
    link.classList.add('active');
  }
});

// ─── SCROLL REVEAL ───────────────────────────────────────────────
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

function initReveal() {
  document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale').forEach((el, i) => {
    if (!el.style.transitionDelay) {
      const siblings = Array.from(el.parentElement?.children || []).filter(c =>
        c.classList.contains('reveal') || c.classList.contains('reveal-left') ||
        c.classList.contains('reveal-right') || c.classList.contains('reveal-scale')
      );
      const idx = siblings.indexOf(el);
      if (idx > 0) el.style.transitionDelay = `${idx * 0.1}s`;
    }
    revealObserver.observe(el);
  });
}
document.addEventListener('DOMContentLoaded', initReveal);

// ─── COUNTERS ────────────────────────────────────────────────────
function animateCounter(el, target, duration = 2000) {
  const start = performance.now();
  const startVal = 0;
  const suffix = el.dataset.suffix || '';

  function update(timestamp) {
    const elapsed = timestamp - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(startVal + (target - startVal) * eased);
    el.textContent = current.toLocaleString('es-ES') + suffix;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      if (!isNaN(target)) animateCounter(el, target);
      counterObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));
});

// ─── HERO PARALLAX + FADE ON SCROLL ─────────────────────────────
(function () {
  const heroEl      = document.querySelector('.hero');
  const heroBg      = document.querySelector('.hero-bg');
  const heroContent = document.querySelector('.hero-content');
  const heroScrollI = document.querySelector('.hero-scroll');
  if (!heroEl || !heroBg) return;

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const heroH   = heroEl.offsetHeight;
    if (scrollY > heroH) return;

    // background moves at 35% of scroll speed (parallax)
    heroBg.style.transform = `translateY(${scrollY * 0.35}px)`;

    // content fades out and drifts upward
    const progress = scrollY / (heroH * 0.65);
    if (heroContent) {
      heroContent.style.opacity   = Math.max(0, 1 - progress * 1.4).toFixed(3);
      heroContent.style.transform = `translateY(${scrollY * 0.12}px)`;
    }
    if (heroScrollI) {
      heroScrollI.style.opacity = Math.max(0, 1 - progress * 5).toFixed(3);
    }
  }, { passive: true });
})();

// ─── PARALLAX ────────────────────────────────────────────────────
const parallaxEls = document.querySelectorAll('[data-parallax]');
if (parallaxEls.length) {
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    parallaxEls.forEach(el => {
      const speed = parseFloat(el.dataset.parallax) || 0.3;
      el.style.transform = `translateY(${scrollY * speed}px)`;
    });
  }, { passive: true });
}

// ─── BACK TO TOP ─────────────────────────────────────────────────
const backToTop = document.getElementById('backToTop');
if (backToTop) {
  window.addEventListener('scroll', () => {
    backToTop.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ─── CONTACT FORM ────────────────────────────────────────────────
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('[type="submit"]');
    const msg = document.getElementById('contactMessage');
    const originalText = btn.innerHTML;

    btn.innerHTML = '<span class="spinner"></span> Enviando...';
    btn.disabled = true;

    try {
      const formData = new FormData(contactForm);
      const data = Object.fromEntries(formData.entries());
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await res.json();

      if (result.success) {
        showMessage(msg, result.message, 'success');
        contactForm.reset();
      } else {
        showMessage(msg, result.error || 'Error al enviar el mensaje.', 'error');
      }
    } catch {
      showMessage(msg, 'Error de conexión. Por favor, inténtalo de nuevo.', 'error');
    } finally {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  });
}

// ─── APPOINTMENT FORM ─────────────────────────────────────────────
const appointmentForm = document.getElementById('appointmentForm');
if (appointmentForm) {
  appointmentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = appointmentForm.querySelector('[type="submit"]');
    const msg = document.getElementById('appointmentMessage');
    const originalText = btn.innerHTML;

    btn.innerHTML = '<span class="spinner"></span> Enviando...';
    btn.disabled = true;

    try {
      const formData = new FormData(appointmentForm);
      const data = Object.fromEntries(formData.entries());
      const res = await fetch('/api/appointment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await res.json();

      if (result.success) {
        showMessage(msg, result.message, 'success');
        appointmentForm.reset();
        appointmentForm.closest('.form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        showMessage(msg, result.error || 'Error al enviar la solicitud.', 'error');
      }
    } catch {
      showMessage(msg, 'Error de conexión. Por favor, inténtalo de nuevo.', 'error');
    } finally {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  });
}

function showMessage(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = `form-message ${type}`;
  el.style.display = 'block';
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (type === 'success') setTimeout(() => { el.style.display = 'none'; }, 8000);
}

// ─── TESTIMONIAL SLIDER ───────────────────────────────────────────
(function () {
  const slider = document.getElementById('testimonialSlider');
  const dotsEl = document.getElementById('sliderDots');
  if (!slider) return;

  const cards = Array.from(slider.querySelectorAll('.testimonial-card'));
  if (cards.length <= 3) return;

  let current = 0;
  const perPage = window.innerWidth < 768 ? 1 : window.innerWidth < 1024 ? 2 : 3;

  function goTo(idx) {
    current = (idx + cards.length) % cards.length;
    cards.forEach((c, i) => {
      c.style.display = (i >= current && i < current + perPage) ? 'block' : 'none';
    });
    dotsEl?.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
    });
  }

  document.getElementById('sliderPrev')?.addEventListener('click', () => goTo(current - 1));
  document.getElementById('sliderNext')?.addEventListener('click', () => goTo(current + 1));
  goTo(0);

  let autoplay = setInterval(() => goTo(current + perPage), 5000);
  slider.addEventListener('mouseenter', () => clearInterval(autoplay));
  slider.addEventListener('mouseleave', () => { autoplay = setInterval(() => goTo(current + perPage), 5000); });
})();

// ─── FILTER TABS ──────────────────────────────────────────────────
document.querySelectorAll('.filter-tab[data-filter]').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const filter = tab.dataset.filter;
    document.querySelectorAll('[data-category]').forEach(item => {
      const show = filter === 'all' || item.dataset.category === filter;
      item.style.display = show ? '' : 'none';
      if (show) {
        item.style.animation = 'fadeUp 0.4s ease both';
        setTimeout(() => { item.style.animation = ''; }, 400);
      }
    });
  });
});

// ─── IMAGE LIGHTBOX ───────────────────────────────────────────────
function createLightbox() {
  const lb = document.createElement('div');
  lb.id = 'lightbox';
  lb.style.cssText = `
    display:none;position:fixed;inset:0;background:rgba(0,0,0,0.92);
    z-index:9999;align-items:center;justify-content:center;
    backdrop-filter:blur(8px);cursor:pointer;
  `;
  lb.innerHTML = `
    <button id="lbClose" style="position:absolute;top:20px;right:24px;background:none;border:none;color:white;font-size:2rem;cursor:pointer;z-index:10;">×</button>
    <button id="lbPrev" style="position:absolute;left:20px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,0.1);border:none;color:white;font-size:1.5rem;width:48px;height:48px;border-radius:50%;cursor:pointer;">‹</button>
    <img id="lbImg" style="max-width:90vw;max-height:88vh;object-fit:contain;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,0.5);user-select:none;" />
    <button id="lbNext" style="position:absolute;right:20px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,0.1);border:none;color:white;font-size:1.5rem;width:48px;height:48px;border-radius:50%;cursor:pointer;">›</button>
  `;
  document.body.appendChild(lb);

  let images = [], idx = 0;

  function open(srcs, i) {
    images = srcs; idx = i;
    lb.style.display = 'flex';
    document.getElementById('lbImg').src = images[idx];
    document.body.style.overflow = 'hidden';
  }
  function close() {
    lb.style.display = 'none';
    document.body.style.overflow = '';
  }
  function prev() { idx = (idx - 1 + images.length) % images.length; document.getElementById('lbImg').src = images[idx]; }
  function next() { idx = (idx + 1) % images.length; document.getElementById('lbImg').src = images[idx]; }

  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.getElementById('lbClose')?.addEventListener('click', close);
  document.getElementById('lbPrev')?.addEventListener('click', prev);
  document.getElementById('lbNext')?.addEventListener('click', next);
  document.addEventListener('keydown', e => {
    if (lb.style.display === 'flex') {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    }
  });

  return { open };
}

document.addEventListener('DOMContentLoaded', () => {
  const lightbox = createLightbox();
  const galleries = document.querySelectorAll('[data-gallery]');

  galleries.forEach(gallery => {
    const imgs = Array.from(gallery.querySelectorAll('img[data-lightbox]'));
    const srcs = imgs.map(img => img.src);
    imgs.forEach((img, i) => {
      img.style.cursor = 'pointer';
      img.addEventListener('click', () => lightbox.open(srcs, i));
    });
  });

  // Single lightbox images
  document.querySelectorAll('img[data-lightbox]:not([data-gallery] img)').forEach(img => {
    img.style.cursor = 'pointer';
    img.addEventListener('click', () => lightbox.open([img.src], 0));
  });
});

// ─── SMOOTH ANCHOR SCROLLING ───────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 80;
      window.scrollTo({ top: target.offsetTop - offset, behavior: 'smooth' });
    }
  });
});

// ─── SPINNER STYLE ────────────────────────────────────────────────
const style = document.createElement('style');
style.textContent = `
  .spinner {
    display: inline-block; width: 16px; height: 16px;
    border: 2px solid rgba(255,255,255,0.3);
    border-top-color: white; border-radius: 50%;
    animation: spin 0.7s linear infinite; vertical-align: middle;
  }
`;
document.head.appendChild(style);

// ─── LAZY LOAD IMAGES ────────────────────────────────────────────
if ('IntersectionObserver' in window) {
  const lazyObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
        lazyObserver.unobserve(img);
      }
    });
  });
  document.querySelectorAll('img[data-src]').forEach(img => lazyObserver.observe(img));
}

// ─── SERVICE CARDS HOVER ──────────────────────────────────────────
document.querySelectorAll('.service-card').forEach(card => {
  card.addEventListener('mouseenter', function () {
    this.style.zIndex = '2';
  });
  card.addEventListener('mouseleave', function () {
    this.style.zIndex = '';
  });
});
