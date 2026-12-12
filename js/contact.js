import { API_ENDPOINTS, SEED_DATA_ENABLED } from '../config/api.js';
import { ApiError, request } from '../services/api-client.js';

const form = document.querySelector('#contact-form');
if (form) {
  const topic = new URLSearchParams(location.search).get('topic');
  if (topic && form.elements.topic) {
    const match = [...form.elements.topic.options].find((option) => option.value.toLowerCase() === topic.toLowerCase());
    if (match) form.elements.topic.value = match.value;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = form.querySelector('.form-feedback');
    const data = new FormData(form);
    if (SEED_DATA_ENABLED) {
      feedback.textContent = 'Preview mode is enabled. Your enquiry was not sent or saved. Email the club desk to get a reply.';
      feedback.classList.add('show');
      return;
    }

    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      await request(API_ENDPOINTS.contact, { method: 'POST', body: data });
      feedback.textContent = 'Your enquiry was sent to the club.';
      feedback.classList.add('show');
      form.reset();
    } catch (error) {
      feedback.textContent = error instanceof ApiError ? error.message : 'Unable to send your enquiry. Please try again.';
      feedback.classList.add('show');
    } finally {
      button.disabled = false;
    }
  });
}
