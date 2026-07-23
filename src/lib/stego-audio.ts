// LSB WAV audio steganography matching the reference Python logic.
// Terminator sentinel: "*^*^*"
// Encoding per byte of frame_bytes:
//   if res[-4] === bit: byte = byte & 253 (clear bit 1)
//   else:               byte = (byte & 253) | 2 (set bit 1)
//   byte = (byte & 254) | bit  (write bit into LSB)
// Decoding: if bit 1 (res[-2]) === '0' use res[-4], else use res[-1]

const TERMINATOR = "*^*^*";

export async function encodeAudio(file: File, message: string): Promise<Blob> {
  if (!message) throw new Error("Message is empty");
  const buffer = new Uint8Array(await file.arrayBuffer());
  const { dataStart, dataLength } = findWavDataChunk(buffer);

  const payload = message + TERMINATOR;
  const bitsNeeded = payload.length * 8;
  if (bitsNeeded > dataLength) {
    throw new Error(
      `Audio too short: needs ${bitsNeeded} sample bytes, has ${dataLength}.`,
    );
  }

  // Copy so we don't mutate the original
  const out = new Uint8Array(buffer);

  const bits: number[] = [];
  for (let i = 0; i < payload.length; i++) {
    const b = payload.charCodeAt(i).toString(2).padStart(8, "0");
    for (const c of b) bits.push(c === "1" ? 1 : 0);
  }

  for (let j = 0; j < bits.length; j++) {
    const bit = bits[j];
    const byte = out[dataStart + j];
    const bit4 = (byte >> 3) & 1; // res[-4] in an 8-char binary string
    let nb = byte;
    if (bit4 === bit) nb = nb & 253; // clear bit 1
    else nb = (nb & 253) | 2; // set bit 1
    nb = (nb & 254) | bit; // set LSB
    out[dataStart + j] = nb;
  }

  return new Blob([out], { type: "audio/wav" });
}

export async function decodeAudio(file: File): Promise<string> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const { dataStart, dataLength } = findWavDataChunk(buffer);

  let extracted = "";
  let decoded = "";
  const end = dataStart + dataLength;

  for (let i = dataStart; i < end; i++) {
    const b = buffer[i];
    const bit2 = (b >> 1) & 1; // res[-2]
    const bit4 = (b >> 3) & 1; // res[-4]
    const bit1 = b & 1;        // res[-1]
    extracted += bit2 === 0 ? String(bit4) : String(bit1);

    // Once we have a full byte, decode and check terminator
    if (extracted.length % 8 === 0) {
      const lastByte = extracted.slice(-8);
      decoded += String.fromCharCode(parseInt(lastByte, 2));
      if (decoded.endsWith(TERMINATOR)) {
        return decoded.slice(0, -TERMINATOR.length);
      }
    }
  }

  throw new Error("No hidden message found (terminator not reached).");
}

function findWavDataChunk(buf: Uint8Array): { dataStart: number; dataLength: number } {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (
    buf.length < 12 ||
    String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== "RIFF" ||
    String.fromCharCode(buf[8], buf[9], buf[10], buf[11]) !== "WAVE"
  ) {
    throw new Error("Not a valid WAV file (must be uncompressed PCM .wav).");
  }
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const id = String.fromCharCode(
      buf[offset], buf[offset + 1], buf[offset + 2], buf[offset + 3],
    );
    const size = dv.getUint32(offset + 4, true);
    if (id === "data") {
      return { dataStart: offset + 8, dataLength: size };
    }
    offset += 8 + size + (size % 2); // chunks are word-aligned
  }
  throw new Error("WAV file has no data chunk.");
}
