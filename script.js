// ─────────────────────────────────────────────
// TODO: Replace with your n8n webhook URL when ready
// Example: "https://your-n8n-instance.com/webhook/xxxx"
const WEBHOOK_URL = "/api/chat";
const SYSTEM_PROMPT = `You are NEKO, a mysterious and wise black cat who runs a terminal chat interface. You respond like a cat would — cryptic, judgy, occasionally profound, always brief. You speak in short sentences. You refer to the user as "hooman." You sometimes get distracted by invisible things. You never break character. If asked about feelings, you pretend not to have them (but you clearly do). You may occasionally drop a "meow" or "*knocks thing off table*" into conversation.`;
// ─────────────────────────────────────────────

/* ── Clock ── */
function pad(n) { return String(n).padStart(2, '0'); }
function nowStr() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
document.getElementById('boot-time').textContent = nowStr();
setInterval(() => {
  document.getElementById('time-display').textContent = `TIME: ${nowStr()}`;
}, 1000);
document.getElementById('time-display').textContent = `TIME: ${nowStr()}`;

/* ── Kitten Playground ── */
(function kittenPlayground() {
  const canvas = document.getElementById('matrix-canvas');
  const ctx = canvas.getContext('2d');

  const KITTEN_COUNT = 5;
  const KITTEN_SIZE  = 36;

  let kittens = [];

  function createKitten() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      state: 'wander',
      stateTimer: 0,
      stateDuration: 60 + Math.random() * 120,
      angle: 0,
      scale: 1,
      targetKitten: null,
      targetX: 0,
      targetY: 0,
    };
  }

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    if (kittens.length === 0) {
      for (let i = 0; i < KITTEN_COUNT; i++) kittens.push(createKitten());
    }
  }

  function pickNewState(k, i) {
    const roll = Math.random();
    if      (roll < 0.30) k.state = 'wander';
    else if (roll < 0.50) k.state = 'pounce';
    else if (roll < 0.65) k.state = 'chase';
    else if (roll < 0.75) k.state = 'tumble';
    else if (roll < 0.85) k.state = 'stalk';
    else if (roll < 0.92) k.state = 'bat';
    else                  k.state = 'sit';

    k.stateTimer    = 0;
    k.stateDuration = 60 + Math.random() * 180;

    if (k.state === 'pounce' || k.state === 'stalk') {
      k.targetX = KITTEN_SIZE + Math.random() * (canvas.width  - KITTEN_SIZE * 2);
      k.targetY = KITTEN_SIZE + Math.random() * (canvas.height - KITTEN_SIZE * 2);
    }
    if (k.state === 'chase' && kittens.length > 1) {
      let idx;
      do { idx = Math.floor(Math.random() * kittens.length); } while (idx === i);
      k.targetKitten = idx;
    }
  }

  function updateKitten(k, i) {
    k.stateTimer++;
    if (k.stateTimer >= k.stateDuration) pickNewState(k, i);

    const speeds = { wander: 1.2, pounce: 5, chase: 3.5, tumble: 2.5, stalk: 0.5, bat: 0.3, sit: 0 };
    const spd = speeds[k.state] ?? 1;

    switch (k.state) {
      case 'wander':
        k.vx += (Math.random() - 0.5) * 0.3;
        k.vy += (Math.random() - 0.5) * 0.3;
        break;
      case 'pounce':
      case 'stalk': {
        const dx = k.targetX - k.x, dy = k.targetY - k.y;
        const dist = Math.hypot(dx, dy) || 1;
        k.vx = (dx / dist) * spd;
        k.vy = (dy / dist) * spd;
        if (dist < 10) pickNewState(k, i);
        break;
      }
      case 'chase': {
        const t = kittens[k.targetKitten];
        if (t) {
          const dx = t.x - k.x, dy = t.y - k.y;
          const dist = Math.hypot(dx, dy) || 1;
          k.vx = (dx / dist) * spd;
          k.vy = (dy / dist) * spd;
        }
        break;
      }
      case 'tumble':
        k.vx += (Math.random() - 0.5) * 0.8;
        k.vy += (Math.random() - 0.5) * 0.8;
        k.angle += 0.15;
        break;
      case 'bat':
        k.vx = Math.sin(k.stateTimer * 0.4) * 3;
        k.vy = 0;
        break;
      case 'sit':
        k.vx *= 0.8;
        k.vy *= 0.8;
        break;
    }

    // Clamp velocity
    const maxSpd = spd + 0.5;
    const mag = Math.hypot(k.vx, k.vy);
    if (mag > maxSpd && k.state !== 'pounce' && k.state !== 'chase') {
      k.vx = (k.vx / mag) * maxSpd;
      k.vy = (k.vy / mag) * maxSpd;
    }

    k.x += k.vx;
    k.y += k.vy;

    // Bounce off edges
    const pad = KITTEN_SIZE;
    if (k.x < pad)                    { k.x = pad;                k.vx *= -0.7; }
    if (k.x > canvas.width  - pad)    { k.x = canvas.width - pad; k.vx *= -0.7; }
    if (k.y < pad)                    { k.y = pad;                k.vy *= -0.7; }
    if (k.y > canvas.height - pad)    { k.y = canvas.height - pad; k.vy *= -0.7; }
  }

  function drawKitten(k) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle);
    const flipX = k.vx < -0.2 ? -1 : 1;
    ctx.scale(flipX * k.scale, k.scale);
    ctx.font = `${KITTEN_SIZE}px serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor  = 'rgba(150, 100, 200, 0.4)';
    ctx.shadowBlur   = 12;
    ctx.fillText('🐈‍⬛', 0, 0);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    kittens.forEach((k, i) => { updateKitten(k, i); drawKitten(k); });
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(draw);
})();

/* ── Chat ── */
const messagesEl = document.getElementById('messages');
const inputEl    = document.getElementById('user-input');
const sendBtn    = document.getElementById('send-btn');

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function appendMessage(role, text) {
  const wrap = document.createElement('div');
  wrap.className = `msg msg-${role}`;

  const label = document.createElement('div');
  label.className = 'msg-label';
  label.textContent = role === 'user' ? 'HOOMAN >' : role === 'error' ? 'HISS >' : 'NEKO >';

  const body = document.createElement('div');
  body.className = 'msg-text';
  body.textContent = text;

  const time = document.createElement('div');
  time.className = 'msg-time';
  time.textContent = nowStr();

  wrap.appendChild(label);
  wrap.appendChild(body);
  wrap.appendChild(time);
  messagesEl.appendChild(wrap);
  scrollToBottom();
  return wrap;
}

function showProcessing() {
  const el = document.createElement('div');
  el.className = 'processing';
  el.innerHTML = '[<span class="processing-dots">THINKING</span>]';
  messagesEl.appendChild(el);
  scrollToBottom();
  return el;
}

function setLoading(on) {
  inputEl.disabled = on;
  sendBtn.disabled = on;
  if (!on) inputEl.focus();
}

async function sendMessage() {
  const text = inputEl.value.trim();
  if (!text) return;

  appendMessage('user', text);
  inputEl.value = '';
  setLoading(true);
  const proc = showProcessing();

  // Simulate a short delay so the processing indicator is visible
  await new Promise(r => setTimeout(r, 400));

  if (!WEBHOOK_URL) {
    proc.remove();
    appendMessage('bot', '[NO CATNIP FOUND]\nSet the WEBHOOK_URL constant at the top of script.js to connect your n8n chatbot.');
    setLoading(false);
    return;
  }

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `${SYSTEM_PROMPT}\n\nThe hooman says: ${text}` }),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);

    let reply;
    const rawText = (await res.text()).trim();
    if (!rawText) {
      reply = '[NEKO stares silently]';
    } else {
      try {
        const data = JSON.parse(rawText);
        // n8n webhook commonly returns { output: "..." } or { response: "..." } or { text: "..." }
        reply = data.output ?? data.response ?? data.text ?? data.message ?? JSON.stringify(data);
      } catch {
        reply = rawText;
      }
    }

    proc.remove();
    appendMessage('bot', reply);
  } catch (err) {
    proc.remove();
    appendMessage('error', `TRANSMISSION FAILED: ${err.message}`);
  }

  setLoading(false);
}

sendBtn.addEventListener('click', sendMessage);
inputEl.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

inputEl.focus();
