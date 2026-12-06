"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { gsap } from "@/animations/gsap-config";
import { GARAGE_MODEL_URL } from "@/data/garage-scenes";
import { AlifCharacter } from "./alif-character";

/** Ukuran file garage.glb — dipakai bila server tidak mengirim Content-Length. */
const EXPECTED_BYTES = 3172108;
/** Titik tengah ruangan: lintasan kamera sedikit "ditarik" ke sini agar tidak menembus furnitur. */
const ROOM_CENTER = new THREE.Vector3(0, 1.7, 2.6);

const lerp = (a, b, t) => a + (b - a) * t;

/** Perlebar FOV di layar portrait supaya lebar pandangan tetap cukup. */
function effectiveFov(baseFov, aspect) {
  if (aspect >= 1.6) return baseFov;
  const t = Math.tan(THREE.MathUtils.degToRad(baseFov / 2)) * Math.pow(1.6 / Math.max(aspect, 0.4), 0.75);
  return Math.min(80, THREE.MathUtils.radToDeg(Math.atan(t)) * 2);
}

/**
 * GarageCanvas — kanvas Three.js fullscreen.
 *
 * Props:
 *  - scenes      daftar preset kamera (data/garage-scenes.js)
 *  - activeIndex scene aktif; setiap perubahan memicu perpindahan POV
 *  - framing     { ox, oy } pergeseran frame (fraksi lebar/tinggi layar) agar
 *                objek tidak tertutup kartu konten
 *  - reducedMotion  true → pindah POV seketika, tanpa parallax
 *  - onProgress(0..1), onReady(), onError()
 */
export default function GarageCanvas({
  scenes,
  activeIndex,
  framing,
  reducedMotion,
  onProgress,
  onReady,
  onError,
}) {
  const hostRef   = useRef(null);
  const engineRef = useRef(null);

  /* callback terbaru tanpa memicu init ulang */
  const cb = useRef({});
  cb.current = { onProgress, onReady, onError };

  /* ───────── init (sekali) ───────── */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (err) {
      cb.current.onError?.(err);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(renderer.domElement);

    const scene  = new THREE.Scene();
    scene.background = new THREE.Color(0x1b1816);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);

    /* state kamera "logis" (sebelum parallax) */
    const first = scenes[0].cam;
    const state = {
      pos:    new THREE.Vector3(...first.pos),
      target: new THREE.Vector3(...first.target),
      fov:    first.fov,
      ox: 0,
      oy: 0,
    };
    const want    = { ox: 0, oy: 0 };
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const tweenT  = { t: 1 };
    const reduced = { value: false };

    let width = 1, height = 1, aspect = 1;
    let rafId = 0;
    let disposed = false;
    let ready = false;
    let pendingIndex = 0;
    let characterGroup = null; // Reference to character model

    function resize() {
      width  = host.clientWidth  || window.innerWidth;
      height = host.clientHeight || window.innerHeight;
      aspect = width / height;
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
    }

    /* ── Pindah POV: kamera bergerak melengkung (kurva Bezier kuadratik) ── */
    function goTo(index, instant = false) {
      const cam = scenes[index]?.cam;
      if (!cam) return;
      const toPos    = new THREE.Vector3(...cam.pos);
      const toTarget = new THREE.Vector3(...cam.target);
      const toFov    = cam.fov;

      const fromPos    = state.pos.clone();
      const fromTarget = state.target.clone();
      const fromFov    = state.fov;

      gsap.killTweensOf(tweenT);

      if (instant || reduced.value) {
        state.pos.copy(toPos); state.target.copy(toTarget); state.fov = toFov;
        tweenT.t = 1;
        return;
      }

      const ctrl = fromPos.clone().add(toPos).multiplyScalar(0.5).lerp(ROOM_CENTER, 0.45);
      ctrl.y = Math.min(ctrl.y + 0.12, 2.3);
      const dist = fromPos.distanceTo(toPos);

      tweenT.t = 0;
      gsap.to(tweenT, {
        t: 1,
        duration: THREE.MathUtils.clamp(1.15 + dist * 0.32, 1.5, 2.5),
        ease: "power3.inOut",
        onUpdate() {
          const t = tweenT.t, u = 1 - t;
          state.pos.set(
            u * u * fromPos.x + 2 * u * t * ctrl.x + t * t * toPos.x,
            u * u * fromPos.y + 2 * u * t * ctrl.y + t * t * toPos.y,
            u * u * fromPos.z + 2 * u * t * ctrl.z + t * t * toPos.z
          );
          state.target.lerpVectors(fromTarget, toTarget, t);
          /* sedikit "dolly-zoom" di tengah gerakan supaya terasa sinematik */
          state.fov = lerp(fromFov, toFov, t) + Math.sin(Math.PI * t) * 3;
        },
      });
    }

    /* ── Render loop ── */
    const right = new THREE.Vector3();
    let last = 0;
    function frame(time) {
      rafId = requestAnimationFrame(frame);

      /* damping berbasis waktu → konsisten di 30 / 60 / 120 fps */
      const dt = last ? Math.min((time - last) / 1000, 0.25) : 0.016;
      last = time;
      const kFrame   = 1 - Math.exp(-dt * 6);
      const kPointer = 1 - Math.exp(-dt * 3);
      state.ox += (want.ox - state.ox) * kFrame;
      state.oy += (want.oy - state.oy) * kFrame;
      pointer.sx += (pointer.x - pointer.sx) * kPointer;
      pointer.sy += (pointer.y - pointer.sy) * kPointer;

      camera.position.copy(state.pos);
      camera.lookAt(state.target);

      if (!reduced.value) {
        camera.updateMatrixWorld();
        right.setFromMatrixColumn(camera.matrixWorld, 0);
        const sway = Math.sin(time * 0.00035) * 0.012;
        camera.position
          .addScaledVector(right, pointer.sx * 0.12 + sway)
          .y += -pointer.sy * 0.05 + Math.cos(time * 0.0003) * 0.008;
        camera.lookAt(state.target);
      }

      camera.fov = effectiveFov(state.fov, aspect);
      camera.setViewOffset(width, height, -state.ox * width, -state.oy * height, width, height);
      camera.updateProjectionMatrix();

      // Animate character if present
      if (characterGroup) {
        AlifCharacter.animate(characterGroup, time);
      }

      renderer.render(scene, camera);
    }

    /* ── Event ── */
    function onPointerMove(e) {
      pointer.x = (e.clientX / window.innerWidth  - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    resize();

    /* ── Muat model ── */
    const loader = new GLTFLoader();
    loader.load(
      GARAGE_MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        gltf.scene.traverse((o) => {
          if (!o.isMesh) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { if (m.map) m.map.anisotropy = maxAniso; });
        });
        scene.add(gltf.scene);
        ready = true;
        goTo(pendingIndex, true);
        rafId = requestAnimationFrame(frame);
        cb.current.onProgress?.(1);
        cb.current.onReady?.();
        
        // Load character after main scene is ready
        console.log('[Character] Starting to load character from /models/character/alif.glb');
        AlifCharacter.load(
          scene,
          (group) => {
            console.log('[Character] Character loaded successfully!', group);
            characterGroup = group;
            // Show character only on home page (index 0)
            if (pendingIndex === 0) {
              console.log('[Character] Showing character on home page');
              AlifCharacter.show(group, false); // Show without animation initially
            }
          },
          (progress) => {
            console.log('[Character] Loading progress:', progress);
          },
          (err) => {
            console.error('[Character] Failed to load:', err);
            // Create fallback cube if model fails to load
            const geometry = new THREE.BoxGeometry(0.5, 1, 0.5);
            const material = new THREE.MeshStandardMaterial({ color: 0xff6600 });
            const cube = new THREE.Mesh(geometry, material);
            const group = new THREE.Group();
            group.name = "alif-character-fallback";
            group.position.set(1.2, 0, 1.5);
            group.add(cube);
            scene.add(group);
            characterGroup = group;
            console.log('[Character] Fallback cube created');
          }
        );
      },
      (e) => {
        const total = e.total > 0 ? e.total : EXPECTED_BYTES;
        cb.current.onProgress?.(Math.min(0.99, e.loaded / total));
      },
      (err) => cb.current.onError?.(err)
    );

    engineRef.current = {
      goTo(index, instant) { 
        pendingIndex = index; 
        if (ready) goTo(index, instant); 
        
        // Show/hide character based on page
        if (characterGroup) {
          if (index === 0) {
            AlifCharacter.show(characterGroup, !instant);
          } else {
            AlifCharacter.hide(characterGroup, !instant);
          }
        }
      },
      setFraming(f) { want.ox = f.ox; want.oy = f.oy; if (!ready) { state.ox = f.ox; state.oy = f.oy; } },
      setReduced(v) { reduced.value = v; },
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      gsap.killTweensOf(tweenT);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          m.map?.dispose();
          m.dispose();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
      engineRef.current = null;
    };
    // scenes adalah konstanta modul → init sekali
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ───────── sinkronkan props → engine ───────── */
  useEffect(() => { engineRef.current?.setReduced(!!reducedMotion); }, [reducedMotion]);
  useEffect(() => { engineRef.current?.goTo(activeIndex); }, [activeIndex]);
  useEffect(() => { if (framing) engineRef.current?.setFraming(framing); }, [framing]);

  return <div ref={hostRef} className="garage-canvas" aria-hidden="true" />;
}
