"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { BLOOD_GROUPS } from "@/lib/compatibility";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const INTRO_MS = 1800;
const CELLS = 36;
// Half-extents (world units) of everything at rest: ring + labels + cells. The camera is fitted to these.
const FIT_X = 3.0;
const FIT_Y = 2.15;

/** Teardrop profile spun around the Y axis: round bottom, pointed tip. */
function dropGeometry() {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64; // 0 = tip, 1 = bottom
    const a = t * Math.PI;
    const r = Math.sin(a) * (0.35 + 0.65 * t) * 0.95;
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), 1.25 - t * 2.3 - Math.sin(a) * 0.08));
  }
  const geo = new THREE.LatheGeometry(pts, 96);
  geo.computeVertexNormals();
  return geo;
}

/** Biconcave red-cell disc: a flattened torus reads well at small sizes. */
function cellGeometry() {
  const geo = new THREE.TorusGeometry(0.11, 0.06, 12, 28);
  geo.scale(1, 1, 0.55);
  return geo;
}

/**
 * Decorative hero scene. Purely visual (aria-hidden); the page works fully without it.
 * Calls onFail if WebGL is unavailable so the parent can show a static fallback.
 */
export default function HeroScene({ onFail }: { onFail?: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      onFail?.();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 7.2);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x330011, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0xff3366, 18, 12);
    rim.position.set(-2.5, -1, -2);
    scene.add(rim);

    // Everything tilts together with pointer + scroll.
    const rig = new THREE.Group();
    scene.add(rig);

    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xc8102e,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      sheen: 0.6,
      sheenColor: new THREE.Color(0xff6680),
    });
    const drop = new THREE.Mesh(dropGeometry(), dropMat);
    rig.add(drop);

    // Red cells drifting around the drop (one draw call).
    const cellMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35, metalness: 0.1 });
    const cells = new THREE.InstancedMesh(cellGeometry(), cellMat, CELLS);
    const cellSeeds = Array.from({ length: CELLS }, (_, i) => ({
      r: 1.7 + ((i * 37) % 13) / 12,
      a: (i / CELLS) * Math.PI * 2,
      y: (((i * 53) % 17) / 17 - 0.5) * 2.9,
      s: 0.6 + ((i * 29) % 7) / 10,
      spin: 0.4 + ((i * 11) % 5) / 6,
    }));
    rig.add(cells);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();

    // Ring of extruded blood-group letters, built once the typeface arrives.
    const ring = new THREE.Group();
    rig.add(ring);
    const textMat = new THREE.MeshPhysicalMaterial({ roughness: 0.25, metalness: 0.6, clearcoat: 0.8 });
    const applyTheme = () =>
      textMat.color.set(document.documentElement.classList.contains("dark") ? 0xf1e7ea : 0x3b1d27);
    applyTheme();
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const geometries: THREE.BufferGeometry[] = [drop.geometry, cells.geometry];
    let disposed = false;
    new FontLoader().load("/fonts/helvetiker_bold.typeface.json", (font) => {
      if (disposed) return;
      BLOOD_GROUPS.forEach((group, i) => {
        const geo = new TextGeometry(group, {
          font,
          size: 0.3,
          depth: 0.12,
          curveSegments: 6,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.015,
          bevelSegments: 3,
        });
        geo.center();
        geometries.push(geo);
        const mesh = new THREE.Mesh(geo, textMat);
        mesh.userData.angle = (i / BLOOD_GROUPS.length) * Math.PI * 2;
        ring.add(mesh);
      });
      render(performance.now());
    });

    // Inputs: smoothed scroll progress through the hero and pointer position.
    let scrollTarget = 0;
    let scroll = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onScroll = () => {
      const rect = host.getBoundingClientRect();
      scrollTarget = clamp01(-rect.top / Math.max(rect.height, 1));
    };
    const onPointer = (ev: PointerEvent) => {
      pointer.tx = (ev.clientX / innerWidth) * 2 - 1;
      pointer.ty = (ev.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("scroll", onScroll, { passive: true });
    if (!reduce) addEventListener("pointermove", onPointer, { passive: true });
    onScroll();

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Desktop: the canvas spans the whole hero, so shift the scene's centre to the right of the headline.
      const wide = width >= 1024;
      const cx = wide ? 0.76 : 0.5;
      camera.setViewOffset(width, height, -(cx - 0.5) * width, 0, width, height);
      // Fit: back the camera off until the ring and cells fit the free space with margin, so nothing is clipped.
      const availX = width * (wide ? 0.2 : 0.46);
      const availY = height * 0.44;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.z = Math.max((FIT_X * height) / (2 * availX * tan), (FIT_Y * height) / (2 * availY * tan));
      camera.updateProjectionMatrix();
      if (reduce || !running) render(performance.now());
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    const t0 = performance.now();
    let introStart = -1; // landing animation waits until the loading screen has gone
    function render(now: number) {
      const t = (now - t0) / 1000;
      if (introStart < 0 && ["done", "skip"].includes(document.documentElement.dataset.intro ?? "")) introStart = now;
      const intro = reduce ? 1 : introStart < 0 ? 0 : clamp01((now - introStart) / INTRO_MS);
      if (!reduce) {
        scroll += (scrollTarget - scroll) * 0.08;
        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;
      } else scroll = 0;

      // Landing: drop falls in with an overshoot, ring flies in from wide.
      const dropIn = easeOutBack(clamp01(intro * 1.4));
      drop.scale.setScalar(Math.max(dropIn, 0.001) * (1 - scroll * 0.25));
      drop.position.y = (1 - easeOutCubic(clamp01(intro * 1.4))) * 2.5 + (reduce ? 0 : Math.sin(t * 1.2) * 0.08) + scroll * 0.9;
      drop.rotation.y = reduce ? 0.6 : t * 0.35 + scroll * Math.PI;

      const ringIn = easeOutCubic(clamp01((intro - 0.25) / 0.75));
      const radius = 2.15 + (1 - ringIn) * 1.2 + scroll * 0.6;
      ring.rotation.y = reduce ? 0 : t * 0.25 + scroll * 2;
      ring.rotation.x = 0.55 + scroll * 0.6;
      for (const mesh of ring.children) {
        const a = mesh.userData.angle as number;
        mesh.position.set(Math.cos(a) * radius, Math.sin(a * 2 + t) * 0.12 * (reduce ? 0 : 1), Math.sin(a) * radius);
        mesh.lookAt(camera.position.x, mesh.position.y, camera.position.z * 3); // keep letters readable
        mesh.scale.setScalar(Math.max(ringIn, 0.001));
      }

      // Cells spread outward and drift as you scroll.
      const cellIn = easeOutCubic(clamp01((intro - 0.1) / 0.9));
      cellSeeds.forEach((c, i) => {
        const a = c.a + (reduce ? 0 : t * 0.12 * c.spin);
        const r = c.r * cellIn + scroll * 0.7;
        v.set(Math.cos(a) * r, c.y + scroll * (c.y > 0 ? 0.5 : -0.5), Math.sin(a) * r - 0.5);
        e.set(t * c.spin, t * c.spin * 0.7, 0);
        sc.setScalar(c.s * cellIn);
        cells.setMatrixAt(i, m4.compose(v, q.setFromEuler(e), sc));
      });
      cells.instanceMatrix.needsUpdate = true;

      rig.rotation.y = pointer.x * 0.35;
      rig.rotation.x = pointer.y * 0.2;
      rig.position.y = scroll * 0.5;
      // Fade out while scrolling away instead of sliding objects off the canvas edge.
      renderer.domElement.style.opacity = String(1 - scroll * 0.9);

      renderer.render(scene, camera);
    }

    // Only animate while on screen and motion is allowed.
    let running = false;
    let raf = 0;
    const loop = (now: number) => {
      render(now);
      raf = requestAnimationFrame(loop);
    };
    const visibility = new IntersectionObserver(([entry]) => {
      const shouldRun = entry.isIntersecting && !reduce;
      if (shouldRun && !running) raf = requestAnimationFrame(loop);
      if (!shouldRun) cancelAnimationFrame(raf);
      running = shouldRun;
    });
    visibility.observe(host);
    resize();
    render(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      visibility.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onPointer);
      geometries.forEach((g) => g.dispose());
      [dropMat, cellMat, textMat].forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onFail]);

  // The intro (drop + ring scaling in from zero) doubles as the fade-in.
  return <div ref={hostRef} aria-hidden className="size-full" />;
}
