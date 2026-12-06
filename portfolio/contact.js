'use strict';

{
  const config = portfolioContact;
  const notice = document.querySelector('[data-contact-notice]');

  if (/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(config.email)) {
    const email = document.querySelector('[data-public-email]');
    const copy = document.querySelector('[data-copy-email]');
    if (email) {
      email.href = 'mailto:' + config.email;
      email.textContent = config.email;
      email.hidden = false;
      if (navigator.clipboard?.writeText) {
        copy.hidden = false;
        copy.addEventListener('click', async () => {
          notice.textContent = '';
          try {
            await navigator.clipboard.writeText(config.email);
            notice.textContent = 'Email copied.';
          } catch {
            notice.textContent = 'Could not copy the email address. You can select and copy it.';
          }
        });
      }
    }
  }

  if (/^https:\/\/(?:www\.)?linkedin\.com\/in\/[a-z0-9_%\-]+\/?$/i.test(config.linkedin)) {
    const link = document.querySelector('[data-linkedin]');
    if (link) {
      link.href = config.linkedin;
      link.hidden = false;
    }
  }

  if (config.cvPdf) {
    const pdf = new URL(config.cvPdf, location.href);
    if (pdf.origin === location.origin && /\.pdf$/i.test(pdf.pathname)) {
      fetch(pdf, { method: 'HEAD' }).then(response => {
        if (!response.ok || !response.headers.get('content-type')?.startsWith('application/pdf')) return;
        for (const link of document.querySelectorAll('[data-cv-download]')) {
          link.href = pdf.href;
          link.setAttribute('download', '');
          link.hidden = false;
        }
      }).catch(() => {});
    }
  }

  const form = document.querySelector('[data-contact-form]');
  if (form && /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(config.formEndpoint)) {
    const status = form.querySelector('[data-form-status]');
    const button = form.querySelector('button[type="submit"]');
    const message = form.elements.message;
    form.action = config.formEndpoint;
    form.hidden = false;

    message.addEventListener('input', () => message.setCustomValidity(''));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled) return;
      if (!message.value.trim()) {
        message.setCustomValidity('Write a message before sending.');
        message.reportValidity();
        return;
      }

      const abort = new AbortController();
      const timeout = setTimeout(() => abort.abort(), 12000);
      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      status.textContent = 'Sending…';
      try {
        const result = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
          signal: abort.signal,
        });
        if (!result.ok) throw new Error('Submission failed');
        form.reset();
        status.textContent = 'Message sent.';
      } catch {
        status.textContent = 'Could not send the message. Your text is still here.';
      } finally {
        clearTimeout(timeout);
        button.disabled = false;
        form.removeAttribute('aria-busy');
      }
    });
  }
}
