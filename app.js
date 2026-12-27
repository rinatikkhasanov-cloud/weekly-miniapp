const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const BOT_LINK = "https://t.me/weeklygobot";

const THEMES = {
  ny_emerald: {
    tag: "НОВОГОДНЕЕ ПРИГЛАШЕНИЕ",
    bgTop: "#134e3a",
    bgMid: "#09261d",
    bgBot: "#040d0a",
    glowA: "rgba(251, 191, 36, 0.42)",
    glowB: "rgba(244, 63, 94, 0.26)",
    frame: "rgba(253, 224, 71, 0.65)",
    accent: "#fde047",
    title: "#fffbeb",
    body: "#e2e8f0",
    muted: "#cbd5e1",
    panel: "rgba(4, 15, 11, 0.68)",
    bulbColors: ["#fb7185", "#fde047", "#34d399", "#38bdf8", "#f97316"],
  },
  ny_crimson: {
    tag: "ЗИМНИЙ ВЕЧЕР",
    bgTop: "#6b1128",
    bgMid: "#2c0814",
    bgBot: "#0d0408",
    glowA: "rgba(253, 224, 71, 0.36)",
    glowB: "rgba(251, 113, 133, 0.35)",
    frame: "rgba(254, 240, 138, 0.62)",
    accent: "#fef08a",
    title: "#fff1f2",
    body: "#ffe4e6",
    muted: "#fecdd3",
    panel: "rgba(20, 5, 11, 0.70)",
    bulbColors: ["#fde047", "#ffffff", "#f59e0b", "#fda4af", "#34d399"],
  },
  ny_midnight: {
    tag: "ПОД БОЙ КУРАНТОВ",
    bgTop: "#1d356b",
    bgMid: "#0d1630",
    bgBot: "#050814",
    glowA: "rgba(56, 189, 248, 0.38)",
    glowB: "rgba(250, 204, 21, 0.32)",
    frame: "rgba(125, 211, 252, 0.62)",
    accent: "#facc15",
    title: "#f8fafc",
    body: "#e2e8f0",
    muted: "#94a3b8",
    panel: "rgba(7, 12, 26, 0.72)",
    bulbColors: ["#38bdf8", "#facc15", "#c084fc", "#f472b6", "#4ade80"],
  },
  ny_frost: {
    tag: "МОРОЗНАЯ СКАЗКА",
    bgTop: "#164e63",
    bgMid: "#0b2533",
    bgBot: "#041018",
    glowA: "rgba(186, 230, 253, 0.38)",
    glowB: "rgba(251, 191, 36, 0.24)",
    frame: "rgba(224, 242, 254, 0.65)",
    accent: "#fde68a",
    title: "#ffffff",
    body: "#e0f2fe",
    muted: "#bae6fd",
    panel: "rgba(5, 18, 28, 0.68)",
    bulbColors: ["#e0f2fe", "#fde68a", "#7dd3fc", "#f9a8d4", "#6ee7b7"],
  },
};

const state = {
  title: "Новогодняя встреча",
  when: "31 декабря, 22:00",
  where: "",
  checklist: [],
  theme: "ny_emerald",
};

let renderSeq = 0;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.style.display = "none";
  }, 2400);
  tg?.HapticFeedback?.notificationOccurred("success");
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function draw3dOrnaments(ctx, theme, w, h) {
  const rand = seededRandom(20261231);

  // Объемные световые сферы на фоне
  const glow1 = ctx.createRadialGradient(w * 0.82, h * 0.2, 20, w * 0.82, h * 0.2, 360);
  glow1.addColorStop(0, theme.glowA);
  glow1.addColorStop(1, "transparent");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(w * 0.16, h * 0.78, 10, w * 0.16, h * 0.78, 340);
  glow2.addColorStop(0, theme.glowB);
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  // 3D-шары в правом верхнем углу
  const balls = [
    { x: 910, y: 240, r: 78, c: "#ef4444" },
    { x: 810, y: 175, r: 46, c: "#f59e0b" },
    { x: 965, y: 365, r: 34, c: "#10b981" },
  ];
  for (const b of balls) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 14;
    const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.25, b.c);
    g.addColorStop(1, "#090d16");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Гирлянда сверху
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 58);
  ctx.quadraticCurveTo(w * 0.5, 118, w - 40, 58);
  ctx.stroke();

  const count = 13;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const x = 64 + t * (w - 128);
    const y = 4 * (1 - t) * t * 56 + 60;
    const color = theme.bulbColors[i % theme.bulbColors.length];
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Снежинки / искры
  ctx.save();
  for (let i = 0; i < 65; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1.5 + rand() * 4.5;
    ctx.globalAlpha = 0.18 + rand() * 0.55;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

async function createQrTile(size) {
  const canvas = document.createElement("canvas");
  if (window.QRCode && typeof window.QRCode.toCanvas === "function") {
    await window.QRCode.toCanvas(canvas, BOT_LINK, {
      width: size,
      margin: 2,
      color: { dark: "#07111a", light: "#ffffff" },
      errorCorrectionLevel: "M",
    });
    return canvas;
  }
  return null;
}

async function renderPoster() {
  const seq = ++renderSeq;
  const theme = THEMES[state.theme] || THEMES.ny_emerald;
  const canvas = document.getElementById("posterCanvas");
  const ctx = canvas.getContext("2d");

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  // Базовый градиент
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(0.55, theme.bgMid);
  bg.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  draw3dOrnaments(ctx, theme, W, H);

  // Задняя 3D-пластина для глубины
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
  roundRectPath(ctx, 92, 142, W - 148, H - 184, 48);
  ctx.fill();
  ctx.restore();

  // Основная стеклянная карточка
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = theme.panel;
  roundRectPath(ctx, 56, 118, W - 112, H - 174, 44);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.frame;
  ctx.stroke();
  ctx.restore();

  // Верхний лейбл
  ctx.fillStyle = theme.accent;
  ctx.font = "800 28px Inter, system-ui, sans-serif";
  ctx.fillText(theme.tag, 108, 202);

  // Заголовок
  ctx.fillStyle = theme.title;
  ctx.font = "900 72px Inter, system-ui, sans-serif";
  const titleLines = wrapText(ctx, state.title, W - 216).slice(0, 3);
  let y = 315;
  for (const line of titleLines) {
    ctx.fillText(line, 108, y);
    y += 84;
  }

  // Золотой разделитель
  const lineGrad = ctx.createLinearGradient(108, y, 520, y);
  lineGrad.addColorStop(0, theme.accent);
  lineGrad.addColorStop(1, "transparent");
  ctx.fillStyle = lineGrad;
  roundRectPath(ctx, 108, y + 6, 420, 5, 3);
  ctx.fill();
  y += 62;

  // Дата и место
  ctx.fillStyle = theme.body;
  ctx.font = "700 40px Inter, system-ui, sans-serif";
  ctx.fillText(`Когда: ${state.when}`, 108, y);
  y += 64;

  if (state.where) {
    ctx.fillStyle = theme.muted;
    ctx.font = "600 36px Inter, system-ui, sans-serif";
    for (const line of wrapText(ctx, `Где: ${state.where}`, W - 216).slice(0, 2)) {
      ctx.fillText(line, 108, y);
      y += 50;
    }
    y += 14;
  }

  // Чек-лист
  if (state.checklist.length) {
    ctx.fillStyle = theme.accent;
    ctx.font = "800 28px Inter, system-ui, sans-serif";
    ctx.fillText("ЧТО ВЗЯТЬ С СОБОЙ", 108, y);
    y += 48;

    ctx.fillStyle = theme.body;
    ctx.font = "500 34px Inter, system-ui, sans-serif";
    const itemsText = state.checklist.slice(0, 8).map((item) => `• ${item}`).join("   ");
    for (const line of wrapText(ctx, itemsText, W - 216).slice(0, 4)) {
      ctx.fillText(line, 108, y);
      y += 46;
    }
  }

  // Нижний блок с QR
  const qrBoxY = H - 332;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  roundRectPath(ctx, 104, qrBoxY, W - 208, 224, 30);
  ctx.fill();

  const qrTile = await createQrTile(176);
  if (seq !== renderSeq) return;

  if (qrTile) {
    ctx.fillStyle = "#ffffff";
    roundRectPath(ctx, 128, qrBoxY + 24, 176, 176, 18);
    ctx.fill();
    ctx.drawImage(qrTile, 134, qrBoxY + 30, 164, 164);
  }

  const textX = qrTile ? 336 : 136;
  ctx.fillStyle = theme.title;
  ctx.font = "800 36px Inter, system-ui, sans-serif";
  ctx.fillText("С Новым годом!", textX, qrBoxY + 86);
  ctx.fillStyle = theme.muted;
  ctx.font = "500 28px Inter, system-ui, sans-serif";
  ctx.fillText("WeeklyGo · сохрани открытку", textX, qrBoxY + 136);
  ctx.fillText("и отправь друзьям", textX, qrBoxY + 174);
}

function syncFromInputs() {
  state.title = document.getElementById("evTitle").value.trim() || "Новогодняя встреча";
  state.when = document.getElementById("evTime").value.trim() || "31 декабря, 22:00";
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
    if (!blob) {
      showToast("Не удалось собрать PNG");
      return;
    }
    const filename = "weeklygo-new-year.png";
    const file = new File([blob], filename, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: state.title });
        showToast("Открыто меню сохранения");
        return;
      } catch {
        // Если пользователь закрыл шаринг — падаем на скачивание
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("Пригласительное скачано");
  }, "image/png");
}

for (const id of ["evTitle", "evTime", "evLocation", "evChecklist", "posterTheme"]) {
  document.getElementById(id).addEventListener("input", syncFromInputs);
  document.getElementById(id).addEventListener("change", syncFromInputs);
}

document.getElementById("btnDownload").addEventListener("click", downloadPoster);
renderPoster();
