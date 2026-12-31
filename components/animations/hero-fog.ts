const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

// Bake the wispy edges and warm shadows once, then reuse the texture for every puff.
function cloudTexture(random: () => number) {
  const sprite = document.createElement("canvas");
  const size = 256;
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (!ctx) return null;

  const field = Float32Array.from({ length: 128 * 128 }, random);
  const noise = (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = smooth(x - i);
    const v = smooth(y - j);
    const a = (j & 127) * 128;
    const b = ((j + 1) & 127) * 128;
    const left = i & 127;
    const right = (i + 1) & 127;
    return (
      (field[a + left] * (1 - u) + field[a + right] * u) * (1 - v) +
      (field[b + left] * (1 - u) + field[b + right] * u) * v
    );
  };

  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const radius = Math.hypot(u - 0.5, v - 0.5) * 2;
      if (radius >= 1) continue;
      const s = u * 4 + noise(v * 3, u * 3);
      const t = v * 4 + noise(u * 3 + 7, v * 3);
      let density = 0;
      for (let f = 1; f <= 32; f *= 2) {
        density += (noise(s * f, t * f) - 0.5) / f;
      }
      const light = smooth(0.62 + density - (v - 0.5) * 0.45);
      const i = (y * size + x) * 4;
      image.data[i] = 227 + light * 28;
      image.data[i + 1] = 170 + light * 83;
      image.data[i + 2] = 162 + light * 88;
      image.data[i + 3] =
        255 * smooth((1 - radius) * 3) * smooth(1.28 - radius * 1.45 + density);
    }
  }
  ctx.putImageData(image, 0, 0);
  return sprite;
}

// A soft, uneven boundary behind the puffs. Bake it once so scrubbing never
// changes the shape or requires per-pixel work during a frame.
function fogBank(phase: number) {
  const bank = document.createElement("canvas");
  bank.width = 384;
  bank.height = 192;
  const context = bank.getContext("2d");
  if (!context) return null;
  const pixels = context.createImageData(bank.width, bank.height);
  for (let y = 0; y < bank.height; y++) {
    const t = y / bank.height;
    const offset =
      0.045 * Math.sin(10 * t + phase) +
      0.026 * Math.sin(23 * t - phase) +
      0.009 * Math.sin(51 * t + phase);
    for (let x = 0; x < bank.width; x++) {
      const i = (y * bank.width + x) * 4;
      pixels.data[i] = 248;
      pixels.data[i + 1] = 227;
      pixels.data[i + 2] = 221;
      pixels.data[i + 3] =
        255 * smooth((1.3 + offset - (1.4 * x) / bank.width) / 0.3);
    }
  }
  context.putImageData(pixels, 0, 0);
  return bank;
}

export function createHeroFog(canvas: HTMLCanvasElement) {
  // Fixed paths let a reverse scroll retrace the same clouds, even after resize.
  let seed = 47;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ctx = canvas.getContext("2d");
  const sprite = ctx && cloudTexture(random);
  const left = fogBank(0.7);
  const right = fogBank(2.9);
  // Three overlapping layers per side, each with seven different heights.
  const puffs = Array.from({ length: 42 }, (_, i) => ({
    fromLeft: i % 2 === 1,
    x: 0.06 + (Math.floor(i / 14) + random() * 0.7) * 0.16,
    y: ((Math.floor(i / 2) % 7) + random()) / 7,
    size: 0.4 + random() * 0.28,
    angle: random() * Math.PI * 2,
    turn: random() * 1.8 - 0.9,
    drift: random() * 0.5 - 0.25,
    delay: random() * 0.18,
    speed: 0.46 + random() * 0.84,
  }));

  const fog = {
    progress: 0,
    resize() {
      // The fog is soft and blends dozens of overlapping sprites per frame.
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const scale = Math.min(1, 768 / Math.max(w, h));
      const width = Math.round(w * scale);
      const height = Math.round(h * scale);
      // Refreshes from lower sections shouldn't reallocate the hero canvas.
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      fog.draw();
    },
    draw() {
      const p = fog.progress;
      const gather = clamp(p / 0.47);
      const scatter = clamp((p - 0.53) / 0.47);
      if (!ctx || !sprite || !left || !right) {
        canvas.style.background = `rgb(255 250 247 / ${gather - scatter})`;
        return;
      }

      const { width, height } = canvas;
      ctx.resetTransform();
      ctx.clearRect(0, 0, width, height);
      if (p <= 0 || p >= 1) return;

      // Leave dense fog behind each advancing edge. The opaque halves overlap
      // throughout the scene change, including at the corners of tall screens.
      const spread = scatter * (1.35 - 0.35 * scatter);
      const coverage = gather - spread;
      // Extend the dense core only at the swap so even the deepest hollows overlap.
      const origin =
        (coverage * 0.83 - 1.31 + 0.07 * smooth((coverage - 0.8) / 0.2)) *
        width;
      ctx.globalAlpha = smooth(coverage * 8) * (1 - smooth(scatter * 1.25));
      ctx.drawImage(left, origin, 0, width * 1.4, height);
      ctx.setTransform(-1, 0, 0, 1, width, 0);
      ctx.drawImage(right, origin, 0, width * 1.4, height);

      const opacity = 1 - smooth(scatter);
      const puffHeight = Math.min(height, width * 1.35);
      for (const puff of puffs) {
        const travel = clamp((gather - puff.delay) / (1 - puff.delay));
        if (!travel) continue;
        const out = clamp(spread * puff.speed);
        const x = puff.x - (1 - travel) * (puff.x + 0.16) - out * 0.52;
        const y =
          puff.y + puff.drift * (p - 0.5 + out) + (puff.y - 0.5) * out * 0.5;
        const size = puff.size * (0.82 + travel * 0.18 + out * 0.25);
        ctx.globalAlpha = smooth(travel * 2.5) * opacity;
        ctx.setTransform(
          width * size,
          0,
          0,
          puffHeight * size,
          width * (puff.fromLeft ? x : 1 - x),
          height * y,
        );
        ctx.rotate(puff.angle + puff.turn * (p + out));
        ctx.drawImage(sprite, -0.5, -0.5, 1, 1);
      }
    },
  };
  return fog;
}
