import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type FluidRegionId =
  | 'core'
  | 'containers'
  | 'network'
  | 'storage'
  | 'secrets'
  | 'source'
  | 'bridge'
  | 'destination';

export interface FluidProjectedPin {
  x: number;
  y: number;
  visible: boolean;
}

export interface FluidProjectedPinsMap {
  core: FluidProjectedPin;
  source: FluidProjectedPin;
  bridge: FluidProjectedPin;
  destination: FluidProjectedPin;
  hovered: FluidProjectedPin;
  progress: number;
}

export interface OcdFluidCoreProps {
  scrollProgressRef: React.MutableRefObject<number>;
  activeStage: number;
  isDe: boolean;
  onHoverRegion?: (region: FluidRegionId | null) => void;
  onProjectPins?: (pins: FluidProjectedPinsMap) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (/jsdom/i.test(window.navigator?.userAgent || '')) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Photorealistic Studio-Raymarched Translucent Viscoelastic Fluid Core (Single Draw Call).
 *
 * Material: Smoked optical glass + liquid chrome + heavy viscoelastic silicone.
 * - Snell's-law chromatic refraction (R/G/B dispersion) through the curved translucent body.
 * - Physically embedded 3D colored optical filaments (electric purple, muted violet, lavender,
 *   and selective optical cyan) raymarched *along the refracted interior ray* so they deform,
 *   magnify, and refract realistically inside the volume.
 * - RTX-style overhead cyclorama softbox reflections, grazing Fresnel rims, Beer-Lambert
 *   smoked-aubergine absorption, single-bounce glossy floor reflection, and floor caustics.
 *
 * Continuous Single-Object Choreography:
 * - Phase 01 (Deploy, 0.00 -> 0.34): Heavy viscoelastic drop, volume-conserving compression,
 *   spread, elastic rebound, and damped secondary oscillations revealing coiled internal fibers.
 * - Phase 02 (Manage, 0.34 -> 0.66): Same translucent core extends 4 asymmetric sculptural
 *   branches (Containers, Network/TLS, Persistent Volumes, Secrets) with internal fiber conduits.
 * - Phase 03 (Migrate, 0.66 -> 1.00): Viscous elongation from Source (-1.22) to Destination (+1.22);
 *   internal optical filaments unwind, stream across the taut translucent bridge, and settle cleanly.
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uProgress;
  uniform vec3 uCamPos;
  uniform vec3 uCamTarget;
  uniform vec3 uHoverPos;
  uniform float uHoverStrength;
  uniform float uReducedMotion;

  varying vec2 vUv;

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.0001), 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float smax(float a, float b, float k) {
    return -smin(-a, -b, k);
  }

  float sdSphere(vec3 p, float r) {
    return length(p) - r;
  }

  float sdEllipsoid(vec3 p, vec3 r) {
    float k0 = length(p / r);
    float k1 = length(p / (r * r));
    return k0 * (k0 - 1.0) / max(k1, 0.0001);
  }

  float sdCapsule(vec3 p, vec3 a, vec3 b, float ra, float rb) {
    vec3 pa = p - a;
    vec3 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    float r = mix(ra, rb, h);
    return length(pa - ba * h) - r;
  }

  float sdCurvedCapsule(vec3 p, vec3 a, vec3 b, vec3 arch, float ra, float rb) {
    vec3 pa = p - a;
    vec3 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    vec3 c = a + ba * h + arch * (4.0 * h * (1.0 - h));
    return length(p - c) - mix(ra, rb, h);
  }

  // Distance to a thin curved 3D optical filament line segment with parabolic arch
  float distCurvedFilament(vec3 p, vec3 a, vec3 b, vec3 arch) {
    vec3 pa = p - a;
    vec3 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    vec3 c = a + ba * h + arch * (4.0 * h * (1.0 - h));
    return length(p - c);
  }

  // Heavy, weighted, sculptural viscoelastic putty/glass mass (asymmetric gravity slump + floor meniscus)
  float sdHeavyBlob(vec3 p, vec3 center, vec3 radii, float gravitySag, float spreadRipple) {
    vec3 q = p - center;
    float yNorm = clamp(q.y / max(radii.y, 0.05), -1.0, 1.0);
    // Authentic heavy-putty bottom pooling & slightly pinched crown
    float baseBroaden = 1.0 + gravitySag * smoothstep(0.50, -0.92, yNorm) - 0.06 * smoothstep(0.25, 0.95, yNorm);
    float ang = atan(q.z, q.x);
    // Natural organic non-spherical asymmetry (never a sterile sphere or balloon!)
    float asym = 1.0 + 0.055 * cos(ang * 2.0 - 0.5) + 0.035 * sin(ang * 3.0 + 1.2)
               + (cos(ang * 3.0 + 0.7) * 0.65 + sin(ang * 2.0 - 0.4) * 0.35) * spreadRipple;
    q.xz /= max(baseBroaden * asym, 0.25);
    return sdEllipsoid(q, max(radii, vec3(0.02))) * 0.86;
  }

  float organicSurface(vec3 p, float t, float amp) {
    // Low-frequency sculptural undulations like heavy molten optical glass / dense silicone
    float w1 = sin(p.x * 1.9 + t * 0.48) * cos(p.y * 1.8 - t * 0.38) * sin(p.z * 2.0 + t * 0.42);
    float w2 = sin((p.x - p.z * 0.75) * 3.1 - t * 0.62) * cos((p.y + p.x * 0.55) * 2.8 + t * 0.35);
    return (w1 * 0.72 + w2 * 0.28) * amp;
  }

  // Shared kinematic helper so both the outer Fluid SDF and internal 3D optical filaments stay locked in sync
  struct FluidKinematics {
    float t;
    float coreY;
    float sy;
    float sxz;
    float impactSquash;
    float groundedWeight;
    float manageW;
    float migW;
    float reachT;
    float migFlow;
    float neckPinch;
    float arriveWobble;
    float srcX;
    float dstX;
    float rSrc;
    float rDst;
    float bridgeVis;
    float bridgeStart;
    float bridgeEnd;
  };

  FluidKinematics getKinematics() {
    FluidKinematics k;
    float prog = uProgress;
    k.t = uTime * (1.0 - uReducedMotion * 0.85);

    // PHASE 01: DEPLOY (0.00 -> 0.34)
    float t1 = clamp(prog / 0.34, 0.0, 1.0);
    float fallCurve = clamp(t1 / 0.22, 0.0, 1.0);
    float impactTime = max(0.0, (t1 - 0.22) / 0.78);
    float dropY = mix(1.38, 0.50, fallCurve * fallCurve);

    float dampedOsc = 0.0;
    k.impactSquash = 0.0;
    if (t1 >= 0.22) {
      float decay = exp(-impactTime * 4.2);
      dampedOsc = -cos(impactTime * 13.0) * decay;
      k.impactSquash = max(0.0, -dampedOsc);
    }

    // Subtle heavy viscoelastic breathing when resting on floor
    float idleBreath = sin(k.t * 1.15) * 0.028 * smoothstep(0.24, 0.34, t1);
    float airStretch = (t1 < 0.22) ? smoothstep(0.04, 0.22, t1) * 0.12 : 0.0;
    k.sy = clamp(0.86 + airStretch + dampedOsc * 0.40 + idleBreath, 0.46, 1.22);
    k.sxz = 1.0 / sqrt(max(k.sy, 0.28));

    k.groundedWeight = smoothstep(0.16, 0.26, t1);
    float settleY = 0.57 * k.sy + max(0.0, dampedOsc) * 0.18;
    k.coreY = (t1 < 0.22) ? dropY : settleY;

    // PHASE 02: MANAGE (0.34 -> 0.66)
    float manageIn = smoothstep(0.35, 0.51, prog);
    float manageOut = 1.0 - smoothstep(0.61, 0.69, prog);
    k.manageW = manageIn * manageOut;

    // PHASE 03: MIGRATE (0.66 -> 1.00)
    k.migW = smoothstep(0.65, 0.72, prog);
    k.reachT = smoothstep(0.68, 0.75, prog);
    k.migFlow = smoothstep(0.73, 0.88, prog);
    k.neckPinch = smoothstep(0.81, 0.88, prog);
    float arriveTime = clamp((prog - 0.86) / 0.14, 0.0, 1.0);
    k.arriveWobble = sin(arriveTime * 11.5) * exp(-arriveTime * 4.8) * 0.16 * step(0.86, prog);

    k.srcX = mix(0.0, -1.22, k.migW);
    k.dstX = 1.22;

    float baseR = 0.72;
    k.rSrc = baseR * mix(1.0, pow(max(0.0, 1.0 - k.migFlow), 0.44), k.migW);
    k.rDst = baseR * pow(clamp(k.migFlow, 0.0, 1.0), 0.44) * smoothstep(0.72, 0.76, prog);

    k.bridgeVis = smoothstep(0.68, 0.72, prog) * (1.0 - k.neckPinch);
    k.bridgeStart = mix(-1.14, 0.96, smoothstep(0.80, 0.88, prog));
    k.bridgeEnd = mix(-0.78, 1.22, k.reachT);
    return k;
  }

  float mapFluidWithK(vec3 p, FluidKinematics k) {
    float baseR = 0.72;
    float srcStretchX = 1.0 + sin(k.reachT * 3.14159) * 0.24 * k.migW;
    float dstStretchX = 1.0 + sin(k.migFlow * 3.14159) * 0.18 * k.migW + k.arriveWobble;
    float dstStretchY = 0.88 - k.arriveWobble * 0.60;

    float d = 10.0;
    if (k.rSrc > 0.025) {
      vec3 srcCenter = vec3(k.srcX, mix(k.coreY, 0.56 * (k.rSrc / baseR + 0.12), k.migW), 0.0);
      vec3 srcRadii = vec3(
        k.rSrc * k.sxz * srcStretchX,
        k.rSrc * mix(k.sy, 0.86, k.migW),
        k.rSrc * k.sxz
      );
      float sag = (0.20 + k.impactSquash * 0.28) * k.groundedWeight;
      d = sdHeavyBlob(p, srcCenter, srcRadii, sag, k.impactSquash * 0.075);
    }

    if (k.rDst > 0.025) {
      vec3 dstCenter = vec3(k.dstX, 0.56 * (k.rDst / baseR + 0.12), 0.0);
      vec3 dstRadii = vec3(
        k.rDst * dstStretchX,
        k.rDst * dstStretchY,
        k.rDst * (1.0 - k.arriveWobble * 0.42)
      );
      float dDst = sdHeavyBlob(p, dstCenter, dstRadii, 0.22 + abs(k.arriveWobble) * 0.35, 0.02);
      d = smin(d, dDst, 0.34);
    }

    if (k.bridgeVis > 0.008) {
      vec3 aPt = vec3(k.bridgeStart, 0.44, 0.0);
      vec3 bPt = vec3(k.bridgeEnd, 0.44, 0.0);
      float spanU = clamp((p.x - k.bridgeStart) / max(k.bridgeEnd - k.bridgeStart, 0.01), 0.0, 1.0);
      vec3 pBridge = p;
      pBridge.y += sin(spanU * 3.14159) * 0.11;
      pBridge.z += sin(spanU * 3.14159 * 1.2 - k.t * 0.9) * 0.05;

      float hourglass = 1.0 - sin(spanU * 3.14159) * (0.46 + k.neckPinch * 0.44);
      float waveThick = 0.052 * pow(0.5 + 0.5 * sin(spanU * 5.8 - k.t * 2.8), 2.0);
      float rNeck = max(0.014, (0.24 * k.bridgeVis * hourglass) + waveThick * k.bridgeVis);

      float dNeck = sdCapsule(pBridge, aPt, bPt, rNeck * 1.18, rNeck * 1.12);
      d = smin(d, dNeck, 0.36 * k.bridgeVis);

      float bolusU = fract(k.t * 0.24 + k.migFlow * 1.2);
      float bolusX = mix(k.bridgeStart + 0.18, k.bridgeEnd - 0.18, bolusU);
      float dBolus = sdEllipsoid(
        p - vec3(bolusX, 0.40, sin(bolusU * 3.14159) * 0.03),
        vec3(0.32, 0.18, 0.20) * k.bridgeVis * (1.0 - k.neckPinch * 0.75)
      );
      d = smin(d, dBolus, 0.34 * k.bridgeVis);
    }

    float manageBound = length(p - vec3(0.0, 0.65, 0.15)) - 1.92;
    if (k.manageW > 0.005 && manageBound < d + 0.36) {
      float m = k.manageW;
      vec3 hub = vec3(0.0, 0.56, 0.0);
      vec3 b1 = mix(hub, vec3(-1.38, 0.96 + sin(k.t * 0.72) * 0.04, -0.18), m);
      vec3 b2 = mix(hub, vec3(1.42, 0.64 + cos(k.t * 0.68) * 0.04, -0.34), m);
      vec3 b3 = mix(hub, vec3(-0.72, 0.28 + sin(k.t * 0.85 + 1.1) * 0.025, 1.08), m);
      vec3 b4 = mix(hub, vec3(0.96, 1.06 + cos(k.t * 0.78 + 2.0) * 0.035, 0.58), m);

      float kBlend = 0.34 * m;
      float rStem = 0.095 * m;

      d = smin(d, sdCurvedCapsule(p, hub, b1, vec3(-0.03, 0.09, 0.04) * m, rStem * 1.42, rStem * 0.80), kBlend);
      d = smin(d, sdEllipsoid(p - b1, vec3(0.32, 0.25, 0.27) * m), kBlend * 0.85);

      d = smin(d, sdCurvedCapsule(p, hub, b2, vec3(0.05, -0.08, -0.05) * m, rStem * 1.32, rStem * 0.76), kBlend);
      d = smin(d, sdEllipsoid(p - b2, vec3(0.34, 0.23, 0.25) * m), kBlend * 0.85);

      d = smin(d, sdCurvedCapsule(p, hub, b3, vec3(-0.02, -0.09, 0.05) * m, rStem * 1.48, rStem * 0.90), kBlend);
      d = smin(d, sdHeavyBlob(p, b3, vec3(0.35, 0.23, 0.32) * m, 0.28, 0.03), kBlend * 0.9);

      d = smin(d, sdCurvedCapsule(p, hub, b4, vec3(0.04, 0.05, 0.08) * m, rStem * 1.18, rStem * 0.66), kBlend);
      d = smin(d, sdSphere(p - b4, 0.24 * m), kBlend * 0.8);
    }

    d += organicSurface(p, k.t, 0.022 + k.impactSquash * 0.017 + k.manageW * 0.011);

    if (uHoverStrength > 0.005) {
      float hDist = length(p - uHoverPos);
      float hPull = exp(-hDist * hDist * 2.6) * 0.048 * uHoverStrength;
      d -= hPull;
    }

    float floorRound = 0.09 + k.impactSquash * 0.05;
    d = smax(d, -p.y, floorRound);

    return d;
  }

  float mapFluid(vec3 p) {
    return mapFluidWithK(p, getKinematics());
  }

  // Physically embedded hair-thin optical fiber threads inside the smoked glass volume (ZERO blurry neon bloom!)
  vec3 evalInternalFilaments(vec3 p, FluidKinematics k) {
    vec3 fiber = vec3(0.0);
    float baseR = 0.72;

    // 1. Hair-thin suspended optical fibers coiled cleanly inside the Source / Core mass
    if (k.rSrc > 0.14) {
      vec3 cSrc = vec3(k.srcX, mix(k.coreY, 0.56 * (k.rSrc / baseR + 0.12), k.migW), 0.0);
      vec3 q = p - cSrc;
      q.y /= max(mix(k.sy, 0.86, k.migW), 0.35);
      q.xz /= max(k.sxz, 0.5);
      q /= max(k.rSrc / baseR, 0.25);

      float rCore = length(q);
      if (rCore < 0.65) {
        float ang = atan(q.z, q.x);
        // Primary delicate amethyst-lavender optical filament
        vec3 f1 = vec3(
          cos(ang) * (0.36 + 0.07 * sin(ang * 2.0 + k.t * 0.42)),
          0.15 * sin(ang * 2.0 - k.t * 0.36) + 0.04 * cos(ang * 3.0),
          sin(ang) * (0.36 + 0.07 * sin(ang * 2.0 + k.t * 0.42))
        );
        float d1 = length(q - f1);
        float s1 = smoothstep(0.022, 0.004, d1);
        fiber += vec3(0.74, 0.54, 0.98) * s1 * 1.45;

        // Deeper muted-violet optical thread
        vec3 f2 = vec3(
          cos(ang) * (0.22 + 0.08 * cos(ang * 3.0 - k.t * 0.32)),
          -0.16 * cos(ang * 2.0 + k.t * 0.40 + 1.1),
          sin(ang) * (0.22 + 0.08 * cos(ang * 3.0 - k.t * 0.32))
        );
        float d2 = length(q - f2);
        float s2 = smoothstep(0.019, 0.003, d2);
        fiber += vec3(0.52, 0.28, 0.88) * s2 * 1.25;

        // Whisper-thin selective cyan fiber weaving diagonally
        vec3 f3 = vec3(
          0.27 * cos(ang + 0.9),
          0.19 * sin(ang + k.t * 0.28 + 0.4) * cos(ang * 2.0),
          0.27 * sin(ang + 0.9)
        );
        float d3 = length(q - f3);
        float s3 = smoothstep(0.016, 0.0025, d3);
        fiber += vec3(0.28, 0.82, 0.96) * s3 * 1.15;
      }
    }

    // 2. Phase 02 (Manage): Fine physical fiber conduits running through all 4 organic tendrils
    if (k.manageW > 0.02) {
      float m = k.manageW;
      vec3 hub = vec3(0.0, 0.56, 0.0);
      vec3 b1 = mix(hub, vec3(-1.38, 0.96 + sin(k.t * 0.72) * 0.04, -0.18), m);
      vec3 b2 = mix(hub, vec3(1.42, 0.64 + cos(k.t * 0.68) * 0.04, -0.34), m);
      vec3 b3 = mix(hub, vec3(-0.72, 0.28 + sin(k.t * 0.85 + 1.1) * 0.025, 1.08), m);
      vec3 b4 = mix(hub, vec3(0.96, 1.06 + cos(k.t * 0.78 + 2.0) * 0.035, 0.58), m);

      float df1 = distCurvedFilament(p, hub, b1, vec3(-0.03, 0.09, 0.04) * m);
      float df2 = distCurvedFilament(p, hub, b2, vec3(0.05, -0.08, -0.05) * m);
      float df3 = distCurvedFilament(p, hub, b3, vec3(-0.02, -0.09, 0.05) * m);
      float df4 = distCurvedFilament(p, hub, b4, vec3(0.04, 0.05, 0.08) * m);

      float pulse = 0.86 + 0.18 * sin(length(p - hub) * 4.5 - k.t * 1.8);

      fiber += vec3(0.78, 0.56, 1.0) * smoothstep(0.020, 0.0035, df1) * 1.55 * m * pulse;
      fiber += vec3(0.30, 0.84, 0.98) * smoothstep(0.018, 0.0030, df2) * 1.35 * m * pulse;
      fiber += vec3(0.58, 0.34, 0.94) * smoothstep(0.020, 0.0035, df3) * 1.45 * m * pulse;
      fiber += vec3(0.86, 0.78, 1.0) * smoothstep(0.017, 0.0030, df4) * 1.30 * m * pulse;
    }

    // 3. Phase 03 (Migrate): Crisp taut braided threads stretching cleanly through the viscous neck
    if (k.bridgeVis > 0.01) {
      float spanU = clamp((p.x - k.bridgeStart) / max(k.bridgeEnd - k.bridgeStart, 0.01), 0.0, 1.0);
      float sagY = 0.44 - sin(spanU * 3.14159) * 0.11;
      float swayZ = -sin(spanU * 3.14159 * 1.2 - k.t * 0.9) * 0.05;

      float twist = spanU * 7.2 - k.t * 1.5;
      float rBraids = 0.042 * (1.0 - k.neckPinch * 0.72);
      vec3 cPurple = vec3(p.x, sagY + sin(twist) * rBraids, swayZ + cos(twist) * rBraids);
      vec3 cCyan = vec3(p.x, sagY - sin(twist + 0.5) * rBraids * 0.85, swayZ - cos(twist + 0.5) * rBraids * 0.85);

      float insideSpan = smoothstep(k.bridgeStart - 0.05, k.bridgeStart + 0.08, p.x) *
                         (1.0 - smoothstep(k.bridgeEnd - 0.08, k.bridgeEnd + 0.05, p.x));
      float dp = length(p - cPurple);
      float dc = length(p - cCyan);
      float flowPulse = 0.88 + 0.22 * sin(spanU * 8.0 - k.t * 2.8);

      fiber += vec3(0.82, 0.60, 1.0) * smoothstep(0.018, 0.003, dp) * 1.75 * k.bridgeVis * insideSpan * flowPulse;
      fiber += vec3(0.30, 0.86, 1.0) * smoothstep(0.016, 0.0028, dc) * 1.55 * k.bridgeVis * insideSpan * flowPulse;
    }

    // 4. Coiled optical filaments re-forming inside the Destination mass
    if (k.rDst > 0.14) {
      vec3 cDst = vec3(k.dstX, 0.56 * (k.rDst / baseR + 0.12), 0.0);
      vec3 qd = (p - cDst) / max(k.rDst / baseR, 0.25);
      if (length(qd) < 0.65) {
        float angD = atan(qd.z, qd.x);
        vec3 fd1 = vec3(
          cos(angD) * (0.34 + 0.06 * sin(angD * 2.0 - k.t * 0.45)),
          0.15 * sin(angD * 2.0 + k.t * 0.38),
          sin(angD) * (0.34 + 0.06 * sin(angD * 2.0 - k.t * 0.45))
        );
        float dd1 = length(qd - fd1);
        vec3 fd2 = vec3(
          0.23 * cos(angD + 1.2),
          -0.16 * cos(angD * 2.0 - k.t * 0.36),
          0.23 * sin(angD + 1.2)
        );
        float dd2 = length(qd - fd2);
        fiber += vec3(0.78, 0.56, 1.0) * smoothstep(0.021, 0.0035, dd1) * 1.45;
        fiber += vec3(0.30, 0.84, 0.96) * smoothstep(0.017, 0.0028, dd2) * 1.20;
      }
    }

    if (uHoverStrength > 0.01) {
      float hBoost = exp(-dot(p - uHoverPos, p - uHoverPos) * 2.2) * uHoverStrength;
      fiber *= (1.0 + hBoost * 0.75);
    }

    return fiber;
  }

  vec3 calcNormal(vec3 p, FluidKinematics k) {
    vec2 e = vec2(0.0022, -0.0022);
    return normalize(
      e.xyy * mapFluidWithK(p + e.xyy, k) +
      e.yyx * mapFluidWithK(p + e.yyx, k) +
      e.yxy * mapFluidWithK(p + e.yxy, k) +
      e.xxx * mapFluidWithK(p + e.xxx, k)
    );
  }

  float calcAO(vec3 pos, vec3 nor, FluidKinematics k) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 0; i < 4; i++) {
      float h = 0.035 + 0.145 * float(i) / 3.0;
      float d = min(mapFluidWithK(pos + h * nor, k), pos.y + h * nor.y);
      occ += (h - d) * sca;
      sca *= 0.70;
    }
    return clamp(1.0 - 2.2 * occ, 0.14, 1.0);
  }

  float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float kSoft, FluidKinematics k) {
    float res = 1.0;
    float t = mint;
    for (int i = 0; i < 18; i++) {
      float h = mapFluidWithK(ro + rd * t, k);
      if (h < 0.0025) return 0.08;
      res = min(res, kSoft * h / t);
      t += clamp(h, 0.05, 0.42);
      if (t > maxt) break;
    }
    return clamp(res, 0.08, 1.0);
  }

  // Photorealistic Blender / Cycles Automotive Dark Studio Environment with Black Negative-Fill Flags
  // Sharp bright light cards next to deep black negative-fill cards create unmistakable physical chrome/glass realism!
  vec3 sampleStudioEnv(vec3 R, float roughness) {
    // Near-black studio void (no muddy uniform purple haze!)
    vec3 col = mix(vec3(0.005, 0.004, 0.010), vec3(0.016, 0.010, 0.032), smoothstep(-0.2, 0.9, R.y));

    // 1. Primary overhead sculptural softbox strip (crisp cool-white architectural light box)
    float softEdge = mix(0.035, 0.24, roughness);
    float keyBar = smoothstep(0.68 - softEdge, 0.74, R.y) *
                   (1.0 - smoothstep(0.86, 0.92 + softEdge, R.y)) *
                   (1.0 - smoothstep(0.42, 0.50 + softEdge, abs(R.x - 0.06))) *
                   (1.0 - smoothstep(0.16, 0.26 + softEdge, abs(R.z - 0.26)));
    col += vec3(2.85, 2.80, 3.10) * keyBar;

    // 2. Sculptural side architectural light ribbon (cool silver-lavender grazing highlight)
    float sideRibbon = smoothstep(0.08 - softEdge, 0.16, R.y) *
                       (1.0 - smoothstep(0.62, 0.72 + softEdge, R.y)) *
                       (1.0 - smoothstep(0.07, 0.14 + softEdge, abs(R.x + 0.78))) *
                       smoothstep(-0.65, 0.25, R.z);
    col += vec3(1.15, 0.95, 1.55) * sideRibbon;

    // 3. Restrained electric-violet rim softbox on left-rear silhouette
    vec3 purpleRimDir = normalize(vec3(-0.88, 0.28, -0.38));
    float purpleRim = pow(max(dot(R, purpleRimDir), 0.0), mix(38.0, 6.0, roughness));
    col += vec3(0.58, 0.24, 1.15) * purpleRim * 0.85;

    // 4. Surgical cool-cyan specular hairline on opposite rear-right edge
    vec3 cyanRimDir = normalize(vec3(0.90, 0.22, -0.36));
    float cyanRim = pow(max(dot(R, cyanRimDir), 0.0), mix(52.0, 8.0, roughness));
    col += vec3(0.24, 0.84, 1.05) * cyanRim * 0.60;

    // 5. Crisp dark studio horizon reflection band (reveals curvature like liquid mercury)
    float horizon = exp(-abs(R.y - 0.015) * mix(48.0, 9.0, roughness)) * 0.22;
    col += vec3(0.55, 0.48, 0.72) * horizon;

    // 6. Negative-fill black studio flags (carves deep obsidian contrast across curved flanks)
    float negFlag = smoothstep(0.18, 0.34, abs(R.x - 0.18)) *
                    (1.0 - smoothstep(0.45, 0.65, abs(R.x - 0.18))) *
                    smoothstep(-0.1, 0.45, R.y) *
                    (1.0 - smoothstep(0.55, 0.75, R.y));
    col *= (1.0 - negFlag * 0.78);

    return col;
  }

  float ggxSpec(vec3 N, vec3 V, vec3 L, float rough) {
    vec3 H = normalize(V + L);
    float NdotH = max(dot(N, H), 0.0);
    float a = rough * rough;
    float a2 = a * a;
    float denom = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
    return a2 / (3.14159 * denom * denom + 0.0001);
  }

  // Photorealistic Dense Smoked Optical Glass + Liquid Chrome + Embedded Physical Fibers
  vec3 shadeFluid(vec3 pos, vec3 N, vec3 V, bool fullOptics, FluidKinematics k) {
    float NdotV = max(dot(N, V), 0.001);
    // Physically accurate Schlick Fresnel for high-index dense liquid-chrome glass (F0 = 0.14)
    float fresnel = 0.14 + 0.86 * pow(1.0 - NdotV, 4.2);
    float rimCurve = pow(1.0 - NdotV, 3.6);
    float ao = fullOptics ? calcAO(pos, N, k) : 0.82;

    vec3 keyDir = normalize(vec3(0.28, 0.90, 0.34));
    vec3 rimLeftDir = normalize(vec3(-0.86, 0.30, -0.40));
    vec3 rimRightDir = normalize(vec3(0.88, 0.24, -0.40));

    // Ultra-sharp dual-lobe GGX specular (wet optical glass clearcoat + tight liquid chrome reflection)
    float keySpecCoat = ggxSpec(N, V, keyDir, 0.018) * 0.36;
    float keySpecMetal = ggxSpec(N, V, keyDir, 0.085) * 0.22;
    float rimPurpleSpec = ggxSpec(N, V, rimLeftDir, 0.095) * 0.42;
    float rimCyanSpec = ggxSpec(N, V, rimRightDir, 0.11) * 0.28;

    // Exterior Studio Reflections (liquid mercury/chrome mirror sheen)
    vec3 R = reflect(-V, N);
    vec3 envSharp = sampleStudioEnv(R, 0.015);
    vec3 envSatin = sampleStudioEnv(R, 0.11);

    vec3 reflected = envSharp * (0.24 + 0.96 * fresnel) * ao
                   + envSatin * mix(vec3(0.08, 0.07, 0.13), vec3(0.46, 0.42, 0.58), fresnel) * 0.38 * ao;

    // Interior True Snell Refraction + Physical Embedded Optical Fibers (NO foggy glow!)
    vec3 transmitted = vec3(0.006, 0.005, 0.012);
    if (fullOptics) {
      // Chromatic dispersion across curved glass interface
      vec3 refrR = refract(-V, N, 1.0 / 1.45);
      vec3 refrG = refract(-V, N, 1.0 / 1.50);
      vec3 refrB = refract(-V, N, 1.0 / 1.56);
      if (length(refrG) < 0.01) refrG = reflect(-V, N);
      if (length(refrR) < 0.01) refrR = refrG;
      if (length(refrB) < 0.01) refrB = refrG;

      // March cleanly through the crystal interior to capture real depth, exit refraction & embedded fibers
      float thickness = 0.0;
      vec3 fiberAccum = vec3(0.0);
      vec3 exitPos = pos;
      float stepLen = 0.052;
      for (int i = 0; i < 24; i++) {
        float marchD = 0.02 + float(i) * stepLen;
        vec3 pIn = pos + refrG * marchD;
        float sdIn = mapFluidWithK(pIn, k);
        if (sdIn < 0.02) {
          thickness += stepLen;
          exitPos = pIn;
          vec3 depthAtten = exp(-vec3(1.55, 1.95, 1.15) * marchD);
          fiberAccum += evalInternalFilaments(pIn, k) * depthAtten * stepLen * 1.95;
        }
      }

      // Second optical exit refraction out the back face into the studio cyclorama / floor
      vec3 backN = -calcNormal(exitPos + refrG * 0.025, k);
      vec3 exitR = refract(refrR, backN, 1.45);
      vec3 exitG = refract(refrG, backN, 1.50);
      vec3 exitB = refract(refrB, backN, 1.56);
      if (length(exitG) < 0.01) exitG = refrG;
      if (length(exitR) < 0.01) exitR = exitG;
      if (length(exitB) < 0.01) exitB = exitG;

      vec3 envThrough = vec3(
        sampleStudioEnv(exitR, 0.05).r,
        sampleStudioEnv(exitG, 0.05).g,
        sampleStudioEnv(exitB, 0.05).b
      );

      // Deep smoked-obsidian glass Beer-Lambert transmission (crystal dark interior, subtle dark-violet tint at thin margins)
      vec3 absorption = exp(-vec3(2.95, 3.55, 2.05) * clamp(thickness, 0.04, 1.8));
      vec3 edgeDepthTint = vec3(0.08, 0.035, 0.20) * smoothstep(1.05, 0.08, thickness) * (0.14 + rimCurve * 0.35);

      transmitted = envThrough * absorption * 0.72
                  + vec3(0.008, 0.006, 0.016) * (1.0 - absorption)
                  + edgeDepthTint
                  + fiberAccum;
    }

    // Physically plausible Fresnel balance between smoked transparent core and liquid-chrome exterior
    vec3 col = mix(transmitted, reflected, clamp(fresnel * 0.92 + 0.06, 0.0, 0.96));

    // Crisp direct studio specular glints
    col += vec3(0.98, 0.98, 1.0) * (keySpecCoat + keySpecMetal) * ao;
    col += vec3(0.66, 0.36, 1.0) * rimPurpleSpec * ao;
    col += vec3(0.28, 0.86, 1.0) * rimCyanSpec * ao;

    // Restrained optical rim refraction catchlight
    col += vec3(0.46, 0.28, 0.88) * pow(1.0 - NdotV, 5.8) * 0.28 * ao;

    if (uHoverStrength > 0.005) {
      float hDist = length(pos - uHoverPos);
      float hMask = exp(-hDist * hDist * 2.6) * uHoverStrength;
      col += mix(vec3(0.62, 0.38, 1.0), vec3(0.28, 0.84, 1.0), 0.36) * hMask * (0.10 + rimCurve * 0.34);
    }

    return col;
  }

  float marchFluid(vec3 ro, vec3 rd, float maxT, int maxSteps, FluidKinematics k) {
    float t = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= maxSteps) break;
      vec3 p = ro + rd * t;
      float d = mapFluidWithK(p, k);
      if (d < 0.0022) return t;
      t += d * 0.90;
      if (t > maxT) break;
    }
    return -1.0;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
    FluidKinematics k = getKinematics();

    vec3 ro = uCamPos;
    vec3 fw = normalize(uCamTarget - uCamPos);
    vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(rt, fw);
    vec3 rd = normalize(fw * 1.95 + rt * uv.x + up * uv.y);

    // Rich dark charcoal -> very dark aubergine cyclorama backdrop
    float bgGrad = smoothstep(-0.35, 0.72, rd.y);
    vec3 bgCol = mix(vec3(0.024, 0.016, 0.044), vec3(0.046, 0.027, 0.088), bgGrad);
    float studioKeyGlow = exp(-length(uv - vec2(0.14, 0.20)) * 2.1) * 0.065;
    bgCol += vec3(0.46, 0.24, 0.82) * studioKeyGlow;

    vec3 col = bgCol;

    float tFloor = (rd.y < -0.001) ? (-ro.y / rd.y) : -1.0;
    if (tFloor > 24.0) tFloor = -1.0;

    float tFluid = -1.0;
    vec3 oc = ro - vec3(0.0, 0.72, 0.0);
    float b = dot(oc, rd);
    float c = dot(oc, oc) - 3.45 * 3.45;
    if (b * b - c > 0.0) {
      float maxDist = (tFloor > 0.0) ? min(tFloor + 0.1, 14.0) : 14.0;
      tFluid = marchFluid(ro, rd, maxDist, 64, k);
    }

    if (tFluid > 0.0 && (tFloor < 0.0 || tFluid <= tFloor)) {
      vec3 pos = ro + rd * tFluid;
      vec3 N = calcNormal(pos, k);
      col = shadeFluid(pos, N, -rd, true, k);

      float fog = 1.0 - exp(-tFluid * tFluid * 0.0045);
      col = mix(col, bgCol, fog);
    } else if (tFloor > 0.0) {
      vec3 fPos = ro + rd * tFloor;
      float fDist = length(fPos.xz);
      float fFade = exp(-fDist * fDist * 0.036);

      if (fFade > 0.004) {
        vec3 N = vec3(0.0, 1.0, 0.0);
        vec3 keyDir = normalize(vec3(0.35, 0.86, 0.36));

        float shadow = (fDist < 4.2) ? calcSoftShadow(fPos + N * 0.008, keyDir, 0.04, 6.2, 5.2, k) : 1.0;
        float sdFloor = (fDist < 3.6) ? mapFluidWithK(fPos + N * 0.05, k) : 1.0;
        float contactAO = (fDist < 3.6) ? smoothstep(0.0, 0.55, sdFloor) : 1.0;
        float floorOcclusion = mix(0.24, 1.0, shadow) * mix(0.30, 1.0, contactAO);

        // Dark smoked-aubergine studio floor with subtle optical caustic glow under translucent mass
        vec3 floorBase = vec3(0.032, 0.022, 0.058) * floorOcclusion;
        float causticRing = (1.0 - shadow) * smoothstep(0.65, 0.04, sdFloor);
        floorBase += vec3(0.26, 0.12, 0.54) * causticRing * 0.24;

        vec3 fReflDir = reflect(rd, N);
        float fFresnel = 0.05 + 0.26 * pow(1.0 - max(dot(N, -rd), 0.0), 4.0);
        floorBase += sampleStudioEnv(fReflDir, 0.38) * fFresnel * 0.26 * floorOcclusion;

        // Single-bounce glossy floor reflection of the Fluid Core
        if (fDist < 3.4) {
          float tRefl = marchFluid(fPos + N * 0.015, fReflDir, 4.2, 20, k);
          if (tRefl > 0.0) {
            vec3 rPos = fPos + N * 0.015 + fReflDir * tRefl;
            vec3 rNor = calcNormal(rPos, k);
            vec3 rCol = shadeFluid(rPos, rNor, -fReflDir, false, k);
            float reflFade = exp(-tRefl * 0.82) * (0.16 + 0.24 * fFresnel);
            floorBase = mix(floorBase, rCol, clamp(reflFade, 0.0, 0.42));
          }
        }

        // Phase 03 subtle machined hairline floor anchor rings (-1.22 Source & +1.22 Destination)
        float migFloorVis = smoothstep(0.64, 0.73, uProgress);
        if (migFloorVis > 0.01) {
          float srcRing = smoothstep(0.014, 0.003, abs(length(fPos.xz - vec2(-1.22, 0.0)) - 0.88));
          float dstRing = smoothstep(0.014, 0.003, abs(length(fPos.xz - vec2(1.22, 0.0)) - 0.88));
          float dstActive = smoothstep(0.83, 0.93, uProgress);
          vec3 srcTint = mix(vec3(0.62, 0.36, 0.96), vec3(0.28, 0.24, 0.40), dstActive);
          vec3 dstTint = mix(vec3(0.32, 0.30, 0.48), vec3(0.16, 0.82, 0.64), dstActive);
          floorBase += srcTint * srcRing * 0.24 * migFloorVis;
          floorBase += dstTint * dstRing * (0.18 + dstActive * 0.34) * migFloorVis;
        }

        col = mix(bgCol, floorBase, fFade);
      }
    }

    // ACES Filmic Studio Tone Mapping & sRGB gamma encoding
    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
    col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

    gl_FragColor = vec4(col, 1.0);
  }
`;

function FluidCoreFallback({ activeStage, isDe }: { activeStage: number; isDe: boolean }) {
  return (
    <div
      data-testid="ocd-orchestration-fallback"
      className="w-full h-full flex items-center justify-center p-8 select-none"
      style={{
        background:
          'radial-gradient(ellipse 75% 65% at 56% 44%, rgba(124, 58, 237, 0.18) 0%, rgba(16, 10, 30, 0.94) 55%, #07050C 100%)',
      }}
    >
      <svg
        viewBox="0 0 720 420"
        className="w-full max-w-[680px] h-auto"
        role="img"
        aria-label={
          isDe
            ? 'VaultScope OCD Fluid Core Visualisierung'
            : 'VaultScope OCD Fluid Core Visualization'
        }
      >
        <defs>
          <radialGradient id="fluidGlassBody" cx="38%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#6D4B9E" stopOpacity="0.65" />
            <stop offset="32%" stopColor="#261644" stopOpacity="0.88" />
            <stop offset="72%" stopColor="#0E081B" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.58" />
          </radialGradient>
          <linearGradient id="fluidFilamentPurple" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#DCD0FF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="fluidFilamentCyan" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.15" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.2" />
          </linearGradient>
          <radialGradient id="floorShadowCaustic" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#4C1D95" stopOpacity="0.45" />
            <stop offset="48%" stopColor="#040208" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#040208" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="360" cy="314" rx="235" ry="28" fill="url(#floorShadowCaustic)" />

        {activeStage === 0 && (
          <g>
            <path
              d="M 215 248 C 215 162 278 122 360 122 C 442 122 505 162 505 248 C 505 294 452 304 360 304 C 268 304 215 294 215 248 Z"
              fill="url(#fluidGlassBody)"
              stroke="rgba(220,208,255,0.28)"
              strokeWidth="1.4"
            />
            <path
              d="M 252 240 C 292 178, 376 160, 466 232"
              fill="none"
              stroke="url(#fluidFilamentPurple)"
              strokeWidth="1.4"
            />
            <path
              d="M 278 262 C 332 204, 412 222, 456 184"
              fill="none"
              stroke="url(#fluidFilamentCyan)"
              strokeWidth="1.0"
            />
          </g>
        )}
        {activeStage === 1 && (
          <g>
            <path
              d="M 188 182 C 168 142 232 114 282 154 C 318 176 340 124 378 134 C 414 144 432 176 476 156 C 534 128 574 176 530 220 C 492 256 490 296 426 298 C 362 300 326 276 266 298 C 206 314 198 262 224 226 C 234 212 200 206 188 182 Z"
              fill="url(#fluidGlassBody)"
              stroke="rgba(196,170,255,0.34)"
              strokeWidth="1.4"
            />
            <path
              d="M 218 168 C 282 198, 344 202, 514 178"
              fill="none"
              stroke="url(#fluidFilamentPurple)"
              strokeWidth="1.4"
            />
            <path
              d="M 256 268 C 328 220, 396 226, 468 258"
              fill="none"
              stroke="url(#fluidFilamentCyan)"
              strokeWidth="1.05"
            />
          </g>
        )}
        {activeStage === 2 && (
          <g>
            <path
              d="M 148 250 C 148 214 176 196 208 206 C 266 226 355 218 424 188 C 470 166 560 164 568 238 C 574 294 514 304 468 302 C 390 298 310 264 218 286 C 174 296 148 282 148 250 Z"
              fill="url(#fluidGlassBody)"
              stroke="rgba(56,189,248,0.38)"
              strokeWidth="1.4"
            />
            <path
              d="M 176 248 C 268 242, 372 226, 522 238"
              fill="none"
              stroke="url(#fluidFilamentPurple)"
              strokeWidth="1.5"
            />
            <path
              d="M 190 232 C 288 264, 394 206, 518 256"
              fill="none"
              stroke="url(#fluidFilamentCyan)"
              strokeWidth="1.05"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

export function OcdFluidCore({
  scrollProgressRef,
  activeStage,
  isDe,
  onHoverRegion,
  onProjectPins,
  onCanvasReady,
}: OcdFluidCoreProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onHoverRef = useRef(onHoverRegion);
  onHoverRef.current = onHoverRegion;
  const onProjectPinsRef = useRef(onProjectPins);
  onProjectPinsRef.current = onProjectPins;
  const onCanvasReadyRef = useRef(onCanvasReady);
  onCanvasReadyRef.current = onCanvasReady;

  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(() => !detectWebGLSupport());

  useEffect(() => {
    const container = containerRef.current;
    if (!container || webglUnavailable) return;

    const reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isNarrow = window.matchMedia?.('(max-width: 767px)').matches ?? false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 640;
    const maxDpr = isNarrow ? 1.0 : 1.3;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    onCanvasReadyRef.current?.(renderer.domElement);

    const scene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uResolution: {
        value: new THREE.Vector2(renderer.domElement.width, renderer.domElement.height),
      },
      uTime: { value: 0 },
      uProgress: { value: scrollProgressRef.current },
      uCamPos: { value: new THREE.Vector3(-0.35, 1.35, 4.1) },
      uCamTarget: { value: new THREE.Vector3(-0.45, 0.72, 0.0) },
      uHoverPos: { value: new THREE.Vector3(0, 0.62, 0) },
      uHoverStrength: { value: 0 },
      uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
    };

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    scene.add(quadMesh);

    const fovRad = 2 * Math.atan(0.5 / 1.95);
    const projCamera = new THREE.PerspectiveCamera(
      THREE.MathUtils.radToDeg(fovRad),
      width / height,
      0.1,
      40
    );

    let curWidth = width;
    let curHeight = height;

    const handleResize = () => {
      if (!container) return;
      curWidth = container.clientWidth || 960;
      curHeight = container.clientHeight || 640;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(curWidth, curHeight);
      uniforms.uResolution.value.set(renderer.domElement.width, renderer.domElement.height);
      projCamera.aspect = curWidth / curHeight;
      projCamera.updateProjectionMatrix();
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    let pointerInside = false;
    let pointerNdcX = 0;
    let pointerNdcY = 0;
    let smoothPtrX = 0;
    let smoothPtrY = 0;
    let hoveredRegion: FluidRegionId | null = null;
    let hoverStrength = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerInside = true;
    };

    const onPointerLeave = () => {
      pointerInside = false;
      if (hoveredRegion !== null) {
        hoveredRegion = null;
        renderer.domElement.style.cursor = 'default';
        onHoverRef.current?.(null);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const camPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3();
    const rayOrigin = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    const fwVec = new THREE.Vector3();
    const rtVec = new THREE.Vector3();
    const upVec = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const tmpVec = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const targetHoverPos = new THREE.Vector3(0, 0.62, 0);

    const anchorCore = new THREE.Vector3(0.0, 1.55, 0);
    const anchorSource = new THREE.Vector3(-1.22, 0.04, 0.86);
    const anchorBridge = new THREE.Vector3(0, 0.84, 0.12);
    const anchorDest = new THREE.Vector3(1.22, 0.04, 0.86);

    const regionCenters: { id: FluidRegionId; pos: THREE.Vector3; radius: number }[] = [
      { id: 'core', pos: new THREE.Vector3(0, 0.58, 0), radius: 0.72 },
      { id: 'containers', pos: new THREE.Vector3(-1.38, 0.96, -0.18), radius: 0.46 },
      { id: 'network', pos: new THREE.Vector3(1.42, 0.64, -0.34), radius: 0.46 },
      { id: 'storage', pos: new THREE.Vector3(-0.72, 0.28, 1.08), radius: 0.46 },
      { id: 'secrets', pos: new THREE.Vector3(0.96, 1.06, 0.58), radius: 0.42 },
      { id: 'source', pos: new THREE.Vector3(-1.22, 0.52, 0), radius: 0.74 },
      { id: 'bridge', pos: new THREE.Vector3(0, 0.44, 0), radius: 0.65 },
      { id: 'destination', pos: new THREE.Vector3(1.22, 0.52, 0), radius: 0.74 },
    ];

    const projectWorld = (w: THREE.Vector3, padX = 115): FluidProjectedPin => {
      projVec.copy(w).project(projCamera);
      const rawX = (projVec.x * 0.5 + 0.5) * curWidth;
      const rawY = (-projVec.y * 0.5 + 0.5) * curHeight;
      const leftSafe = curWidth >= 1024 ? Math.min(curWidth * 0.39, 545) : 40;
      const inView =
        projVec.z >= -1 &&
        projVec.z <= 1 &&
        rawX >= leftSafe - 45 &&
        rawX <= curWidth - 20 &&
        rawY >= 82 &&
        rawY <= curHeight - 48;
      const x = clamp(rawX, leftSafe + padX, curWidth - padX);
      const y = clamp(rawY, 96, curHeight - 62);
      return { x, y, visible: inView };
    };

    const raySphereHitDist = (center: THREE.Vector3, radius: number): number => {
      tmpVec.subVectors(center, rayOrigin);
      const tca = tmpVec.dot(rayDir);
      if (tca < 0) return Infinity;
      const d2 = tmpVec.dot(tmpVec) - tca * tca;
      if (d2 > radius * radius) return Infinity;
      const thc = Math.sqrt(radius * radius - d2);
      return tca - thc;
    };

    let smoothedProgress = scrollProgressRef.current;
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = reducedMotion ? 0 : clock.elapsedTime;
      const targetP = clamp(scrollProgressRef.current, 0, 1);
      const damp = reducedMotion ? 0.35 : 1 - Math.exp(-delta * 9.5);
      smoothedProgress += (targetP - smoothedProgress) * damp;
      const p = smoothedProgress;

      const ptrDamp = 1 - Math.exp(-delta * 6.5);
      smoothPtrX += ((pointerInside ? pointerNdcX : 0) - smoothPtrX) * ptrDamp;
      smoothPtrY += ((pointerInside ? pointerNdcY : 0) - smoothPtrY) * ptrDamp;

      // Centered Monumental Gallery Camera Framing (Fluid Core is the centerpiece, never pushed to a side column!)
      const isDesktop = curWidth >= 1024;

      // Keyframe 1A (Phase 01 Drop — centered gallery composition)
      const k0PosX = 0.0;
      const k0PosY = 1.56;
      const k0PosZ = isDesktop ? 4.85 : 5.65;
      const k0TgtX = 0.0;
      const k0TgtY = 0.72;

      // Keyframe 1B (Phase 01 Impact & Settle — low heroic sculpture angle)
      const k1PosX = 0.08;
      const k1PosY = 0.96;
      const k1PosZ = isDesktop ? 4.35 : 5.15;
      const k1TgtX = 0.0;
      const k1TgtY = 0.50;

      // Keyframe 2 (Phase 02 Manage — elevated sculptural orbit framing all 4 organic branches)
      const k2PosX = 0.28;
      const k2PosY = 1.98;
      const k2PosZ = isDesktop ? 5.65 : 6.45;
      const k2TgtX = 0.02;
      const k2TgtY = 0.56;

      // Keyframe 3A (Phase 03 Migrate Wide — full viscous bridge centered across the studio floor)
      const k3PosX = 0.0;
      const k3PosY = 1.62;
      const k3PosZ = isDesktop ? 6.25 : 6.65;
      const k3TgtX = 0.0;
      const k3TgtY = 0.48;

      // Keyframe 3B (Phase 03 Destination Settled)
      const k4PosX = 1.18;
      const k4PosY = 1.08;
      const k4PosZ = isDesktop ? 4.25 : 5.05;
      const k4TgtX = 1.22;
      const k4TgtY = 0.50;

      const t01 = smoothstep(0.0, 0.16, p);
      const t12 = smoothstep(0.32, 0.52, p);
      const t23 = smoothstep(0.62, 0.76, p);
      const t34 = smoothstep(0.87, 0.98, p);

      const px01 = lerp(k0PosX, k1PosX, t01);
      const py01 = lerp(k0PosY, k1PosY, t01);
      const pz01 = lerp(k0PosZ, k1PosZ, t01);

      const px12 = lerp(px01, k2PosX, t12);
      const py12 = lerp(py01, k2PosY, t12);
      const pz12 = lerp(pz01, k2PosZ, t12);

      const px23 = lerp(px12, k3PosX, t23);
      const py23 = lerp(py12, k3PosY, t23);
      const pz23 = lerp(pz12, k3PosZ, t23);

      camPos.set(
        lerp(px23, k4PosX, t34) + smoothPtrX * 0.18,
        lerp(py23, k4PosY, t34) + smoothPtrY * 0.09,
        lerp(pz23, k4PosZ, t34)
      );

      const tx01 = lerp(k0TgtX, k1TgtX, t01);
      const ty01 = lerp(k0TgtY, k1TgtY, t01);
      const tx12 = lerp(tx01, k2TgtX, t12);
      const ty12 = lerp(ty01, k2TgtY, t12);
      const tx23 = lerp(tx12, k3TgtX, t23);
      const ty23 = lerp(ty12, k3TgtY, t23);

      camTarget.set(lerp(tx23, k4TgtX, t34), lerp(ty23, k4TgtY, t34), 0.0);

      projCamera.position.copy(camPos);
      projCamera.lookAt(camTarget);
      projCamera.updateMatrixWorld();

      let nextHovered: FluidRegionId | null = null;
      if (pointerInside) {
        const aspect = curWidth / Math.max(curHeight, 1);
        const uvX = pointerNdcX * 0.5 * aspect;
        const uvY = pointerNdcY * 0.5;
        fwVec.subVectors(camTarget, camPos).normalize();
        rtVec.crossVectors(fwVec, worldUp).normalize();
        upVec.crossVectors(rtVec, fwVec);
        rayOrigin.copy(camPos);
        rayDir
          .copy(fwVec)
          .multiplyScalar(1.95)
          .addScaledVector(rtVec, uvX)
          .addScaledVector(upVec, uvY)
          .normalize();

        let bestDist = Infinity;
        for (const r of regionCenters) {
          if (p < 0.34) {
            if (r.id !== 'core') continue;
          } else if (p < 0.66) {
            if (r.id === 'source' || r.id === 'bridge' || r.id === 'destination') continue;
          } else {
            if (
              r.id === 'core' ||
              r.id === 'containers' ||
              r.id === 'network' ||
              r.id === 'storage' ||
              r.id === 'secrets'
            ) {
              continue;
            }
          }
          const dHit = raySphereHitDist(r.pos, r.radius);
          if (dHit < bestDist) {
            bestDist = dHit;
            nextHovered = r.id;
            targetHoverPos.copy(r.pos);
          }
        }

        if (nextHovered !== hoveredRegion) {
          hoveredRegion = nextHovered;
          renderer.domElement.style.cursor = nextHovered ? 'pointer' : 'default';
          onHoverRef.current?.(nextHovered);
        }
      }

      const hDamp = 1 - Math.exp(-delta * 10);
      hoverStrength += ((hoveredRegion ? 1 : 0) - hoverStrength) * hDamp;
      uniforms.uHoverPos.value.lerp(targetHoverPos, hDamp);
      uniforms.uHoverStrength.value = hoverStrength;

      uniforms.uTime.value = elapsed;
      uniforms.uProgress.value = p;
      uniforms.uCamPos.value.copy(camPos);
      uniforms.uCamTarget.value.copy(camTarget);

      renderer.render(scene, orthoCam);

      if (onProjectPinsRef.current) {
        const coreY = p < 0.09 ? lerp(2.58, 1.38, p / 0.09) : 1.38;
        anchorCore.set(0.0, coreY, 0);
        onProjectPinsRef.current({
          core: projectWorld(anchorCore, 155),
          source: projectWorld(anchorSource, 105),
          bridge: projectWorld(anchorBridge, 145),
          destination: projectWorld(anchorDest, 115),
          hovered: projectWorld(uniforms.uHoverPos.value, 120),
          progress: p,
        });
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      onCanvasReadyRef.current?.(null);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      quadGeo.dispose();
      quadMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglUnavailable, scrollProgressRef]);

  if (webglUnavailable) {
    return <FluidCoreFallback activeStage={activeStage} isDe={isDe} />;
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative"
      aria-label={
        isDe
          ? 'Interaktiver 3D VaultScope OCD Fluid Core'
          : 'Interactive 3D VaultScope OCD Fluid Core'
      }
    />
  );
}

export default OcdFluidCore;
