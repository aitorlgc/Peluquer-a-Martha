/* ═══════════════════════════════════════════════
   AQUA SALÓN — Admin JavaScript
═══════════════════════════════════════════════ */

'use strict';

// ─── SIDEBAR ─────────────────────────────────────────────────────
const sidebar = document.getElementById('adminSidebar');
const overlay = document.getElementById('sidebarOverlay');
const toggleBtn = document.getElementById('sidebarToggle');

toggleBtn?.addEventListener('click', () => {
  sidebar?.classList.toggle('open');
  overlay?.classList.toggle('open');
});
overlay?.addEventListener('click', () => {
  sidebar?.classList.remove('open');
  overlay?.classList.remove('open');
});

// ─── CONFIRM DELETE ───────────────────────────────────────────────
document.querySelectorAll('form[data-confirm]').forEach(form => {
  form.addEventListener('submit', e => {
    const msg = form.dataset.confirm || '¿Estás seguro? Esta acción no se puede deshacer.';
    if (!confirm(msg)) e.preventDefault();
  });
});

document.querySelectorAll('[data-confirm]').forEach(el => {
  if (el.tagName !== 'FORM') {
    el.addEventListener('click', e => {
      const msg = el.dataset.confirm;
      if (!confirm(msg)) e.preventDefault();
    });
  }
});

// ─── IMAGE UPLOAD PREVIEW ─────────────────────────────────────────
document.querySelectorAll('.image-upload-zone').forEach(zone => {
  const input = zone.querySelector('input[type="file"]');
  const preview = zone.nextElementSibling;

  zone.addEventListener('click', () => input?.click());

  zone.addEventListener('dragover', e => {
    e.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('dragover');
    if (input) {
      const dt = new DataTransfer();
      Array.from(e.dataTransfer.files).forEach(f => dt.items.add(f));
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    }
  });

  input?.addEventListener('change', () => {
    if (!preview || !preview.classList.contains('image-preview-grid')) return;
    preview.innerHTML = '';
    Array.from(input.files).forEach(file => {
      const reader = new FileReader();
      reader.onload = e => {
        const item = document.createElement('div');
        item.className = 'image-preview-item';
        item.innerHTML = `<img src="${e.target.result}" alt="Preview" />`;
        preview.appendChild(item);
      };
      reader.readAsDataURL(file);
    });
  });
});

// ─── AUTO-DISMISS ALERTS ──────────────────────────────────────────
document.querySelectorAll('.alert').forEach(alert => {
  setTimeout(() => {
    alert.style.transition = 'opacity 0.5s';
    alert.style.opacity = '0';
    setTimeout(() => alert.remove(), 500);
  }, 5000);
});

// ─── STAR RATING INPUT ────────────────────────────────────────────
document.querySelectorAll('.star-input').forEach(container => {
  const input = document.getElementById(container.dataset.target);
  const stars = container.querySelectorAll('.star-btn');

  function updateStars(rating) {
    stars.forEach((star, i) => {
      star.textContent = i < rating ? '★' : '☆';
      star.style.color = i < rating ? '#F59E0B' : '#D1D5DB';
    });
  }

  stars.forEach((star, i) => {
    star.addEventListener('click', () => {
      if (input) input.value = i + 1;
      updateStars(i + 1);
    });
    star.addEventListener('mouseenter', () => updateStars(i + 1));
    star.addEventListener('mouseleave', () => updateStars(parseInt(input?.value) || 5));
  });

  updateStars(parseInt(input?.value) || 5);
});

// ─── TABLE SEARCH ─────────────────────────────────────────────────
const tableSearch = document.getElementById('tableSearch');
if (tableSearch) {
  tableSearch.addEventListener('input', () => {
    const query = tableSearch.value.toLowerCase();
    document.querySelectorAll('tbody tr').forEach(row => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(query) ? '' : 'none';
    });
  });
}

// ─── STATUS COLOR MAPPING ──────────────────────────────────────────
const statusClasses = {
  'pending': 'badge-pending',
  'confirmed': 'badge-confirmed',
  'completed': 'badge-completed',
  'cancelled': 'badge-cancelled',
  'pendiente': 'badge-pending',
  'confirmada': 'badge-confirmed',
  'completada': 'badge-completed',
  'cancelada': 'badge-cancelled'
};

// ─── TOOLTIP ──────────────────────────────────────────────────────
document.querySelectorAll('[data-tooltip]').forEach(el => {
  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip-popup';
  tooltip.textContent = el.dataset.tooltip;
  tooltip.style.cssText = `
    display:none; position:absolute; background:#1F2937; color:#fff;
    padding:4px 10px; border-radius:6px; font-size:0.75rem;
    white-space:nowrap; z-index:1000; pointer-events:none;
    box-shadow:0 4px 12px rgba(0,0,0,0.2);
  `;
  el.style.position = 'relative';
  el.appendChild(tooltip);
  el.addEventListener('mouseenter', () => { tooltip.style.display = 'block'; });
  el.addEventListener('mouseleave', () => { tooltip.style.display = 'none'; });
});

// ─── FORM VALIDATION HELPERS ───────────────────────────────────────
document.querySelectorAll('form.admin-form').forEach(form => {
  form.addEventListener('submit', e => {
    let valid = true;
    form.querySelectorAll('[required]').forEach(field => {
      if (!field.value.trim()) {
        field.style.borderColor = 'var(--danger)';
        valid = false;
      } else {
        field.style.borderColor = '';
      }
    });
    if (!valid) {
      e.preventDefault();
      const firstInvalid = form.querySelector('[required]:invalid, [required][value=""]');
      firstInvalid?.focus();
      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
});
