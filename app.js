const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const BOT_USERNAME = "weeklygobot";

const startParam = tg.initDataUnsafe?.start_param || "";
const initialCode = startParam.replace(/^ev[_:]/i, "") || "";

let eventData = {
  code: initialCode,
  title: "Встреча с друзьями",
  when: "Пятница, 20:00",
  where: "",
  items: [],
};

function notify(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2400);
}

function showTab(tab) {
  const isEvent = tab === "event";
  document.getElementById("viewEvent").style.display = isEvent ? "block" : "none";
  document.getElementById("viewPoster").style.display = isEvent ? "none" : "block";
  document.getElementById("tabBtnEvent").className = isEvent ? "" : "ghost";
  document.getElementById("tabBtnPoster").className = isEvent ? "ghost" : "";
  if (!isEvent) renderPoster();
}

function applyEvent() {
  eventData.title = document.getElementById("evTitle").value.trim() || "Встреча с друзьями";
  eventData.when = document.getElementById("evTime").value.trim() || "Скоро";
  eventData.where = document.getElementById("evLocation").value.trim();
  eventData.items = document.getElementById("evChecklist").value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  document.getElementById("evStatus").textContent = `Готово: ${eventData.title}`;
  renderPoster();
  notify("Афиша обновлена");
}

function buildShareUrl() {
  const suffix = eventData.code ? `?startapp=ev_${encodeURIComponent(eventData.code)}` : "";
  const link = `https://t.me/${BOT_USERNAME}${suffix}`;
  const lines = [
    eventData.title,
    `Когда: ${eventData.when}`,
    eventData.where ? `Где: ${eventData.where}` : "",
    eventData.items.length ? `Взять: ${eventData.items.join(", ")}` : "",
  ].filter(Boolean).join("\n");
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(lines)}`;
}

function sendToChat() {
  const url = buildShareUrl();
  if (tg.openTelegramLink) {
    tg.openTelegramLink(url);
  } else {
    window.open(url, "_blank");
  }
}

function wrap(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const out = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      out.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) out.push(cur);
  return out;
}

async function makeQr(value, size) {
  const c = document.createElement("canvas");
  if (window.QRCode && typeof window.QRCode.toCanvas === "function") {
    await window.QRCode.toCanvas(c, value, {
      width: size,
      margin: 2,
      color: { dark: "#0b0f19", light: "#ffffff" },
    });
    return c;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(value)}`;
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
  c.width = size;
  c.height = size;
  c.getContext("2d").drawImage(img, 0, 0, size, size);
  return c;
}

const PALETTES = {
  midnight: { bg1: "#1e293b", bg2: "#090d16", accent: "#60a5fa", fg: "#f8fafc", sub: "#cbd5e1", box: "rgba(15,23,42,0.72)" },
  rose:     { bg1: "#4c0519", bg2: "#17070d", accent: "#fb7185", fg: "#fff1f2", sub: "#fecdd3", box: "rgba(23,7,13,0.72)" },
  pine:     { bg1: "#064e3b", bg2: "#051814", accent: "#34d399", fg: "#ecfdf5", sub: "#a7f3d0", box: "rgba(5,24,20,0.72)" },
  sand:     { bg1: "#f5f5f4", bg2: "#e7e5e4", accent: "#1c1917", fg: "#1c1917", sub: "#57534e", box: "rgba(255,255,255,0.78)" },
};

async function renderPoster() {
  const theme = document.getElementById("posterTheme").value;
  const p = PALETTES[theme] || PALETTES.midnight;
  const canvas = document.getElementById("posterCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1350;

  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(1, p.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.fillStyle = p.accent;
  ctx.font = "800 30px Inter, system-ui, sans-serif";
  ctx.fillText("WEEKLYGO", 84, 124);

  ctx.fillStyle = p.fg;
  ctx.font = "800 74px Inter, system-ui, sans-serif";
  let y = 250;
  for (const line of wrap(ctx, eventData.title, 910)) {
    ctx.fillText(line, 84, y);
    y += 88;
  }

  ctx.fillStyle = p.sub;
  ctx.font = "600 40px Inter, system-ui, sans-serif";
  ctx.fillText(`Когда: ${eventData.when}`, 84, y + 36);
  if (eventData.where) ctx.fillText(`Где: ${eventData.where}`, 84, y + 98);
  if (eventData.items.length) {
    ctx.font = "500 34px Inter, system-ui, sans-serif";
    let iy = y + (eventData.where ? 176 : 118);
    for (const line of wrap(ctx, `Взять: ${eventData.items.join(", ")}`, 910)) {
      ctx.fillText(line, 84, iy);
      iy += 46;
    }
  }

  ctx.fillStyle = p.box;
  ctx.beginPath();
  ctx.roundRect(76, 985, 928, 280, 32);
  ctx.fill();

  const qrTarget = eventData.code
    ? `https://t.me/${BOT_USERNAME}?startapp=ev_${eventData.code}`
    : `https://t.me/${BOT_USERNAME}`;

  try {
    const qr = await makeQr(qrTarget, 216);
    ctx.drawImage(qr, 112, 1017, 216, 216);
    document.getElementById("qrHint").textContent = "";
  } catch {
    document.getElementById("qrHint").textContent = "QR не сформирован — проверь сеть.";
  }

  ctx.fillStyle = p.fg;
  ctx.font = "800 38px Inter, system-ui, sans-serif";
  ctx.fillText("Открыть в WeeklyGo", 364, 1102);
  ctx.fillStyle = p.sub;
  ctx.font = "500 28px Inter, system-ui, sans-serif";
  ctx.fillText("Наведи камеру для перехода", 364, 1156);
}

function downloadPoster() {
  const canvas = document.getElementById("posterCanvas");
  canvas.toBlob((blob) => {
    if (!blob) return notify("Ошибка экспорта PNG");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weeklygo-poster.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    notify("PNG сохранён");
  }, "image/png");
}

function scanQr() {
  if (!tg.showScanQrPopup) {
    document.getElementById("qrHint").textContent = "Сканер работает в мобильном Telegram.";
    return;
  }
  tg.showScanQrPopup({ text: "Наведи на QR-код WeeklyGo" }, (raw) => {
    const match = String(raw || "").match(/ev[_:]([a-z0-9]+)/i);
    if (match) {
      eventData.code = match[1];
      document.getElementById("evStatus").textContent = `Загружен код из QR: ${match[1]}`;
      notify("QR распознан");
    } else {
      notify("В QR нет кода события");
    }
    tg.closeScanQrPopup();
    renderPoster();
    return true;
  });
}

renderPoster();
