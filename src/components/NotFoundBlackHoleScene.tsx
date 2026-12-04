import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTheme } from '../hooks/useTheme';

interface NotFoundBlackHoleSceneProps {
  isDe: boolean;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uFlare;
  uniform float uLightMode;

  // Hash & 2D/3D smooth value noise for volumetric plasma turbulence
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm2D(vec2 p) {
    float val = 0.0;
    float amp = 0.55;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 2; i++) {
      val += amp * noise2D(p);
      p = rot * p * 2.08 + vec2(17.1, 31.7);
      amp *= 0.45;
    }
    return val;
  }

  // Gravitational cosmos cues behind the accretion disk & lens
  vec3 sampleCosmosBackground(vec3 dir, float minR, float lightMode) {
    vec3 baseSky = mix(vec3(0.0), vec3(1.0), lightMode);

    // Multi-cell crisp pinpoint distant stars / delicate violet dust on light canvas
    vec3 col = baseSky;
    vec3 cell = floor(dir * 170.0);
    vec3 local = fract(dir * 170.0) - 0.5;
    float rnd = hash13(cell);
    if (rnd > 0.988) {
      vec3 offset = (vec3(hash13(cell + 1.3), hash13(cell + 7.1), hash13(cell + 19.7)) - 0.5) * 0.45;
      float d = length(local - offset);
      float brightness = smoothstep(0.11, 0.0, d) * ((rnd - 0.988) / 0.012);
      float twinkle = 0.72 + 0.28 * sin(uTime * 1.4 + rnd * 120.0);
      vec3 darkStar = mix(vec3(0.76, 0.68, 1.0), vec3(0.98, 0.97, 1.0), hash13(cell + 41.0));
      vec3 lightDot = mix(vec3(0.50, 0.28, 0.92), vec3(0.20, 0.14, 0.35), hash13(cell + 41.0));
      if (lightMode < 0.5) {
        col += darkStar * brightness * twinkle * 1.15;
      } else {
        col = mix(col, lightDot, clamp(brightness * twinkle * 0.42, 0.0, 1.0));
      }
    }

    // Subtle deep-space purple nebula band / faint gravitational aureole
    float galBand = exp(-abs(dir.y) * 5.2);
    float nebNoise = fbm2D(dir.xz * 2.6 + vec2(uTime * 0.008, 0.0));
    if (lightMode < 0.5) {
      col += vec3(0.10, 0.04, 0.22) * galBand * nebNoise * 0.42;
    } else {
      // Soft atmospheric lavender-violet shadow halo closely hugging the photon sphere
      float closeGlow = exp(-max(minR - 1.02, 0.0) * 1.35) * 0.14;
      col = mix(col, vec3(0.72, 0.60, 0.98), clamp(closeGlow + galBand * nebNoise * 0.05, 0.0, 0.22));
    }

    return col;
  }

  // Volumetric relativistic plasma density + temperature color inside accretion disk
  vec4 sampleAccretionDisk(vec3 pos, vec3 viewDir, float r, float flareBoost, float lightMode) {
    float rInner = 1.24;
    float rOuter = 8.40;
    if (r < rInner || r > rOuter) return vec4(0.0);

    // Thin inner throat thickening gently into extended soft purple outer corona
    float diskHalfH = mix(0.05, 0.36, smoothstep(rInner, rOuter, r));
    float vertical = exp(-pow(pos.y / diskHalfH, 2.0));
    if (vertical < 0.01) return vec4(0.0);

    float angle = atan(pos.z, pos.x);
    // Differential Keplerian rotation + logarithmic spiral shear
    float omega = 1.65 / pow(max(r, 1.2), 1.28);
    float shearedAngle = angle + uTime * omega + r * 1.15;

    vec2 polarUv = vec2(r * 2.05 - uTime * 0.14, shearedAngle * 2.2);
    float turb = fbm2D(polarUv);
    float fineStreaks = noise2D(vec2(r * 6.2 - uTime * 0.34, shearedAngle * 4.5));
    float ringBands = 0.65 + 0.35 * sin(r * 5.0 - uTime * 0.55 + turb * 3.6);

    float radialMask = smoothstep(rInner, rInner + 0.26, r) * (1.0 - smoothstep(2.4, rOuter, r));
    // Contrast turbulent filaments + subtle dark orbital gaps for realistic Interstellar plasma structure
    float wisps = smoothstep(0.16, 0.86, turb * 0.85 + fineStreaks * 0.35);
    float density = radialMask * vertical * ringBands * wisps;
    density = clamp(density, 0.0, 1.35);

    // Relativistic Doppler beaming: approaching orbital tangent brightens & shifts hotter white-lavender
    vec3 orbitalTangent = normalize(vec3(-pos.z, 0.0, pos.x));
    float approach = dot(-viewDir, orbitalTangent);
    float doppler = clamp(1.0 + 0.44 * approach * (2.2 / max(r, 1.7)), 0.42, 1.72);

    // Color gradient adapted cleanly for dark cosmos and white editorial canvas
    float temp = clamp(1.0 - (r - rInner) / (rOuter - rInner), 0.0, 1.0);
    temp = pow(temp, 1.55) * (0.85 + 0.25 * wisps + flareBoost * 0.28);

    vec3 colOuter = mix(vec3(0.24, 0.05, 0.56), vec3(0.32, 0.12, 0.72), lightMode);
    vec3 colMid   = mix(vec3(0.51, 0.32, 0.96), vec3(0.506, 0.322, 0.961), lightMode);
    vec3 colHot   = mix(vec3(0.76, 0.58, 1.00), vec3(0.69, 0.50, 1.00), lightMode);
    vec3 colCore  = mix(vec3(0.96, 0.91, 1.00), vec3(0.95, 0.90, 1.00), lightMode);

    vec3 diskColor = mix(colOuter, colMid, smoothstep(0.03, 0.38, temp));
    diskColor = mix(diskColor, colHot, smoothstep(0.38, 0.78, temp));
    diskColor = mix(diskColor, colCore, smoothstep(0.78, 1.08, temp));

    float radiance = density * doppler * (mix(0.75, 1.35, lightMode) + temp * mix(1.05, 1.15, lightMode) + flareBoost * 0.58);
    float opticalDensity = clamp(density * (0.85 + temp * 0.65), 0.0, 1.25);
    return vec4(diskColor * radiance, opticalDensity);
  }

  // ACES filmic tone mapping for smooth high-dynamic-range bloom without harsh blowout
  vec3 acesToneMap(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    // Keep entire black hole + outer purple wings fitted cleanly inside both widescreen and mobile viewports
    float portraitZoomOut = max(1.0, 1.12 / max(aspect, 0.42));
    vec2 centerUv = vec2(0.5, mix(0.69, 0.65, step(aspect, 0.9)));
    vec2 uv = (vUv - centerUv) * vec2(aspect, 1.0) * portraitZoomOut;

    // Gentle perimeter fade so outer glow melts imperceptibly into pure #000000 with zero container border
    vec2 distFromEdge = min(vUv, 1.0 - vUv);
    float edgeFade = smoothstep(0.0, 0.10, distFromEdge.x) * smoothstep(0.0, 0.09, distFromEdge.y);

    // Inclined orbital camera framing entire disk & lensed halo cleanly above CTA block
    float tiltPitch = 0.21 + uMouse.y * 0.08;
    float tiltYaw   = -0.07 + uMouse.x * 0.12;
    float rollAngle = -0.14 + uMouse.x * 0.035;

    float camDist = 27.5;
    vec3 ro = vec3(
      sin(tiltYaw) * camDist,
      sin(tiltPitch) * camDist,
      cos(tiltYaw) * cos(tiltPitch) * camDist
    );

    vec3 target = vec3(0.0, 0.0, 0.0);
    vec3 forward = normalize(target - ro);
    vec3 worldUp = vec3(sin(rollAngle), cos(rollAngle), 0.0);
    vec3 right = normalize(cross(forward, worldUp));
    vec3 up = cross(right, forward);

    vec3 rd = normalize(forward * 2.35 + right * uv.x + up * uv.y);
    vec3 rdInit = rd;

    vec3 bgBase = mix(vec3(0.0), vec3(1.0), uLightMode);

    // Advance analytically along straight ray to gravitational sphere (r = 10.4)
    float bDot = dot(ro, rd);
    float disc = bDot * bDot - (dot(ro, ro) - 10.4 * 10.4);
    if (disc < 0.0) {
      vec3 sky = sampleCosmosBackground(rd, 10.5, uLightMode);
      gl_FragColor = vec4(mix(bgBase, sky, edgeFade), 1.0);
      return;
    }

    float tEnter = max(0.0, -bDot - sqrt(disc));
    vec3 pos = ro + rd * tEnter;
    vec3 h = cross(pos, rd);
    float h2 = dot(h, h);

    vec3 accum = vec3(0.0);
    float tau = 0.0;
    float minR = 20.0;
    bool absorbed = false;

    for (int stepIdx = 0; stepIdx < 76; stepIdx++) {
      float r = length(pos);
      minR = min(minR, r);

      if (r < 1.02) {
        absorbed = true;
        break;
      }
      if (r > 10.8 && dot(pos, rd) > 0.0) {
        break;
      }

      // Smooth monotonic step size inside relativistic volume
      float stepLen = clamp((r - 0.85) * 0.078, 0.042, 0.34);

      // General-relativistic null geodesic bending acceleration: -1.5 * h^2 * r / |r|^5
      float r2 = max(r * r, 0.45);
      vec3 accel = -1.5 * h2 * pos / (r2 * r2 * r);
      rd = normalize(rd + accel * stepLen);
      vec3 nextPos = pos + rd * stepLen;

      // Physically consistent radiative transfer along foreground & bent ray paths
      if (r < 8.5) {
        vec4 sampleVal = sampleAccretionDisk(pos, rdInit, r, uFlare, uLightMode);
        float transmittance = exp(-tau);
        accum += sampleVal.rgb * transmittance * stepLen * 2.55;
        tau += sampleVal.a * stepLen * 2.35;
      }

      // Continuous equatorial crossing check for razor-crisp lensed upper & lower back arches
      if ((pos.y > 0.0 && nextPos.y <= 0.0) || (pos.y < 0.0 && nextPos.y >= 0.0)) {
        float tHit = abs(pos.y) / max(abs(nextPos.y - pos.y), 1e-4);
        vec3 hitPos = mix(pos, nextPos, tHit);
        float hitR = length(hitPos);
        vec4 hitVal = sampleAccretionDisk(hitPos, rdInit, hitR, uFlare, uLightMode);
        float transmittance = exp(-tau);
        accum += hitVal.rgb * transmittance * 0.32;
        tau += hitVal.a * 0.28;
      }

      pos = nextPos;
      h = cross(pos, rd);
      h2 = dot(h, h);
    }

    float diskOpacity = clamp(1.0 - exp(-tau), 0.0, 1.0);
    vec3 mappedPlasma = pow(acesToneMap(accum), vec3(0.95));

    // Smooth background behind any transparent plasma:
    // Absorbed rays & critical photon-sphere shadow rays terminate in pitch-black shadow up to the photon ring
    vec3 backCol;
    if (absorbed) {
      backCol = mix(vec3(0.0), vec3(0.015, 0.008, 0.038), uLightMode);
    } else {
      backCol = sampleCosmosBackground(rd, minR, uLightMode);
      if (uLightMode > 0.5) {
        // Fill full gravitational shadow up to the inner photon ring (~1.36) so no crescent light-sky gap appears
        float shadowFill = smoothstep(1.38, 1.12, minR);
        backCol = mix(backCol, vec3(0.015, 0.008, 0.038), shadowFill);
      }
    }

    vec3 composite;
    if (uLightMode < 0.5) {
      composite = clamp(backCol * (1.0 - diskOpacity * 0.85) + mappedPlasma, 0.0, 1.0);
    } else {
      float lum = clamp(max(mappedPlasma.r, max(mappedPlasma.g, mappedPlasma.b)), 0.0, 1.0);
      float outerFade = smoothstep(0.015, 0.85, max(diskOpacity, lum));

      // Rich high-contrast editorial violet gradient against pure white outer canvas
      vec3 pigmentOuter = vec3(0.506, 0.322, 0.961); // #8152F5
      vec3 pigmentMid   = vec3(0.380, 0.165, 0.780); // deep royal purple
      vec3 pigmentCore  = vec3(0.769, 0.710, 0.992); // #C4B5FD bright lavender highlight

      vec3 lightDiskCol = mix(pigmentOuter, pigmentMid, smoothstep(0.06, 0.48, lum));
      lightDiskCol = mix(lightDiskCol, pigmentCore, smoothstep(0.48, 0.92, lum));

      // Over pitch-black shadow core, luminous plasma shines bright violet-lavender cleanly without turning gray
      float shadowMask = clamp(
        absorbed ? 1.0 : smoothstep(1.36, 1.10, minR),
        0.0,
        1.0
      );
      vec3 glowOverVoid = mix(lightDiskCol, vec3(0.86, 0.78, 1.0), smoothstep(0.40, 0.95, lum));
      vec3 resolvedDisk = mix(lightDiskCol, glowOverVoid, shadowMask);

      composite = mix(backCol, resolvedDisk, outerFade);
    }

    gl_FragColor = vec4(mix(bgBase, composite, edgeFade), 1.0);
  }
`;

/**
 * Full-bleed WebGL Schwarzschild Black Hole background (pure black + purple surrounding).
 * Disposes Three.js resources cleanly on unmount and falls back smoothly when WebGL is unavailable.
 */
export function NotFoundBlackHoleScene({ isDe }: NotFoundBlackHoleSceneProps) {
  const { isDark } = useTheme();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const flareRef = useRef<number>(0);
  const lightModeRef = useRef<number>(isDark ? 0 : 1);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const nextVal = isDark ? 0.0 : 1.0;
    lightModeRef.current = nextVal;
    if (materialRef.current) {
      materialRef.current.uniforms.uLightMode.value = nextVal;
      renderOnceRef.current?.();
    }
  }, [isDark]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uResolution: { value: new THREE.Vector2(container.clientWidth || 1280, container.clientHeight || 800) },
      uTime: { value: 12.0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uFlare: { value: 0.0 },
      uLightMode: { value: lightModeRef.current },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    materialRef.current = material;

    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    const syncSize = () => {
      if (!hostRef.current || !renderer) return;
      const w = hostRef.current.clientWidth || window.innerWidth || 1280;
      const h = hostRef.current.clientHeight || window.innerHeight || 800;
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w, h);
    };

    syncSize();
    setWebglReady(true);

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(() => syncSize()) : null;
    resizeObserver?.observe(container);

    const onWindowPointerMove = (e: globalThis.PointerEvent) => {
      if (!hostRef.current) return;
      const rect = hostRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };

    const onWindowClick = () => {
      flareRef.current = Math.min(1.4, flareRef.current + 0.85);
    };

    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    window.addEventListener('click', onWindowClick, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!reducedMotion) {
        uniforms.uTime.value += dt;
      }

      uniforms.uMouse.value.x += (pointerTargetRef.current.x - uniforms.uMouse.value.x) * 0.06;
      uniforms.uMouse.value.y += (pointerTargetRef.current.y - uniforms.uMouse.value.y) * 0.06;
      flareRef.current = Math.max(0, flareRef.current - dt * 1.15);
      uniforms.uFlare.value = flareRef.current;

      renderer?.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    renderOnceRef.current = () => {
      renderer?.render(scene, camera);
    };

    if (reducedMotion) {
      tick(performance.now());
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      renderOnceRef.current = null;
      materialRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('click', onWindowClick);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={
        isDe
          ? 'Animiertes Schwarzes Loch mit violettem Lichtring für Fehler 404'
          : 'Animated purple-haloed black hole scene for 404'
      }
      className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden bg-transparent"
    >
      {/* Seamless static fallback when WebGL is unavailable (e.g. headless jsdom tests) */}
      {!webglReady && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center -translate-y-20 sm:-translate-y-24"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 65% 48% at 50% 42%, rgba(129, 82, 245, 0.24) 0%, rgba(105, 59, 208, 0.11) 36%, rgba(0, 0, 0, 0) 74%)'
              : 'radial-gradient(ellipse 65% 48% at 50% 42%, rgba(129, 82, 245, 0.20) 0%, rgba(105, 59, 208, 0.09) 36%, rgba(255, 255, 255, 0) 74%)',
          }}
        >
          <div
            className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full ${
              isDark
                ? 'bg-black border border-[#9D7BFF]/65 shadow-[0_0_96px_rgba(129,82,245,0.75)]'
                : 'bg-[#05030A] border-2 border-[#7C3AED]/70 shadow-[0_0_72px_rgba(129,82,245,0.48)]'
            }`}
          />
        </div>
      )}
    </div>
  );
}
