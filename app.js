const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// ВСТАВЬ СЮДА свой HTTPS-URL туннеля (например: "https://xxxx.trycloudflare.com")
// Без слэша на конце!
const API_BASE = "https://vessels-flame-broker-warner.trycloudflare.com";

let currentEvent = {
  share_code: "preview",
  title: "Встреча с друзьями",
  event_time: "Пятница, 20:00",
  location: "",
  rsvp: [],
  checklist: [],
};

function switchTab(name) {
  const isEvent = name === "event";
  document.getElementById("tab-event").style.display = isEvent ? "block" : "none";
  document.getElementById("tab-poster").style.display = isEvent ? "none" : "block";
  document.getElementById("btn-event").className = isEvent ? "" : "sec";
  document.getElementById("btn-poster").className = isEvent ? "sec" : "";
  if (!isEvent) redrawPoster();
}

function headers() {
  return {
    "Content-Type": "application/json",
    "X-Init-Data": tg.initData || "",
  };
}

async function createEvent() {
  const title = document.getElementById("evTitle").value.trim();
  const event_time = document.getElementById("evTime").value.trim();
  const location = document.getElementById("evLocation").value.trim();
  const rawList = document.getElementById("evChecklist").value.trim();
  const checklist = rawList
    ? rawList.split(",").map((x) => x.trim()).filter(Boolean)
    : [];

  if (!title || !event_time) {
    document.getElementById("evStatus").textContent = "Заполни название и время.";
    return;
  }

  if (!API_BASE) {
    document.getElementById("evStatus").textContent =
      "Вставь HTTPS-ссылку туннеля в переменную API_BASE внутри app.js!";
    return;
  }

  document.getElementById("evStatus").textContent = "Сохраняю...";
  try {
    const res = await fetch(`${API_BASE}/api/events`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ title, event_time, location, checklist }),
    });
    if (!res.ok) {
      const err = await res.text();
      document.getElementById("evStatus").textContent = `Ошибка API: ${err}`;
      return;
    }
    currentEvent = await res.json();
    document.getElementById("evStatus").textContent =
      `Готово! Код: ev:${currentEvent.share_code}`;
    document.getElementById("sendBtn").style.display = "inline-block";
    redrawPoster();
  } catch (e) {
    document.getElementById("evStatus").textContent =
      "Не удалось достучаться до API. Проверь, что туннель и uvicorn запущены.";
  }
}

function sendToChat() {
  if (!currentEvent || !currentEvent.share_code || currentEvent.share_code === "preview") {
    return;
  }
  const q = `ev:${currentEvent.share_code}`;
  if (tg.switchInlineQuery) {
    tg.switchInlineQuery(q, ["users", "groups", "supergroups"]);
  } else {
    tg.showAlert(`Скопируй и отправь в чат через бота: ${q}`);
  }
}

function scanEventQr() {
  if (!tg.showScanQrPopup) {
    document.getElementById("qrStatus").textContent =
      "Сканер QR доступен только в мобильном клиенте Telegram.";
    return;
  }
  tg.showScanQrPopup({ text: "Наведи камеру на QR события" }, async (raw) => {
    const code = String(raw || "").trim().replace(/^ev:/i, "");
    tg.closeScanQrPopup();
    if (!code) return true;

    if (!API_BASE) {
      document.getElementById("qrStatus").textContent = `Отсканирован код: ev:${code}`;
      return true;
    }

    try {
      const res = await fetch(`${API_BASE}/api/events/${encodeURIComponent(code)}`, {
        headers: headers(),
      });
      if (!res.ok) {
        document.getElementById("qrStatus").textContent = `Событие ev:${code} не найдено.`;
        return true;
      }
      currentEvent = await res.json();
      document.getElementById("qrStatus").textContent = `Открыто: ${currentEvent.title}`;
      document.getElementById("sendBtn").style.display = "inline-block";
      redrawPoster();
    } catch {
      document.getElementById("qrStatus").textContent = "Ошибка сети при загрузке события.";
    }
    return true;
  });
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
  let y = 220;
  for (const line of wrapLines(ctx, currentEvent.title, 930)) {
    ctx.fillText(line, 72, y);
    y += 78;
  }

  ctx.font = "500 40px sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time}`, 72, y + 30);
  if (currentEvent.location) {
    ctx.fillText(`Где: ${currentEvent.location}`, 72, y + 90);
  }

  const goingCount = (currentEvent.rsvp || []).filter((x) => x.status === "going").length;
  ctx.fillStyle = accent;
  ctx.fillText(`Идут: ${goingCount}`, 72, canvas.height - 120);

  const link = document.getElementById("downloadPng");
  link.href = canvas.toDataURL("image/png");
}

redrawPoster();
