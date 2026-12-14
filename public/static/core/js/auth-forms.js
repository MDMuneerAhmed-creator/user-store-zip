(() => {
  document.querySelectorAll('[data-password-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.getAttribute('data-password-toggle') || '');
      if (!(target instanceof HTMLInputElement)) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(show));
    });
  });
  document.querySelectorAll('form[action="/login/"], form[action="/forgot-password/"], form[action="/reset-password/"]').forEach((form) => {
    form.addEventListener('submit', () => {
      if (!(form instanceof HTMLFormElement) || !form.reportValidity()) return;
      const button = form.querySelector('button[type="submit"]');
      if (!(button instanceof HTMLButtonElement)) return;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      const label = button.querySelector('[data-submit-label]');
      if (label) label.textContent = 'Please wait…';
    });
  });
})();
