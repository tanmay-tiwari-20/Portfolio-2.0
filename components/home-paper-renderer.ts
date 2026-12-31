// Fold poses are generated offline. Only the sample offsets and a few uniforms
// change while dragging; the sheet and the photograph stay on the GPU.
const vertexSource = `#version 300 es
layout(location=0) in vec2 uv;
layout(location=1) in vec3 before;
layout(location=2) in vec3 startPose;
layout(location=3) in vec3 endPose;
layout(location=4) in vec3 after;
layout(location=5) in vec3 creased;
uniform vec4 motion;
uniform vec4 viewport;
uniform vec4 placement;
uniform vec2 grip;
uniform vec2 tilt;
out vec2 texcoord;
out vec3 surface;
void main() {
  float t = motion.x, fold = motion.y;
  // Catmull-Rom keeps the velocity continuous at the stored poses.
  vec3 a = 2.0*before - 5.0*startPose + 4.0*endPose - after;
  vec3 b = 3.0*(startPose - endPose) + after - before;
  vec3 p = (startPose + 0.5*t*(endPose - before + t*(a + t*b))) / 16384.0;
  vec3 rest = vec3(uv - 0.5, 0.0);
  rest.y *= motion.w;
  p += (creased / 16384.0 - rest) * motion.z;
  p.y *= -viewport.w / motion.w;
  // The grabbed part lifts first, then disappears into the gathered folds.
  vec2 d = uv - 0.5 - grip;
  p.z += (0.085 * sin(fold * 3.8)) / (1.0 + 19.0 * dot(d,d));
  float pitch = 0.28*fold + tilt.x, yaw = -0.19*fold + tilt.y;
  p.yz = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch)) * p.yz;
  p.xz = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw)) * p.xz;
  // Apply the roll in CSS pixels before converting to clip coordinates.
  // Multiply the offset by w so perspective never pulls the grip off course.
  float w = 1.0 - p.z*0.52;
  mat2 roll = mat2(placement.z, -placement.w, placement.w, placement.z);
  vec2 pixel = roll * p.xy * viewport.z + placement.xy * w;
  gl_Position = vec4(pixel * viewport.xy, -p.z, w);
  surface = p;
  texcoord = uv;
}`;

const fragmentSource = `#version 300 es
precision highp float;
in vec2 texcoord;
in vec3 surface;
uniform sampler2D photograph;
uniform vec4 frame;
uniform vec4 motion;
uniform float opacity;
out vec4 color;
void main() {
  vec2 uv = (texcoord - frame.xy) / (1.0 - 2.0 * frame.xy);
  vec2 edge = min(texcoord, 1.0-texcoord) / frame.xy;
  float margin = min(edge.x, edge.y);
  vec3 photo = texture(photograph, (uv - 0.5) * frame.zw + 0.5).rgb;
  vec3 paper = gl_FrontFacing ? vec3(1.0) : vec3(0.99, 0.955, 0.9);
  vec3 ink = gl_FrontFacing && margin > 1.0 ? photo : paper;
  vec3 normal = normalize(cross(dFdx(surface), dFdy(surface)));
  float light = max(dot(normal, vec3(-0.48,0.57,0.67)), 0.0);
  float depth = smoothstep(-0.1, 0.13, surface.z);
  float strength = smoothstep(0.0, 0.34, motion.y + motion.z * 0.5);
  float shade = mix(1.0, 0.41 + 0.51*light + 0.29*depth, strength);
  float rim = 1.0-abs(normal.z);
  ink = mix(vec3(0.1,0.07,0.07), ink, smoothstep(0.02,0.16,margin));
  color = vec4(ink * shade + strength * (rim*rim*0.06 + light*0.015), 1.0) * opacity;
}`;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Track scrolling only while a photo is being prepared. Downloads can overlap
// the scroll; context creation, decoding and texture uploads wait for a pause.
export function watchScroll(signal: AbortSignal, entering: boolean) {
  let resume = entering ? performance.now() + 130 : 0;
  window.addEventListener(
    "scroll",
    () => {
      resume = performance.now() + 130;
    },
    { passive: true, signal },
  );
  return async function whenStill() {
    while (!signal.aborted) {
      const delay = resume - performance.now();
      if (delay <= 0) return;
      await new Promise((resolve) => window.setTimeout(resolve, delay));
    }
  };
}

function decodeMesh(buffer: ArrayBuffer) {
  if (buffer.byteLength < 8) throw new Error("Invalid paper mesh.");
  const [vertices, indices, frames, ratio] = new Uint16Array(buffer, 0, 4);
  if (
    !vertices ||
    !indices ||
    frames < 3 ||
    !ratio ||
    buffer.byteLength !==
      8 + 2 * (vertices * 2 + indices + vertices * 3 * frames)
  )
    throw new Error("Invalid paper mesh.");
  const uv = new Uint16Array(buffer, 8, vertices * 2);
  const triangles = new Uint16Array(buffer, 8 + uv.byteLength, indices);
  const poses = new Int16Array(
    buffer,
    8 + uv.byteLength + triangles.byteLength,
  );
  return {
    uv,
    triangles,
    poses,
    poseBytes: vertices * 6,
    frames,
    aspect: ratio / 1000,
  };
}

type PaperMesh = ReturnType<typeof decodeMesh>;
const shapes = new Map<string, PaperMesh>();

export async function loadPaperMesh(aspect: number, signal: AbortSignal) {
  const shape =
    aspect < 0.65
      ? "wide"
      : aspect < 0.875
        ? "standard"
        : aspect < 1.22
          ? "square"
          : "portrait";
  const cached = shapes.get(shape);
  if (cached) return cached;
  const response = await fetch(`/paper-folds/${shape}.bin`, { signal });
  if (!response.ok) throw new Error("Paper motion is unavailable.");
  const mesh = decodeMesh(await response.arrayBuffer());
  shapes.set(shape, mesh);
  return mesh;
}

export function createPaperRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context || context.isContextLost())
    throw new Error("WebGL is unavailable.");
  const gl = context;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  // Reversing direction can reuse a recent texture. An oversized print gets
  // the cache to itself; otherwise keep at most three photos and 2 MP total.
  const textures = new Map<string, { texture: WebGLTexture; pixels: number }>();
  const poses = gl.createBuffer();
  const uvs = gl.createBuffer();
  const indices = gl.createBuffer();
  const observer = new ResizeObserver(resize);
  let linked = false;
  let disposed = false;
  let mesh: PaperMesh;
  let image: HTMLImageElement | null = null;
  let viewport: WebGLUniformLocation | null,
    placement: WebGLUniformLocation | null,
    opacity: WebGLUniformLocation | null,
    border: WebGLUniformLocation | null;
  let motion: WebGLUniformLocation | null,
    grip: WebGLUniformLocation | null,
    tilt: WebGLUniformLocation | null;
  let width = 1,
    height = 1;
  let frame = 0,
    previous = 0,
    sample = -1;
  let x = 0,
    y = 0,
    vx = 0,
    vy = 0;
  let targetX = 0,
    targetY = 0,
    grabX = 0,
    grabY = 0;
  let fold = 0,
    velocity = 0,
    target = 0,
    crease = 0;
  let flight: {
    side: number;
    duration: number;
    elapsed: number;
    x: number;
    y: number;
    complete: () => void;
  } | null = null;

  function reset() {
    cancelAnimationFrame(frame);
    frame = previous = 0;
    x = y = vx = vy = targetX = targetY = grabX = grabY = 0;
    fold = velocity = target = crease = 0;
    flight = null;
    delete canvas.dataset.active;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    reset();
    observer.disconnect();
    gl.deleteProgram(program);
    for (const { texture } of textures.values()) gl.deleteTexture(texture);
    textures.clear();
    gl.deleteBuffer(poses);
    gl.deleteBuffer(uvs);
    gl.deleteBuffer(indices);
  }

  try {
    if (!program || !poses || !uvs || !indices)
      throw new Error("Paper renderer is unavailable.");
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertexSource],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Paper shader is unavailable.");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
  } catch (error) {
    dispose();
    throw error;
  }

  function bindPose(location: number, index: number) {
    gl.vertexAttribPointer(
      location,
      3,
      gl.SHORT,
      false,
      0,
      index * mesh.poseBytes,
    );
  }

  function upload(url: string, source: ImageBitmap | HTMLImageElement) {
    const pixels =
      "naturalWidth" in source
        ? source.naturalWidth *
          source.naturalHeight *
          window.devicePixelRatio ** 2
        : source.width * source.height;
    let total = pixels;
    for (const entry of textures.values()) total += entry.pixels;
    for (const [key, entry] of textures) {
      if (total <= 2_000_000 && textures.size < 3) break;
      total -= entry.pixels;
      gl.deleteTexture(entry.texture);
      textures.delete(key);
    }
    const texture = gl.createTexture();
    if (!texture) throw new Error("Cannot create paper texture.");
    textures.set(url, { texture, pixels });
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  async function prepare(
    photo: HTMLImageElement,
    shape: PaperMesh,
    signal: AbortSignal,
    whenStill: () => Promise<void>,
  ) {
    if (!linked && parallel) {
      while (
        !disposed &&
        !signal.aborted &&
        !gl.isContextLost() &&
        !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
      ) {
        await new Promise(requestAnimationFrame);
      }
    }
    await whenStill();
    if (disposed || signal.aborted) return;
    if (!linked) {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error("Cannot link paper shaders.");
      gl.useProgram(program);
      gl.frontFace(gl.CW);
      gl.enable(gl.DEPTH_TEST);
      viewport = gl.getUniformLocation(program, "viewport");
      placement = gl.getUniformLocation(program, "placement");
      opacity = gl.getUniformLocation(program, "opacity");
      border = gl.getUniformLocation(program, "frame");
      motion = gl.getUniformLocation(program, "motion");
      grip = gl.getUniformLocation(program, "grip");
      tilt = gl.getUniformLocation(program, "tilt");
      for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i);
      linked = true;
    }
    if (shape !== mesh) {
      mesh = shape;
      sample = -1;
      gl.bindBuffer(gl.ARRAY_BUFFER, uvs);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, true, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, poses);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.poses, gl.STATIC_DRAW);
      bindPose(5, mesh.frames - 1);
    }

    const url = photo.currentSrc;
    const cached = textures.get(url);
    if (cached) {
      textures.delete(url);
      textures.set(url, cached);
      gl.bindTexture(gl.TEXTURE_2D, cached.texture);
    } else {
      const bitmap =
        typeof createImageBitmap === "function"
          ? await createImageBitmap(photo).catch(() => null)
          : null;
      try {
        // A browser may decode synchronously even with createImageBitmap.
        // Give input and paint a turn before uploading the decoded pixels.
        await new Promise(requestAnimationFrame);
        await whenStill();
        if (signal.aborted || disposed || photo.currentSrc !== url) return;
        upload(url, bitmap ?? photo);
      } finally {
        bitmap?.close();
      }
    }
    image = photo;
    resize();
    observer.observe(canvas);
    if (cached) return;
    // Warm the actual draw path while the static photo is still visible.
    draw();
    await new Promise(requestAnimationFrame);
    if (
      !disposed &&
      !signal.aborted &&
      (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
    )
      throw new Error("The photo could not become a paper texture.");
  }

  function resize() {
    if (!image?.isConnected || disposed) return;
    width = image.offsetWidth;
    height = image.offsetHeight;
    if (!width || !height) return;
    const inset = parseFloat(getComputedStyle(image).borderTopWidth);
    const canvasWidth = canvas.offsetWidth;
    const canvasHeight = canvas.offsetHeight;
    if (!canvasWidth || !canvasHeight) return;
    // Cap fill cost independently of screen density. The resting image is native.
    const pixels = Math.min(
      window.devicePixelRatio,
      Math.sqrt(420000 / (canvasWidth * canvasHeight)),
    );
    const w = Math.round(canvasWidth * pixels),
      h = Math.round(canvasHeight * pixels);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform4f(
      viewport,
      2 / canvasWidth,
      2 / canvasHeight,
      width,
      height / width,
    );
    const source = image.naturalWidth / image.naturalHeight;
    const print = (width - 2 * inset) / (height - 2 * inset);
    gl.uniform4f(
      border,
      inset / width,
      inset / height,
      Math.min(1, print / source),
      Math.min(1, source / print),
    );
    if (fold || target || crease) wake();
  }

  function draw(dx = 0, dy = 0, roll = 0, turn = 0, scale = 1, alpha = 1) {
    const last = mesh.frames - 2;
    const position = clamp(fold, 0, 1) * last;
    const low = Math.min(last - 1, Math.floor(position));
    if (sample !== low) {
      sample = low;
      bindPose(1, Math.max(0, low - 1));
      bindPose(2, low);
      bindPose(3, low + 1);
      bindPose(4, Math.min(last, low + 2));
    }
    gl.uniform4f(
      motion,
      position - low,
      fold,
      crease * (1 - fold) ** 3,
      mesh.aspect,
    );
    gl.uniform2f(grip, grabX, grabY);
    gl.uniform2f(
      tilt,
      (y / height) * 0.55 + turn * 0.6,
      (x / width) * 0.68 + turn,
    );
    // Move the mesh inside a stationary canvas. No per-frame layout or style changes.
    const angle = (roll * Math.PI) / 180;
    gl.uniform4f(
      placement,
      dx,
      -dy,
      scale * Math.cos(angle),
      scale * Math.sin(angle),
    );
    gl.uniform1f(opacity, alpha);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, mesh.triangles.length, gl.UNSIGNED_SHORT, 0);
  }

  function wake() {
    if (!frame && !disposed) frame = requestAnimationFrame(tick);
  }

  function tick(time: number) {
    frame = 0;
    if (disposed || gl.isContextLost()) return;
    const dt = previous ? Math.min(time - previous, 64) : 16;
    previous = time;
    const steps = Math.ceil(dt / 8) || 1;
    const seconds = dt / steps / 1000;
    // The sheet gathers more slowly than the grabbed point follows the hand.
    for (let i = 0; i < steps; i++) {
      velocity += ((target - fold) * 238 - velocity * 26) * seconds;
      fold = clamp(fold + velocity * seconds, 0, 1);
      if (!flight) {
        vx += ((targetX - x) * 840 - vx * 43) * seconds;
        vy += ((targetY - y) * 840 - vy * 43) * seconds;
        x += vx * seconds;
        y += vy * seconds;
      }
    }
    if (Math.abs(target - fold) < 0.001 && Math.abs(velocity) < 0.04) {
      fold = target;
      velocity = 0;
    }
    if (fold < 0.3 || target) crease *= Math.exp(-dt / 94);
    const moving =
      Math.abs(targetX - x) + Math.abs(targetY - y) > 0.25 ||
      Math.abs(vx) + Math.abs(vy) > 2;
    if (!target && fold === 0 && crease < 0.012 && !moving) return reset();
    let turn = 0;
    const gather = fold * fold * (3 - 2 * fold);
    const offsetX = grabX * width * gather * 0.63;
    const offsetY = grabY * height * gather * 0.56;
    let dx = x + offsetX;
    let dy = y + offsetY;
    let roll = clamp(dx * 0.1 + dy * 0.075, -15, 15);
    let scale = 1;
    let alpha = 1;
    if (flight) {
      flight.elapsed += dt;
      const t = Math.min(1, flight.elapsed / flight.duration);
      if (t === 1) return flight.complete();
      const side = flight.side;
      // Carry the drag's position and rotation into the arc. End at the edge
      // of the stage, so we don't render an invisible flight before switching.
      const travel = 0.6 * t + 0.4 * t * t;
      dx = flight.x + (width * side * 0.72 - flight.x) * travel;
      dy = flight.y - height * t * (0.95 - 0.78 * t);
      x = dx - offsetX;
      y = dy - offsetY;
      roll = clamp(flight.x * 0.1 + flight.y * 0.075, -15, 15) + side * t * 72;
      turn = side * t * 1.9;
      scale = 1 - travel * 0.4;
      alpha = clamp((1 - t) * 4, 0, 1);
    }
    draw(dx, dy, roll, turn, scale, alpha);
    if (!canvas.hasAttribute("data-active")) canvas.dataset.active = "true";
    if (flight || moving || target !== fold || crease > 0.012) wake();
    else previous = 0;
  }

  return {
    prepare,
    reset,
    dispose,
    drag(dx = 0, dy = 0, gripX = 0, gripY = 0) {
      grabX = gripX;
      grabY = gripY;
      targetX = clamp(dx, -width * 0.45, width * 0.45);
      targetY = clamp(dy, -height * 0.42, height * 0.42);
      target =
        0.69 + Math.min(0.12, (Math.hypot(targetX, targetY) / width) * 0.34);
      if (!fold) velocity = 2.6;
      wake();
    },
    release() {
      flight = null;
      target = targetX = targetY = 0;
      crease = Math.max(crease, fold * 0.55);
      wake();
    },
    flick(side: number, complete: () => void) {
      const gather = fold * fold * (3 - 2 * fold);
      const startX = x + grabX * width * gather * 0.63;
      flight = {
        side,
        duration: clamp(340 - ((side * startX) / width) * 240, 210, 380),
        x: startX,
        y: y + grabY * height * gather * 0.56,
        elapsed: 0,
        complete,
      };
      target = 0.92;
      wake();
    },
  };
}
