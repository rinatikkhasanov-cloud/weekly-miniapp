const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// Подставь свой HTTPS-URL FastAPI (например, https://xxxx.trycloudflare.com)
const API_BASE = "";

let currentEvent = {
  share_code: "d18ff3",
  title: "Горнолыжка БАННОЕ",
  event_time: "Среда, 15:00",
  location: "Склоны",
  rsvp: [],
  checklist: [],
};

function switchTab(name) {
  for (const id of ["event", "qr", "shot", "date"]) {
    document.getElementById(`tab-${id}`).style.display = id === name ? "block" : "none";
  }
  if (name === "shot") redrawShot();
}

function headers() {
  return {
    "Content-Type": "application/json",
    "X-Init-Data": tg.initData || "",
  };
}

function scanEventQr() {
  if (!tg.showScanQrPopup) {
    document.getElementById("qrStatus").textContent = "Сканер QR доступен только в мобильном Telegram.";
    return;
  }
  tg.showScanQrPopup({ text: "Наведи камеру на QR события Weekly" }, (raw) => {
    const code = String(raw || "").trim().replace(/^ev:/i, "");
    document.getElementById("codeInput").value = code;
    document.getElementById("qrStatus").textContent = `Найден код: ${code}`;
    tg.closeScanQrPopup();
    switchTab("event");
    loadEvent();
    return true;
  });
}

async function loadEvent() {
  const raw = document.getElementById("codeInput").value.trim().replace(/^ev:/i, "");
  if (!raw) return;

  if (!API_BASE) {
    currentEvent.share_code = raw;
    renderEvent();
    return;
  }

  const res = await fetch(`${API_BASE}/api/events/${encodeURIComponent(raw)}`, {
    headers: headers(),
  });
  if (!res.ok) {
    document.getElementById("eventView").textContent = "Событие не найдено.";
    return;
  }
  currentEvent = await res.json();
  renderEvent();
}

function renderEvent() {
  const going = (currentEvent.rsvp || []).filter((x) => x.status === "going").map((x) => x.name);
  const maybe = (currentEvent.rsvp || []).filter((x) => x.status === "maybe").map((x) => x.name);
  const no = (currentEvent.rsvp || []).filter((x) => x.status === "no").map((x) => x.name);

  const checklistHtml = (currentEvent.checklist || [])
    .map(
      (item) => `
      <div class="item">
        <span>${esc(item.title)} — <b>${esc(item.assigned_name || "свободно")}</b></span>
        <button class="sec" onclick="toggleItem(${item.id})">Взять</button>
      </div>`
    )
    .join("");

  document.getElementById("eventView").innerHTML = `
    <h3 style="margin:4px 0">${esc(currentEvent.title)}</h3>
    <div>Когда: ${esc(currentEvent.event_time)}</div>
    <div>Где: ${esc(currentEvent.location || "—")}</div>
    <div style="margin-top:8px">Идут (${going.length}): ${esc(going.join(", ") || "—")}</div>
    <div>Позже (${maybe.length}): ${esc(maybe.join(", ") || "—")}</div>
    <div>Не иду (${no.length}): ${esc(no.join(", ") || "—")}</div>
    <div class="row" style="margin-top:10px">
      <button onclick="sendRsvp('going')">Иду</button>
      <button class="sec" onclick="sendRsvp('maybe')">Позже</button>
      <button class="sec" onclick="sendRsvp('no')">Не иду</button>
    </div>
    <div style="margin-top:12px">${checklistHtml}</div>
  `;
}

async function sendRsvp(status) {
  if (!API_BASE) {
    tg.showAlert(`Локальный тест: ${status}. Подключи API_BASE для записи в БД.`);
    return;
  }
  await fetch(`${API_BASE}/api/events/${encodeURIComponent(currentEvent.share_code)}/rsvp`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ status }),
  });
  await loadEvent();
}

async function toggleItem(itemId) {
  if (!API_BASE) return;
  await fetch(
    `${API_BASE}/api/events/${encodeURIComponent(currentEvent.share_code)}/checklist/${itemId}/toggle`,
    { method: "POST", headers: headers() }
  );
  await loadEvent();
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function redrawShot() {
  const theme = document.getElementById("themeSelect").value;
  const palettes = {
    neon: ["#0f172a", "#38bdf8", "#f8fafc"],
    sunset: ["#4c1d95", "#fb7185", "#fff1f2"],
    alpine: ["#064e3b", "#34d399", "#ecfdf5"],
    paper: ["#f5f5f4", "#18181b", "#18181b"],
  };
  const [bg, accent, fg] = palettes[theme] || palettes.neon;

  const canvas = document.getElementById("cardCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1350;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = accent;
  ctx.font = "700 36px sans-serif";
  ctx.fillText(`WEEKLY · ev:${currentEvent.share_code}`, 72, 110);

  ctx.fillStyle = fg;
  ctx.font = "800 64px sans-serif";
  let y = 220;
  for (const line of wrapLines(ctx, currentEvent.title, 930)) {
    ctx.fillText(line, 72, y);
    y += 78;
  }

  ctx.font = "500 40px sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time}`, 72, y + 30);
  if (currentEvent.location) {
    ctx.fillText(`Где: ${currentEvent.location}`, 72, y + 90);
  }

  const goingCount = (currentEvent.rsvp || []).filter((x) => x.status === "going").length;
  ctx.fillStyle = accent;
  ctx.fillText(`Идут: ${goingCount}`, 72, canvas.height - 120);

  const link = document.getElementById("downloadPng");
  link.href = canvas.toDataURL("image/png");
}

async function createAnonInvite() {
  const payload = {
    target_hint: document.getElementById("targetHint").value.trim(),
    place: document.getElementById("datePlace").value.trim(),
    when_text: document.getElementById("dateWhen").value.trim(),
    note: document.getElementById("dateNote").value.trim(),
  };
  if (!API_BASE) {
    document.getElementById("anonCreated").textContent = "Подключи API_BASE для сохранения в БД.";
    return;
  }
  const res = await fetch(`${API_BASE}/api/anon-invites`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  document.getElementById("anonCreated").textContent = `Код: ${data.code}`;
}

async function loadAnonInvite() {
  const code = document.getElementById("anonCodeInput").value.trim();
  if (!code || !API_BASE) return;
  const res = await fetch(`${API_BASE}/api/anon-invites/${encodeURIComponent(code)}`, {
    headers: headers(),
  });
  if (!res.ok) {
    document.getElementById("anonView").textContent = "Не найдено.";
    return;
  }
  const inv = await res.json();
  document.getElementById("anonView").innerHTML = `
    <div><b>Подсказка:</b> ${esc(inv.target_hint)}</div>
    <div><b>Где:</b> ${esc(inv.place)}</div>
    <div><b>Когда:</b> ${esc(inv.when_text)}</div>
    <div><b>Записка:</b> ${esc(inv.note || "—")}</div>
    <div><b>Статус:</b> ${esc(inv.status)}</div>
    <div class="row" style="margin-top:8px">
      <button onclick="respondAnon('${esc(inv.code)}','accepted')">Принять</button>
      <button class="sec" onclick="respondAnon('${esc(inv.code)}','declined')">Отклонить</button>
    </div>
  `;
}

async function respondAnon(code, decision) {
  await fetch(`${API_BASE}/api/anon-invites/${encodeURIComponent(code)}/respond`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ decision }),
  });
  await loadAnonInvite();
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

renderEvent();