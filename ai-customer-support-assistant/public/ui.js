const form = document.querySelector('#draft');
const button = form.querySelector('button');
const status = document.querySelector('#status');
const reply = document.querySelector('#reply');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const fields = new FormData(form);
  const customerName = String(fields.get('customerName') ?? '').trim();
  const complaint = String(fields.get('complaint') ?? '').trim();
  const tone = fields.get('tone');

  reply.hidden = true;
  reply.textContent = '';

  if (!customerName || !complaint || !tone) {
    status.textContent = 'Enter a customer name, complaint, and tone.';
    return;
  }

  button.disabled = true;
  status.textContent = 'Generating reply…';

  try {
    const response = await fetch('/support/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerName, complaint, tone }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to generate a reply.');
    }

    reply.textContent = data.response;
    reply.hidden = false;
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});