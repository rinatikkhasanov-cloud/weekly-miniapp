const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const BOT_USERNAME = "ВАШ_БОТ_USERNAME"; // без @

let currentEvent = {
  share_code: "preview",
  title: "Встреча с друзьями",
  event_time: "Пятница, 20:00",
  location: "",
  checklist: [],
  members: [],
};

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__t);
  window.__t = setTimeout(() => { el.style.display = "none"; }, 2600);
}

function normalizeCode(raw) {
  return String(raw || "").trim().replace(/^ev[_:]/i, "") || "preview";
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
  const members = document.getElementById("evMembers").value
    .split("\n").map((x) => x.trim()).filter(Boolean);

  currentEvent = { share_code, title, event_time, location, checklist, members };
  document.getElementById("evStatus").textContent = `Готово: ${title} · ev:${share_code}`;
  redrawPoster();
  toast("Данные перенесены в афишу + QR обновлён");
}

function buildShareText() {
  const code = currentEvent.share_code;
  const link = `https://t.me/${BOT_USERNAME}?start=ev_${code}`;
  return `📅 ${currentEvent.title}\n🕒 ${currentEvent.event_time}\nКод: ev:${code}\n${link}`;
}

async function sendToChat() {
  const text = buildShareText();
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    `https://t.me/${BOT_USERNAME}?start=ev_${currentEvent.share_code}`
  )}&text=${encodeURIComponent(`${currentEvent.title} — ${currentEvent.event_time}`)}`;

  try { await navigator.clipboard.writeText(text); } catch {}

  if (tg.openTelegramLink) {
    tg.openTelegramLink(shareUrl);
    toast("Открыто окно отправки в чат");
  } else if (tg.switchInlineQuery) {
    tg.switchInlineQuery(`ev:${currentEvent.share_code}`, ["users", "groups", "supergroups"]);
  } else {
    toast("Текст скопирован — вставь в чат");
  }
}

async function copyText(str, okMsg) {
  try {
    await navigator.clipboard.writeText(str);
    toast(okMsg);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = str;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    toast(okMsg);
  }
}

function exportMembers(mode) {
  if (!currentEvent.members.length) {
    toast("Сначала добавь участников");
    return;
  }
  if (mode === "csv") {
    const csv = "event,code,member\n" + currentEvent.members
      .map((m) => `"${currentEvent.title.replace(/"/g, '""')}","${currentEvent.share_code}","${m.replace(/"/g, '""')}"`)
      .join("\n");
    copyText(csv, "CSV скопирован");
    return;
  }
  const report = [
    `Участники — ${currentEvent.title} (ev:${currentEvent.share_code})`,
    ...currentEvent.members.map((m, i) => `${i + 1}. ${m}`),
  ].join("\n");
  copyText(report, "Список участников скопирован");
}

function buildQrCanvas(payload, cb) {
  const holder = document.getElementById("qrHidden");
  holder.innerHTML = "";
  if (typeof QRCode === "undefined") return cb(null);
  new QRCode(holder, { text: payload, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
  setTimeout(() => {
    const img = holder.querySelector("img");
    const cvs = holder.querySelector("canvas");
    if (cvs) return cb(cvs);
    if (img) {
      const c = document.createElement("canvas");
      c.width = 220; c.height = 220;
      c.getContext("2d").drawImage(img, 0, 0, 220, 220);
      return cb(c);
    }
    cb(null);
  }, 50);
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
  ctx.fillText(currentEvent.title, 72, 230);
  ctx.font = "500 40px sans-serif";
  ctx.fillText(`Когда: ${currentEvent.event_time}`, 72, 330);
  if (currentEvent.location) ctx.fillText(`Где: ${currentEvent.location}`, 72, 395);

  const qrPayload = `ev:${currentEvent.share_code}`;
  buildQrCanvas(qrPayload, (qrCanvas) => {
    if (qrCanvas) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(72, 920, 260, 260);
      ctx.drawImage(qrCanvas, 92, 940, 220, 220);
      ctx.fillStyle = accent;
      ctx.font = "600 32px sans-serif";
      ctx.fillText(`QR для входа: ${qrPayload}`, 360, 1050);
    }
  });
}

function downloadPoster() {
  const canvas = document.getElementById("cardCanvas");
  canvas.toBlob(async (blob) => {
    if (!blob) return toast("Не удалось собрать PNG");
    const file = new File([blob], `weekly-${currentEvent.share_code}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: currentEvent.title });
        return toast("Открыто меню сохранения/отправки");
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
    toast("Если файл не появился в загрузках — открой его через «Поделиться»");
  }, "image/png");
}

function scanEventQr() {
  if (!tg.showScanQrPopup) {
    return toast("QR-сканер доступен в мобильном Telegram");
  }
  tg.showScanQrPopup({ text: "Наведи на QR события" }, (raw) => {
    const code = normalizeCode(raw);
    tg.closeScanQrPopup();
    document.getElementById("evCode").value = code;
    currentEvent.share_code = code;
    document.getElementById("qrStatus").textContent = `Найден QR: ev:${code}`;
    redrawPoster();
    toast(`Код ev:${code} применён`);
    return true;
  });
}

function openStars() {
  const url = `https://t.me/${BOT_USERNAME}?start=stars`;
  if (tg.openTelegramLink) {
    tg.openTelegramLink(url);
  } else {
    toast("Напиши боту /stars");
  }
}

redrawPoster();
