/**
 * TaskSphere Chat Frontend
 * Vanilla JavaScript - No Dependencies
 */

// ============================================
// Configuration
// ============================================

const API_BASE_URL = "http://localhost:8000/api/v1";
let currentSessionId = generateSessionId();

// ============================================
// Utility Functions
// ============================================

function generateSessionId() {
  return "session_" + Math.random().toString(36).substring(2, 11);
}

function updateSessionDisplay() {
  const display = document.getElementById("sessionDisplay");
  display.textContent = `Session: ${currentSessionId.substring(0, 12)}...`;
}

function autoResizeTextarea(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = Math.min(textarea.scrollHeight, 150) + "px";
}

function scrollToBottom() {
  const container = document.getElementById("messagesContainer");
  container.scrollTo({
    top: container.scrollHeight,
    behavior: "smooth",
  });
}

// ============================================
// Message Display Functions
// ============================================

function createMessageElement(role, content) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "👤" : "🤖";

  const contentDiv = document.createElement("div");
  contentDiv.className = "message-content";
  contentDiv.innerHTML = formatMessage(content);

  messageDiv.appendChild(avatar);
  messageDiv.appendChild(contentDiv);

  return messageDiv;
}

function formatMessage(content) {
  // Convert markdown-like syntax to HTML
  let formatted = content
    // Bold text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    // Italic text
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    // Code blocks
    .replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
    // Inline code
    .replace(/`(.*?)`/g, "<code>$1</code>")
    // Line breaks
    .replace(/\n/g, "<br>");

  return formatted;
}

function showTypingIndicator() {
  const container = document.getElementById("messagesContainer");

  // Remove welcome message if present
  const welcome = container.querySelector(".welcome-message");
  if (welcome) welcome.remove();

  const typingDiv = document.createElement("div");
  typingDiv.className = "message assistant";
  typingDiv.id = "typingIndicator";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "🤖";

  const indicator = document.createElement("div");
  indicator.className = "typing-indicator";
  indicator.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;

  typingDiv.appendChild(avatar);
  typingDiv.appendChild(indicator);
  container.appendChild(typingDiv);

  scrollToBottom();
}

function hideTypingIndicator() {
  const indicator = document.getElementById("typingIndicator");
  if (indicator) indicator.remove();
}

function addMessage(role, content) {
  const container = document.getElementById("messagesContainer");

  // Remove welcome message if present
  const welcome = container.querySelector(".welcome-message");
  if (welcome) welcome.remove();

  const messageElement = createMessageElement(role, content);
  container.appendChild(messageElement);

  scrollToBottom();
}

// ============================================
// API Functions
// ============================================

async function sendChatMessage(message) {
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: message,
      session_id: currentSessionId,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

async function fetchConversationHistory() {
  const response = await fetch(
    `${API_BASE_URL}/chat/${currentSessionId}/history`
  );

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

async function clearSessionAPI() {
  const response = await fetch(`${API_BASE_URL}/chat/${currentSessionId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

// ============================================
// Event Handlers
// ============================================

async function sendMessage() {
  const input = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const message = input.value.trim();

  if (!message) return;

  // Clear input and disable button
  input.value = "";
  input.style.height = "auto";
  sendBtn.disabled = true;

  // Add user message
  addMessage("user", message);

  // Show typing indicator
  showTypingIndicator();

  try {
    // Send to API
    const response = await sendChatMessage(message);

    // Hide typing and show response
    hideTypingIndicator();
    addMessage("assistant", response.response);
  } catch (error) {
    hideTypingIndicator();
    addMessage(
      "assistant",
      `❌ Error: ${error.message}. Make sure the backend server is running on http://localhost:8000`
    );
    console.error("Chat error:", error);
  }

  sendBtn.disabled = false;
  input.focus();
}

function handleKeyDown(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

function newChat() {
  currentSessionId = generateSessionId();
  updateSessionDisplay();

  const container = document.getElementById("messagesContainer");
  container.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">🤖</div>
            <h2>Welcome to TaskSphere!</h2>
            <p>I can help you with:</p>
            <div class="capabilities">
                <div class="capability-card">
                    <span class="cap-icon">👥</span>
                    <span>Find best employee for a task</span>
                </div>
                <div class="capability-card">
                    <span class="cap-icon">📋</span>
                    <span>Assign tasks to team members</span>
                </div>
                <div class="capability-card">
                    <span class="cap-icon">📊</span>
                    <span>Track and update task status</span>
                </div>
                <div class="capability-card">
                    <span class="cap-icon">❓</span>
                    <span>Answer questions about your team</span>
                </div>
            </div>
        </div>
    `;

  // Update nav active state
  document
    .querySelectorAll(".nav-item")
    .forEach((item) => item.classList.remove("active"));
  document.querySelector(".nav-item").classList.add("active");
}

async function viewHistory() {
  const overlay = document.getElementById("loadingOverlay");
  overlay.classList.add("active");

  try {
    const history = await fetchConversationHistory();

    const container = document.getElementById("messagesContainer");
    container.innerHTML = "";

    if (history.messages && history.messages.length > 0) {
      history.messages.forEach((msg) => {
        addMessage(msg.role === "user" ? "user" : "assistant", msg.content);
      });
    } else {
      container.innerHTML = `
                <div class="welcome-message">
                    <div class="welcome-icon">📭</div>
                    <h2>No conversation history</h2>
                    <p>Start a conversation to see your history here.</p>
                </div>
            `;
    }

    // Update nav active state
    document
      .querySelectorAll(".nav-item")
      .forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".nav-item")[1].classList.add("active");
  } catch (error) {
    console.error("History error:", error);
    alert("Failed to load history. Make sure the backend is running.");
  }

  overlay.classList.remove("active");
}

async function clearSession() {
  if (!confirm("Clear current conversation? This cannot be undone.")) return;

  try {
    await clearSessionAPI();
    newChat();
  } catch (error) {
    console.error("Clear error:", error);
    alert("Failed to clear session. Make sure the backend is running.");
  }
}

// ============================================
// Initialization
// ============================================

document.addEventListener("DOMContentLoaded", () => {
  // Update session display
  updateSessionDisplay();

  // Setup textarea auto-resize
  const textarea = document.getElementById("messageInput");
  textarea.addEventListener("input", () => autoResizeTextarea(textarea));

  // Focus input
  textarea.focus();

  console.log("🚀 TaskSphere Frontend Loaded");
  console.log(`📡 API URL: ${API_BASE_URL}`);
  console.log(`🔑 Session ID: ${currentSessionId}`);
});
