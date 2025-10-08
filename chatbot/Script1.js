// =======================
// Milix Chatbot - Script1.js
// =======================

// Sélecteurs principaux
const toggler = document.querySelector('.Chat-toggler');
const chatbox = document.getElementById('chatbox');
const textarea = document.querySelector('textarea');
const sendBtn = document.getElementById('sent-btn');
const fileInput = document.getElementById('fileInput');
const voiceBtn = document.getElementById('voiceBtn');
const cameraBtn = document.getElementById('cameraBtn');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');
const closeIcon = document.querySelector('.Chat-toggler .material-symbols-outlined:last-child');

// Interface Voice
const voiceUI = document.getElementById('voice-recorder-ui');
const voiceTimer = document.getElementById('voice-timer');
const cancelVoice = document.getElementById('cancel-voice');

// Interface Vidéo
const videoPreview = document.getElementById("video-preview");
const videoPreviewContainer = document.getElementById("video-preview-container");
const videoTimer = document.getElementById("video-timer");

// ==== EMOJI / CONTEXT / REPLY ====
const emojiBtn = document.getElementById('emojiBtn');
const emojiPanel = document.getElementById('emoji-panel');
const replyPreview = document.getElementById('reply-preview');
const replyTextEl = document.getElementById('reply-text');
const replyClose = document.getElementById('reply-close');
const contextMenu = document.getElementById('context-menu');

let currentReply = null; // { id, text, type }

// Variables pour la voix
let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;
let recordingTimer = null;
let recordingSeconds = 0;
let cancelled = false;

// Variables pour la vidéo
let videoRecorder = null;
let videoChunks = [];
let isVideoRecording = false;
let videoStream = null;
let videoRecordingSeconds = 0;
let videoRecordingTimer = null;

// Initialisation
sendBtn.style.display = "none"; // Cacher le bouton "send" par défaut

// Obtenir l'heure actuelle
function getTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// =======================
// Toggle Chatbot
// =======================
toggler.addEventListener('click', () => {
  document.body.classList.toggle('show-chatbot');
  textarea.value = "";
  toggleSendMic();
  if (chatbox.childElementCount === 0) {
    appendMessage("Hi there! How can I help you today?", "incoming");
  }
});

// =======================
// Append message
// =======================
let msgAutoId = 0;
function appendMessage(content, type = "outgoing", isHTML = false, repliedTo = null) {
  const li = document.createElement('li');
  li.className = `Chat ${type}`;
  li.dataset.id = ++msgAutoId;

  let replyBlock = "";
  if (repliedTo && repliedTo.text) {
    replyBlock = `<div class="reply-in-bubble">${escapeHtml(truncate(repliedTo.text, 120))}</div>`;
  }

  const body = isHTML ? content : escapeHtml(content);
  const html = `<p>${replyBlock}${body}<span class="timestamp">${getTime()}</span></p>`;
  li.innerHTML = html;

  chatbox.appendChild(li);
  chatbox.scrollTop = chatbox.scrollHeight;

  if (type === "outgoing" && currentReply) {
    hideReplyPreview();
  }
}

function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}

function truncate(str, max) {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

// =======================
// Send text message
// =======================
function sendMessage() {
  const msg = textarea.value.trim();
  if (!msg) return;

  appendMessage(msg, "outgoing", false, currentReply);
  textarea.value = "";
  toggleSendMic();
  setTimeout(() => appendMessage("Désolé, je suis Milix 🤖. Fonctionnalité IA bientôt disponible.", "incoming"), 1000);
}

sendBtn.addEventListener('click', sendMessage);

textarea.addEventListener('keydown', e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (isRecording) {
      stopRecording();
      return;
    }
    if (textarea.value.trim()) {
      sendMessage();
    }
  }
});

document.addEventListener('keydown', e => {
  if (e.key === "Enter" && !e.shiftKey && isRecording) {
    e.preventDefault();
    stopRecording();
  }
});

function toggleSendMic() {
  if (textarea.value.trim().length > 0 || isRecording) {
    sendBtn.style.display = "inline-block";
    voiceBtn.style.display = "none";
  } else {
    sendBtn.style.display = "none";
    voiceBtn.style.display = "inline-block";
  }
}
textarea.addEventListener('input', toggleSendMic);

// =======================
// Video Note
// =======================
cameraBtn.addEventListener("click", async () => {
  if (isVideoRecording) {
    stopVideoRecording();
  } else {
    await startVideoRecording();
  }
});

async function startVideoRecording() {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    videoRecorder = new MediaRecorder(videoStream);
    videoChunks = [];
    isVideoRecording = true;

    videoPreview.srcObject = videoStream;
    videoPreviewContainer.style.display = "flex";
    videoTimer.textContent = "00:00";

    videoRecorder.ondataavailable = e => {
      if (e.data.size > 0) videoChunks.push(e.data);
    };

    videoRecorder.onstop = () => {
      if (videoChunks.length > 0) {
        const videoBlob = new Blob(videoChunks, { type: 'video/webm' });
        const videoURL = URL.createObjectURL(videoBlob);
        const content = `<video controls style="max-width:150px;border-radius:8px;"><source src="${videoURL}" type="video/webm"></video>`;
        appendMessage(content, "outgoing", true, currentReply);
        setTimeout(() => appendMessage("Vidéo bien reçue ! (Simulation bot)", "incoming"), 1000);
      }
      stopVideoStream();
    };

    videoRecorder.start();
    startVideoTimer();
  } catch (err) {
    alert("Erreur caméra/micro : " + err.message);
  }
}

function stopVideoRecording() {
  if (videoRecorder && videoRecorder.state !== "inactive") {
    videoRecorder.stop();
  }
}

function stopVideoStream() {
  if (videoStream) {
    videoStream.getTracks().forEach(t => t.stop());
  }
  videoPreview.srcObject = null;
  videoPreviewContainer.style.display = "none";
  isVideoRecording = false;
  clearInterval(videoRecordingTimer);
  videoRecordingSeconds = 0;
}

function startVideoTimer() {
  videoRecordingSeconds = 0;
  videoRecordingTimer = setInterval(() => {
    videoRecordingSeconds++;
    const min = String(Math.floor(videoRecordingSeconds / 60)).padStart(2, '0');
    const sec = String(videoRecordingSeconds % 60).padStart(2, '0');
    videoTimer.innerText = `${min}:${sec}`;
  }, 1000);
}

// =======================
// Entrée = envoi texte OU stop vocal
// =======================
textarea.addEventListener('keydown', e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (isRecording) {
      stopRecording();
      return;
    }
    if (textarea.value.trim()) {
      sendMessage();
    }
  }
});

// Sécurité : capter Entrée même hors focus du textarea
document.addEventListener('keydown', e => {
  if (e.key === "Enter" && !e.shiftKey && isRecording) {
    e.preventDefault();
    stopRecording();
  }
});

// =======================
// Toggle mic / send
// =======================
function toggleSendMic() {
  if (textarea.value.trim().length > 0 || isRecording) {
    sendBtn.style.display = "inline-block";
    voiceBtn.style.display = "none";
  } else {
    sendBtn.style.display = "none";
    voiceBtn.style.display = "inline-block";
  }
}
textarea.addEventListener('input', toggleSendMic);

// =======================
// Upload fichiers
// =======================
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  if (!file) return;

  let fileContent = "";
  const url = URL.createObjectURL(file);

  if (file.type.startsWith("image/")) {
    fileContent = `<img src="${url}" style="max-width:150px;border-radius:8px;">`;
  } else if (file.type.startsWith("video/")) {
    fileContent = `<video controls style="max-width:150px;"><source src="${url}" type="${file.type}"></video>`;
  } else if (file.type.startsWith("audio/")) {
    fileContent = `<audio controls><source src="${url}" type="${file.type}"></audio>`;
  } else {
    fileContent = `📎 ${file.name}`;
  }

  appendMessage(fileContent, "outgoing", true, currentReply);
  setTimeout(() => appendMessage("J'ai bien reçu ton fichier. (Simulation bot)", "incoming"), 1000);
});

// =======================
// Voice recording
// =======================
voiceBtn.addEventListener('click', async () => {
  if (isRecording) {
    stopRecording();
  } else {
    await startRecording();
  }
});

cancelVoice.addEventListener('click', cancelRecording);

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    isRecording = true;
    voiceBtn.classList.add("recording");
    voiceUI.style.display = "flex";
    voiceTimer.innerText = "00:00";
    toggleSendMic();

    mediaRecorder.ondataavailable = e => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      if (audioChunks.length > 0 && !cancelled) {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const audioURL = URL.createObjectURL(audioBlob);
        const content = `<audio controls><source src="${audioURL}" type="audio/webm"></audio>`;
        appendMessage(content, "outgoing", true, currentReply);
        setTimeout(() => appendMessage("Merci pour ta note vocale ! (Simulation)", "incoming"), 1000);
      }
      stream.getTracks().forEach(track => track.stop());
      resetRecordingUI();
    };

    mediaRecorder.start();
    startTimer();
  } catch (err) {
    alert("Erreur micro : " + err.message);
    resetRecordingUI();
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
}

function cancelRecording() {
  cancelled = true;
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
}

function resetRecordingUI() {
  clearInterval(recordingTimer);
  voiceBtn.classList.remove("recording");
  isRecording = false;
  voiceUI.style.display = "none";
  recordingSeconds = 0;
  cancelled = false;
  toggleSendMic();
}

function startTimer() {
  recordingSeconds = 0;
  recordingTimer = setInterval(() => {
    recordingSeconds++;
    const min = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
    const sec = String(recordingSeconds % 60).padStart(2, '0');
    voiceTimer.innerText = `${min}:${sec}`;
  }, 1000);
}

// =======================
// Historique
// =======================
closeIcon.addEventListener('click', () => {
  if (chatbox.innerHTML.trim()) {
    const snapshot = chatbox.innerText.slice(0, 40).replace(/\n/g, ' ') + "...";
    const id = Date.now();
    const historyData = JSON.parse(localStorage.getItem("chat-sessions") || "[]");
    historyData.push({
      id: id,
      date: new Date().toLocaleString(),
      snapshot: snapshot,
      content: chatbox.innerHTML
    });
    localStorage.setItem("chat-sessions", JSON.stringify(historyData));

    const li = document.createElement('li');
    li.className = "history-item";
    li.dataset.id = id;
    li.innerHTML = `${new Date().toLocaleString()} - ${snapshot} <button class="delete-history">🗑️</button>`;
    historyList.appendChild(li);
  }
  chatbox.innerHTML = "";
});

function loadHistory() {
  const historyData = JSON.parse(localStorage.getItem("chat-sessions") || "[]");
  historyList.innerHTML = "";
  historyData.forEach(session => {
    const li = document.createElement('li');
    li.className = "history-item";
    li.dataset.id = session.id;
    li.innerHTML = `${session.date} - ${session.snapshot} <button class="delete-history">🗑️</button>`;
    historyList.appendChild(li);
  });
}

clearHistoryBtn.addEventListener('click', () => {
  if (confirm("Supprimer tout l'historique ?")) {
    historyList.innerHTML = "";
    localStorage.removeItem("chat-sessions");
  }
});

historyList.addEventListener('click', (e) => {
  const li = e.target.closest(".history-item");
  if (!li) return;

  if (e.target.classList.contains("delete-history")) {
    const id = li.dataset.id;
    li.remove();
    let historyData = JSON.parse(localStorage.getItem("chat-sessions") || "[]");
    historyData = historyData.filter(s => s.id != id);
    localStorage.setItem("chat-sessions", JSON.stringify(historyData));
  } else {
    const id = li.dataset.id;
    const historyData = JSON.parse(localStorage.getItem("chat-sessions") || "[]");
    const session = historyData.find(s => s.id == id);
    if (session) {
      chatbox.innerHTML = session.content;
      chatbox.scrollTop = chatbox.scrollHeight;
      document.body.classList.add("show-chatbot");
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  loadHistory();
  buildEmojiPanel();
  enableContextMenu();
});


// ===================================================
// ================  EMOJI / REPLY  ==================
// ===================================================

// Construire un petit panel emoji (sans lib externe)
function buildEmojiPanel() {
  const emojis =
    "😀 😃 😄 😁 😆 😅 😂 🙂 😉 😊 😇 🙃 😍 😘 😗 😚 😙 😋 😛 😜 🤪 🤨 🧐 🤓 😎 🥲 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🤭 🤫 🤥 😶 😐 😑 ❤️ 💔 💖 💕 💞 💓 💗 💘 💝 🎉 🎊 🎈 🥳 🎂 🎁".split(/\s+/);

  emojiPanel.innerHTML = "";
  emojis.forEach(e => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = e;
    btn.addEventListener("click", () => {
      textarea.value += e;
      textarea.focus();
      toggleSendMic();
    });
    emojiPanel.appendChild(btn);
  });
}

// Toggle du panneau emoji
emojiBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  emojiPanel.style.display = (emojiPanel.style.display === "none" || !emojiPanel.style.display) ? "grid" : "none";
});
document.addEventListener('click', (e) => {
  if (!emojiPanel.contains(e.target) && e.target !== emojiBtn) {
    emojiPanel.style.display = "none";
  }
});

// Menu contextuel (clic droit / long press)
function enableContextMenu() {
  // Clic droit
  chatbox.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const msgEl = e.target.closest(".Chat");
    if (!msgEl) return;
    showContextMenu(e.pageX, e.pageY, msgEl);
  });

  // Long press mobile
  let pressTimer = null;
  chatbox.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    const msgEl = e.target.closest(".Chat");
    if (!msgEl) return;
    pressTimer = setTimeout(() => {
      showContextMenu(touch.pageX, touch.pageY, msgEl);
    }, 600);
  }, { passive: true });

  chatbox.addEventListener('touchend', () => {
    clearTimeout(pressTimer);
  });

  // Clics sur les actions du menu
  contextMenu.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    if (!action || !contextMenu.currentMsg) return;

    if (action === "reply") {
      prepareReply(contextMenu.currentMsg);
    } else if (action === "delete") {
      contextMenu.currentMsg.remove();
    }
    hideContextMenu();
  });

  // Cacher menu si on clique ailleurs
  document.addEventListener('click', (e) => {
    if (!contextMenu.contains(e.target)) hideContextMenu();
  });
}

function showContextMenu(x, y, msgEl) {
  contextMenu.style.display = "block";
  contextMenu.style.left = x + "px";
  contextMenu.style.top = y + "px";
  contextMenu.currentMsg = msgEl;
}

function hideContextMenu() {
  contextMenu.style.display = "none";
  contextMenu.currentMsg = null;
}

function prepareReply(msgEl) {
  // récupérer le texte "visible"
  const raw = msgEl.innerText || msgEl.textContent || "";
  const cleaned = raw.replace(/\d{2}:\d{2}\s*$/, "").trim(); // retire l'heure tout à la fin
  replyTextEl.textContent = truncate(cleaned, 200);

  currentReply = {
    id: msgEl.dataset.id,
    text: cleaned
  };

  replyPreview.style.display = "flex";
}

replyClose.addEventListener('click', hideReplyPreview);

function hideReplyPreview() {
  currentReply = null;
  replyPreview.style.display = "none";
}
