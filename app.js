const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

let isApplying = false;
let currentEvent = {
  share_code: "preview",
  title: "Встреча с друзьями",
  event_time: "Пятница, 20:00",
  location: "",
  checklist: [],
};

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2400);
  if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("success");
}

function switchTab(name) {
  const isEvent = name === "event";
  document.getElementById("tab-event").style.display = isEvent ? "block" : "none";
  document.getElementById("tab-poster").style.display = isEvent ? "none" : "block";
  document.getElementById("btn-event").className = isEvent ? "" : "sec";
  document.getElementById("btn-poster").className = isEvent ? "sec" : "";
  if (!isEvent) redrawPoster();
}

function normalizeCode(raw) {
  return String(raw || "").trim().replace(/^ev:/i, "") || "preview";
}

function applyEvent() {
  if (isApplying) return;
  isApplying = true;
  const btn = document.getElementById("applyBtn");
  btn.disabled = true;

  try {
    const share_code = normalizeCode(document.getElementById("evCode").value);
    const title = document.getElementById("evTitle").value.trim() || "Встреча с друзьями";
    const event_time = document.getElementById("evTime").value.trim() || "Скоро";
    const location = document.getElementById("evLocation").value.trim();
    const rawList = document.getElementById("evChecklist").value.trim();
    const checklist = rawList ? rawList.split(",").map((x) => x.trim()).filter(Boolean) : [];

    currentEvent = { share_code, title, event_time, location, checklist };
    document.getElementById("evStatus").textContent = `Готово: ${title} · ev:${share_code}`;
    redrawPoster();
    toast("Данные перенесены в афишу");
  } finally {
    isApplying = false;
    btn.disabled = false;
  }
}

function sendToChat() {
  const code = normalizeCode(document.getElementById("evCode").value || currentEvent.share_code);
  const query = code === "preview" ? "" : `ev:${code}`;
  if (tg.switchInlineQuery) {
    tg.switchInlineQuery(query, ["users", "groups", "supergroups"]);
  } else {
    toast("Открой чат и введи @имя_бота");
  }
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
  let y = 230;
  for (const line of wrapLines(ctx, currentEvent.title, 930)) {
    ctx.fillText(line, 72, y);
    y += 78;
  }

  ctx.font = "500 40px sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time}`, 72, y + 30);
  if (currentEvent.location) {
    ctx.fillText(`Где: ${currentEvent.location}`, 72, y + 90);
  }
  if (currentEvent.checklist.length) {
    ctx.fillStyle = accent;
    ctx.fillText(`Взять: ${currentEvent.checklist.join(", ")}`, 72, canvas.height - 140);
  }
}

function downloadPoster() {
  redrawPoster();
  const canvas = document.getElementById("cardCanvas");
  const a = document.getElementById("downloadPng");
  a.href = canvas.toDataURL("image/png");
  a.download = `weekly-${currentEvent.share_code}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast("PNG скачан");
}

function scanEventQr() {
  if (!tg.showScanQrPopup) {
    document.getElementById("qrStatus").textContent = "QR-сканер доступен в мобильном Telegram.";
    return;
  }
  tg.showScanQrPopup({ text: "Наведи на QR события" }, (raw) => {
    const code = normalizeCode(raw);
    tg.closeScanQrPopup();
    document.getElementById("evCode").value = code;
    currentEvent.share_code = code;
    document.getElementById("qrStatus").textContent = `Код из QR: ev:${code}`;
    redrawPoster();
    toast(`Код ev:${code} подставлен`);
    return true;
  });
}

redrawPoster();
