import QRCode from "qrcode";

export async function participantCard({ name, code }) {
  const poster = new Image();
  poster.src = "/poster.png";
  await poster.decode();

  const width = 900;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const nameFont = "bold 48px Georgia, serif";
  ctx.font = nameFont;
  const lines = [];
  let line = "";
  for (const word of name.trim().split(/\s+/)) {
    if (line && ctx.measureText(line + " " + word).width > 780) {
      lines.push(line);
      line = "";
    }
    line += (line ? " " : "") + word;
  }
  lines.push(line);
  const qrTop = 490 + (lines.length - 1) * 60;
  canvas.width = width;
  canvas.height = qrTop + 636;
  const gold = "#ebc67c";
  ctx.fillStyle = "#111210";
  ctx.fillRect(0, 0, width, canvas.height);
  // Preserve the original event logo and headline from the poster header.
  ctx.drawImage(poster, 0, 0, poster.naturalWidth, 400, 0, 0, width, 321);
  ctx.fillStyle = gold;
  ctx.fillRect(0, 321, width, 3);
  ctx.textAlign = "center";
  function text(value, y, font, color) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, width / 2, y, 780);
  }
  text("KARTU PESERTA", 382, "bold 23px Arial", gold);
  lines.forEach((row, i) => text(row, 448 + i * 60, nameFont, "#fffaf0"));

  const qr = await QRCode.toCanvas(code, { scale: 14, margin: 4, errorCorrectionLevel: "M" });
  ctx.fillStyle = gold;
  ctx.fillRect((width - qr.width) / 2 - 3, qrTop - 3, qr.width + 6, qr.height + 6);
  ctx.drawImage(qr, (width - qr.width) / 2, qrTop);
  text(code, qrTop + qr.height + 56, "bold 37px monospace", "#fffaf0");
  const footer = canvas.height - 130;
  ctx.fillStyle = "#776649";
  ctx.fillRect(54, footer, width - 108, 1);
  text("5 DESEMBER 2026  ·  19.45 WIB", footer + 52, "bold 24px Arial", gold);
  text("Bu Hartin Omah Beji", footer + 95, "26px Georgia, serif", "#fffaf0");
  return canvas.toDataURL("image/png");
}
