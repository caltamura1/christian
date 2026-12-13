// TallWallTech site behaviour: mobile menu, "Off the clock" sticky notes, contact form.
document.addEventListener('DOMContentLoaded', () => {
  // --- Mobile/tablet menu ---
  const menuBtn = document.getElementById('menu-toggle');
  const nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    const setMenu = (open) => {
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  // --- Sticky-note packet: peel to reveal "Off the clock" notes ---
  const toggle = document.getElementById('notes-toggle');
  const notes = document.getElementById('off-the-clock');
  if (toggle && notes) {
    const hint = toggle.querySelector('.packet-hint');
    toggle.addEventListener('click', () => {
      const open = notes.hidden;
      notes.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (hint) hint.textContent = open ? 'tap to tuck away ▴' : 'tap to peel ▾';
    });
  }

  // --- Contact form -> /api/contact (CloudFront -> API Gateway -> Lambda -> SES) ---
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = document.getElementById('contact-status');
  const button = form.querySelector('button[type="submit"]');
  const show = (text, kind) => { status.textContent = text; status.className = 'contact-status ' + kind; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    const fd = new FormData(form);
    const kind = fd.get('type') === 'support' ? 'Support Request' : 'New Project';
    const payload = {
      name: fd.get('name'),
      email: fd.get('email'),
      message: '[' + kind + ']\n\n' + fd.get('message'),
      website: fd.get('website') || ''
    };

    button.disabled = true;
    show('Sending…', 'pending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        form.reset();
        show("Thanks! Your request is in. I'll get back to you soon.", 'success');
      } else if (res.status === 429) {
        show('Too many requests. Please wait a moment and try again.', 'error');
      } else {
        show(data.error || 'Something went wrong. Please try again later.', 'error');
      }
    } catch {
      show('Network error. Please check your connection and try again.', 'error');
    } finally {
      button.disabled = false;
    }
  });
});
