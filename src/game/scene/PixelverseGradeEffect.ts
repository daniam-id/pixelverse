import { BlendFunction, Effect } from 'postprocessing';
import { DataTexture, NearestFilter, RGBAFormat, Uniform, Vector2 } from 'three';
import { RENDER_PALETTE } from '@/game/theme/renderPalette';

const PALETTE_SIZE = 128;

function buildPaletteTexture(): DataTexture {
  const data = new Uint8Array(PALETTE_SIZE * 4);
  for (let i = 0; i < PALETTE_SIZE; i++) {
    const hex = RENDER_PALETTE[Math.min(i, RENDER_PALETTE.length - 1)].replace('#', '');
    data[i * 4] = parseInt(hex.slice(0, 2), 16);
    data[i * 4 + 1] = parseInt(hex.slice(2, 4), 16);
    data[i * 4 + 2] = parseInt(hex.slice(4, 6), 16);
    data[i * 4 + 3] = 255;
  }
  const tex = new DataTexture(data, PALETTE_SIZE, 1, RGBAFormat);
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const fragmentShader = /* glsl */ `
uniform vec2 uResolution;
uniform float uTime;
uniform float uExposure;
uniform float uTilt;
uniform float uFocusY;
uniform float uVignette;
uniform float uGrain;
uniform float uSat;
uniform float uReduced;
uniform float uDither;
uniform float uPaletteCount;
uniform sampler2D uPalette;

float pvGradeHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float pvB2(float a, float b) {
  return a * 2.0 + b * 3.0 - a * b * 4.0;
}

float pvBayer4(vec2 p) {
  vec2 m = mod(floor(p), 4.0);
  float lo = pvB2(mod(m.x, 2.0), mod(m.y, 2.0));
  float hi = pvB2(floor(m.x / 2.0), floor(m.y / 2.0));
  return (lo * 4.0 + hi + 0.5) / 16.0;
}

vec3 pvAces(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec3 pvSample(vec2 uv) {
  vec2 c = uv - 0.5;
  float ab = 0.0008 * dot(c, c) * 4.0;
  vec3 col;
  col.r = texture2D(inputBuffer, uv + c * ab).r;
  col.g = texture2D(inputBuffer, uv).g;
  col.b = texture2D(inputBuffer, uv - c * ab).b;
  return col;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float band = smoothstep(0.0, 0.30, abs(uv.y - uFocusY));
  float blur = band * band * uTilt * (uResolution.y / 360.0) * 1.4;
  vec3 col;
  if (blur > 0.05) {
    vec3 acc = vec3(0.0);
    float total = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398 + 0.3;
      float r = sqrt(float(i) + 0.5) / 2.828;
      vec2 off = vec2(cos(a), sin(a)) * r * blur / uResolution;
      float w = 1.0 - r * 0.45;
      acc += pvSample(uv + off) * w;
      total += w;
    }
    col = acc / total;
  } else {
    col = pvSample(uv);
  }

  col *= uExposure;
  col = pvAces(col);
  col = pow(col, vec3(1.0 / 2.2));

  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col *= mix(vec3(0.88, 0.92, 1.14), vec3(1.05, 1.01, 0.95), smoothstep(0.1, 0.82, luma));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);
  luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, uSat);
  col = col * 0.985 + 0.015;

  vec2 vc = (uv - 0.5) * vec2(1.12, 1.0);
  float vig = smoothstep(1.15, 0.32, length(vc) * 1.55);
  col *= mix(1.0 - uVignette, 1.0, vig);

  float g = pvGradeHash(floor(uv * uResolution) + floor(uTime * 24.0) * 17.0) - 0.5;
  col += g * uGrain * (1.0 - uReduced * 0.7);
  col = clamp(col, 0.0, 1.0);

  // unified pixel-art palette: ordered Bayer dither on the pixel grid, then nearest palette colour
  vec2 px = floor(uv * uResolution);
  float bayer = pvBayer4(px);
  vec3 q = clamp(col + (bayer - 0.5) * uDither, 0.0, 1.0);
  vec3 best = col;
  float bestD = 1e9;
  for (int i = 0; i < 128; i++) {
    if (float(i) >= uPaletteCount) break;
    vec3 c = texture2D(uPalette, vec2((float(i) + 0.5) / 128.0, 0.5)).rgb;
    vec3 d = q - c;
    float dd = dot(d, d);
    if (dd < bestD) {
      bestD = dd;
      best = c;
    }
  }
  col = best;

  col = pow(col, vec3(2.2));
  outputColor = vec4(col, inputColor.a);
}
`;

export class PixelverseGradeEffect extends Effect {
  constructor() {
    super('PixelverseGradeEffect', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ['uResolution', new Uniform(new Vector2(640, 360))],
        ['uTime', new Uniform(0)],
        ['uExposure', new Uniform(1.02)],
        ['uTilt', new Uniform(1.0)],
        ['uFocusY', new Uniform(0.52)],
        ['uVignette', new Uniform(0.24)],
        ['uGrain', new Uniform(0.006)],
        ['uSat', new Uniform(0.97)],
        ['uReduced', new Uniform(0.0)],
        ['uDither', new Uniform(0.05)],
        ['uPaletteCount', new Uniform(RENDER_PALETTE.length)],
        ['uPalette', new Uniform(buildPaletteTexture())],
      ]),
    });
  }
}
