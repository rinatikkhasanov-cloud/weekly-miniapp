const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const BOT_LINK = "https://t.me/weeklygobot";

const THEMES = {
  y2k_holo: {
    mode: "y2k",
    tag: "GLOW UP · Y2K",
    subtitle: "Перламутр, хром и звёзды",
    bgA: "#a5b4fc",
    bgB: "#f0abfc",
    bgC: "#fde047",
    cardBg: "rgba(255, 255, 255, 0.78)",
    frame: "#ffffff",
    accent: "#7c3aed",
    pillBg: "rgba(255, 255, 255, 0.92)",
    title: "#0f172a",
    body: "#1e293b",
    muted: "#475569",
  },
  bot_gloss: {
    mode: "gloss",
    tag: "FRIENDLY ASSISTANT · 3D",
    subtitle: "Глянец, неон и контраст",
    bgA: "#10b981",
    bgB: "#065f46",
    bgC: "#052e16",
    cardBg: "#f8fafc",
    frame: "#34d399",
    accent: "#ec4899",
    pillBg: "#ffffff",
    title: "#0f172a",
    body: "#1e293b",
    muted: "#475569",
  },
  clay_party: {
    mode: "clay",
    tag: "SOFT 3D · INVITE",
    subtitle: "Тактильные облака и дуги",
    bgA: "#6366f1",
    bgB: "#3730a3",
    bgC: "#1e1b4b",
    cardBg: "rgba(255, 255, 255, 0.14)",
    frame: "#fde047",
    accent: "#f472b6",
    pillBg: "rgba(255, 255, 255, 0.16)",
    title: "#ffffff",
    body: "#e0e7ff",
    muted: "#c7d2fe",
  },
  ny_emerald: {
    mode: "new_year",
    tag: "НОВОГОДНЕЕ ПРИГЛАШЕНИЕ",
    subtitle: "Огни, ёлка и зимняя магия",
    bgA: "#14532d",
    bgB: "#09261d",
    bgC: "#040d0a",
    cardBg: "rgba(5, 18, 14, 0.72)",
    frame: "#fde047",
    accent: "#fde047",
    pillBg: "rgba(255, 255, 255, 0.12)",
    title: "#fffbeb",
    body: "#f1f5f9",
    muted: "#cbd5e1",
  },
};

const state = {
  title: "Встреча с друзьями",
  when: "Пятница, 20:00",
  where: "",
  checklist: [],
  theme: "y2k_holo",
};

let renderSeq = 0;

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => { el.style.display = "none"; }, 2400);
  tg?.HapticFeedback?.notificationOccurred("success");
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const test = `${cur} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) cur = test;
    else { lines.push(cur); cur = words[i]; }
  }
  lines.push(cur);
  return lines;
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i += 1) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawClayCloud(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-34, 6, 26, 0, Math.PI * 2);
  ctx.arc(0, -10, 34, 0, Math.PI * 2);
  ctx.arc(36, 6, 26, 0, Math.PI * 2);
  ctx.roundRect(-42, 4, 84, 28, 14);
  ctx.fill();
  ctx.restore();
}

function drawThemeArt(ctx, theme, w, h) {
  if (theme.mode === "y2k") {
    const holo = ctx.createLinearGradient(0, 0, w, h);
    holo.addColorStop(0, "#bae6fd");
    holo.addColorStop(0.35, "#f5d0fe");
    holo.addColorStop(0.7, "#fbcfe8");
    holo.addColorStop(1, "#fef08a");
    ctx.fillStyle = holo;
    ctx.fillRect(0, 0, w, h);

    // Звёздочки Y2K
    drawStar(ctx, 130, 150, 4, 34, 10, "rgba(255,255,255,0.85)");
    drawStar(ctx, 940, 210, 4, 42, 12, "rgba(255,255,255,0.85)");
    drawStar(ctx, 910, 910, 4, 28, 8, "rgba(124,58,237,0.45)");
  } else if (theme.mode === "gloss") {
    const g = ctx.createRadialGradient(w * 0.5, 180, 40, w * 0.5, 420, 920);
    g.addColorStop(0, theme.bgA);
    g.addColorStop(0.55, theme.bgB);
    g.addColorStop(1, theme.bgC);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = "#ec4899";
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(890, 240, 135, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (theme.mode === "clay") {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, theme.bgA);
    g.addColorStop(0.55, theme.bgB);
    g.addColorStop(1, theme.bgC);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Радужные 3D-дуги
    const arcColors = ["#fb7185", "#fde047", "#34d399", "#38bdf8"];
    arcColors.forEach((c, idx) => {
      ctx.save();
      ctx.strokeStyle = c;
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(860, 280, 165 - idx * 20, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.restore();
    });
    drawClayCloud(ctx, 730, 275, 1.0, "#ffffff");
    drawClayCloud(ctx, 975, 290, 0.85, "#fbcfe8");
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, theme.bgA);
    g.addColorStop(0.55, theme.bgB);
    g.addColorStop(1, theme.bgC);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const bulbs = ["#fb7185", "#fde047", "#34d399", "#38bdf8", "#f97316"];
    for (let i = 0; i < 12; i += 1) {
      const x = 90 + i * 82;
      const y = 76 + Math.sin(i * 0.6) * 18;
      ctx.fillStyle = bulbs[i % bulbs.length];
      ctx.beginPath();
      ctx.ellipse(x, y, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

async function createQrTile(size) {
  const c = document.createElement("canvas");
  if (window.QRCode && typeof window.QRCode.toCanvas === "function") {
    try {
      await window.QRCode.toCanvas(c, BOT_LINK, {
        width: size,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
        errorCorrectionLevel: "M",
      });
      return c;
    } catch {}
  }
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(BOT_LINK)}`;
    });
    c.width = size;
    c.height = size;
    c.getContext("2d").drawImage(img, 0, 0, size, size);
    return c;
  } catch {
    return null;
  }
}

function drawPill(ctx, x, y, w, h, label, value, theme) {
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.18)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = theme.pillBg;
  roundRect(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = theme.accent;
  ctx.font = "800 22px Inter, system-ui, sans-serif";
  ctx.fillText(label.toUpperCase(), x + 26, y + 36);

  ctx.fillStyle = theme.title;
  ctx.font = "700 34px Inter, system-ui, sans-serif";
  const lines = wrapText(ctx, value, w - 52).slice(0, 2);
  ctx.fillText(lines[0] || "", x + 26, y + 78);
  if (lines[1]) {
    ctx.font = "600 28px Inter, system-ui, sans-serif";
    ctx.fillText(lines[1], x + 26, y + 112);
  }
}

async function renderPoster() {
  const seq = ++renderSeq;
  const theme = THEMES[state.theme] || THEMES.y2k_holo;
  const canvas = document.getElementById("posterCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  drawThemeArt(ctx, theme, W, H);

  // Главная стеклянная/глянцевая карточка
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.35)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = theme.cardBg;
  roundRect(ctx, 64, 124, W - 128, H - 188, 48);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = theme.frame;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = theme.accent;
  ctx.font = "900 28px Inter, system-ui, sans-serif";
  ctx.fillText(theme.tag, 114, 204);

  ctx.fillStyle = theme.muted;
  ctx.font = "600 25px Inter, system-ui, sans-serif";
  ctx.fillText(theme.subtitle, 114, 244);

  ctx.fillStyle = theme.title;
  ctx.font = "900 72px Inter, system-ui, sans-serif";
  const lines = wrapText(ctx, state.title, W - 228).slice(0, 3);
  let y = 342;
  for (const line of lines) {
    ctx.fillText(line, 114, y);
    y += 84;
  }

  y += 22;
  drawPill(ctx, 112, y, W - 224, 108, "Когда", state.when, theme);
  y += 126;

  if (state.where) {
    drawPill(ctx, 112, y, W - 224, 128, "Где", state.where, theme);
    y += 148;
  }

  if (state.checklist.length) {
    const text = state.checklist.slice(0, 8).map((item) => `• ${item}`).join("   ");
    drawPill(ctx, 112, y, W - 224, 136, "Что взять", text, theme);
  }

  // QR-блок
  const qrY = H - 336;
  ctx.fillStyle = theme.pillBg;
  roundRect(ctx, 112, qrY, W - 224, 224, 30);
  ctx.fill();

  const qr = await createQrTile(176);
  if (seq !== renderSeq) return;

  if (qr) {
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 136, qrY + 24, 176, 176, 18);
    ctx.fill();
    ctx.drawImage(qr, 142, qrY + 30, 164, 164);
  }

  const tx = qr ? 344 : 144;
  ctx.fillStyle = theme.title;
  ctx.font = "800 36px Inter, system-ui, sans-serif";
  ctx.fillText("Открыть WeeklyGo", tx, qrY + 86);
  ctx.fillStyle = theme.muted;
  ctx.font = "500 28px Inter, system-ui, sans-serif";
  ctx.fillText("Сохрани карточку", tx, qrY + 136);
  ctx.fillText("и поделись с друзьями", tx, qrY + 174);
}

function syncFromInputs() {
  state.title = document.getElementById("evTitle").value.trim() || "Встреча с друзьями";
  state.when = document.getElementById("evTime").value.trim() || "Пятница, 20:00";
  state.where = document.getElementById("evLocation").value.trim();
  state.checklist = document
    .getElementById("evChecklist")
    .value.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  state.theme = document.getElementById("posterTheme").value;
  renderPoster();
}

async function downloadPoster() {
  syncFromInputs();
  await renderPoster();

  const canvas = document.getElementById("posterCanvas");
  canvas.toBlob(async (blob) => {
    if (!blob) return showToast("Не удалось собрать PNG");
    const filename = `weeklygo-${state.theme}.png`;
    const file = new File([blob], filename, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: state.title });
        showToast("Открыто меню сохранения");
        return;
      } catch {}
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("Карточка скачана");
  }, "image/png");
}

for (const id of ["evTitle", "evTime", "evLocation", "evChecklist", "posterTheme"]) {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("input", syncFromInputs);
    el.addEventListener("change", syncFromInputs);
  }
}

document.getElementById("btnDownload")?.addEventListener("click", downloadPoster);
renderPoster();
