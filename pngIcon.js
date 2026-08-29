// Minimaler PNG-Encoder, um das Tray-Icon direkt aus einem Pixel-Raster
// zu erzeugen, ohne externe Bilddateien oder Abhängigkeiten zu brauchen.
const zlib = require('zlib');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

// pixels: 2D-Array (height x width) mit Werten wie '#rrggbb' oder null (transparent)
function encodePng(pixels) {
  const height = pixels.length;
  const width = pixels[0].length;

  const raw = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    raw[offset++] = 0; // kein Filter für diese Zeile
    for (let x = 0; x < width; x++) {
      const px = pixels[y][x];
      if (!px) {
        raw[offset++] = 0;
        raw[offset++] = 0;
        raw[offset++] = 0;
        raw[offset++] = 0;
      } else {
        const hex = px.replace('#', '');
        raw[offset++] = parseInt(hex.slice(0, 2), 16);
        raw[offset++] = parseInt(hex.slice(2, 4), 16);
        raw[offset++] = parseInt(hex.slice(4, 6), 16);
        raw[offset++] = 255;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Verdoppelt jedes Pixel zu einem factor x factor-Block (Nearest-Neighbour), damit
// Pixel-Art-Icons auf einem hochskalierenden Tray (Windows-Skalierung 125 %/150 %/...)
// nicht verschwommen/verzerrt wirken, statt nur eine winzige 16x16-Quelle zu liefern.
function scalePixels(pixels, factor) {
  const scaled = [];
  for (const row of pixels) {
    const scaledRow = [];
    for (const px of row) {
      for (let i = 0; i < factor; i++) scaledRow.push(px);
    }
    for (let i = 0; i < factor; i++) scaled.push(scaledRow);
  }
  return scaled;
}

module.exports = { encodePng, scalePixels };
