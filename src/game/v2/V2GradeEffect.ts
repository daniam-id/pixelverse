import { BlendFunction, Effect } from 'postprocessing';
import { Uniform, Vector2 } from 'three';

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

float pvGradeHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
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
  float ab = 0.0006 * dot(c, c) * 4.0;
  vec3 col;
  col.r = texture2D(inputBuffer, uv + c * ab).r;
  col.g = texture2D(inputBuffer, uv).g;
  col.b = texture2D(inputBuffer, uv - c * ab).b;
  return col;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float band = smoothstep(0.0, 0.30, abs(uv.y - uFocusY));
  float blur = band * band * uTilt * (uResolution.y / 360.0) * 1.1;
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
  col *= mix(vec3(0.9, 0.94, 1.12), vec3(1.05, 1.01, 0.95), smoothstep(0.1, 0.82, luma));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.16);
  luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, uSat);
  col = col * 0.99 + 0.01;

  vec2 vc = (uv - 0.5) * vec2(1.12, 1.0);
  float vig = smoothstep(1.15, 0.32, length(vc) * 1.55);
  col *= mix(1.0 - uVignette, 1.0, vig);

  float g = pvGradeHash(floor(uv * uResolution) + floor(uTime * 24.0) * 17.0) - 0.5;
  col += g * uGrain * (1.0 - uReduced * 0.7);
  col = clamp(col, 0.0, 1.0);

  col = pow(col, vec3(2.2));
  outputColor = vec4(col, inputColor.a);
}
`;

/** Lighter cinematic grade for the v2 3D experiments: ACES, split-tone, tilt-shift, vignette, grain. */
export class V2GradeEffect extends Effect {
  constructor() {
    super('V2GradeEffect', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ['uResolution', new Uniform(new Vector2(960, 540))],
        ['uTime', new Uniform(0)],
        ['uExposure', new Uniform(1.04)],
        ['uTilt', new Uniform(0.22)],
        ['uFocusY', new Uniform(0.52)],
        ['uVignette', new Uniform(0.22)],
        ['uGrain', new Uniform(0.002)],
        ['uSat', new Uniform(1.02)],
        ['uReduced', new Uniform(0.0)],
      ]),
    });
  }
}
