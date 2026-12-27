const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const BOT_LINK = "https://t.me/weeklygobot";

const THEMES = {
  ny_emerald: {
    tag: "НОВОГОДНЕЕ ПРИГЛАШЕНИЕ",
    codeTag: "// new_year_2027",
    bgTop: "#134e3a",
    bgMid: "#09261d",
    bgBot: "#040d0a",
    glowA: "rgba(251, 191, 36, 0.45)",
    glowB: "rgba(244, 63, 94, 0.28)",
    frame: "rgba(253, 224, 71, 0.72)",
    accent: "#fde047",
    title: "#fffbeb",
    body: "#f1f5f9",
    muted: "#cbd5e1",
    panel: "rgba(5, 18, 14, 0.68)",
    bulbColors: ["#fb7185", "#fde047", "#34d399", "#38bdf8", "#f97316"],
  },
  ny_crimson: {
    tag: "ЗИМНИЙ ВЕЧЕР",
    codeTag: "/* winter_velvet */",
    bgTop: "#7f1d1d",
    bgMid: "#3b0712",
    bgBot: "#0d0408",
    glowA: "rgba(253, 224, 71, 0.40)",
    glowB: "rgba(251, 113, 133, 0.38)",
    frame: "rgba(254, 240, 138, 0.68)",
    accent: "#fef08a",
    title: "#fff1f2",
    body: "#ffe4e6",
    muted: "#fecdd3",
    panel: "rgba(24, 5, 12, 0.70)",
    bulbColors: ["#fde047", "#ffffff", "#f59e0b", "#fda4af", "#34d399"],
  },
  ny_midnight: {
    tag: "ПОД БОЙ КУРАНТОВ",
    codeTag: "async fn midnight()",
    bgTop: "#1e3a8a",
    bgMid: "#0f172a",
    bgBot: "#050814",
    glowA: "rgba(56, 189, 248, 0.44)",
    glowB: "rgba(250, 204, 21, 0.35)",
    frame: "rgba(125, 211, 252, 0.68)",
    accent: "#facc15",
    title: "#f8fafc",
    body: "#e2e8f0",
    muted: "#94a3b8",
    panel: "rgba(7, 13, 29, 0.72)",
    bulbColors: ["#38bdf8", "#facc15", "#c084fc", "#f472b6", "#4ade80"],
  },
  rust_3d: {
    tag: "RUST · НОВЫЙ ГОД",
    codeTag: 'println!("2027");',
    bgTop: "#9a3412",
    bgMid: "#431407",
    bgBot: "#0c0705",
    glowA: "rgba(251, 146, 60, 0.48)",
    glowB: "rgba(253, 224, 71, 0.25)",
    frame: "rgba(253, 186, 116, 0.75)",
    accent: "#fdba74",
    title: "#fff7ed",
    body: "#ffedd5",
    muted: "#fed7aa",
    panel: "rgba(20, 9, 5, 0.72)",
    bulbColors: ["#fb923c", "#fde047", "#f87171", "#facc15", "#38bdf8"],
  },
  python_3d: {
    tag: "PYTHON · НОВЫЙ ГОД",
    codeTag: "print('Happy 2027!')",
    bgTop: "#1d4ed8",
    bgMid: "#1e1b4b",
    bgBot: "#090d16",
    glowA: "rgba(250, 204, 21, 0.42)",
    glowB: "rgba(56, 189, 248, 0.40)",
    frame: "rgba(253, 224, 71, 0.70)",
    accent: "#fde047",
    title: "#ffffff",
    body: "#e0e7ff",
    muted: "#c7d2fe",
    panel: "rgba(10, 14, 34, 0.72)",
    bulbColors: ["#fde047", "#38bdf8", "#818cf8", "#34d399", "#f472b6"],
  },
  go_3d: {
    tag: "GO · НОВЫЙ ГОД",
    codeTag: "fmt.Println(2027)",
    bgTop: "#0e7490",
    bgMid: "#083344",
    bgBot: "#04131a",
    glowA: "rgba(103, 232, 249, 0.44)",
    glowB: "rgba(251, 191, 36, 0.28)",
    frame: "rgba(103, 232, 249, 0.72)",
    accent: "#67e8f9",
    title: "#ecfeff",
    body: "#cffafe",
    muted: "#a5f3fc",
    panel: "rgba(4, 20, 28, 0.72)",
    bulbColors: ["#67e8f9", "#fde047", "#34d399", "#f472b6", "#60a5fa"],
  },
  cpp_3d: {
    tag: "C++ · НОВЫЙ ГОД",
    codeTag: "std::cout << 2027;",
    bgTop: "#6d28d9",
    bgMid: "#2e1065",
    bgBot: "#090612",
    glowA: "rgba(192, 132, 252, 0.46)",
    glowB: "rgba(56, 189, 248, 0.32)",
    frame: "rgba(216, 180, 254, 0.72)",
    accent: "#d8b4fe",
    title: "#faf5ff",
    body: "#ede9fe",
    muted: "#ddd6fe",
    panel: "rgba(15, 7, 30, 0.74)",
    bulbColors: ["#c084fc", "#38bdf8", "#fde047", "#fb7185", "#4ade80"],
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
  if (!el) return;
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

function draw3dCube(ctx, cx, cy, size, accent) {
  const s = size * 0.52;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 14;

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx + s, cy - s * 0.38);
  ctx.lineTo(cx, cy + s * 0.24);
  ctx.lineTo(cx - s, cy - s * 0.38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s * 0.38);
  ctx.lineTo(cx, cy + s * 0.24);
  ctx.lineTo(cx, cy + s * 1.18);
  ctx.lineTo(cx - s, cy + s * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#000000";
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.moveTo(cx + s, cy - s * 0.38);
  ctx.lineTo(cx, cy + s * 0.24);
  ctx.lineTo(cx, cy + s * 1.18);
  ctx.lineTo(cx + s, cy + s * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function draw3dOrnaments(ctx, theme, w, h) {
  const rand = seededRandom(20270101);

  const glow1 = ctx.createRadialGradient(w * 0.84, h * 0.18, 20, w * 0.84, h * 0.18, 380);
  glow1.addColorStop(0, theme.glowA);
  glow1.addColorStop(1, "transparent");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(w * 0.15, h * 0.80, 15, w * 0.15, h * 0.80, 360);
  glow2.addColorStop(0, theme.glowB);
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  draw3dCube(ctx, 885, 455, 165, theme.accent);

  const balls = [
    { x: 925, y: 235, r: 74, c: "#ef4444" },
    { x: 820, y: 175, r: 44, c: "#f59e0b" },
    { x: 975, y: 345, r: 30, c: "#10b981" },
  ];
  for (const b of balls) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.48)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 14;
    const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.26, b.c);
    g.addColorStop(1, "#090d16");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 56);
  ctx.quadraticCurveTo(w * 0.5, 116, w - 40, 56);
  ctx.stroke();

  const count = 13;
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const x = 64 + t * (w - 128);
    const y = 4 * (1 - t) * t * 56 + 58;
    const color = theme.bulbColors[i % theme.bulbColors.length];
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 70; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1.6 + rand() * 4.6;
    ctx.globalAlpha = 0.2 + rand() * 0.58;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGlassSheen(ctx, w, h) {
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.03)");
  sheen.addColorStop(0.65, "transparent");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0.06)");
  ctx.fillStyle = sheen;
  roundRectPath(ctx, 56, 118, w - 112, h - 174, 44);
  ctx.fill();
  ctx.restore();
}

function drawInfoPill(ctx, x, y, w, h, label, value, accent, textColor) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  roundRectPath(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = accent;
  ctx.font = "800 22px Inter, system-ui, sans-serif";
  ctx.fillText(label.toUpperCase(), x + 26, y + 36);

  ctx.fillStyle = textColor;
  ctx.font = "700 34px Inter, system-ui, sans-serif";
  const lines = wrapText(ctx, value, w - 52).slice(0, 2);
  ctx.fillText(lines[0] || "", x + 26, y + 78);
  if (lines[1]) {
    ctx.font = "600 28px Inter, system-ui, sans-serif";
    ctx.fillText(lines[1], x + 26, y + 112);
  }
}

async function createQrTile(size) {
  const localCanvas = document.createElement("canvas");
  if (window.QRCode && typeof window.QRCode.toCanvas === "function") {
    try {
      await window.QRCode.toCanvas(localCanvas, BOT_LINK, {
        width: size,
        margin: 2,
        color: { dark: "#07101c", light: "#ffffff" },
        errorCorrectionLevel: "M",
      });
      return localCanvas;
    } catch {
      // Переходим на резервный источник
    }
  }

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(BOT_LINK)}`;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = src;
    });
    localCanvas.width = size;
    localCanvas.height = size;
    localCanvas.getContext("2d").drawImage(img, 0, 0, size, size);
    return localCanvas;
  } catch {
    return null;
  }
}

async function renderPoster() {
  const seq = ++renderSeq;
  const theme = THEMES[state.theme] || THEMES.ny_emerald;
  const canvas = document.getElementById("posterCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, W * 0.45, H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(0.55, theme.bgMid);
  bg.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  draw3dOrnaments(ctx, theme, W, H);

  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  roundRectPath(ctx, 94, 144, W - 150, H - 186, 48);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.58)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = theme.panel;
  roundRectPath(ctx, 56, 118, W - 112, H - 174, 44);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.frame;
  ctx.stroke();
  ctx.restore();

  drawGlassSheen(ctx, W, H);

  ctx.fillStyle = theme.accent;
  ctx.font = "800 28px Inter, system-ui, sans-serif";
  ctx.fillText(theme.tag, 108, 202);

  ctx.fillStyle = theme.muted;
  ctx.font = "600 24px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(theme.codeTag, 108, 240);

  ctx.fillStyle = theme.title;
  ctx.font = "900 72px Inter, system-ui, sans-serif";
  const titleLines = wrapText(ctx, state.title, W - 216).slice(0, 3);
  let y = 340;
  for (const line of titleLines) {
    ctx.fillText(line, 108, y);
    y += 84;
  }

  const lineGrad = ctx.createLinearGradient(108, y, 560, y);
  lineGrad.addColorStop(0, theme.accent);
  lineGrad.addColorStop(1, "transparent");
  ctx.fillStyle = lineGrad;
  roundRectPath(ctx, 108, y + 6, 450, 5, 3);
  ctx.fill();
  y += 42;

  drawInfoPill(ctx, 104, y, W - 208, 108, "Когда", state.when, theme.accent, theme.title);
  y += 126;

  if (state.where) {
    drawInfoPill(ctx, 104, y, W - 208, 128, "Где", state.where, theme.accent, theme.body);
    y += 148;
  }

  if (state.checklist.length) {
    const itemsText = state.checklist.slice(0, 8).map((item) => `• ${item}`).join("   ");
    drawInfoPill(ctx, 104, y, W - 208, 136, "Что взять", itemsText, theme.accent, theme.body);
  }

  const qrBoxY = H - 332;
  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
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
  ctx.fillText("WeeklyGo · отсканируй QR", textX, qrBoxY + 136);
  ctx.fillText("и сохрани приглашение", textX, qrBoxY + 174);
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
    const filename = `weeklygo-${state.theme}.png`;
    const file = new File([blob], filename, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: state.title });
        showToast("Открыто меню сохранения");
        return;
      } catch {
        // Fallback на скачивание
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
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("input", syncFromInputs);
    el.addEventListener("change", syncFromInputs);
  }
}

document.getElementById("btnDownload")?.addEventListener("click", downloadPoster);
renderPoster();
