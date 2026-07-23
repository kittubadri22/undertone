// LSB image steganography matching the reference Python logic.
// Encodes each character across 3 pixels (9 RGB channels): 8 channels store the
// character's bits (parity: even=0, odd=1), 9th channel LSB is a terminator flag
// (0 = more chars, 1 = last char).

export async function encodeImage(file: File, message: string): Promise<Blob> {
  if (!message) throw new Error("Message is empty");
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = imageData.data; // RGBA

  const totalPixels = canvas.width * canvas.height;
  if (message.length * 3 > totalPixels) {
    throw new Error(
      `Image too small: needs ${message.length * 3} pixels, has ${totalPixels}.`,
    );
  }

  for (let i = 0; i < message.length; i++) {
    const bits = message.charCodeAt(i).toString(2).padStart(8, "0");
    // 3 pixels per char = 9 RGB channels (skip alpha)
    const channelIdx: number[] = [];
    for (let p = 0; p < 3; p++) {
      const pixel = i * 3 + p;
      const base = pixel * 4;
      channelIdx.push(base, base + 1, base + 2);
    }
    // Set bits 0..7
    for (let j = 0; j < 8; j++) {
      const bit = bits[j];
      const ch = channelIdx[j];
      const v = px[ch];
      if (bit === "0" && v % 2 !== 0) {
        px[ch] = v - 1;
      } else if (bit === "1" && v % 2 === 0) {
        px[ch] = v === 0 ? v + 1 : v - 1;
      }
    }
    // 9th channel: terminator flag
    const term = channelIdx[8];
    if (i === message.length - 1) {
      px[term] = px[term] | 1;
    } else {
      px[term] = px[term] & ~1;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/png");
  });
}

export async function decodeImage(file: File): Promise<string> {
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

  let out = "";
  const totalPixels = canvas.width * canvas.height;
  const maxChars = Math.floor(totalPixels / 3);
  for (let i = 0; i < maxChars; i++) {
    const channels: number[] = [];
    for (let p = 0; p < 3; p++) {
      const base = (i * 3 + p) * 4;
      channels.push(px[base], px[base + 1], px[base + 2]);
    }
    let bits = "";
    for (let j = 0; j < 8; j++) bits += channels[j] % 2 ? "1" : "0";
    out += String.fromCharCode(parseInt(bits, 2));
    if (channels[8] % 2 !== 0) return out;
  }
  throw new Error("No hidden message found (missing terminator).");
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not load image"));
    };
    img.src = url;
  });
}
