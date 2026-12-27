const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const BOT_USERNAME = "weeklygobot";

const I18N = {
  ru: {
    tabEvent: "Событие",
    tabPoster: "Афиша",
    titlePh: "Название встречи",
    timePh: "Когда (например: 31 декабря, 22:00)",
    locPh: "Где (необязательно)",
    chkPh: "Что взять? Через запятую",
    apply: "Применить к афише",
    share: "В чат (inline)",
    download: "Скачать PNG",
    scan: "QR-сканер",
    when: "Когда",
    where: "Где",
    take: "Взять",
    cta: "Открыть событие",
    sub: "Наведи камеру для перехода к событию",
    updated: "3D-афиша обновлена",
    noCode: "Сначала создай событие в боте, чтобы QR вёл на карточку",
  },
  en: {
    tabEvent: "Event",
    tabPoster: "Poster",
    titlePh: "Event title",
    timePh: "When (e.g. Dec 31, 22:00)",
    locPh: "Where (optional)",
    chkPh: "Checklist (comma-separated)",
    apply: "Apply to poster",
    share: "Send (inline)",
    download: "Save PNG",
    scan: "QR scan",
    when: "When",
    where: "Where",
    take: "Bring",
    cta: "Open event",
    sub: "Scan to jump straight into the event",
    updated: "3D poster updated",
    noCode: "Create an event in the bot first so QR links to it",
  },
  de: {
    tabEvent: "Event",
    tabPoster: "Plakat",
    titlePh: "Event-Titel",
    timePh: "Wann (z. B. 31. Dez, 22:00)",
    locPh: "Wo (optional)",
    chkPh: "Checkliste (kommagetrennt)",
    apply: "Auf Plakat",
    share: "Inline teilen",
    download: "PNG laden",
    scan: "QR-Scan",
    when: "Wann",
    where: "Wo",
    take: "Mitbringen",
    cta: "Event öffnen",
    sub: "Scannen, um direkt zum Event zu gelangen",
    updated: "3D-Plakat aktualisiert",
    noCode: "Erstelle zuerst ein Event im Bot für den QR-Link",
  },
};

const params = new URLSearchParams(window.location.search);
const startParam = tg.initDataUnsafe?.start_param || params.get("tgWebAppStartParam") || "";
const initialCode = startParam.replace(/^ev[_:]/i, "") || "";

let lang = "ru";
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
  clearTimeout(window.__t);
  window.__t = setTimeout(() => { el.style.display = "none"; }, 2400);
}

function setLang(next) {
  lang = I18N[next] ? next : "ru";
  const t = I18N[lang];
  document.getElementById("tabBtnEvent").textContent = t.tabEvent;
  document.getElementById("tabBtnPoster").textContent = t.tabPoster;
  document.getElementById("evTitle").placeholder = t.titlePh;
  document.getElementById("evTime").placeholder = t.timePh;
  document.getElementById("evLocation").placeholder = t.locPh;
  document.getElementById("evChecklist").placeholder = t.chkPh;
  document.getElementById("btnApply").textContent = t.apply;
  document.getElementById("btnShare").textContent = t.share;
  document.getElementById("btnDownload").textContent = t.download;
  document.getElementById("btnScan").textContent = t.scan;
  renderPoster();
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
    .split(",").map((s) => s.trim()).filter(Boolean);
  renderPoster();
  notify(I18N[lang].updated);
}

function sendToChat() {
  const query = eventData.code ? `ev:${eventData.code}` : eventData.title;
  if (tg.switchInlineQuery) {
    tg.switchInlineQuery(query, ["users", "groups", "channels"]);
    return;
  }
  const suffix = eventData.code ? `?startapp=ev_${encodeURIComponent(eventData.code)}` : "";
  const link = `https://t.me/${BOT_USERNAME}${suffix}`;
  tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}`);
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
      color: { dark: "#070b14", light: "#ffffff" },
      errorCorrectionLevel: "M",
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

const THEMES = {
  neon3d:   { a: "#0ea5e9", b: "#6366f1", c: "#050816", glow: "#38bdf8", fg: "#ffffff", sub: "#cbd5e1" },
  holo:     { a: "#ec4899", b: "#8b5cf6", c: "#120726", glow: "#f472b6", fg: "#ffffff", sub: "#f5d0fe" },
  obsidian: { a: "#f59e0b", b: "#78350f", c: "#090806", glow: "#fbbf24", fg: "#fffbeb", sub: "#fde68a" },
  aurora:   { a: "#10b981", b: "#06b6d4", c: "#04161a", glow: "#34d399", fg: "#ecfdf5", sub: "#a7f3d0" },
};

function draw3dCube(ctx, cx, cy, size, color) {
  const h = size * 0.5;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 36;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h);
  ctx.lineTo(cx + h, cy - h * 0.35);
  ctx.lineTo(cx, cy + h * 0.3);
  ctx.lineTo(cx - h, cy - h * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

async function renderPoster() {
  const t = THEMES[document.getElementById("posterTheme").value] || THEMES.neon3d;
  const loc = I18N[lang];
  const canvas = document.getElementById("posterCanvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1350;

  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, t.a);
  bg.addColorStop(0.45, t.b);
  bg.addColorStop(1, t.c);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // 3D-сферы и куб
  const orb = ctx.createRadialGradient(840, 260, 20, 840, 260, 340);
  orb.addColorStop(0, t.glow);
  orb.addColorStop(1, "transparent");
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(840, 260, 340, 0, Math.PI * 2);
  ctx.fill();
  draw3dCube(ctx, 880, 680, 240, t.glow);

  // Объёмная стеклянная панель
  ctx.fillStyle = "rgba(7, 11, 20, 0.56)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 64, 952, 1222, 46);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = t.glow;
  ctx.font = "900 32px Inter, system-ui, sans-serif";
  ctx.fillText("WEEKLYGO 3D", 112, 150);

  ctx.fillStyle = t.fg;
  ctx.font = "900 76px Inter, system-ui, sans-serif";
  let y = 275;
  for (const line of wrap(ctx, eventData.title, 850)) {
    ctx.fillText(line, 112, y);
    y += 90;
  }

  ctx.fillStyle = t.sub;
  ctx.font = "600 40px Inter, system-ui, sans-serif";
  ctx.fillText(`${loc.when}: ${eventData.when}`, 112, y + 36);
  if (eventData.where) ctx.fillText(`${loc.where}: ${eventData.where}`, 112, y + 98);
  if (eventData.items.length) {
    ctx.font = "500 34px Inter, system-ui, sans-serif";
    let iy = y + (eventData.where ? 176 : 118);
    for (const line of wrap(ctx, `${loc.take}: ${eventData.items.join(", ")}`, 850)) {
      ctx.fillText(line, 112, iy);
      iy += 46;
    }
  }

  // QR-блок
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.roundRect(108, 972, 864, 266, 34);
  ctx.fill();

  const qrTarget = eventData.code
    ? `https://t.me/${BOT_USERNAME}?startapp=ev_${encodeURIComponent(eventData.code)}`
    : `https://t.me/${BOT_USERNAME}`;

  try {
    const qr = await makeQr(qrTarget, 208);
    ctx.drawImage(qr, 138, 1001, 208, 208);
    document.getElementById("qrHint").textContent = eventData.code ? "" : loc.noCode;
  } catch {
    document.getElementById("qrHint").textContent = "QR error";
  }

  ctx.fillStyle = t.fg;
  ctx.font = "800 40px Inter, system-ui, sans-serif";
  ctx.fillText(loc.cta, 378, 1086);
  ctx.fillStyle = t.sub;
  ctx.font = "500 28px Inter, system-ui, sans-serif";
  ctx.fillText(loc.sub, 378, 1140);
}

function downloadPoster() {
  const canvas = document.getElementById("posterCanvas");
  canvas.toBlob((blob) => {
    if (!blob) return notify("PNG error");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weeklygo-3d.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    notify("PNG");
  }, "image/png");
}

function scanQr() {
  if (!tg.showScanQrPopup) {
    document.getElementById("qrHint").textContent = "Mobile Telegram only.";
    return;
  }
  tg.showScanQrPopup({ text: "WeeklyGo QR" }, (raw) => {
    const m = String(raw || "").match(/ev[_:]([a-z0-9]+)/i);
    if (m) {
      eventData.code = m[1];
      notify(`ev_${m[1]}`);
    }
    tg.closeScanQrPopup();
    renderPoster();
    return true;
  });
}

setLang("ru");
