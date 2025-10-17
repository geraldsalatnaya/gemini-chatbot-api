const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// This array will store the conversation history.
let conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add user's message to the UI and conversation history.
  appendMessage('user', userMessage);
  conversationHistory.push({ role: 'user', text: userMessage });
  input.value = '';

  // 2. Show a temporary "Thinking..." message and get a reference to it.
  const thinkingMessageElement = appendMessage('bot', '......');

  try {
    // 3. Send the conversation to the backend API.
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversation: conversationHistory }),
    });

    if (!response.ok) {
      // Handle HTTP errors like 500, 404 etc.
      throw new Error('Failed to get response from server.');
    }

    const result = await response.json();

    if (result.success && result.data) {
      // 4. If successful, update the "Thinking..." message with the AI's reply.
      thinkingMessageElement.textContent = result.data;
      // Add AI's response to the history for the next turn.
      conversationHistory.push({ role: 'model', text: result.data });
    } else {
      // Handle cases where the API returns success:false or no data.
      thinkingMessageElement.textContent =
        result.message || 'Sorry, no response received.';
      thinkingMessageElement.classList.add('error');
    }
  } catch (error) {
    // 5. If an error occurs (e.g., network issue), show an error message.
    console.error('Error:', error);
    thinkingMessageElement.textContent =
      error.message || 'Sorry, an unexpected error occurred.';
    thinkingMessageElement.classList.add('error');
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  // Return the message element so we can update it later.
  return msg;
}
