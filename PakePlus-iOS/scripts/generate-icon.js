const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const root = path.resolve(__dirname, '..');
const size = 1024;
const png = new PNG({ width: size, height: size });

function blend(x, y, color, alpha = 1) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const i = (y * size + x) * 4;
  const a = alpha + png.data[i + 3] / 255 * (1 - alpha);
  for (let c = 0; c < 3; c++) png.data[i + c] = Math.round((color[c] * alpha + png.data[i + c] * (png.data[i + 3] / 255) * (1 - alpha)) / a);
  png.data[i + 3] = Math.round(a * 255);
}
function roundedRect(x, y, w, h, r, color) {
  for (let py = Math.max(0, y); py < Math.min(size, y + h); py++) for (let px = Math.max(0, x); px < Math.min(size, x + w); px++) {
    const cx = Math.max(x + r, Math.min(px, x + w - r));
    const cy = Math.max(y + r, Math.min(py, y + h - r));
    if ((px - cx) ** 2 + (py - cy) ** 2 <= r ** 2) blend(px, py, color);
  }
}
function circle(cx, cy, r, color) {
  for (let y = Math.max(0, cy-r); y <= Math.min(size-1, cy+r); y++) for (let x = Math.max(0, cx-r); x <= Math.min(size-1, cx+r); x++) if ((x-cx)**2+(y-cy)**2 <= r*r) blend(x,y,color);
}
// A dark graphite field with an inset calculator screen and familiar round keys.
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  const t = (x + y) / (2 * size);
  blend(x, y, [Math.round(34 - 10*t), Math.round(38 - 11*t), Math.round(45 - 12*t)]);
}
roundedRect(132, 124, 760, 216, 54, [19, 21, 25]);
roundedRect(580, 188, 230, 24, 12, [111, 119, 132]);
roundedRect(690, 244, 120, 48, 20, [237, 240, 245]);
const startX = 215, startY = 458, gapX = 205, gapY = 176, radius = 66;
const keys = [
  [[112,116,124],[112,116,124],[112,116,124],[255,159,10]],
  [[57,61,68],[57,61,68],[57,61,68],[255,159,10]],
  [[57,61,68],[57,61,68],[57,61,68],[255,159,10]],
  [[57,61,68],[57,61,68],[57,61,68],[255,159,10]]
];
for (let row=0; row<4; row++) for (let col=0; col<4; col++) {
  const cx = startX + col*gapX, cy = startY + row*gapY;
  circle(cx, cy, radius, keys[row][col]);
  if (col===3) roundedRect(cx-6, cy-35, 12, 70, 6, [255,255,255]);
  else if (row===0 && col===0) {
    roundedRect(cx-28,cy-6,56,12,6,[255,255,255]);
    roundedRect(cx-6,cy-28,12,56,6,[255,255,255]);
  } else circle(cx,cy,16,[235,237,241]);
}
fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets', 'icon.png'), PNG.sync.write(png));
console.log('Generated 1024x1024 assets/icon.png.');
