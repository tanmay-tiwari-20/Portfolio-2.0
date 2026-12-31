// The printed WebP stays underneath the moving type, including during route captures.
export function drawPortraitCode(
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  entrance: boolean,
) {
  const context = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!context || motion.matches) return;

  // Work in portrait coordinates so the same cells fit any CSS size and pixel density.
  const cols = 74;
  const rows = 104;
  const cell = 12;
  const sample = document.createElement("canvas");
  sample.width = cols;
  sample.height = rows;
  const sampler = sample.getContext("2d");
  if (!sampler) return;
  sampler.imageSmoothingQuality = "high";
  sampler.drawImage(image, 0, 0, cols, rows);
  const pixels = sampler.getImageData(0, 0, cols, rows).data;
  canvas.width = cols * cell;
  canvas.height = rows * cell;

  // Rasterize the alphabet only once, then move the glyphs like small sprites.
  const alphabet = "{}[]<>#&+=%01*/";
  const atlas = document.createElement("canvas");
  atlas.width = alphabet.length * cell;
  atlas.height = 2 * cell;
  const print = atlas.getContext("2d");
  if (!print) return;
  print.font = "bold 12px monospace";
  print.textAlign = "center";
  print.textBaseline = "middle";
  ["#10090a", "#ff3029"].forEach((color, row) => {
    print.fillStyle = color;
    for (let i = 0; i < alphabet.length; i++) {
      print.fillText(alphabet[i], (i + 0.5) * cell, (row + 0.55) * cell);
    }
  });

  const dots: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    heat: number;
    opacity: number;
    letter: number;
    scatterX: number;
    scatterY: number;
    delay: number;
  }[] = [];
  for (let i = 0; i < cols * rows; i++) {
    const alpha = pixels[i * 4 + 3] / 255;
    if (alpha < 0.12) continue;
    const x = (i % cols) * cell;
    const y = Math.floor(i / cols) * cell;
    const ink = 1 - pixels[i * 4] / 255;
    dots.push({
      x,
      y,
      dx: 0,
      dy: 0,
      heat: 0,
      opacity: alpha * (0.18 + 0.8 * ink),
      letter: Math.floor(Math.random() * alphabet.length) * cell,
      scatterX: (Math.random() - 0.5) * 560,
      scatterY: (Math.random() - 0.6) * 540,
      delay: Math.random() * 360,
    });
  }

  // After assembly only the letters near the pointer need individual draw calls.
  sample.width = canvas.width;
  sample.height = canvas.height;
  for (const dot of dots) {
    sampler.globalAlpha = dot.opacity;
    sampler.drawImage(
      atlas,
      dot.letter,
      0,
      cell,
      cell,
      dot.x,
      dot.y,
      cell,
      cell,
    );
  }

  const active: typeof dots = [];
  const ctx = context;
  const started = performance.now();
  const radius = canvas.width * 0.23;
  let pointerX = -Infinity;
  let pointerY = -Infinity;
  let frame = 0;
  let burst = 0;
  let entering = entrance && window.scrollY < 30;
  let demo = entering;
  let last = started;

  function paintRestingPortrait() {
    ctx.globalAlpha = 1;
    ctx.drawImage(sample, 0, 0);
  }

  // End the demo in one blit when scrolling starts. Otherwise displaced
  // letters keep redrawing for several frames after the hero has gone by.
  function settleOnScroll() {
    if ((!frame && pointerX === -Infinity) || window.scrollY < 30) return;
    cancelAnimationFrame(frame);
    frame = 0;
    entering = demo = false;
    pointerX = -Infinity;
    burst = 0;
    for (const dot of active) dot.dx = dot.dy = dot.heat = 0;
    active.length = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paintRestingPortrait();
  }

  const render = (now: number) => {
    frame = 0;
    const elapsed = now - started;
    const assemble = entering && !motion.matches && elapsed < 1100;
    const sweep = demo && elapsed < 2400;
    if (sweep && elapsed > 1100) {
      pointerX = canvas.width * ((elapsed - 1100) / 1080 - 0.2);
      pointerY = canvas.height * 0.69;
    } else if (demo && !sweep) {
      demo = false;
      pointerX = -Infinity;
    }

    const blend = 1 - Math.exp(-Math.min(70, now - last) / 85);
    last = now;
    let moving = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!assemble) paintRestingPortrait();
    active.length = 0;
    for (const dot of dots) {
      const dx = dot.x - pointerX;
      const dy = dot.y - pointerY;
      const squared = dx * dx + dy * dy;
      if (
        !assemble &&
        squared > radius * radius &&
        dot.heat < 0.01 &&
        Math.abs(dot.dx) + Math.abs(dot.dy) < 0.2
      )
        continue;
      if (!assemble) ctx.clearRect(dot.x, dot.y, cell, cell);
      active.push(dot);
      const distance = Math.sqrt(squared);
      const strength = motion.matches ? 0 : Math.max(0, 1 - distance / radius);
      const push = (strength * strength * (100 + burst)) / (distance || 1);
      const targetX = push ? dx * push : 0;
      const targetY = push ? dy * push : 0;
      dot.dx += (targetX - dot.dx) * blend;
      dot.dy += (targetY - dot.dy) * blend;
      dot.heat += (strength - dot.heat) * blend;
      if (
        Math.abs(targetX - dot.dx) + Math.abs(targetY - dot.dy) > 0.2 ||
        Math.abs(strength - dot.heat) > 0.01
      )
        moving = true;
    }
    for (const dot of active) {
      const spread = assemble
        ? Math.min(1, Math.max(0, 1 - (elapsed - dot.delay) / 750)) ** 3
        : 0;
      const hot = dot.heat > 0.16;
      const size = cell * (1 + 1.4 * dot.heat);
      ctx.globalAlpha =
        Math.min(1, dot.opacity + dot.heat * 1.5) * (1 - spread);
      ctx.drawImage(
        atlas,
        dot.letter,
        hot ? cell : 0,
        cell,
        cell,
        dot.x + dot.dx + spread * dot.scatterX,
        dot.y + dot.dy + spread * dot.scatterY,
        size,
        size,
      );
    }
    burst *= 1 - blend;
    if (moving || assemble || sweep || burst > 0.5) wake();
  };

  function wake() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function point(event: PointerEvent) {
    if (motion.matches) return;
    demo = false;
    const bounds = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - bounds.left) * canvas.width) / bounds.width;
    pointerY = ((event.clientY - bounds.top) * canvas.height) / bounds.height;
    if (event.type === "pointerdown") burst = 380;
    wake();
  }

  function release() {
    if (!demo && pointerX === -Infinity) return;
    demo = false;
    pointerX = -Infinity;
    wake();
  }

  window.addEventListener("scroll", settleOnScroll, { passive: true, signal });
  canvas.addEventListener("pointermove", point, { signal });
  canvas.addEventListener("pointerdown", point, { signal });
  canvas.addEventListener("pointerleave", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  motion.addEventListener("change", release, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    canvas.parentElement?.removeAttribute("data-dither-state");
  });
  render(started);
  canvas.parentElement!.dataset.ditherState = "ready";
}
