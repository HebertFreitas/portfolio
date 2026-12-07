// Roda de serviços em WebGL2.
//
// Como funciona:
// - cada cartão é desenhado num canvas 2D e vira uma camada de uma textura;
// - o fragment shader faz ray-casting de até 4 cartões no espaço (posição x,
//   profundidade z, giro em Y), compondo do mais perto pro mais longe;
// - perto das bordas uma "lente" estica o cartão na vertical e o espreme na
//   horizontal (parece que ele curva pra fora), e cada canal de cor lê um
//   ponto um pouco diferente: é daí que sai a franja vermelha/azul;
// - as faixas de luz de cima e de baixo pegam a cor do cartão da frente.

const CARD_W = 256;
const CARD_H = 320;
const CARD_R = 10;
const FOCAL = 720;

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uTex;
uniform vec2 uRes;
uniform float uUnit;
uniform float uHalf;
uniform float uBand;
uniform vec4 uPose[4];
uniform vec4 uMeta[4];
uniform vec4 uGlow[4];
uniform vec3 uGlowCol[4];
out vec4 outColor;

const float F = ${FOCAL.toFixed(1)};
const vec2 CS = vec2(${CARD_W.toFixed(1)}, ${CARD_H.toFixed(1)});
const float CR = ${CARD_R.toFixed(1)};
const float L0 = 0.6;
const float LW = 0.36;

float sdBox(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// cor pré-multiplicada do cartão i no ponto p da tela (em unidades)
vec4 card(int i, vec2 p, float fpx, float fpy, out float depth){
  depth = 1e9;
  vec4 pose = uPose[i];
  vec4 meta = uMeta[i];
  if (pose.w < 0.0 || meta.x <= 0.0) return vec4(0.0);
  float c = cos(pose.z), sn = sin(pose.z);
  float k = p.x / F;
  float den = k * sn - c;
  if (abs(den) < 1e-5) return vec4(0.0);
  float B = F + pose.y;
  float s = (pose.x - B * k) / den;
  float t = B + s * sn;
  if (t < 4.0) return vec4(0.0);
  float y = t * p.y / F;
  // tamanho de um pixel da tela medido no cartão
  float dsdk = (B * c - pose.x * sn) / (den * den);
  float fs = min(abs(dsdk) * fpx / F, 64.0);
  float fy = min(t / F * fpy, 64.0);
  vec2 q = vec2(s, y);
  float d = sdBox(q, CS * 0.5, CR);
  float aa = max(max(fs, fy), 1e-3);
  float cov = clamp(0.5 - d / aa, 0.0, 1.0);
  if (cov <= 0.0) return vec4(0.0);
  vec2 uv = vec2(s / CS.x + 0.5, 0.5 - y / CS.y);
  if (den > 0.0) uv.x = 1.0 - uv.x;
  vec3 tex = textureGrad(uTex, vec3(uv, pose.w), vec2(fs / CS.x, 0.0), vec2(0.0, fy / CS.y)).rgb;
  depth = t;
  return vec4(tex * meta.y, 1.0) * cov * meta.x;
}

vec4 scene(vec2 p, float fpx, float fpy){
  vec4 col[4];
  float dep[4];
  for (int i = 0; i < 4; i++) col[i] = card(i, p, fpx, fpy, dep[i]);
  for (int i = 0; i < 3; i++)
    for (int j = 0; j < 3; j++)
      if (j < 3 - i && dep[j] > dep[j + 1]) {
        float td = dep[j]; dep[j] = dep[j + 1]; dep[j + 1] = td;
        vec4 tc = col[j]; col[j] = col[j + 1]; col[j + 1] = tc;
      }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 4; i++) acc += (1.0 - acc.a) * col[i];
  return acc;
}

// faixas de luz em cima e embaixo, pré-multiplicadas
vec4 glow(vec2 p){
  vec4 sum = vec4(0.0);
  float dy = min(abs(p.y - uBand), abs(p.y + uBand));
  if (dy > 90.0) return sum;
  for (int i = 0; i < 4; i++){
    vec4 g = uGlow[i];
    if (g.z <= 0.0) continue;
    float hx = exp(-pow(abs(p.x - g.x) / g.y, 4.0));
    if (hx < 0.002) continue;
    float core = exp(-pow(dy / (15.0 * (0.45 + 0.55 * sqrt(hx))), 2.2));
    float halo = 0.28 * exp(-pow(dy / 46.0, 2.0));
    float w = g.z * hx * (core + halo);
    sum += vec4(uGlowCol[i] * w, w);
  }
  if (sum.a <= 0.0) return vec4(0.0);
  float I = clamp(sum.a, 0.0, 1.0);
  return vec4((sum.rgb / sum.a) * pow(vec3(I), vec3(1.45, 1.1, 0.82)), pow(I, 0.82));
}

// lente: posição na tela (0..1 do meio até a borda) -> posição de origem.
// Depois de L0 a inclinação cai de 1 pra 0,25: o cartão chega esticado.
float lens(float a){
  if (a <= L0) return a;
  float x = a - L0;
  if (x <= LW){
    float t = x / LW;
    return L0 + x - 0.75 * LW * (t * t * t - 0.5 * t * t * t * t);
  }
  return L0 + LW - 0.375 * LW + (x - LW) * 0.25;
}

vec4 render(vec2 p){
  vec4 bg = glow(p);
  float px = 1.0 / uUnit;
  float a = abs(p.x) / uHalf;
  if (a < L0) {
    vec4 c = scene(p, px, px);
    return c + (1.0 - c.a) * bg;
  }
  float sg = p.x < 0.0 ? -1.0 : 1.0;
  float ramp = smoothstep(L0, 1.0, a);
  float vs = 1.0 + 0.5 * pow(ramp, 1.6);
  float blur = 1.0 + 26.0 * pow(smoothstep(0.66, 0.95, a), 1.5);
  float split = 0.055 * smoothstep(0.7, 0.96, a);
  float slope = max((lens(a + 0.002) - lens(a - 0.002)) / 0.004, 0.05);
  float gain = 1.0 + 0.18 * smoothstep(0.75, 0.95, a);
  vec3 acc = vec3(0.0);
  float alpha = 0.0;
  for (int ch = 0; ch < 3; ch++){
    float off = ch == 0 ? split : (ch == 1 ? 0.0 : -0.6 * split);
    float h = lens(a) + off;
    float v = vs * (ch == 0 ? 1.0 + 0.4 * split : (ch == 1 ? 1.0 : 1.0 - 0.4 * split));
    vec4 c = scene(vec2(sg * h * uHalf, p.y / v), px * slope * blur, px / v * (1.0 + 0.5 * blur));
    c.rgb = min(c.rgb * gain, vec3(c.a));
    vec4 o = c + (1.0 - c.a) * bg;
    acc[ch] = o[ch];
    alpha = max(alpha, o.a);
  }
  return vec4(acc, alpha);
}

void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uUnit;
  outColor = render(p);
}`;

// ------------------------------------------------------------------ cartão
const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = ([r, g, b], a) => `rgba(${r}, ${g}, ${b}, ${a})`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCard(canvas, service, index, font) {
  const ctx = canvas.getContext("2d");
  const scale = canvas.width / CARD_W;
  const [base, mid, light] = service.palette.map(hexToRgb);
  const white = [255, 255, 255];
  const accent = hexToRgb(service.accent || "#9fd0ff");

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, CARD_W, CARD_H);

  // fundo: noite no canto de cima, azul aceso no canto de baixo
  const lin = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  lin.addColorStop(0, rgba(base, 1));
  lin.addColorStop(0.5, rgba([10, 22, 64], 1));
  lin.addColorStop(1, rgba(mid, 1));
  ctx.fillStyle = lin;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const hot = ctx.createRadialGradient(CARD_W, CARD_H, 0, CARD_W, CARD_H, 230);
  hot.addColorStop(0, rgba(light, 0.95));
  hot.addColorStop(0.35, rgba(mid, 0.55));
  hot.addColorStop(1, rgba(mid, 0));
  ctx.fillStyle = hot;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const veil = ctx.createRadialGradient(30, 20, 0, 30, 20, 220);
  veil.addColorStop(0, rgba(base, 0.7));
  veil.addColorStop(1, rgba(base, 0));
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // grão leve, pra o degradê não fazer degraus
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let seed = 1234567 + index * 99991;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const n = (seed / 0x7fffffff - 0.5) * 5;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  ctx.strokeStyle = rgba(white, 0.22);
  ctx.lineWidth = 1;
  roundRect(ctx, 0.5, 0.5, CARD_W - 1, CARD_H - 1, CARD_R - 0.5);
  ctx.stroke();

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // título
  ctx.fillStyle = rgba(white, 0.97);
  ctx.font = `600 16.5px ${font}`;
  service.card.forEach((line, i) => ctx.fillText(line, 20, 46 + i * 20));

  // rodapé
  ctx.fillStyle = rgba(white, 0.84);
  ctx.font = `400 11.5px ${font}`;
  ctx.fillText(service.footer, 20, 298);

  // enfeite
  const cx = 128;
  const cy = 162;
  const kind = service.detail;
  ctx.save();
  if (kind === "regua") {
    const line = ctx.createLinearGradient(20, 0, 236, 0);
    line.addColorStop(0, rgba(white, 0.25));
    line.addColorStop(0.8, rgba(white, 0.8));
    line.addColorStop(1, rgba(white, 0.35));
    ctx.fillStyle = line;
    ctx.fillRect(20, 207.6, 216, 1);
    ctx.strokeStyle = "rgba(232, 199, 122, 0.85)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(62, 208, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#e8c77a";
    ctx.beginPath();
    ctx.arc(62, 208, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = rgba(white, 0.95);
    ctx.shadowBlur = 9 * scale;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(200, 208, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = `600 10px ${font}`;
    ctx.fillStyle = rgba(white, 0.72);
    if (service.labels?.[0]) ctx.fillText(service.labels[0], 20, 228);
    if (service.labels?.[1]) {
      ctx.textAlign = "right";
      ctx.fillText(service.labels[1], 236, 228);
      ctx.textAlign = "left";
    }
  } else if (kind === "mira") {
    ctx.fillStyle = rgba(white, 0.3);
    ctx.fillRect(cx - 0.4, 72, 0.8, 180);
    ctx.fillRect(14, cy - 0.4, 228, 0.8);
  } else if (kind === "onda") {
    for (let i = 0; i < 60; i++) {
      const x = 22 + i * 3.6;
      const amp = 1.5 + 7 * Math.abs(Math.sin(i * 1.7 + 0.4) * Math.cos(i * 0.53));
      const hi = i === 38;
      ctx.fillStyle = hi ? rgba(accent, 0.95) : rgba(white, 0.3);
      ctx.fillRect(x, 214 - (hi ? 9 : amp), hi ? 1.4 : 0.9, hi ? 18 : amp * 2);
    }
  } else if (kind === "anel") {
    for (let i = 0; i < 132; i++) {
      const t = (i / 132) * Math.PI * 2 - Math.PI / 2;
      const lit = 0.5 + 0.5 * Math.cos(t + Math.PI / 2);
      const len = 4 + 4 * Math.abs(Math.sin(i * 12.9898) * Math.sin(i * 4.14)) + 2 * lit;
      ctx.strokeStyle = rgba(accent, 0.2 + 0.5 * lit * lit);
      ctx.lineWidth = 1 + 0.6 * lit;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(t) * 70, cy + Math.sin(t) * 70);
      ctx.lineTo(cx + Math.cos(t) * (70 + len), cy + Math.sin(t) * (70 + len));
      ctx.stroke();
    }
  } else if (kind === "alvo") {
    [44, 68, 92].forEach((r, i) => {
      ctx.strokeStyle = rgba(accent, 0.36 - i * 0.09);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.shadowColor = rgba(white, 0.95);
    ctx.shadowBlur = 9 * scale;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(-0.62) * 68, cy + Math.sin(-0.62) * 68, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = rgba(white, 0.35);
    for (let i = 0; i < 25; i++) {
      ctx.beginPath();
      ctx.arc(48 + (i % 5) * 40, 82 + Math.floor(i / 5) * 40, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // número
  const label = String(index + 1).padStart(2, "0");
  ctx.save();
  ctx.font = `300 82px ${font}`;
  const width = ctx.measureText(label).width;
  const x = cx - width / 2;
  const grad = ctx.createLinearGradient(x, 0, x + width, 0);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(1, service.numeral || "#cfdcff");
  ctx.shadowColor = "rgba(190, 210, 255, 0.55)";
  ctx.shadowBlur = 12 * scale;
  ctx.fillStyle = grad;
  ctx.fillText(label, x, 190);
  ctx.restore();
}

// ------------------------------------------------------------------ poses
const smooth = (t) => t * t * (3 - 2 * t);

// q = distância (em cartões) do cartão até a frente. Volta [x, z, ângulo].
// O vizinho vai pro lado e pra trás, com a borda de fora vindo na direção
// de quem olha.
export function poseFor(q) {
  const sign = q < 0 ? -1 : 1;
  const a = Math.abs(q);
  const near = Math.min(a, 1);
  const far = Math.max(a - 1, 0);
  const e = smooth(near);
  const x = sign * (400 * (0.55 * near + 0.45 * e) + 300 * far);
  const z = 330 * e + 260 * far;
  const angle = -sign * (0.62 * e + 0.5 * far);
  return [x, z, angle];
}

// ------------------------------------------------------------------ GL
function compile(gl, type, src) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

export function createWheelRenderer(canvas, services, options = {}) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(prog));
    return null;
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const loc = {};
  ["uTex", "uRes", "uUnit", "uHalf", "uBand", "uPose", "uMeta", "uGlow", "uGlowCol"].forEach(
    (name) => {
      loc[name] = gl.getUniformLocation(prog, name);
    },
  );
  const tex = gl.createTexture();
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const font = options.font || "system-ui, sans-serif";
  const count = services.length;
  const glowColors = services.map((s) => hexToRgb(s.glow || "#4f8cf0").map((v) => v / 255));

  let texSize = 0;
  let width = 0;
  let height = 0;
  let unit = 1;
  let stage = [760, 440];
  let lastPos = 0;

  const pose = new Float32Array(16);
  const meta = new Float32Array(16);
  const glow = new Float32Array(16);
  const glowCol = new Float32Array(12);

  function uploadTextures(size) {
    texSize = size;
    const w = size;
    const h = Math.round((size * CARD_H) / CARD_W);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, count, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const scratch = document.createElement("canvas");
    scratch.width = w;
    scratch.height = h;
    services.forEach((service, i) => {
      drawCard(scratch, service, i, font);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, scratch);
    });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.round(rect.width * dpr);
    height = Math.round(rect.height * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    stage = rect.width <= 620 ? [430, 440] : [760, 440];
    unit = Math.min(width / stage[0], height / stage[1]);
    const size = Math.min(1024, Math.max(256, Math.ceil((CARD_W * unit * 1.25) / 64) * 64));
    if (size !== texSize) uploadTextures(size);
    render(lastPos);
  }

  function render(pos) {
    lastPos = pos;
    if (!width) return;
    // os 4 cartões mais perto da frente (dando a volta)
    const list = services
      .map((_, k) => {
        let q = (k - pos) % count;
        if (q > count / 2) q -= count;
        if (q < -count / 2) q += count;
        return { k, q };
      })
      .sort((a, b) => Math.abs(a.q) - Math.abs(b.q))
      .slice(0, 4);
    for (let i = 0; i < 4; i++) {
      const item = list[i];
      if (!item || Math.abs(item.q) > 2.05) {
        pose.set([0, 0, 0, -1], i * 4);
        meta.set([0, 0, 0, 0], i * 4);
        glow.set([0, 1, 0, 0], i * 4);
        continue;
      }
      const [x, z, angle] = poseFor(item.q);
      const a = Math.abs(item.q);
      const alpha = a <= 1.2 ? 1 : Math.max(0, 1 - (a - 1.2) / 0.7);
      const dim = 1 - 0.18 * Math.min(1, a);
      pose.set([x, z, angle, item.k], i * 4);
      meta.set([alpha, dim, 0, 0], i * 4);
      // a luz fica em cima de quem está de frente
      const depth = FOCAL / (FOCAL + z);
      const facing = Math.max(0, 1 - a * 1.25);
      glow.set([x * depth, CARD_W * 0.62 * depth * Math.cos(angle) + 30, 0.95 * facing, 0], i * 4);
      glowCol.set(glowColors[item.k], i * 3);
    }
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.uniform1i(loc.uTex, 0);
    gl.uniform2f(loc.uRes, width, height);
    gl.uniform1f(loc.uUnit, unit);
    gl.uniform1f(loc.uHalf, stage[0] / 2);
    gl.uniform1f(loc.uBand, stage[1] / 2 - 14);
    gl.uniform4fv(loc.uPose, pose);
    gl.uniform4fv(loc.uMeta, meta);
    gl.uniform4fv(loc.uGlow, glow);
    gl.uniform3fv(loc.uGlowCol, glowCol);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    resize,
    render,
    // em unidades do palco: onde o clique caiu em relação ao meio
    hitOffset(clientX) {
      const rect = canvas.getBoundingClientRect();
      const dpr = width / rect.width;
      return ((clientX - rect.left - rect.width / 2) * dpr) / unit;
    },
    refreshTextures() {
      if (texSize) uploadTextures(texSize);
      render(lastPos);
    },
    destroy() {
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteBuffer(buffer);
    },
  };
}
