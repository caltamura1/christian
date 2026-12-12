// Contact form: sends JSON to /api/contact (CloudFront -> API Gateway -> Lambda -> SES)
// and shows the result inline instead of navigating away.
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const status = document.getElementById('contact-status');
  const button = form.querySelector('button[type="submit"]');

  const show = (text, kind) => {
    status.textContent = text;
    status.className = 'contact-status ' + kind;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Use the browser's built-in checks (required, type=email, maxlength).
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const payload = Object.fromEntries(new FormData(form).entries());

    button.disabled = true;
    show('Sending…', 'pending');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        form.reset();
        show("Thanks! Your message was sent. I'll get back to you soon.", 'success');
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
