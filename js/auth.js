// Frontend form behavior only. No credentials are stored or transmitted.
import { API_ENDPOINTS, SEED_DATA_ENABLED } from '../config/api.js';
import { ApiError, request } from '../services/api-client.js';
import { signInDemoAdmin } from '../services/demo-auth.js';

(() => {
  document.querySelectorAll('.password-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const input = button.parentElement.querySelector('input');
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.textContent = reveal ? 'Hide' : 'Show';
      button.setAttribute('aria-label', `${reveal ? 'Hide' : 'Show'} password`);
    });
  });

  document.querySelectorAll('[data-account-form]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const feedback = form.querySelector('.form-feedback');
      const data = new FormData(form);
      if (form.hasAttribute('data-demo-login')) {
        const result = signInDemoAdmin(String(data.get('username') || '').trim(), String(data.get('password') || ''));
        if (!result.ok) {
          feedback.textContent = result.message;
          feedback.classList.add('show');
          return;
        }
        window.location.assign('admin-dashboard.html');
        return;
      }
      if (data.has('confirmPassword') && data.get('password') !== data.get('confirmPassword')) {
        feedback.textContent = 'Your passwords do not match. Please check and try again.';
        feedback.classList.add('show');
        form.elements.confirmPassword.focus();
        return;
      }
      const isSignup = Boolean(form.elements.confirmPassword);
      if (isSignup) {
        if (SEED_DATA_ENABLED) {
          feedback.textContent = 'Preview mode is enabled. Your membership enquiry was not sent or saved. Contact the club desk to continue.';
          feedback.classList.add('show');
          return;
        }
        try {
          await request(API_ENDPOINTS.signup, { method: 'POST', body: data });
          feedback.textContent = 'Your membership enquiry was sent to the club.';
          feedback.classList.add('show');
          form.reset();
        } catch (error) {
          feedback.textContent = error instanceof ApiError ? error.message : 'Unable to submit your enquiry. Please try again.';
          feedback.classList.add('show');
        }
        return;
      }
      feedback.textContent = 'Online sign-in is not connected. Your credentials were not sent or saved. Contact the club desk for account help.';
      feedback.classList.add('show');
    });
  });
})();
