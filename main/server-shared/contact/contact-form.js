(() => {
  const form = document.getElementById('about-contact-form');
  if (!form) return;

  const status = document.getElementById('ac-contact-status');
  const button = document.getElementById('ac-contact-submit');
  const refreshButton = document.getElementById('ac-contact-refresh');

  const setStatus = (message, kind = 'info') => {
    status.textContent = message;
    status.className = 'sm:col-span-2 text-sm ' + (
      kind === 'success' ? 'text-emerald-300' :
      kind === 'error' ? 'text-rose-300' :
      'text-slate-300'
    );
  };

  refreshButton?.addEventListener('click', () => {
    form.reset();
    setStatus('');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    button.disabled = true;
    setStatus('Sending your message…', 'info');

    try {
      const endpoint = new URL(
        'main/server-shared/contact/submit.php',
        window.location.href
      );
      endpoint.hash = '';

      const response = await fetch(endpoint.href, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' },
        credentials: 'same-origin'
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch (_) {
        const looksLikeHtml = /<!doctype\s+html|<html[\s>]/i.test(responseText);
        if (looksLikeHtml) {
          throw new Error(
            'The server returned an HTML page instead of the expected JSON response. Check that PHP is enabled and that main/server-shared/contact/submit.php is deployed at the correct path.'
          );
        }
        throw new Error(
          'The server returned an invalid response. Please check the PHP endpoint and server error log.'
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || `Your message could not be sent (HTTP ${response.status}). Please try again.`
        );
      }

      form.reset();
      setStatus(
        result.message || 'Thank you. Your message has been sent.',
        'success'
      );
    } catch (error) {
      setStatus(
        error.message || 'Unable to send your message. Please try again later.',
        'error'
      );
    } finally {
      button.disabled = false;
    }
  });
})();
