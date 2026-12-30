import QRCode from "qrcode";

// Poster image (PNG) ka size — portrait poster.
const POSTER_WIDTH = 1080;
const POSTER_HEIGHT = 1350;

const FONT = "'Segoe UI', system-ui, -apple-system, sans-serif";

const COLORS = {
  page: "#f6f8fb",
  ink: "#2e3b49",
  ink3: "#8794a4",
  accent: "#4d7aa8",
  accentStrong: "#39648f",
  line: "#dce4eb",
  white: "#ffffff",
};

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

// Text ko center par fit karta hai (zyada lamba ho to chhota ya truncate).
const drawFittedText = (
  ctx,
  text,
  y,
  { maxWidth, maxSize, minSize, weight = "700", color }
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
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(value, POSTER_WIDTH / 2, y);
};

// Form link ka poster image (PNG data URL) banata hai.
export async function createQrPoster({ formLink, businessName }) {
  if (!formLink) throw new Error("Form link is missing.");

  const qrDataUrl = await QRCode.toDataURL(formLink, {
    width: 1024,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#14202b", light: "#ffffff" },
  });

  const qrImage = await loadImage(qrDataUrl);

  const canvas = document.createElement("canvas");
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported on this device.");

  // Background
  ctx.fillStyle = COLORS.page;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Top brand bar
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(0, 0, POSTER_WIDTH, 112);

  ctx.fillStyle = COLORS.white;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText("Proovix", 56, 58);

  ctx.textAlign = "right";
  ctx.globalAlpha = 0.9;
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText("Customer request", POSTER_WIDTH - 56, 58);
  ctx.globalAlpha = 1;

  // Business name
  drawFittedText(ctx, String(businessName || "Our Business").trim(), 215, {
    maxWidth: POSTER_WIDTH - 140,
    maxSize: 46,
    minSize: 28,
    weight: "700",
    color: COLORS.ink,
  });

  // Headline
  drawFittedText(ctx, "Need a service?", 342, {
    maxWidth: POSTER_WIDTH - 100,
    maxSize: 86,
    minSize: 54,
    weight: "700",
    color: COLORS.ink,
  });

  // Sub headline
  drawFittedText(ctx, "Scan & send a request", 414, {
    maxWidth: POSTER_WIDTH - 140,
    maxSize: 46,
    minSize: 32,
    weight: "600",
    color: COLORS.accentStrong,
  });

  // QR card (white background + halka shadow)
  const cardSize = 630;
  const cardX = (POSTER_WIDTH - cardSize) / 2;
  const cardY = 450;

  ctx.save();
  ctx.shadowColor = "rgba(46, 59, 73, 0.14)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = COLORS.white;
  drawRoundRect(ctx, cardX, cardY, cardSize, cardSize, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  drawRoundRect(ctx, cardX, cardY, cardSize, cardSize, 32);
  ctx.stroke();

  // QR code
  const qrSize = 540;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    qrImage,
    (POSTER_WIDTH - qrSize) / 2,
    cardY + (cardSize - qrSize) / 2,
    qrSize,
    qrSize
  );
  ctx.imageSmoothingEnabled = true;

  // Steps
  const steps = [
    "1. Open your phone camera and scan the QR code",
    "2. Fill in your name, phone and request details",
    "3. We will contact you shortly",
  ];

  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `500 30px ${FONT}`;

  let stepY = 1140;
  for (const line of steps) {
    ctx.fillText(line, POSTER_WIDTH / 2, stepY);
    stepY += 46;
  }

  // Footer
  ctx.fillStyle = COLORS.ink3;
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText("No app needed  -  No account needed", POSTER_WIDTH / 2, 1284);

  ctx.font = `600 22px ${FONT}`;
  ctx.fillText("Powered by Proovix", POSTER_WIDTH / 2, 1320);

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
