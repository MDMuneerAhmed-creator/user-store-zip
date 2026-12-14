(() => {
  const token = window.location.hash.slice(1);
  const field = document.getElementById('resetToken');
  const form = document.getElementById('passwordResetForm');
  if (!(field instanceof HTMLInputElement) || !(form instanceof HTMLFormElement)) return;
  if (/^[A-Za-z0-9_-]{43}$/.test(token)) {
    field.value = token;
    history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  } else {
    const button = form.querySelector('button[type="submit"]');
    if (button instanceof HTMLButtonElement) button.disabled = true;
    const notice = document.createElement('p');
    notice.className = 'us-register-errors';
    notice.setAttribute('role', 'alert');
    notice.textContent = 'This reset link is invalid, expired, or already used.';
    form.prepend(notice);
  }
})();
