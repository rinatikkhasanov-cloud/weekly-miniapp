const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const API_BASE = "https://ТВОЙ-ТУННЕЛЬ.trycloudflare.com"; // без слэша на конце

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_LABELS = { Mon: "Пн", Tue: "Вт", Wed: "Ср", Thu: "Чт", Fri: "Пт", Sat: "Сб", Sun: "Вс" };
const TIMES = ["12:00", "16:00", "19:00", "21:00"];

let isCreating = false;
let currentIdempotencyKey = "";
let slotsState = {};
let bestSlotKey = null;

let currentEvent = {
  share_code: "preview",
  title: "Встреча с друзьями",
  event_time: "Пятница, 20:00",
  location: "",
  rsvp: [],
  checklist: [],
};

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2600);
  if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("success");
}

function headers(extra = {}) {
  return { "Content-Type": "application/json", "X-Init-Data": tg.initData || "", ...extra };
}

function switchTab(name) {
  for (const t of ["event", "poster", "slots"]) {
    document.getElementById(`tab-${t}`).style.display = t === name ? "block" : "none";
    document.getElementById(`btn-${t}`).className = t === name ? "" : "sec";
  }
  if (name === "poster") redrawPoster();
  if (name === "slots") loadSlots();
}

async function createEvent() {
  if (isCreating) return;
  const title = document.getElementById("evTitle").value.trim();
  const event_time = document.getElementById("evTime").value.trim();
  const location = document.getElementById("evLocation").value.trim();
  const rawList = document.getElementById("evChecklist").value.trim();
  const checklist = rawList ? rawList.split(",").map((x) => x.trim()).filter(Boolean) : [];

  if (!title || !event_time) {
    toast("Заполни название и время");
    return;
  }

  isCreating = true;
  const btn = document.getElementById("createBtn");
  btn.disabled = true;
  if (!currentIdempotencyKey) {
    currentIdempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  try {
    const res = await fetch(`${API_BASE}/api/events`, {
      method: "POST",
      headers: headers({ "X-Idempotency-Key": currentIdempotencyKey }),
      body: JSON.stringify({ title, event_time, location, checklist }),
    });
    if (!res.ok) {
      toast(`Ошибка создания (${res.status})`);
      return;
    }
    currentEvent = await res.json();
    currentIdempotencyKey = "";
    document.getElementById("evStatus").textContent = `Создано: ${currentEvent.title} · ev:${currentEvent.share_code}`;
    document.getElementById("sendBtn").style.display = "inline-block";
    toast(`Событие создано (ev:${currentEvent.share_code})`);
    redrawPoster();
  } catch {
    toast("Нет связи с API");
  } finally {
    isCreating = false;
    btn.disabled = false;
  }
}

function sendToChat() {
  if (!currentEvent.share_code || currentEvent.share_code === "preview") return;
  const query = `ev:${currentEvent.share_code}`;
  if (tg.switchInlineQuery) {
    tg.switchInlineQuery(query, ["users", "groups", "supergroups"]);
  }
}

function downloadPoster() {
  redrawPoster();
  const canvas = document.getElementById("cardCanvas");
  const url = canvas.toDataURL("image/png");
  const a = document.getElementById("downloadPng");
  a.href = url;
  a.download = `weekly-${currentEvent.share_code}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast("PNG скачан");
}

function scanEventQr() {
  if (!tg.showScanQrPopup) {
    toast("QR-сканер доступен в мобильном Telegram");
    return;
  }
  tg.showScanQrPopup({ text: "Наведи на QR события" }, async (raw) => {
    const code = String(raw || "").trim().replace(/^ev:/i, "");
    tg.closeScanQrPopup();
    if (!code) return true;
    const res = await fetch(`${API_BASE}/api/events/${encodeURIComponent(code)}`, { headers: headers() });
    if (res.ok) {
      currentEvent = await res.json();
      document.getElementById("qrStatus").textContent = `Подставлено: ${currentEvent.title}`;
      document.getElementById("sendBtn").style.display = "inline-block";
      redrawPoster();
      toast("Событие загружено в афишу");
    }
    return true;
  });
}

async function loadSlots() {
  const code = currentEvent.share_code || "default";
  try {
    const res = await fetch(`${API_BASE}/api/events/${encodeURIComponent(code)}/slots`, { headers: headers() });
    if (res.ok) {
      const data = await res.json();
      slotsState = data.slots || {};
      bestSlotKey = data.best_slot || null;
    }
  } catch {}
  renderSlotsGrid();
}

function renderSlotsGrid() {
  const uid = String(tg.initDataUnsafe?.user?.id || "local");
  const grid = document.getElementById("slotsGrid");
  grid.innerHTML = `<div class="cell hdr">Время</div>` + DAYS.map((d) => `<div class="cell hdr">${DAY_LABELS[d]}</div>`).join("");

  for (const t of TIMES) {
    grid.innerHTML += `<div class="cell hdr">${t}</div>`;
    for (const d of DAYS) {
      const key = `${d}_${t}`;
      const state = slotsState[key]?.[uid] || "free";
      const isBest = key === bestSlotKey;
      grid.innerHTML += `
        <div class="cell ${state} ${isBest ? "best" : ""}" onclick="toggleSlot('${key}','${state}')">
          ${state === "busy" ? "🟢" : "🔴"}${isBest ? "★" : ""}
        </div>`;
    }
  }
  document.getElementById("bestSlotText").textContent = bestSlotKey
    ? `★ Идеальный слот: ${bestSlotKey.replace("_", " ")}`
    : "Отметьте слоты — система подсветит лучший";
}

async function toggleSlot(slotKey, prevState) {
  const nextState = prevState === "free" ? "busy" : "free";
  const uid = String(tg.initDataUnsafe?.user?.id || "local");
  slotsState[slotKey] = { ...(slotsState[slotKey] || {}), [uid]: nextState };
  renderSlotsGrid();

  const code = currentEvent.share_code || "default";
  try {
    const res = await fetch(`${API_BASE}/api/events/${encodeURIComponent(code)}/slots`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ slot_key: slotKey, state: nextState }),
    });
    if (res.ok) {
      const data = await res.json();
      slotsState = data.slots || slotsState;
      bestSlotKey = data.best_slot || null;
      renderSlotsGrid();
    }
  } catch {}
}

async function supportStars(stars) {
  try {
    const res = await fetch(`${API_BASE}/api/stars/invoice`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ stars }),
    });
    if (!res.ok) {
      toast("Не удалось создать счёт Stars");
      return;
    }
    const { invoice_link } = await res.json();
    tg.openInvoice(invoice_link, (status) => {
      if (status === "paid") toast("Спасибо за оплату в Stars!");
    });
  } catch {
    toast("Ошибка при открытии Stars");
  }
}

function redrawPoster() {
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
  ctx.fillText(`WEEKLYGO · ev:${currentEvent.share_code}`, 72, 110);

  ctx.fillStyle = fg;
  ctx.font = "800 64px sans-serif";
  ctx.fillText(currentEvent.title || "Встреча", 72, 230);
  ctx.font = "500 40px sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time || "—"}`, 72, 330);
  if (currentEvent.location) ctx.fillText(`Где: ${currentEvent.location}`, 72, 395);
  if (bestSlotKey) {
    ctx.fillStyle = "#facc15";
    ctx.fillText(`★ Лучший слот: ${bestSlotKey.replace("_", " ")}`, 72, 480);
  }
}

redrawPoster();
