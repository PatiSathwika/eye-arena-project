// Eye Arena – Shared Dashboard JS

// ─── SIDEBAR HTML ───────────────────────────────────────────
function renderSidebar(active) {
  const items = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard', href: 'dashboard.html' },
    { id: 'livescan',  icon: '📷', label: 'Live Scan',  href: 'livescan.html' },
    { id: 'vision',    icon: '🔤', label: 'Vision Test', href: 'vision.html' },
    { id: 'analysis',  icon: '🔬', label: 'Eye Analysis',href: 'analysis.html' },
    { id: 'fatigue',   icon: '😴', label: 'Fatigue Monitor', href: 'fatigue.html' },
    { id: 'therapy',   icon: '🏋️', label: 'Eye Therapy', href: 'therapy.html' },
    { id: 'report',    icon: '📊', label: 'Health Report', href: 'report.html' },
    { id: 'recommend', icon: '💡', label: 'Recommendations', href: 'recommendations.html' },
  ];
  return `
  <div class="sidebar-brand">
    <div class="brand-logo">👁️</div>
    <div class="brand-name">EYE ARENA</div>
    <div class="brand-tag">AI Digital Eye Clinic</div>
  </div>
  <nav class="sidebar-nav">
    <div class="nav-section-label">Main</div>
    ${items.slice(0,1).map(i=>`
      <a href="${i.href}" class="nav-item ${active===i.id?'active':''}">
        <span class="nav-icon">${i.icon}</span>${i.label}
      </a>`).join('')}
    <div class="nav-section-label">Diagnostics</div>
    ${items.slice(1,5).map(i=>`
      <a href="${i.href}" class="nav-item ${active===i.id?'active':''}">
        <span class="nav-icon">${i.icon}</span>${i.label}
      </a>`).join('')}
    <div class="nav-section-label">Wellness</div>
    ${items.slice(5).map(i=>`
      <a href="${i.href}" class="nav-item ${active===i.id?'active':''}">
        <span class="nav-icon">${i.icon}</span>${i.label}
      </a>`).join('')}
  </nav>
  <div class="sidebar-footer">
    <div class="nav-item" style="color:#64748b;font-size:0.8rem">👤 User Profile</div>
  </div>`;
}

// ─── HEADER HTML ────────────────────────────────────────────
function renderHeader(title, subtitle) {
  return `
  <div class="header-left">
    <h2>${title}</h2>
    <p>${subtitle}</p>
  </div>
  <div class="header-right">
    <select class="lang-select" id="langSelect" onchange="setLang(this.value)">
      <option value="en">English</option>
      <option value="te">Telugu</option>
    </select>
    <button class="btn-voice" onclick="toggleVoice()">🎙️ Voice Assistant</button>
    <button class="btn-logout" onclick="logout()">Logout</button>
  </div>`;
}

// ─── CHATBOT ────────────────────────────────────────────────
const chatResponses = {
  en: {
    'eye strain': 'Eye strain can be caused by prolonged screen use. Try the 20-20-20 rule: every 20 minutes, look at something 20 feet away for 20 seconds.',
    'dry eye': 'Dry eyes often result from reduced blinking. Blink exercises and staying hydrated can help. Try our Blink Training therapy!',
    'redness': 'Eye redness can indicate irritation, dryness or lack of sleep. Avoid rubbing your eyes and use lubricating drops if needed.',
    'exercise': 'We have 6 eye therapy exercises: Moving Dot Tracking, Focus Shift, Circular Movement, Blink Training, Infinity Tracking, and Target Pop Game.',
    'vision': 'Take our Vision Test module to check your visual acuity. Results give you a clarity score and recommendations.',
    'fatigue': 'Eye fatigue signs include heavy eyelids, blurred vision, and frequent blinking. Our Fatigue Monitor tracks this in real-time.',
    'hello': 'Hello! I\'m your Eye Arena AI assistant. Ask me anything about eye health, exercises, or how to use the platform!',
    'hi': 'Hi there! 👁️ How can I help you with your eye health today?',
    'default': 'That\'s a great question! For personalized advice, try running a full eye scan in our Live Scan module. I\'m here to help with any eye health queries.'
  },
  te: {
    'eye strain': 'స్క్రీన్ ముందు ఎక్కువ సేపు ఉంటే కళ్ళు అలసిపోతాయి. ప్రతి 20 నిమిషాలకు 20 అడుగుల దూరంలో 20 సెకన్లు చూడండి.',
    'dry eye': 'కళ్ళు పొడిగా ఉంటే నీళ్ళు తక్కువగా తాగుతున్నారు లేదా తక్కువగా మూసుకుంటున్నారు. మా Blink Training ని ప్రయత్నించండి!',
    'redness': 'కళ్ళు ఎర్రగా ఉంటే విశ్రాంతి తీసుకోండి. కళ్ళు రుద్దుకోకండి.',
    'default': 'మీ కళ్ళ ఆరోగ్యం గురించి మీకు సహాయం చేయడానికి సిద్ధంగా ఉన్నాను. Live Scan మాడ్యూల్‌లో స్కాన్ ప్రారంభించండి!'
  }
};

function renderChatbot() {
  return `
  <div class="chatbot-fab" onclick="toggleChat()" title="AI Chat">💬</div>
  <div class="chatbot-window" id="chatWindow">
    <div class="chatbot-header">
      <span style="font-size:1.5rem">👁️</span>
      <div>
        <h4>Eye Arena AI</h4>
        <p>Ask me anything about eye health</p>
      </div>
      <span style="margin-left:auto;cursor:pointer;font-size:1.2rem" onclick="toggleChat()">✕</span>
    </div>
    <div class="chatbot-body" id="chatBody">
      <div class="msg msg-bot">👋 Hi! I'm your AI eye health assistant. Ask me about dry eyes, eye strain, exercises, or your scan results!</div>
    </div>
    <div class="chatbot-input">
      <input type="text" id="chatInput" placeholder="Ask about eye health..." onkeydown="if(event.key==='Enter')sendChat()">
      <button onclick="sendChat()">➤</button>
    </div>
  </div>`;
}

function toggleChat() {
  document.getElementById('chatWindow').classList.toggle('open');
}

function sendChat() {
  const input = document.getElementById('chatInput');
  const body = document.getElementById('chatBody');
  const lang = document.getElementById('langSelect')?.value || 'en';
  const text = input.value.trim();
  if (!text) return;

  body.innerHTML += `<div class="msg msg-user">${text}</div>`;
  input.value = '';

  const responses = chatResponses[lang] || chatResponses.en;
  const lower = text.toLowerCase();
  let reply = responses.default;
  for (const key in responses) {
    if (lower.includes(key)) { reply = responses[key]; break; }
  }

  setTimeout(() => {
    body.innerHTML += `<div class="msg msg-bot">${reply}</div>`;
    body.scrollTop = body.scrollHeight;
  }, 600);
  body.scrollTop = body.scrollHeight;
}

// ─── VOICE ASSISTANT ────────────────────────────────────────
let voiceActive = false;
let recognition = null;

function toggleVoice() {
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    alert('Voice assistant not supported in this browser. Try Chrome.');
    return;
  }
  if (voiceActive) {
    recognition?.stop();
    voiceActive = false;
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  const lang = document.getElementById('langSelect')?.value || 'en';
  recognition.lang = lang === 'te' ? 'te-IN' : 'en-US';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onresult = (e) => {
    const cmd = e.results[0][0].transcript.toLowerCase();
    handleVoiceCommand(cmd);
  };
  recognition.onend = () => { voiceActive = false; };
  recognition.start();
  voiceActive = true;
}

function handleVoiceCommand(cmd) {
  const speak = (text) => {
    const u = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(u);
  };
  if (cmd.includes('scan') || cmd.includes('live')) {
    speak('Opening Live Eye Scan'); window.location.href = 'livescan.html';
  } else if (cmd.includes('vision') || cmd.includes('test')) {
    speak('Opening Vision Test'); window.location.href = 'vision.html';
  } else if (cmd.includes('exercise') || cmd.includes('therapy')) {
    speak('Opening Eye Therapy'); window.location.href = 'therapy.html';
  } else if (cmd.includes('report')) {
    speak('Opening Health Report'); window.location.href = 'report.html';
  } else if (cmd.includes('dashboard') || cmd.includes('home')) {
    speak('Going to Dashboard'); window.location.href = 'dashboard.html';
  } else {
    speak('I heard: ' + cmd + '. Try saying: start scan, open vision test, or start exercise.');
  }
}

function setLang(lang) {
  localStorage.setItem('eyeLang', lang);
}

function logout() {
  window.location.href = '../index.html';
}

// ─── UTILITY ────────────────────────────────────────────────
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2,'0')}`;
}

function animateValue(el, from, to, duration) {
  let start = null;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    el.textContent = Math.round(from + (to - from) * progress);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
