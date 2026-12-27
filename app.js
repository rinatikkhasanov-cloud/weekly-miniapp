const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const BOT_USERNAME = "weeklygobot";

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
  clearTimeout(window.__t);
  window.__t = setTimeout(() => { el.style.display = "none"; }, 2600);
  if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("success");
}

function normalizeCode(raw) {
  const clean = String(raw || "").trim().replace(/^ev[_:]/i, "");
  return clean || "preview";
}

function switchTab(name) {
  const isEvent = name === "event";
  document.getElementById("tab-event").style.display = isEvent ? "block" : "none";
  document.getElementById("tab-poster").style.display = isEvent ? "none" : "block";
  document.getElementById("btn-event").className = isEvent ? "" : "sec";
  document.getElementById("btn-poster").className = isEvent ? "sec" : "";
  if (!isEvent) redrawPoster();
}

function applyEvent() {
  const share_code = normalizeCode(document.getElementById("evCode").value);
  const title = document.getElementById("evTitle").value.trim() || "Встреча с друзьями";
  const event_time = document.getElementById("evTime").value.trim() || "Скоро";
  const location = document.getElementById("evLocation").value.trim();
  const checklist = document.getElementById("evChecklist").value
    .split(",").map((x) => x.trim()).filter(Boolean);

  currentEvent = { share_code, title, event_time, location, checklist };
  document.getElementById("evStatus").textContent = `Применено: ${title}`;
  redrawPoster();
  toast("Афиша обновлена");
}

function getDeepLink() {
  return `https://t.me/${BOT_USERNAME}?startapp=ev_${currentEvent.share_code}`;
}

function sendToChat() {
  const link = getDeepLink();
  const text = [
    currentEvent.title,
    `Когда: ${currentEvent.event_time}`,
    currentEvent.location ? `Где: ${currentEvent.location}` : "",
    currentEvent.checklist.length ? `Взять: ${currentEvent.checklist.join(", ")}` : "",
  ].filter(Boolean).join("\n");

  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
  if (tg.openTelegramLink) {
    tg.openTelegramLink(shareUrl);
  } else {
    window.open(shareUrl, "_blank");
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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

async function buildQrCanvas(payload, size) {
  const qrCanvas = document.createElement("canvas");
  if (window.QRCode && typeof window.QRCode.toCanvas === "function") {
    await window.QRCode.toCanvas(qrCanvas, payload, {
      width: size,
      margin: 2,
      color: { dark: "#090d16", light: "#ffffff" },
      errorCorrectionLevel: "M",
    });
    return qrCanvas;
  }
  // Резервный источник, если CDN недоступен
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payload)}`;
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
  });
  qrCanvas.width = size;
  qrCanvas.height = size;
  qrCanvas.getContext("2d").drawImage(img, 0, 0, size, size);
  return qrCanvas;
}

function drawThemeBackground(ctx, theme, w, h) {
  const themes = {
    newyear:   { g1: "#0f2e24", g2: "#06130f", accent: "#fbbf24", fg: "#f8fafc", sub: "#a7f3d0", tag: "NEW YEAR" },
    love:      { g1: "#4c0519", g2: "#1f0510", accent: "#fda4af", fg: "#fff1f2", sub: "#fecdd3", tag: "ROMANTIC" },
    cyber:     { g1: "#2e1065", g2: "#090d16", accent: "#38bdf8", fg: "#f8fafc", sub: "#c4b5fd", tag: "SYNTHWAVE" },
    emerald:   { g1: "#064e3b", g2: "#022c22", accent: "#6ee7b7", fg: "#ecfdf5", sub: "#a7f3d0", tag: "FOREST" },
    gold:      { g1: "#292524", g2: "#0c0a09", accent: "#f59e0b", fg: "#fafaf9", sub: "#e7e5e4", tag: "VELVET GOLD" },
    editorial: { g1: "#fafaf9", g2: "#e7e5e4", accent: "#111827", fg: "#111827", sub: "#4b5563", tag: "EDITORIAL" },
  };
  const t = themes[theme] || themes.cyber;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, t.g1);
  grad.addColorStop(1, t.g2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Декоративные световые пятна / рамка
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = t.accent;
  ctx.beginPath();
  ctx.arc(w - 110, 180, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = t.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 3;
  roundRect(ctx, 36, 36, w - 72, h - 72, 44);
  ctx.stroke();
  ctx.globalAlpha = 1;

  return t;
}

async function redrawPoster() {
  const theme = document.getElementById("themeSelect").value;
  const canvas = document.getElementById("cardCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1350;

  const t = drawThemeBackground(ctx, theme, canvas.width, canvas.height);

  // Бейдж стиля
  ctx.fillStyle = t.accent;
  ctx.font = "800 28px system-ui, sans-serif";
  ctx.fillText(`WEEKLYGO · ${t.tag}`, 84, 128);

  // Заголовок
  ctx.fillStyle = t.fg;
  ctx.font = "800 72px system-ui, sans-serif";
  let y = 250;
  for (const line of wrapLines(ctx, currentEvent.title, 910)) {
    ctx.fillText(line, 84, y);
    y += 86;
  }

  // Детали
  ctx.fillStyle = t.sub;
  ctx.font = "600 40px system-ui, sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time}`, 84, y + 36);
  if (currentEvent.location) {
    ctx.fillText(`Где: ${currentEvent.location}`, 84, y + 98);
  }
  if (currentEvent.checklist.length) {
    ctx.font = "500 34px system-ui, sans-serif";
    let cy = y + (currentEvent.location ? 176 : 118);
    for (const line of wrapLines(ctx, `Взять: ${currentEvent.checklist.join(", ")}`, 910)) {
      ctx.fillText(line, 84, cy);
      cy += 46;
    }
  }

  // Нижний блок с реальным QR
  ctx.fillStyle = theme === "editorial" ? "rgba(17,24,39,0.06)" : "rgba(0,0,0,0.35)";
  roundRect(ctx, 76, 975, 928, 290, 32);
  ctx.fill();

  try {
    const qrCanvas = await buildQrCanvas(getDeepLink(), 224);
    ctx.drawImage(qrCanvas, 108, 1008, 224, 224);
    document.getElementById("qrStatus").textContent = "";
  } catch {
    document.getElementById("qrStatus").textContent = "QR не загрузился — проверь интернет.";
  }

  ctx.fillStyle = t.fg;
  ctx.font = "800 38px system-ui, sans-serif";
  ctx.fillText("Открыть в WeeklyGo", 368, 1090);
  ctx.fillStyle = t.sub;
  ctx.font = "500 28px system-ui, sans-serif";
  ctx.fillText("Наведи камеру или открой в боте", 368, 1145);
}

async function downloadPoster() {
  await redrawPoster();
  const canvas = document.getElementById("cardCanvas");
  canvas.toBlob(async (blob) => {
    if (!blob) return toast("Не удалось собрать PNG");
    const file = new File([blob], `weeklygo-${currentEvent.share_code}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: currentEvent.title });
        return toast("Открыто меню сохранения");
      } catch {}
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("PNG сохранён");
  }, "image/png");
}

function scanEventQr() {
  if (!tg.showScanQrPopup) {
    document.getElementById("qrStatus").textContent = "Сканер доступен в мобильном Telegram.";
    return;
  }
  tg.showScanQrPopup({ text: "Наведи на QR-код WeeklyGo" }, (raw) => {
    const match = String(raw || "").match(/ev[_:]([a-z0-9]+)/i);
    const code = match ? match[1] : normalizeCode(raw);
    tg.closeScanQrPopup();
    document.getElementById("evCode").value = code;
    currentEvent.share_code = code;
    redrawPoster();
    toast("Событие загружено");
    return true;
  });
}

function openStars() {
  if (tg.openTelegramLink) {
    tg.openTelegramLink(`https://t.me/${BOT_USERNAME}?start=stars`);
  }
}

redrawPoster();
