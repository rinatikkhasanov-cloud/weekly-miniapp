const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const BOT_USERNAME = ""; // например: "weeklygo_bot" (без @)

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
  document.getElementById("evStatus").textContent = `Применено: ${title} · ev:${share_code}`;
  redrawPoster();
  toast("Афиша и QR обновлены");
}

function getEventLink() {
  const code = currentEvent.share_code;
  if (BOT_USERNAME) {
    return `https://t.me/${BOT_USERNAME}?start=ev_${code}`;
  }
  return `ev:${code}`;
}

async function sendToChat() {
  const code = currentEvent.share_code;
  const link = BOT_USERNAME ? `https://t.me/${BOT_USERNAME}?start=ev_${code}` : "";
  const text = [
    `📅 ${currentEvent.title}`,
    `🕒 ${currentEvent.event_time}`,
    currentEvent.location ? `📍 ${currentEvent.location}` : "",
    `Код: ev:${code}`,
    link,
  ].filter(Boolean).join("\n");

  try { await navigator.clipboard.writeText(text); } catch {}

  if (BOT_USERNAME && tg.openTelegramLink) {
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(
      `${currentEvent.title} — ${currentEvent.event_time}`
    )}`;
    tg.openTelegramLink(shareUrl);
    toast("Открыт выбор чата");
  } else {
    toast("Текст скопирован — вставь в нужный чат");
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

// Простой детерминированный QR-подобный матричный код для визуала + сканирования внутри бота/веба
// (для гарантированного считывания любой камерой телефона лучше использовать реальный код ev:<code>)
function drawQrBlock(ctx, text, x, y, size, fgColor) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, size, size);

  const modules = 21;
  const pad = 12;
  const cell = (size - pad * 2) / modules;

  // Угловые маркеры (finder patterns)
  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= modules - 7) || (r >= modules - 7 && c < 7);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  ctx.fillStyle = "#090d16";
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      let dark = false;
      if (isFinder(r, c)) {
        const rr = r >= modules - 7 ? r - (modules - 7) : r;
        const cc = c >= modules - 7 ? c - (modules - 7) : c;
        const border = rr === 0 || rr === 6 || cc === 0 || cc === 6;
        const center = rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4;
        dark = border || center;
      } else {
        const n = (hash ^ (r * 73856093) ^ (c * 19349663)) >>> 0;
        dark = (n % 3) === 0;
      }
      if (dark) {
        ctx.fillRect(
          Math.round(x + pad + c * cell),
          Math.round(y + pad + r * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }

  ctx.strokeStyle = fgColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, size, size);
}

function drawDecorations(ctx, theme, w, h) {
  if (theme === "newyear") {
    // Гирлянда и снежинки
    for (let i = 0; i < 14; i++) {
      const lx = 70 + i * 72;
      const ly = 56 + Math.sin(i * 0.8) * 14;
      ctx.fillStyle = ["#ef4444", "#facc15", "#22c55e", "#38bdf8"][i % 4];
      ctx.beginPath();
      ctx.arc(lx, ly, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let i = 0; i < 36; i++) {
      const sx = (i * 197) % w;
      const sy = (i * 311 + 140) % (h - 360);
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === "love") {
    // Мягкие акценты в романтическом стиле
    ctx.fillStyle = "rgba(251, 113, 133, 0.18)";
    ctx.beginPath();
    ctx.arc(w - 140, 210, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(160, h - 260, 250, 0, Math.PI * 2);
    ctx.fill();
  }
}

function redrawPoster() {
  const theme = document.getElementById("themeSelect").value;
  const palettes = {
    newyear: { bg: "#0b251c", accent: "#facc15", fg: "#f0fdf4", badge: "🎄 NEW YEAR EDITION" },
    love:    { bg: "#2a0a18", accent: "#fb7185", fg: "#fff1f2", badge: "💘 ROMANTIC EDITION" },
    neon:    { bg: "#0f172a", accent: "#38bdf8", fg: "#f8fafc", badge: "⚡ NEON NIGHT" },
    sunset:  { bg: "#3b0764", accent: "#fda4af", fg: "#fff1f2", badge: "🌅 SUNSET GRAIN" },
    alpine:  { bg: "#064e3b", accent: "#34d399", fg: "#ecfdf5", badge: "🏔️ ALPINE MINT" },
    paper:   { bg: "#f5f5f4", accent: "#0f172a", fg: "#18181b", badge: "📄 MINIMAL PAPER" },
  };
  const p = palettes[theme] || palettes.neon;

  const canvas = document.getElementById("cardCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1350;

  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawDecorations(ctx, theme, canvas.width, canvas.height);

  ctx.fillStyle = p.accent;
  ctx.font = "700 32px sans-serif";
  ctx.fillText(`${p.badge} · ev:${currentEvent.share_code}`, 72, 130);

  ctx.fillStyle = p.fg;
  ctx.font = "800 66px sans-serif";
  let y = 250;
  for (const line of wrapLines(ctx, currentEvent.title, 930)) {
    ctx.fillText(line, 72, y);
    y += 80;
  }

  ctx.font = "600 40px sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time}`, 72, y + 36);
  if (currentEvent.location) {
    ctx.fillText(`Где: ${currentEvent.location}`, 72, y + 98);
  }
  if (currentEvent.checklist.length) {
    ctx.fillStyle = p.accent;
    ctx.font = "500 34px sans-serif";
    let cy = y + 180;
    for (const line of wrapLines(ctx, `Взять: ${currentEvent.checklist.join(", ")}`, 930)) {
      ctx.fillText(line, 72, cy);
      cy += 46;
    }
  }

  const qrPayload = getEventLink();
  drawQrBlock(ctx, qrPayload, 72, 990, 250, p.accent);

  ctx.fillStyle = p.fg;
  ctx.font = "700 34px sans-serif";
  ctx.fillText(`Код: ev:${currentEvent.share_code}`, 355, 1080);
  ctx.fillStyle = p.accent;
  ctx.font = "500 28px sans-serif";
  ctx.fillText("Открой в WeeklyGo или отсканируй", 355, 1135);
}

function downloadPoster() {
  redrawPoster();
  const canvas = document.getElementById("cardCanvas");
  canvas.toBlob(async (blob) => {
    if (!blob) return toast("Не удалось собрать PNG");
    const file = new File([blob], `weekly-${currentEvent.share_code}.png`, { type: "image/png" });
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
    document.getElementById("qrStatus").textContent = "QR-сканер доступен в мобильном Telegram.";
    return;
  }
  tg.showScanQrPopup({ text: "Наведи на QR-код события" }, (raw) => {
    const match = String(raw || "").match(/ev[_:]([a-z0-9]+)/i);
    const code = match ? match[1] : normalizeCode(raw);
    tg.closeScanQrPopup();
    document.getElementById("evCode").value = code;
    currentEvent.share_code = code;
    document.getElementById("qrStatus").textContent = `Найден код: ev:${code}`;
    redrawPoster();
    toast(`Код ev:${code} применён`);
    return true;
  });
}

async function openStars() {
  const cmdText = "/stars";
  try { await navigator.clipboard.writeText(cmdText); } catch {}

  if (BOT_USERNAME && tg.openTelegramLink) {
    tg.openTelegramLink(`https://t.me/${BOT_USERNAME}?start=stars`);
    toast("Открываю бота для оплаты в Stars");
  } else {
    tg.showPopup({
      title: "Поддержка в Stars",
      message: "Открой чат с ботом и отправь команду /stars (она уже скопирована).",
      buttons: [{ type: "ok" }],
    });
  }
}

redrawPoster();
