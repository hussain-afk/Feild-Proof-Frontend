import QRCode from "qrcode";

// Poster image (PNG) ka size — portrait poster.
const POSTER_WIDTH = 1080;
const POSTER_HEIGHT = 1350;

const FONT = "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";

const COLORS = {
  pageTop: "#f7f9fc",
  pageBottom: "#e8eff7",
  navy: "#0f2744",
  navyDeep: "#0a1c33",
  accent: "#4d7aa8",
  accentStrong: "#39648f",
  accentLight: "#cfe3f7",
  ink: "#1f2d3d",
  ink2: "#4a5b6d",
  ink3: "#8794a4",
  line: "#dce4eb",
  white: "#ffffff",
};

// Brand shield + checkmark (64x64 viewBox)
const SHIELD_PATH = "M32 4 55 12v18c0 15-10 26-23 30C19 56 9 45 9 30V12z";
const CHECK_PATH = "M20 32l8 8 16-17";

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load QR image."));
    image.src = src;
  });

const drawRoundRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
};

// Text ko diye gaye x par fit karta hai (zyada lamba ho to chhota ya truncate).
const drawFittedText = (
  ctx,
  text,
  x,
  y,
  { maxWidth, maxSize, minSize, weight = "700", color, align = "center" }
) => {
  let size = maxSize;

  ctx.font = `${weight} ${size}px ${FONT}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${FONT}`;
  }

  let value = text;
  if (ctx.measureText(value).width > maxWidth) {
    while (value.length > 1 && ctx.measureText(`${value}...`).width > maxWidth) {
      value = value.slice(0, -1);
    }
    value = `${value.trim()}...`;
  }

  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(value, x, y);
};

// Shield + check logo (size px ka square)
const drawLogo = (ctx, x, y, size, { fill, stroke, check }) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 64, size / 64);

  const shield = new Path2D(SHIELD_PATH);
  ctx.fillStyle = fill;
  ctx.fill(shield);
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke;
  ctx.stroke(shield);

  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.strokeStyle = check;
  ctx.stroke(new Path2D(CHECK_PATH));
  ctx.restore();
};

// Chhote dots ka halka pattern (background ke liye)
const drawDotGrid = (ctx, x, y, width, height, gap, color) => {
  ctx.fillStyle = color;
  for (let dx = x; dx < x + width; dx += gap) {
    for (let dy = y; dy < y + height; dy += gap) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

// QR ke char kono par L-shape brackets
const drawBrackets = (ctx, x, y, size, length, color) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const corners = [
    [x, y, 1, 1],
    [x + size, y, -1, 1],
    [x, y + size, 1, -1],
    [x + size, y + size, -1, -1],
  ];

  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * length);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * length, cy);
    ctx.stroke();
  }
  ctx.restore();
};

// Form link ka poster image (PNG data URL) banata hai.
export async function createQrPoster({ formLink, businessName }) {
  if (!formLink) throw new Error("Form link is missing.");

  // "H" level: QR ke beech mein logo lagane ke baad bhi scan hota rahe.
  const qrDataUrl = await QRCode.toDataURL(formLink, {
    width: 1024,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#0f2744", light: "#ffffff" },
  });

  const qrImage = await loadImage(qrDataUrl);

  const canvas = document.createElement("canvas");
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported on this device.");

  const W = POSTER_WIDTH;
  const H = POSTER_HEIGHT;
  const centerX = W / 2;

  /* ---------------- Background ---------------- */
  const page = ctx.createLinearGradient(0, 0, 0, H);
  page.addColorStop(0, COLORS.pageTop);
  page.addColorStop(1, COLORS.pageBottom);
  ctx.fillStyle = page;
  ctx.fillRect(0, 0, W, H);

  drawDotGrid(ctx, 40, 470, W - 80, 700, 36, "rgba(77, 122, 168, 0.10)");

  /* ---------------- Header (gradient + wave) ---------------- */
  const header = ctx.createLinearGradient(0, 0, W, 430);
  header.addColorStop(0, COLORS.navyDeep);
  header.addColorStop(0.55, COLORS.navy);
  header.addColorStop(1, COLORS.accentStrong);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, 372);
  ctx.bezierCurveTo(W * 0.78, 438, W * 0.3, 318, 0, 392);
  ctx.closePath();
  ctx.fillStyle = header;
  ctx.fill();

  // Soft decorative circles
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, 372);
  ctx.bezierCurveTo(W * 0.78, 438, W * 0.3, 318, 0, 392);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.beginPath();
  ctx.arc(W - 90, 60, 230, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  ctx.beginPath();
  ctx.arc(70, 360, 170, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(W - 90, 60, 300, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Brand row: logo + name (left), pill (right)
  drawLogo(ctx, 60, 44, 62, {
    fill: "rgba(255,255,255,0.14)",
    stroke: "#ffffff",
    check: "#ffffff",
  });

  ctx.fillStyle = COLORS.white;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `800 42px ${FONT}`;
  ctx.fillText("Proovix", 136, 77);

  const pillText = "CUSTOMER REQUEST";
  ctx.font = `700 21px ${FONT}`;
  const pillW = ctx.measureText(pillText).width + 52;
  const pillX = W - 60 - pillW;
  drawRoundRect(ctx, pillX, 55, pillW, 44, 22);
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = "center";
  ctx.fillText(pillText, pillX + pillW / 2, 78);

  // Business name
  drawFittedText(ctx, String(businessName || "Our Business").trim(), centerX, 190, {
    maxWidth: W - 160,
    maxSize: 44,
    minSize: 26,
    weight: "600",
    color: COLORS.accentLight,
  });

  // Headline
  drawFittedText(ctx, "Need a service?", centerX, 290, {
    maxWidth: W - 120,
    maxSize: 92,
    minSize: 56,
    weight: "800",
    color: COLORS.white,
  });

  // Sub headline
  drawFittedText(ctx, "Scan the code & send us a request", centerX, 352, {
    maxWidth: W - 160,
    maxSize: 36,
    minSize: 26,
    weight: "500",
    color: COLORS.accentLight,
  });

  /* ---------------- QR card ---------------- */
  const cardSize = 600;
  const cardX = (W - cardSize) / 2;
  const cardY = 436;

  ctx.save();
  ctx.shadowColor = "rgba(15, 39, 68, 0.22)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = COLORS.white;
  drawRoundRect(ctx, cardX, cardY, cardSize, cardSize, 38);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  drawRoundRect(ctx, cardX, cardY, cardSize, cardSize, 38);
  ctx.stroke();

  // QR + corner brackets
  const qrSize = 470;
  const qrX = centerX - qrSize / 2;
  const qrY = cardY + (cardSize - qrSize) / 2;

  drawBrackets(ctx, qrX - 22, qrY - 22, qrSize + 44, 64, COLORS.accent);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
  ctx.imageSmoothingEnabled = true;

  // Center logo badge (QR ke beech mein)
  const badge = 104;
  const badgeX = centerX - badge / 2;
  const badgeY = qrY + qrSize / 2 - badge / 2;

  ctx.save();
  ctx.shadowColor = "rgba(15, 39, 68, 0.25)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.white;
  drawRoundRect(ctx, badgeX, badgeY, badge, badge, 26);
  ctx.fill();
  ctx.restore();

  drawLogo(ctx, badgeX + 20, badgeY + 20, 64, {
    fill: COLORS.navy,
    stroke: COLORS.navy,
    check: "#ffffff",
  });

  // "SCAN ME" pill (card ke neeche edge par)
  const scanText = "SCAN ME";
  ctx.font = `800 26px ${FONT}`;
  const scanW = ctx.measureText(scanText).width + 84;
  const scanH = 62;
  const scanX = centerX - scanW / 2;
  const scanY = cardY + cardSize - scanH / 2;

  ctx.save();
  ctx.shadowColor = "rgba(15, 39, 68, 0.3)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  const pillGrad = ctx.createLinearGradient(scanX, 0, scanX + scanW, 0);
  pillGrad.addColorStop(0, COLORS.navy);
  pillGrad.addColorStop(1, COLORS.accentStrong);
  ctx.fillStyle = pillGrad;
  drawRoundRect(ctx, scanX, scanY, scanW, scanH, scanH / 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = COLORS.white;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(scanText, centerX, scanY + scanH / 2 + 1);

  /* ---------------- Steps (3 columns) ---------------- */
  const steps = [
    { title: "Scan", text: "Open your phone camera" },
    { title: "Fill the form", text: "Name, phone and details" },
    { title: "We contact you", text: "You will hear from us soon" },
  ];

  const colWidth = 330;
  const colCenters = [centerX - colWidth, centerX, centerX + colWidth];
  const circleY = 1126;

  // Dashed connector between circles
  ctx.save();
  ctx.strokeStyle = "rgba(77, 122, 168, 0.45)";
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 10]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(colCenters[0] + 44, circleY);
  ctx.lineTo(colCenters[2] - 44, circleY);
  ctx.stroke();
  ctx.restore();

  steps.forEach((step, index) => {
    const cx = colCenters[index];

    // Circle with number
    ctx.save();
    ctx.shadowColor = "rgba(57, 100, 143, 0.35)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    const circleGrad = ctx.createLinearGradient(cx - 32, circleY - 32, cx + 32, circleY + 32);
    circleGrad.addColorStop(0, COLORS.accent);
    circleGrad.addColorStop(1, COLORS.navy);
    ctx.fillStyle = circleGrad;
    ctx.beginPath();
    ctx.arc(cx, circleY, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = COLORS.white;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(index + 1), cx, circleY + 1);

    drawFittedText(ctx, step.title, cx, circleY + 74, {
      maxWidth: colWidth - 30,
      maxSize: 29,
      minSize: 22,
      weight: "700",
      color: COLORS.ink,
    });

    drawFittedText(ctx, step.text, cx, circleY + 108, {
      maxWidth: colWidth - 30,
      maxSize: 22,
      minSize: 17,
      weight: "500",
      color: COLORS.ink2,
    });
  });

  /* ---------------- Footer ---------------- */
  const footerY = 1262;
  const footer = ctx.createLinearGradient(0, footerY, W, H);
  footer.addColorStop(0, COLORS.navyDeep);
  footer.addColorStop(1, COLORS.navy);
  ctx.fillStyle = footer;
  ctx.fillRect(0, footerY, W, H - footerY);

  ctx.fillStyle = COLORS.white;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText("No app needed   •   No account needed", centerX, footerY + 40);

  ctx.fillStyle = "#8fb3d9";
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText("Powered by Proovix", centerX, footerY + 72);

  const safeName =
    String(businessName || "proovix")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "proovix";

  return {
    dataUrl: canvas.toDataURL("image/png"),
    fileName: `${safeName}-request-qr.png`,
  };
}