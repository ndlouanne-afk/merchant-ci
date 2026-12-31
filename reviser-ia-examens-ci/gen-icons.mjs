import { writeFileSync } from 'fs';
import { deflateSync } from 'zlib';

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

// Draw a blocky "R" as rectangles on the canvas
function drawR(ctx, size) {
  const s = size;
  const bg = [8, 145, 178];   // #0891b2
  const fg = [255, 255, 255];
  // fill background
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { ctx[y*s*3+x*3]=bg[0]; ctx[y*s*3+x*3+1]=bg[1]; ctx[y*s*3+x*3+2]=bg[2]; }
  const rect = (x0,y0,w,h) => {
    for (let y = y0; y < y0+h; y++) for (let x = x0; x < x0+w; x++) {
      if (x>=0&&y>=0&&x<s&&y<s){ ctx[y*s*3+x*3]=fg[0]; ctx[y*s*3+x*3+1]=fg[1]; ctx[y*s*3+x*3+2]=fg[2]; }
    }
  };
  const u = Math.round(s/16);
  // vertical stem
  rect(4*u, 3*u, 2*u, 10*u);
  // top horizontal
  rect(4*u, 3*u, 7*u, 2*u);
  // middle horizontal
  rect(4*u, 7*u, 6*u, 2*u);
  // right vertical top
  rect(9*u, 3*u, 2*u, 6*u);
  // diagonal leg
  rect(8*u, 9*u, 2*u, 2*u);
  rect(9*u, 11*u, 2*u, 2*u);
}

function makePng(size) {
  const raw = Buffer.alloc(size*size*3);
  drawR(raw, size);
  // Build scanlines with filter byte 0
  const scan = Buffer.alloc(size*(size*3+1));
  for (let y = 0; y < size; y++) {
    scan[y*(size*3+1)] = 0;
    raw.copy(scan, y*(size*3+1)+1, y*size*3, (y+1)*size*3);
  }
  const idat = deflateSync(scan);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size,0); ihdr.writeUInt32BE(size,4);
  ihdr[8]=8; ihdr[9]=2; // 8-bit RGB
  const sig = Buffer.from([137,80,78,71,13,10,26,10]);
  return Buffer.concat([sig, chunk('IHDR',ihdr), chunk('IDAT',idat), chunk('IEND',Buffer.alloc(0))]);
}

for (const size of [192, 512]) {
  writeFileSync(`icon-${size}.png`, makePng(size));
  console.log(`icon-${size}.png written`);
}