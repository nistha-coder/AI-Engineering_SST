const form = document.querySelector('form');
const button = form.querySelector('button');
const status = document.querySelector('#status');
const feedback = document.querySelector('#feedback');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
  if (!data.referenceAnswer) delete data.referenceAnswer;
  button.disabled = true;
  feedback.hidden = true;
  status.textContent = 'Evaluating your answer…';
  try {
    const response = await fetch('/interview/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    feedback.textContent = result.response;
    feedback.hidden = false;
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message || 'Unable to reach the evaluator.';
  } finally {
    button.disabled = false;
  }
});
