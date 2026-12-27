function drawGlassSheen(ctx, w, h) {
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.03)");
  sheen.addColorStop(0.65, "transparent");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0.06)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.roundRect(56, 118, w - 112, h - 174, 44);
  ctx.fill();
  ctx.restore();
}

function drawInfoPill(ctx, x, y, w, h, label, value, accent, textColor) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 24);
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
  ctx.fillText(value, x + 26, y + 78);
}
