/*
 * The hero visual: the backdoor.
 *
 * A heavy steel security door, ajar in a dark corridor. The room behind it is
 * flooded with red light, so a narrow blade of red escapes through the gap,
 * catches the door's edge, the frame and the wet floor. The scene is
 * raymarched from a few signed-distance primitives, with a thin 2D layer for
 * drifting dust and a small technical readout.
 */
(() => {
  "use strict";

  const stage = document.querySelector(".backdoor-stage");
  const canvas = document.querySelector(".backdoor-canvas");
  const overlay = document.querySelector(".backdoor-overlay");
  if (!stage || !canvas || !overlay) return;

  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  const ctx = overlay.getContext("2d", { alpha: true });
  if (!gl || !ctx) {
    stage.classList.add("backdoor-fallback");
    return;
  }

  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VERTEX = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif

    uniform vec2 u_res;
    uniform vec2 u_shift;
    uniform float u_time;
    uniform vec2 u_cam;
    uniform float u_flicker;
    uniform float u_open;
    uniform float u_energy;

    const float PI = 3.14159265;
    const vec3 CAM_POS = vec3(1.05, 1.45, 5.2);
    const vec3 CAM_FWD = vec3(-0.2082, -0.0497, -0.9763);
    const vec3 CAM_RIGHT = vec3(0.9781, 0.0, -0.2086);
    const vec3 CAM_UP = vec3(-0.0104, 0.9980, -0.0486);
    const float FOCAL = 1.27;

    const vec3 HINGE = vec3(-0.75, 1.17, 0.02);
    const vec3 GAP = vec3(0.74, 1.17, -0.35);
    const vec3 LAMP = vec3(1.15, 1.3, -1.8);
    const vec3 SPILL = vec3(0.95, 1.02, 0.34);
    const vec3 AABB_MIN = vec3(-0.94, -0.05, -1.32);
    const vec3 AABB_MAX = vec3(0.94, 2.45, 0.22);

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float value = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        value += amp * vnoise(p);
        p = rot * p * 2.03 + 11.7;
        amp *= 0.5;
      }
      return value;
    }

    float sdBox(vec3 p, vec3 b) {
      vec3 q = abs(p) - b;
      return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
    }

    float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
      vec3 pa = p - a;
      vec3 ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      return length(pa - ba * h) - r;
    }

    float sdCylY(vec3 p, float r, float h) {
      vec2 d = vec2(length(p.xz) - r, abs(p.y) - h);
      return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
    }

    vec3 doorLocal(vec3 p) {
      vec3 q = p - HINGE;
      float c = cos(u_open);
      float s = sin(u_open);
      return vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c);
    }

    float sdBar(vec3 q) {
      float bar = sdCapsule(q, vec3(0.72, -0.02, 0.108), vec3(1.34, -0.02, 0.108), 0.028);
      bar = min(bar, sdCapsule(q, vec3(0.78, -0.02, 0.052), vec3(0.78, -0.02, 0.1), 0.016));
      bar = min(bar, sdCapsule(q, vec3(1.28, -0.02, 0.052), vec3(1.28, -0.02, 0.1), 0.016));
      return bar;
    }

    float sdDoor(vec3 p) {
      vec3 q = doorLocal(p);
      float d = sdBox(q - vec3(0.75, 0.0, 0.0), vec3(0.75, 1.15, 0.05)) - 0.006;

      float py = q.y - 0.72 * floor(q.y / 0.72 + 0.5);
      float cut = sdBox(vec3(q.x - 0.75, py, q.z - 0.075), vec3(0.55, 0.25, 0.045));
      d = max(d, -cut);

      float plate = sdBox(q - vec3(1.36, 0.34, 0.062), vec3(0.055, 0.12, 0.018));
      d = min(d, plate);
      d = min(d, sdBar(q));
      return d;
    }

    float sdHinge(vec3 p) {
      return sdCylY(p - vec3(-0.75, 1.17, 0.02), 0.032, 1.06);
    }

    float sdFrame(vec3 p) {
      float l = sdBox(p - vec3(-0.81, 1.17, 0.045), vec3(0.06, 1.17, 0.1)) - 0.004;
      float r = sdBox(p - vec3(0.81, 1.17, 0.045), vec3(0.06, 1.17, 0.1)) - 0.004;
      float t = sdBox(p - vec3(0.0, 2.37, 0.045), vec3(0.87, 0.06, 0.1)) - 0.004;
      return min(min(l, r), t);
    }

    float mapScene(vec3 p) {
      return min(min(sdDoor(p), sdHinge(p)), sdFrame(p));
    }

    vec3 calcNormal(vec3 p) {
      const float e = 0.0016;
      vec2 h = vec2(e, 0.0);
      return normalize(vec3(
        mapScene(p + h.xyy) - mapScene(p - h.xyy),
        mapScene(p + h.yxy) - mapScene(p - h.yxy),
        mapScene(p + h.yyx) - mapScene(p - h.yyx)
      ));
    }

    /* A cheap model of the red light line behind the gap: the halo it throws
       into the haze, and the way it reflects from a wet floor. */
    float lightHalo(vec3 ro, vec3 rd) {
      vec2 o = ro.xz - GAP.xz;
      vec2 v = rd.xz;
      float t = clamp(-dot(o, v) / max(dot(v, v), 1e-4), 0.0, 16.0);
      vec2 q = o + v * t;
      float dxz = length(q);
      float y = ro.y + rd.y * t;
      float band = smoothstep(2.75, 2.35, y) * smoothstep(-0.2, 0.25, y);
      float core = exp(-dxz * dxz * 64.0);
      float wide = exp(-dxz * dxz * 7.0);
      return (core * 0.7 + wide * 0.16) * band;
    }

    vec3 keyLight(vec3 n) {
      vec3 L = normalize(vec3(-0.5, 0.7, 0.52));
      return vec3(0.62, 0.72, 0.94) * max(dot(n, L), 0.0);
    }

    /* The red light that makes it out of the gap and grazes the corridor,
       the frame and the face of the door. */
    vec3 gapSpill(vec3 p, vec3 n) {
      vec3 rel = SPILL - p;
      float d2 = dot(rel, rel);
      vec3 L = rel * inversesqrt(max(d2, 1e-4));
      float ndl = max(dot(n, L), 0.0);
      float att = 1.0 / (1.0 + d2 * 2.6);
      return vec3(1.0, 0.052, 0.03) * ndl * att * u_energy;
    }

    vec3 roomLight(vec3 p, vec3 n) {
      vec3 rel = LAMP - p;
      float d2 = dot(rel, rel);
      vec3 L = rel * inversesqrt(max(d2, 1e-4));
      float ndl = max(dot(n, L), 0.0);
      float att = 1.0 / (1.0 + d2 * 2.4);
      return vec3(1.0, 0.08, 0.045) * ndl * att;
    }

    vec3 shadeDoor(vec3 p, vec3 n, vec3 rd) {
      vec3 q = doorLocal(p);
      float grime = fbm(q.xy * 2.8 + 9.0);
      float brushed = fbm(vec2(q.x * 62.0, q.y * 0.9) + 5.0);
      float micro = vnoise(q.xy * 38.0);
      vec3 albedo = vec3(0.155, 0.152, 0.15)
        * (0.78 + 0.44 * grime + 0.16 * brushed);
      albedo *= 0.94 + 0.12 * micro;

      vec3 V = -rd;
      vec3 Lk = normalize(vec3(-0.5, 0.7, 0.52));
      float key = max(dot(n, Lk), 0.0);
      float top = 0.34 + 0.66 * smoothstep(-1.15, 0.95, q.y);
      float fill = max(dot(n, normalize(vec3(0.1, 0.32, 1.0))), 0.0);
      float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
      vec3 Hk = normalize(Lk + V);
      float spec = pow(max(dot(n, Hk), 0.0), 22.0);

      vec3 col = albedo * (0.14 + key * top * 0.95 + fill * 0.2);
      col += vec3(0.6, 0.68, 0.85) * spec * 0.16;
      col += vec3(0.35, 0.42, 0.58) * fres * 0.05;

      col += albedo * gapSpill(p, n) * 2.3;
      col += albedo * roomLight(p, n) * 0.45;

      col *= 0.62 + 0.38 * smoothstep(0.0, 0.5, q.y);
      return col;
    }

    vec3 shadeBar(vec3 p, vec3 n, vec3 rd) {
      vec3 V = -rd;
      vec3 Lk = normalize(vec3(-0.5, 0.7, 0.52));
      vec3 Hk = normalize(Lk + V);
      vec3 Hr = normalize(SPILL - p + V);
      vec3 Hl = normalize(LAMP - p + V);
      float specK = pow(max(dot(n, Hk), 0.0), 16.0);
      float specR = pow(max(dot(n, Hr), 0.0), 26.0);
      float specL = pow(max(dot(n, Hl), 0.0), 30.0);

      vec3 col = vec3(0.09, 0.092, 0.098) * (0.25 + 0.75 * max(dot(n, Lk), 0.0));
      col += vec3(0.65, 0.75, 0.95) * specK * 0.5;
      col += vec3(1.0, 0.07, 0.04) * specR * 0.9;
      col += vec3(1.0, 0.09, 0.05) * specL * 0.35;
      col += vec3(0.9, 0.08, 0.045) * roomLight(p, n) * 1.4;
      col += vec3(0.9, 0.06, 0.04) * gapSpill(p, n) * 1.2;
      return col;
    }

    vec3 shadeFrame(vec3 p, vec3 n, vec3 rd) {
      float coarse = fbm(p.xy * 4.0 + 21.0);
      vec3 albedo = vec3(0.2, 0.198, 0.195) * (0.74 + 0.48 * coarse);
      vec3 V = -rd;
      vec3 Lk = normalize(vec3(-0.5, 0.7, 0.52));
      float key = max(dot(n, Lk), 0.0);
      float fill = max(dot(n, normalize(vec3(0.1, 0.32, 1.0))), 0.0);
      vec3 Hk = normalize(Lk + V);
      float spec = pow(max(dot(n, Hk), 0.0), 30.0);
      vec3 col = albedo * (0.15 + key * 0.62 + fill * 0.14);
      col += vec3(0.68, 0.78, 0.96) * spec * 0.28;

      col += albedo * gapSpill(p, n) * 2.9;
      col += albedo * roomLight(p, n) * 0.7;
      vec3 Hr = normalize(SPILL - p + V);
      col += vec3(1.0, 0.1, 0.06) * pow(max(dot(n, Hr), 0.0), 40.0) * 0.45;
      return col;
    }

    vec3 shadeWall(vec3 p, vec3 n, vec3 rd) {
      float concrete = fbm(p.xy * 2.3 + 4.0);
      float speck = vnoise(p.xy * 90.0);
      vec3 albedo = vec3(0.115, 0.115, 0.12)
        * (0.56 + 0.8 * concrete + 0.12 * speck);

      vec3 Lk = normalize(vec3(-0.5, 0.7, 0.52));
      vec3 col = albedo * (0.08 + max(dot(n, Lk), 0.0) * 0.62);
      col += albedo * 0.03;

      float pool = exp(-(
        pow((p.x + 0.7) / 2.0, 2.0) + pow((p.y - 1.75) / 1.75, 2.0)
      ));
      col *= 0.3 + 0.7 * pool;

      /* Soft contact shading where the door frame sits on the wall. */
      float aoX = smoothstep(0.06, 0.42, abs(p.x) - 0.87);
      float aoY = smoothstep(2.44, 2.6, p.y);
      col *= (0.55 + 0.45 * aoX) * (1.0 - 0.35 * aoY);

      col += albedo * gapSpill(p, n) * 3.2;
      return col;
    }

    vec3 shadeFloor(vec3 p, vec3 n, vec3 rd) {
      float concrete = fbm(p.xz * 2.2 + 3.7);
      float wet = smoothstep(0.35, 0.7, fbm(p.xz * 0.8 + 7.4));
      vec3 albedo = vec3(0.075, 0.074, 0.076) * (0.56 + 0.82 * concrete);

      vec3 col = albedo * (0.22 + 0.42 * exp(-pow(p.z / 3.2, 2.0)));
      col += albedo * roomLight(p, n) * 0.9;
      col += albedo * gapSpill(p, n) * 2.4;

      /* Mirror the light line in the wet floor. */
      vec3 rr = reflect(rd, vec3(0.0, 1.0, 0.0));
      float halo = lightHalo(p + vec3(0.0, 0.002, 0.0), rr);
      col += vec3(1.0, 0.055, 0.035) * halo * (0.2 + 0.9 * wet) * u_flicker;

      /* Red light reaching the floor in front of the door. */
      float beam = exp(-length(vec2((p.x - 0.74) * 0.62, (p.z - 0.1) * 0.32)) * 2.2);
      col += vec3(1.0, 0.04, 0.025) * beam * (0.06 + 0.16 * wet) * u_energy;

      /* The room's floor, visible through the opening, carries the same red. */
      float inside = 1.0 - smoothstep(-0.45, 0.1, p.z);
      float inner = exp(-length(vec2((p.x - 0.55) * 0.85, (p.z + 0.85) * 0.6)) * 2.0);
      col += vec3(1.0, 0.035, 0.022) * inner * inside * (0.08 + 0.1 * wet);

      /* Puddles; a reflection smear. */
      float puddle = smoothstep(0.58, 0.8, wet);
      col *= 1.0 - 0.25 * puddle;
      return col;
    }

    vec3 shadeRoom(vec3 p) {
      float core = exp(-pow((p.y - 1.12) / 0.95, 2.0));
      float low = smoothstep(-0.05, 0.45, p.y) * smoothstep(2.45, 2.0, p.y);
      float smoke = 0.78 + 0.22 * vnoise(vec2(p.x * 1.8, p.y * 4.6 - u_time * 0.28));
      float flick = 0.92 + 0.05 * sin(u_time * 11.0) + 0.03 * sin(u_time * 3.3 + 1.2);
      vec3 deep = vec3(0.34, 0.008, 0.004);
      vec3 hot = vec3(1.0, 0.14, 0.06);
      vec3 col = mix(deep, hot, 0.24 + 0.7 * core);
      col *= (0.32 + 0.68 * low) * smoke * flick;
      return col;
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
      uv /= u_shift.y;
      uv.x += u_shift.x;

      vec3 rdw = normalize(CAM_RIGHT * uv.x + CAM_UP * uv.y + CAM_FWD * FOCAL);
      vec3 row = CAM_POS + vec3(u_cam, 0.0);

      vec3 color = vec3(0.0022, 0.0014, 0.0013);

      /* Analytic floor. */
      float tFloor = -1.0;
      if (rdw.y < -0.0005) {
        float t = -row.y / rdw.y;
        vec3 p = row + rdw * t;
        if (t > 0.0 && abs(p.x) < 7.0 && p.z > -5.0 && p.z < 8.0) tFloor = t;
      }

      /* Analytic wall around the doorway. */
      float tWall = -1.0;
      float tOpen = -1.0;
      if (rdw.z < -0.0005) {
        float t = -row.z / rdw.z;
        vec3 p = row + rdw * t;
        if (t > 0.0 && abs(p.x) < 6.0 && p.y > 0.0 && p.y < 3.5) {
          if (abs(p.x) < 0.76 && p.y < 2.34) {
            tOpen = t;
          } else {
            tWall = t;
          }
        }
      }

      /* Raymarch the door, bar, hinges and frame inside their bounding box. */
      float tDoor = -1.0;
      float mat = 0.0;
      if (rdw.z < 0.0005) {
        vec3 inv = 1.0 / rdw;
        vec3 a = (AABB_MIN - row) * inv;
        vec3 b = (AABB_MAX - row) * inv;
        vec3 lo = min(a, b);
        vec3 hi = max(a, b);
        float tn = max(max(lo.x, lo.y), lo.z);
        float tf = min(min(hi.x, hi.y), hi.z);
        if (tf > max(tn, 0.0)) {
          float t = max(tn, 0.0);
          for (int i = 0; i < 64; i++) {
            vec3 p = row + rdw * t;
            float d = mapScene(p);
            if (d < 0.0016) {
              tDoor = t;
              if (sdBar(doorLocal(p)) < 0.002) mat = 2.0;
              else if (sdFrame(p) < 0.002) mat = 3.0;
              else if (sdHinge(p) < 0.002) mat = 4.0;
              else mat = 1.0;
              break;
            }
            t += d * 0.9;
            if (t > tf) break;
          }
        }
      }

      float tHit = 1e9;
      int hitType = 0;
      if (tDoor > 0.0) { tHit = tDoor; hitType = 1; }
      if (tFloor > 0.0 && tFloor < tHit) { tHit = tFloor; hitType = 2; }
      if (tWall > 0.0 && tWall < tHit) { tHit = tWall; hitType = 3; }

      if (hitType == 1) {
        vec3 p = row + rdw * tHit;
        vec3 n = calcNormal(p);
        if (mat < 1.5) color = shadeDoor(p, n, rdw);
        else if (mat < 2.5) color = shadeBar(p, n, rdw);
        else color = shadeFrame(p, n, rdw);
      } else if (hitType == 2) {
        vec3 p = row + rdw * tHit;
        color = shadeFloor(p, vec3(0.0, 1.0, 0.0), rdw);
      } else if (hitType == 3) {
        vec3 p = row + rdw * tHit;
        color = shadeWall(p, vec3(0.0, 0.0, 1.0), rdw);
      } else if (tOpen > 0.0) {
        color = shadeRoom(row + rdw * tOpen);
      }

      /* Haze around the light line, then a filmic curve. */
      float halo = lightHalo(row, rdw);
      color += vec3(1.0, 0.03, 0.02) * halo * 0.55 * u_flicker * u_energy;

      color = 1.0 - exp(-color * 1.45);
      color = pow(color, vec3(0.92));
      float grain = hash21(gl_FragCoord.xy + fract(u_time)) - 0.5;
      color += grain * 0.014;
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(log || "Shader compile failed");
    }
    return shader;
  }

  let program;
  try {
    const vs = compileShader(gl.VERTEX_SHADER, VERTEX);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT);
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "Program link failed");
    }
  } catch (error) {
    console.error("Backdoor hero:", error);
    stage.classList.add("backdoor-fallback");
    return;
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const aPos = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "u_res");
  const uShift = gl.getUniformLocation(program, "u_shift");
  const uTime = gl.getUniformLocation(program, "u_time");
  const uCam = gl.getUniformLocation(program, "u_cam");
  const uFlicker = gl.getUniformLocation(program, "u_flicker");
  const uOpen = gl.getUniformLocation(program, "u_open");
  const uEnergy = gl.getUniformLocation(program, "u_energy");

  gl.clearColor(0, 0, 0, 1);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);

  function mulberry32(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6d2b79f5) | 0;
      let t = Math.imul(value ^ (value >>> 15), 1 | value);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(0x646f6f72);

  /* Camera, hinge and swing limits. These mirror the constants in the shader
     so a pointer can be projected back onto the door leaf. */
  const CAM_POS = [1.05, 1.45, 5.2];
  const CAM_FWD = [-0.2082, -0.0497, -0.9763];
  const CAM_RIGHT = [0.9781, 0.0, -0.2086];
  const CAM_UP = [-0.0104, 0.998, -0.0486];
  const FOCAL = 1.27;
  const HINGE = [-0.75, 1.17, 0.02];
  const REST_OPEN = 0.72;
  const PUSH_OPEN = 0.9;

  let W = 0;
  let H = 0;
  let DPR = 1;
  let renderScale = 1;
  let compact = false;
  let viewShift = 0;
  let viewZoom = 1;
  let dust = [];
  let raf = 0;
  let lastTime = 0;
  let running = false;
  let visible = true;

  let doorAngle = REST_OPEN;
  let doorTarget = REST_OPEN;
  let doorVelocity = 0;
  let pressing = false;
  let hoverDoor = false;
  let lastPointerX = null;
  let lastPointerY = null;

  function buildDust() {
    const count = compact ? 18 : Math.round(Math.min(42, Math.max(22, (W * H) / 46000)));
    dust = [];
    for (let i = 0; i < count; i += 1) {
      const nearDoor = random() < 0.55;
      dust.push({
        x: nearDoor ? W * (0.12 + random() * 0.36) : random() * W,
        y: random() * H,
        r: 0.35 + random() * 0.9,
        alpha: 0.03 + random() * 0.11,
        warm: nearDoor && random() < 0.7,
        phase: random() * TAU,
      });
    }
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    compact = W <= 900;

    let scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const maxPixels = compact ? 1000000 : 1800000;
    scale = Math.min(scale, Math.sqrt(maxPixels / (W * H)));
    scale = Math.max(1, scale);
    renderScale = scale;

    const glW = Math.max(1, Math.round(W * renderScale));
    const glH = Math.max(1, Math.round(H * renderScale));
    if (canvas.width !== glW || canvas.height !== glH) {
      canvas.width = glW;
      canvas.height = glH;
    }
    gl.viewport(0, 0, glW, glH);
    gl.uniform2f(uRes, glW, glH);

    DPR = Math.min(window.devicePixelRatio || 1, 2);
    overlay.width = Math.max(1, Math.round(W * DPR));
    overlay.height = Math.max(1, Math.round(H * DPR));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const aspect = W / H;
    viewShift = compact ? 0 : (0.5 - 0.25) * aspect;
    viewZoom = compact ? 1.3 : 1;
    gl.uniform2f(uShift, viewShift, viewZoom);

    buildDust();
    drawGL();
    drawOverlay();
  }

  function drawGL() {
    const progress = Math.max(
      0,
      Math.min(1, (doorAngle - REST_OPEN) / (PUSH_OPEN - REST_OPEN))
    );
    gl.uniform1f(uTime, 0);
    gl.uniform2f(uCam, 0, 0);
    gl.uniform1f(uFlicker, 1);
    gl.uniform1f(uOpen, doorAngle);
    gl.uniform1f(uEnergy, 1 + 0.18 * progress);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function drawDust() {
    for (const mote of dust) {
      const twinkle = 0.62 + 0.38 * Math.sin(mote.phase);
      if (mote.warm) {
        ctx.fillStyle = `rgba(255, 72, 52, ${mote.alpha * twinkle})`;
      } else {
        ctx.fillStyle = `rgba(255, 225, 215, ${mote.alpha * twinkle * 0.55})`;
      }
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.r, 0, TAU);
      ctx.fill();
    }
  }

  function drawReadout() {
    ctx.font = '9px "IBM Plex Mono", ui-monospace, monospace';
    ctx.letterSpacing = "0.16em";
    ctx.textBaseline = "alphabetic";

    if (W < 900) {
      ctx.textAlign = "center";
      if (pressing) {
        ctx.fillStyle = "rgba(255, 84, 66, 0.95)";
        ctx.fillText("DOOR · OPEN", W / 2, H - 14);
      } else {
        ctx.fillStyle = "rgba(255, 84, 66, 0.56)";
        ctx.fillText("HOLD TO OPEN", W / 2, H - 14);
      }
      ctx.letterSpacing = "0px";
      return;
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.textAlign = "left";
    ctx.fillText("ACCESS // BACKDOOR", 34, H - 40);
    if (pressing) {
      ctx.fillStyle = "rgba(255, 84, 66, 0.98)";
      ctx.fillText("DOOR · OPEN", 34, H - 26);
    } else if (hoverDoor) {
      ctx.fillStyle = "rgba(255, 84, 66, 0.92)";
      ctx.fillText("HOLD TO OPEN", 34, H - 26);
    } else {
      ctx.fillStyle = "rgba(255, 84, 66, 0.56)";
      ctx.fillText("HOLD TO OPEN", 34, H - 26);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillText("LAT 30.04N · LON 31.23E", W - 34, H - 26);
    ctx.letterSpacing = "0px";
  }

  function drawFocusRing() {
    if (!stage.matches(":focus-visible")) return;
    const quad = doorQuad(doorAngle);
    if (!quad) return;

    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const [x, y] of quad) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    const pad = 12;
    left -= pad;
    top -= pad;
    right += pad;
    bottom += pad;
    const arm = Math.min(18, (right - left) * 0.25, (bottom - top) * 0.25);

    ctx.strokeStyle = "rgba(255, 84, 66, 0.9)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, top + arm);
    ctx.lineTo(left, top);
    ctx.lineTo(left + arm, top);
    ctx.moveTo(right - arm, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, top + arm);
    ctx.moveTo(right, bottom - arm);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right - arm, bottom);
    ctx.moveTo(left + arm, bottom);
    ctx.lineTo(left, bottom);
    ctx.lineTo(left, bottom - arm);
    ctx.stroke();
  }

  function drawOverlay() {
    ctx.clearRect(0, 0, W, H);
    drawDust();
    drawReadout();
    drawFocusRing();
  }

  function advanceDoor(seconds) {
    /* Run fixed physics sub-steps so a throttled or stalled tab catches up
       instead of playing the swing back in slow motion. */
    const h = 1 / 120;
    let left = seconds;
    while (left > 0) {
      const dt = Math.min(h, left);
      const force = (doorTarget - doorAngle) * 82 - doorVelocity * 16.4;
      doorVelocity += force * dt;
      doorAngle += doorVelocity * dt;
      left -= dt;

      if (Math.abs(doorTarget - doorAngle) < 0.0005 && Math.abs(doorVelocity) < 0.004) {
        doorAngle = doorTarget;
        doorVelocity = 0;
        return;
      }
    }
  }

  function step(now) {
    if (!running) return;
    const dt = Math.min(0.25, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    advanceDoor(dt);
    drawGL();
    if (stage.matches(":focus-visible")) drawOverlay();

    if (doorAngle === doorTarget && doorVelocity === 0) {
      running = false;
      return;
    }

    raf = window.requestAnimationFrame(step);
  }

  function start() {
    if (document.hidden) return;
    if (reducedMotion) {
      doorAngle = doorTarget;
      doorVelocity = 0;
      drawGL();
      return;
    }
    if (running) return;
    running = true;
    lastTime = performance.now();
    raf = window.requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    window.cancelAnimationFrame(raf);
  }

  function setPressed(active) {
    if (pressing === active) return;
    pressing = active;
    doorTarget = active ? PUSH_OPEN : REST_OPEN;
    stage.classList.toggle("door-pressed", active);
    drawOverlay();
    start();
  }

  function setHover(active) {
    if (hoverDoor === active) return;
    hoverDoor = active;
    stage.classList.toggle("door-hover", active);
    drawOverlay();
  }

  function releaseDoor(keepHover) {
    if (!pressing) return;
    pressing = false;
    doorTarget = REST_OPEN;
    stage.classList.remove("door-pressed");
    setHover(Boolean(keepHover));
    drawOverlay();
    start();
  }

  function projectDoorPoint(lx, ly, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const wx = HINGE[0] + lx * c + 0.052 * s;
    const wy = HINGE[1] + ly;
    const wz = HINGE[2] - lx * s + 0.052 * c;

    const rx = wx - CAM_POS[0];
    const ry = wy - CAM_POS[1];
    const rz = wz - CAM_POS[2];

    const zc = rx * CAM_FWD[0] + ry * CAM_FWD[1] + rz * CAM_FWD[2];
    if (zc < 0.05) return null;

    const ux =
      ((rx * CAM_RIGHT[0] + ry * CAM_RIGHT[1] + rz * CAM_RIGHT[2]) / zc) * FOCAL;
    const uy =
      ((rx * CAM_UP[0] + ry * CAM_UP[1] + rz * CAM_UP[2]) / zc) * FOCAL;

    return [
      ((ux - viewShift) * viewZoom) * H + W / 2,
      H / 2 - (uy * viewZoom) * H,
    ];
  }

  function doorQuad(angle) {
    const corners = [
      [0.03, -1.11],
      [1.47, -1.11],
      [1.47, 1.11],
      [0.03, 1.11],
    ];
    const quad = [];
    for (const [lx, ly] of corners) {
      const point = projectDoorPoint(lx, ly, angle);
      if (!point) return null;
      quad.push(point);
    }

    /* A little forgiveness for pointers and touch. */
    const cx = (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4;
    const cy = (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4;
    return quad.map(([x, y]) => [cx + (x - cx) * 1.03, cy + (y - cy) * 1.03]);
  }

  function pointInPolygon(x, y, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      if (
        yi > y !== yj > y &&
        x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
      ) {
        inside = !inside;
      }
    }
    return inside;
  }

  function isOverDoor(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return false;
    const quad = doorQuad(doorAngle);
    return quad ? pointInPolygon(x, y, quad) : false;
  }

  stage.addEventListener("pointermove", (event) => {
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    if (pressing) return;
    if (event.pointerType === "touch") {
      setHover(false);
      return;
    }
    setHover(isOverDoor(event.clientX, event.clientY));
  });

  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    if (!isOverDoor(event.clientX, event.clientY)) return;
    event.preventDefault();
    try {
      stage.setPointerCapture(event.pointerId);
    } catch (error) {
      /* Pointer capture is a nicety, not a requirement. */
    }
    setPressed(true);
  });

  stage.addEventListener("pointerleave", () => {
    if (!pressing) setHover(false);
  });

  stage.addEventListener("focus", () => {
    drawOverlay();
  });

  stage.addEventListener("blur", () => {
    drawOverlay();
  });

  stage.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (event.repeat || pressing) return;
    setPressed(true);
  });

  stage.addEventListener("keyup", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    releaseDoor(false);
  });

  stage.addEventListener("blur", () => {
    releaseDoor(false);
  });

  window.addEventListener("pointerup", (event) => {
    if (!pressing) return;
    const stillOver =
      event.pointerType !== "touch" &&
      lastPointerX !== null &&
      isOverDoor(lastPointerX, lastPointerY);
    releaseDoor(stillOver);
  });

  window.addEventListener("pointercancel", () => {
    releaseDoor(false);
  });

  window.addEventListener("blur", () => {
    releaseDoor(false);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
      pressing = false;
      doorTarget = REST_OPEN;
      doorAngle = REST_OPEN;
      doorVelocity = 0;
      stage.classList.remove("door-pressed");
      setHover(false);
    } else {
      drawGL();
      drawOverlay();
    }
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stop();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    resize();
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => {
      resize();
    });
    observer.observe(stage);
  } else {
    window.addEventListener("resize", resize);
  }

  if ("IntersectionObserver" in window) {
    const watcher = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          drawGL();
          drawOverlay();
          if (doorAngle !== doorTarget) start();
        } else {
          stop();
        }
      },
      { threshold: 0.02 }
    );
    watcher.observe(stage);
  }

  resize();
})();
