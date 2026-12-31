// Three copies wrap the cylinder in 20 seconds. Keep the original half-face
// offset and the two-second head start on the counter-rotating bottom row.
const arc = (2 * Math.PI) / 3;
const period = 20_000 / 3;

function project(width: number, radius: number, perspective: number) {
  // Invert the perspective projection once per resize. Each screen column
  // then needs only a horizontal offset into the cached phrase as it turns.
  function edge(x: number) {
    const distance = x - width / 2;
    const angle = Math.atan(distance / perspective);
    const theta = angle + Math.asin((distance * Math.cos(angle)) / radius);
    return {
      phase: 1 + 1 / 16 + theta / arc,
      scale: perspective / (perspective + radius * Math.cos(theta)),
    };
  }

  const columns = [];
  let left = edge(0);
  for (let x = 0; x < width;) {
    // The curve is steepest near the edges. Use narrower columns there.
    const step = Math.min(
      width - x,
      3 + Math.floor(6 * Math.sin((Math.PI * x) / width)),
    );
    const right = edge(x + step);
    columns.push({
      x,
      step,
      phase: left.phase,
      span: right.phase - left.phase,
      scale: (left.scale + right.scale) / 2,
    });
    left = right;
    x += step;
  }
  return columns;
}

export function createFooterBands(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  motion: MediaQueryList,
) {
  const context = canvas.getContext("2d");
  const top = document.createElement("canvas").getContext("2d");
  const bottom = document.createElement("canvas").getContext("2d");
  if (!context || !top || !bottom) return;

  let phase = 0;
  let last = 0;
  let frame = 0;
  let labels: string[] = [];
  let draw: ((phase: number) => void) | undefined;

  function tick(now: number) {
    if (
      last &&
      !document.documentElement.classList.contains("portfolio-transitioning")
    ) {
      phase = (phase + Math.min(50, now - last) / period) % 1;
      draw?.(phase);
    }
    last = now;
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (
      draw &&
      stage.hasAttribute("data-in-view") &&
      stage.dataset.paused === "false" &&
      !motion.matches &&
      !document.hidden
    ) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = last = 0;
    }
  }

  function refresh() {
    const cssWidth = canvas.clientWidth;
    if (!cssWidth || !labels.length || !context || !top || !bottom) return;
    const style = getComputedStyle(canvas);
    const width = Math.min(1440, Math.round(cssWidth * devicePixelRatio));
    const ratio = width / cssWidth;
    const height = Math.ceil(parseFloat(style.fontSize) * ratio);
    const half = Math.round((canvas.clientHeight * ratio) / 2);
    const mobile = matchMedia("(max-width: 640px)").matches;
    const radius = width * (mobile ? 0.53 : 0.5);
    const columns = project(width, radius, width * (mobile ? 0.85 : 0.56));
    const pitch = Math.ceil(radius * arc);
    const rows = [top, bottom];
    rows.forEach((strip, index) => {
      // Repeat the start so a column crossing the seam still takes one draw.
      strip.canvas.width = pitch + 24;
      strip.canvas.height = height;
      strip.font = `${style.fontWeight} ${height * 1.3}px ${style.fontFamily}`;
      strip.fillStyle = style.color;
      const text = `${labels[index].toUpperCase()} •`;
      const scale = (pitch * (1232 / 1280)) / strip.measureText(text).width;
      strip.scale(scale, 1);
      for (const start of [0, pitch]) {
        strip.fillText(
          text,
          (start + pitch * (12 / 1280)) / scale,
          height * 0.96,
        );
      }
    });

    canvas.width = width;
    canvas.height = half * 2;
    draw = (progress) => {
      context.clearRect(0, 0, width, half * 2);
      for (const { x, step, phase, span, scale } of columns) {
        const h = height * scale;
        const y = half * (1 - scale);
        context.drawImage(
          top.canvas,
          ((phase + progress) % 1) * pitch,
          0,
          span * pitch,
          height,
          x,
          y,
          step,
          h,
        );
        context.drawImage(
          bottom.canvas,
          ((phase + 1.7 - progress) % 1) * pitch,
          0,
          span * pitch,
          height,
          x,
          half * 2 - y - h,
          step,
          h,
        );
      }
    };
    draw(phase);
    stage.setAttribute("data-3d-bands", "");
    sync();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(canvas);
  document.fonts.addEventListener("loadingdone", refresh);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  return {
    setText(first: string, second: string) {
      labels = [first, second];
      // ResizeObserver delivers the initial dimensions before the first paint.
      if (draw) refresh();
    },
    sync,
    dispose() {
      resize.disconnect();
      document.fonts.removeEventListener("loadingdone", refresh);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      cancelAnimationFrame(frame);
      stage.removeAttribute("data-3d-bands");
    },
  };
}
