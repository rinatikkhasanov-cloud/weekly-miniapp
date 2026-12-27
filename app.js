const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const BOT_LINK = "https://t.me/weeklygobot";

const THEMES = {
  ny_emerald: {
    mode: "new_year",
    tag: "НОВОГОДНЕЕ ПРИГЛАШЕНИЕ",
    codeTag: "С праздником · 2027",
    bgTop: "#14532d",
    bgMid: "#09261d",
    bgBot: "#040d0a",
    glowA: "rgba(253, 224, 71, 0.48)",
    glowB: "rgba(251, 113, 133, 0.34)",
    frame: "rgba(253, 224, 71, 0.80)",
    accent: "#fde047",
    title: "#fffbeb",
    body: "#f1f5f9",
    muted: "#cbd5e1",
    panel: "rgba(5, 18, 14, 0.66)",
    bulbColors: ["#fb7185", "#fde047", "#34d399", "#38bdf8", "#f97316"],
  },
  rust_3d: {
    mode: "rust",
    tag: "МЕДНАЯ КУЗНЯ · 3D",
    codeTag: "Rust · объёмная механика",
    bgTop: "#9a3412",
    bgMid: "#431407",
    bgBot: "#0c0705",
    glowA: "rgba(251, 146, 60, 0.50)",
    glowB: "rgba(234, 88, 12, 0.30)",
    frame: "rgba(253, 186, 116, 0.78)",
    accent: "#fdba74",
    title: "#fff7ed",
    body: "#ffedd5",
    muted: "#fed7aa",
    panel: "rgba(20, 9, 5, 0.72)",
  },
  python_3d: {
    mode: "python",
    tag: "КОСМИЧЕСКИЕ ОРБИТЫ · 3D",
    codeTag: "Python · гравитация и свет",
    bgTop: "#1d4ed8",
    bgMid: "#1e1b4b",
    bgBot: "#090d16",
    glowA: "rgba(250, 204, 21, 0.42)",
    glowB: "rgba(56, 189, 248, 0.48)",
    frame: "rgba(125, 211, 252, 0.78)",
    accent: "#fde047",
    title: "#ffffff",
    body: "#e0e7ff",
    muted: "#c7d2fe",
    panel: "rgba(10, 14, 34, 0.72)",
  },
  go_3d: {
    mode: "go",
    tag: "АРХИТЕКТУРА КУБОВ · 3D",
    codeTag: "Go · модульный конструктив",
    bgTop: "#0e7490",
    bgMid: "#083344",
    bgBot: "#04131a",
    glowA: "rgba(103, 232, 249, 0.48)",
    glowB: "rgba(45, 212, 191, 0.32)",
    frame: "rgba(103, 232, 249, 0.78)",
    accent: "#67e8f9",
    title: "#ecfeff",
    body: "#cffafe",
    muted: "#a5f3fc",
    panel: "rgba(4, 20, 28, 0.72)",
  },
  cpp_3d: {
    mode: "cpp",
    tag: "КРИСТАЛЛ ТЕНЕЙ · 3D",
    codeTag: "C++ · геометрия граней",
    bgTop: "#5b21b6",
    bgMid: "#2e1065",
    bgBot: "#090612",
    glowA: "rgba(192, 132, 252, 0.50)",
    glowB: "rgba(56, 189, 248, 0.34)",
    frame: "rgba(216, 180, 254, 0.78)",
    accent: "#d8b4fe",
    title: "#faf5ff",
    body: "#ede9fe",
    muted: "#ddd6fe",
    panel: "rgba(15, 7, 30, 0.74)",
  },
  synth_3d: {
    mode: "synth",
    tag: "НЕОНОВЫЙ ЗАКАТ · 3D",
    codeTag: "Synthwave · перспектива",
    bgTop: "#9d174d",
    bgMid: "#311042",
    bgBot: "#090514",
    glowA: "rgba(244, 114, 182, 0.50)",
    glowB: "rgba(34, 211, 238, 0.40)",
    frame: "rgba(244, 114, 182, 0.78)",
    accent: "#22d3ee",
    title: "#fdf2f8",
    body: "#fbcfe8",
    muted: "#e9d5ff",
    panel: "rgba(14, 7, 28, 0.72)",
  },
};

const state = {
  title: "Встреча с друзьями",
  when: "Пятница, 20:00",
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
  showToast._timer = setTimeout(() => { el.style.display = "none"; }, 2400);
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
    if (ctx.measureText(candidate).width <= maxWidth) current = candidate;
    else { lines.push(current); current = words[i]; }
  }
  lines.push(current);
  return lines;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function draw3dCube(ctx, cx, cy, size, accent, alpha = 0.42) {
  const s = size * 0.52;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 16;

  ctx.fillStyle = accent;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx + s, cy - s * 0.38);
  ctx.lineTo(cx, cy + s * 0.24);
  ctx.lineTo(cx - s, cy - s * 0.38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = alpha * 0.45;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s * 0.38);
  ctx.lineTo(cx, cy + s * 0.24);
  ctx.lineTo(cx, cy + s * 1.18);
  ctx.lineTo(cx - s, cy + s * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#000000";
  ctx.globalAlpha = alpha * 0.72;
  ctx.beginPath();
  ctx.moveTo(cx + s, cy - s * 0.38);
  ctx.lineTo(cx, cy + s * 0.24);
  ctx.lineTo(cx, cy + s * 1.18);
  ctx.lineTo(cx + s, cy + s * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRustGear3d(ctx, cx, cy, r, accent) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = accent;
  ctx.shadowBlur = 26;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 7;
  const teeth = 12;
  ctx.beginPath();
  for (let i = 0; i < teeth; i += 1) {
    const a1 = (i / teeth) * Math.PI * 2;
    const a2 = a1 + 0.14;
    const a3 = a1 + 0.28;
    const rIn = r * 0.78;
    const rOut = r * 1.08;
    if (i === 0) ctx.moveTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
    ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    ctx.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPythonOrbits(ctx, cx, cy, accent) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = accent;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.50;
  ctx.lineWidth = 5;
  for (const rot of [-0.6, 0.55, 1.45]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 195, 68, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(195, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawGoTiles(ctx, w, h, accent) {
  ctx.save();
  const tiles = [
    [735, 150, 155, 155, 30, 0.24],
    [905, 250, 105, 105, 22, 0.18],
    [680, 330, 92, 92, 20, 0.22],
    [805, 455, 145, 86, 20, 0.16],
    [640, 520, 74, 74, 16, 0.26],
  ];
  for (const [x, y, tw, th, rad, al] of tiles) {
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 20;
    ctx.fillStyle = accent;
    ctx.globalAlpha = al;
    roundRectPath(ctx, x, y, tw, th, rad);
    ctx.fill();
  }
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.30;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.28);
  ctx.lineTo(w, h * 0.13);
  ctx.stroke();
  ctx.restore();
}

function drawCppPyramid(ctx, cx, cy, size, accent) {
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 4;
  const base = [
    [cx - size, cy + size * 0.45],
    [cx + size * 0.25, cy + size * 0.88],
    [cx + size, cy + size * 0.15],
    [cx - size * 0.25, cy - size * 0.25],
  ];
  const apex = [cx + size * 0.05, cy - size * 1.05];

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.moveTo(apex[0], apex[1]);
  ctx.lineTo(base[0][0], base[0][1]);
  ctx.lineTo(base[1][0], base[1][1]);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.58;
  ctx.beginPath();
  base.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  for (const [x, y] of base) {
    ctx.beginPath();
    ctx.moveTo(apex[0], apex[1]);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSynthHorizon(ctx, w, h, accent) {
  ctx.save();
  const sunGrad = ctx.createLinearGradient(0, 150, 0, 480);
  sunGrad.addColorStop(0, "#fde047");
  sunGrad.addColorStop(0.5, "#fb7185");
  sunGrad.addColorStop(1, "#7c3aed");
  ctx.fillStyle = sunGrad;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.arc(825, 315, 175, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2.5;
  const horizonY = h * 0.70;
  for (let i = -9; i <= 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 38, horizonY);
    ctx.lineTo(w * 0.5 + i * 175, h);
    ctx.stroke();
  }
  for (let j = 1; j <= 7; j += 1) {
    const y = horizonY + (j * j) * 9.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawThemeDecor(ctx, theme, w, h) {
  const glow1 = ctx.createRadialGradient(w * 0.84, h * 0.18, 20, w * 0.84, h * 0.18, 400);
  glow1.addColorStop(0, theme.glowA);
  glow1.addColorStop(1, "transparent");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(w * 0.15, h * 0.82, 15, w * 0.15, h * 0.82, 380);
  glow2.addColorStop(0, theme.glowB);
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  if (theme.mode === "new_year") {
    const rand = seededRandom(20270101);
    draw3dCube(ctx, 885, 470, 165, theme.accent, 0.34);

    const balls = [
      { x: 925, y: 235, r: 78, c: "#ef4444" },
      { x: 815, y: 175, r: 46, c: "#f59e0b" },
      { x: 975, y: 345, r: 32, c: "#10b981" },
    ];
    for (const b of balls) {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.52)";
      ctx.shadowBlur = 26;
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
    ctx.strokeStyle = "rgba(255, 255, 255, 0.30)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 56);
    ctx.quadraticCurveTo(w * 0.5, 118, w - 40, 56);
    ctx.stroke();

    const count = 14;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const x = 60 + t * (w - 120);
      const y = 4 * (1 - t) * t * 58 + 58;
      const color = theme.bulbColors[i % theme.bulbColors.length];
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y + 12, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    for (let i = 0; i < 75; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 1.6 + rand() * 4.5;
      ctx.globalAlpha = 0.22 + rand() * 0.56;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (theme.mode === "rust") {
    drawRustGear3d(ctx, 885, 315, 155, theme.accent);
    draw3dCube(ctx, 845, 620, 145, theme.accent, 0.45);
  } else if (theme.mode === "python") {
    drawPythonOrbits(ctx, 845, 335, theme.accent);
    draw3dCube(ctx, 160, 885, 95, "#38bdf8", 0.28);
  } else if (theme.mode === "go") {
    drawGoTiles(ctx, w, h, theme.accent);
    draw3dCube(ctx, 900, 740, 120, theme.accent, 0.34);
  } else if (theme.mode === "cpp") {
    drawCppPyramid(ctx, 865, 355, 150, theme.accent);
    draw3dCube(ctx, 150, 910, 90, theme.accent, 0.26);
  } else if (theme.mode === "synth") {
    drawSynthHorizon(ctx, w, h, theme.accent);
  }
}

function drawGlassSheen(ctx, w, h) {
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.04)");
  sheen.addColorStop(0.65, "transparent");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0.07)");
  ctx.fillStyle = sheen;
  roundRectPath(ctx, 56, 118, w - 112, h - 174, 44);
  ctx.fill();
  ctx.restore();
}

function drawInfoPill(ctx, x, y, w, h, label, value, accent, textColor) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.40)";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "rgba(255, 255, 255, 0.09)";
  roundRectPath(ctx, x, y, w, h, 24);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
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
    } catch {}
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

  drawThemeDecor(ctx, theme, W, H);

  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  roundRectPath(ctx, 94, 144, W - 150, H - 186, 48);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.62)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 24;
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
  ctx.font = "600 25px Inter, system-ui, sans-serif";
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
  ctx.fillStyle = "rgba(255, 255, 255, 0.10)";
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
  ctx.fillText(theme.mode === "new_year" ? "С Новым годом!" : "Открыть WeeklyGo", textX, qrBoxY + 86);
  ctx.fillStyle = theme.muted;
  ctx.font = "500 28px Inter, system-ui, sans-serif";
  ctx.fillText("Отсканируй QR-код", textX, qrBoxY + 136);
  ctx.fillText("и сохрани приглашение", textX, qrBoxY + 174);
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
