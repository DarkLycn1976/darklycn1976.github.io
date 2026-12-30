/**
 * Lights the wolf picture as if it were a scene. A second, grey picture says
 * how near each part is, so the wolf turns a little towards the pointer, the
 * light falls on it from there, and clouds pass over the moon behind it.
 */

/** Where the eyes are, as a share of the picture's width and height */
const EYES = [0.279, 0.413, 0.421, 0.398];

const VERTEX = `
attribute vec2 corner;
varying vec2 at;
void main() {
  at = vec2(corner.x, -corner.y) * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 at;
uniform sampler2D picture, depth;
uniform vec4 eyes;
uniform vec3 wave;
uniform vec3 ink;
const vec3 GLOW = vec3(0.918, 0.937, 0.722);
// The nearest depth in the picture
const float TOP = 0.99;
uniform vec2 pointer, look;
uniform float time, opening, lid, gone, day;

// The second picture is two in one: how near it is above, the cut-out below
float half_(vec2 p, float from) {
  return texture2D(depth, vec2(p.x, from + clamp(p.y, 0.002, 0.998) * 0.5)).r;
}
float near(vec2 p) { return half_(p, 0.0); }

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3) * 0.2;
}
float glow(vec2 p, vec2 eye, float size) {
  vec2 d = (p - eye) * vec2(0.8, 1.25);
  return exp(-dot(d, d) / (size * size));
}

void main() {
  // A press sends a ring through the picture
  vec2 out_ = at - wave.xy;
  float ring = length(out_) - wave.z * 0.9;
  float push = exp(-ring * ring / 0.003) * max(0.0, 1.0 - wave.z);
  vec2 p = at - normalize(out_ + 0.0001) * push * 0.02;

  // Near parts move with the pointer, far ones against it. Going from the
  // nearest layer to the farthest, the first that is really there hides what
  // is behind it, so no edge can show twice
  float level = TOP, before = near(p - look * (TOP - 0.34)) - TOP;
  for (int i = 1; i <= 7; i++) {
    float next = TOP * (1.0 - float(i) / 7.0);
    float now = near(p - look * (next - 0.34)) - next;
    if (now >= 0.0) {
      level = mix(next, level, now / max(0.0001, now - before));
      break;
    }
    level = next;
    before = now;
  }
  p -= look * (level - 0.34);

  float wolf = smoothstep(0.3, 0.75, half_(p, 0.5));
  float tone = texture2D(picture, p).r;

  float slope = 0.012;
  vec3 facing = normalize(vec3(
    near(p - vec2(slope, 0)) - near(p + vec2(slope, 0)),
    near(p - vec2(0, slope)) - near(p + vec2(0, slope)), 0.22));
  vec3 lamp = normalize(vec3(pointer - p, 0.42));
  float reach = exp(-dot(pointer - p, pointer - p) / 0.16);
  float shine = max(0.0, dot(facing, lamp));

  float haze = cloud(p * vec2(2.6, 4.2) + vec2(time * 0.05, time * 0.012));
  float sky = tone * (0.5 + 0.75 * smoothstep(0.25, 0.75, haze));
  float fur = tone * (0.72 + 1.3 * reach * shine * (1.0 - tone))
            + 0.05 * reach * shine;
  float value = mix(sky, fur, wolf) + push * 0.12;

  // It opens in the dark: the eyes first, then the light spreads from them
  vec2 middle = (eyes.xy + eyes.zw) * 0.5;
  float away = length(p - middle);
  float lit = smoothstep(0.0, 0.4, opening * 1.5 - away) * (1.0 - gone);
  float edge = smoothstep(0.0, 0.26, at.x) * smoothstep(1.0, 0.86, at.x)
             * smoothstep(0.0, 0.1, at.y) * smoothstep(1.0, 0.62, at.y);

  vec2 gaze = clamp(pointer - middle, -0.5, 0.5) * 0.012;
  float open = 1.0 - lid;
  float breath = 0.82 + 0.18 * sin(time * 1.1);
  float core = glow(p, eyes.xy + gaze, 0.016) + glow(p, eyes.zw + gaze, 0.016);
  float halo = glow(p, eyes.xy, 0.07) + glow(p, eyes.zw, 0.07);
  float shut = min(1.0, glow(p, eyes.xy, 0.03) + glow(p, eyes.zw, 0.03));
  value = mix(value, 0.06, shut * lid);
  float shown = smoothstep(0.02, 0.3, opening) * (1.0 - gone * gone);
  float eye = (core * 1.1 + halo * 0.42 * breath) * open * shown;

  float grain = (hash(at * 917.0 + fract(time) * 3.1) - 0.5) * 0.05;
  value = clamp(value + grain * step(0.02, value), 0.0, 1.0);

  // Dark page: light on black. Light page: the wolf in ink, the moon a pale wash
  float shade = 1.0 - smoothstep(0.02, 0.8, value);
  vec3 night = vec3(value) * lit * edge;
  float cover = mix(sky * 0.22, shade * 0.96, wolf) * lit * edge;
  vec3 colour = mix(night, ink * cover, day);
  float a = mix(lit * edge * 0.98, cover, day);
  float e = clamp(eye, 0.0, 1.0);
  colour = colour * mix(1.0, 1.0 - e * 0.6, day) + GLOW * e;
  gl_FragColor = vec4(colour, clamp(a + e * 0.6, 0.0, 1.0));
}`;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Prepares the shaders without holding up the page while that happens */
async function program(gl: WebGLRenderingContext) {
  const background = gl.getExtension("KHR_parallel_shader_compile");
  const made = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  while (
    background &&
    !gl.isContextLost() &&
    !gl.getProgramParameter(made, background.COMPLETION_STATUS_KHR)
  )
    await new Promise(done => setTimeout(done, 16));
  return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
}

function colour(name: string) {
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.fillStyle = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  const value = parseInt(probe.fillStyle.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255].map(v => v / 255);
}

/**
 * Returns nothing when the browser cannot draw the scene. When it can, but too
 * slowly, the scene gets coarser, and if that is not enough calls giveUp.
 */
export async function startWolfScene(
  canvas: HTMLCanvasElement,
  picture: HTMLImageElement,
  depth: HTMLImageElement,
  signal: AbortSignal,
  giveUp: () => void
) {
  const gl = canvas.getContext("webgl", {
    failIfMajorPerformanceCaveat: true,
    antialias: false,
  });
  const made = gl && (await program(gl));
  if (!gl || !made || signal.aborted) return;

  gl.useProgram(made);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(gl.getAttribLocation(made, "corner"));
  gl.vertexAttribPointer(
    gl.getAttribLocation(made, "corner"),
    2,
    gl.FLOAT,
    false,
    0,
    0
  );
  for (const [unit, image] of [picture, depth].entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }
  const at = (name: string) => gl.getUniformLocation(made, name);
  gl.uniform1i(at("picture"), 0);
  gl.uniform1i(at("depth"), 1);
  gl.uniform4fv(at("eyes"), EYES);
  const uniform = Object.fromEntries(
    "pointer look wave time opening lid gone day ink"
      .split(" ")
      .map(name => [name, at(name)])
  );

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  /** Seconds the opening takes */
  const OPENING = 2.6;
  let paused = still.matches;
  let visible = true;
  let clock = paused ? OPENING : 0;
  let last = 0;
  let frame = 0;
  let gone = 0;
  let blinkAt = 4.5;
  let wave = { x: 0, y: 0, from: -9 };
  let touched = -9;
  let detail = 1;
  /** Most pixels across: enough for a 4K screen, if the computer keeps up */
  let most = 2400;
  let pace = 0.016;
  const target = { x: 0.2, y: 0.2 };
  const light = { x: 0.2, y: 0.2 };

  function readTheme() {
    gl!.uniform3fv(uniform.ink, colour("--foreground"));
    gl!.uniform1f(
      uniform.day,
      document.documentElement.dataset.theme === "light" ? 1 : 0
    );
  }

  function draw() {
    const opening = clamp(clock / OPENING);
    gl!.uniform2f(uniform.pointer, light.x, light.y);
    gl!.uniform2f(
      uniform.look,
      (light.x - 0.4) * 0.055,
      (light.y - 0.4) * 0.04
    );
    gl!.uniform3f(uniform.wave, wave.x, wave.y, Math.min(1, clock - wave.from));
    gl!.uniform1f(uniform.time, clock);
    gl!.uniform1f(uniform.opening, 1 - (1 - opening) ** 2);
    gl!.uniform1f(
      uniform.lid,
      Math.sin(Math.PI * clamp((clock - blinkAt) / 0.22))
    );
    gl!.uniform1f(uniform.gone, gone);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }

  function tick(now: number) {
    frame = 0;
    const passed = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    clock += passed;
    pace += (passed - pace) * 0.04;
    if (canvas.width > 1400 && pace > 0.028) {
      pace = 0.016;
      most = 1400;
      fit();
    } else if (pace > 0.045) {
      pace = 0.016;
      detail /= 2;
      if (detail < 0.5) return giveUp();
      fit();
    }
    // Without a pointer, as on a phone, the light wanders by itself
    if (clock - touched > 4) {
      target.x = 0.42 + 0.5 * Math.sin(clock * 0.45);
      target.y = 0.35 + 0.3 * Math.sin(clock * 0.31 + 1);
    }
    const ease = 1 - Math.exp(-passed * 5);
    light.x += (target.x - light.x) * ease;
    light.y += (target.y - light.y) * ease;
    if (clock > blinkAt + 0.3) blinkAt = clock + 2.5 + Math.random() * 4;
    const box = canvas.getBoundingClientRect();
    gone = clamp((scrollY / (box.bottom + scrollY)) * 1.35);
    draw();
    run();
  }

  function run() {
    const active = visible && !paused && !document.hidden;
    if (active && !frame) frame = requestAnimationFrame(tick);
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  }

  function fit() {
    // The pixels it covers on the screen, but never so few that edges turn jagged
    const shown = canvas.clientWidth * Math.min(2, devicePixelRatio || 1);
    const size = Math.round(Math.min(most, Math.max(600, shown)) * detail);
    if (!shown || size === canvas.width) return;
    canvas.width = canvas.height = size;
    gl!.viewport(0, 0, size, size);
    draw();
  }

  const resize = new ResizeObserver(fit);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  const theme = new MutationObserver(() => {
    readTheme();
    draw();
  });

  readTheme();
  resize.observe(canvas);
  seen.observe(canvas);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", run, { signal });
  addEventListener(
    "pointermove",
    ({ clientX, clientY, pointerType }) => {
      if (pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      target.x = Math.min(
        1.3,
        Math.max(-0.5, (clientX - box.left) / box.width)
      );
      target.y = Math.min(
        1.3,
        Math.max(-0.3, (clientY - box.top) / box.height)
      );
      touched = clock;
    },
    { signal, passive: true }
  );
  canvas.addEventListener(
    "pointerdown",
    ({ clientX, clientY }) => {
      const box = canvas.getBoundingClientRect();
      wave = {
        x: (clientX - box.left) / box.width,
        y: (clientY - box.top) / box.height,
        from: clock,
      };
    },
    { signal }
  );
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    theme.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  });

  return {
    get paused() {
      return paused;
    },
    toggle() {
      paused = !paused;
      // Never stop halfway through the opening, or with the eyes shut
      if (paused) {
        clock = Math.max(clock, OPENING);
        blinkAt = clock + 3;
      }
      draw();
      run();
    },
  };
}
