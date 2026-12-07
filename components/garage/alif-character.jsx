import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gsap } from "@/animations/gsap-config";

/**
 * AlifCharacter — karakter 3D Alif (duduk di bangku) yang muncul di menu Home.
 *
 * Perilaku:
 *  - show()  → naik pelan dari bawah (pop-up) di samping kartu perkenalan
 *  - hide()  → turun lagi ke bawah (pop-down), lalu tidak dirender
 *  - idle    → bernapas halus; kepala mengikuti arah kursor
 *
 * Model `alif.glb` hanya berisi bentuk + warna vertex (tanpa material, tanpa
 * tekstur) dan dibuat dengan sumbu Z-atas. Modul ini otomatis:
 *  - memutarnya agar tegak (Z-atas → Y-atas),
 *  - menskalakannya ke tinggi nyata (config.height, meter),
 *  - menaruh dasar bangku tepat di lantai garasi,
 *  - memberi shading toon + outline hitam supaya senada dengan model garasi.
 *
 * Posisi/ukuran diatur di data/garage-scenes.js → `garageCharacter`.
 */

/* Bagian model yang ikut bergerak saat kepala menoleh */
const HEAD_PART = /^(head|left_ear|right_ear|left_ear_inner|right_ear_inner|hair_cap|hair_back|swept_hair_lock_\d+|eyebrow|eye_white|iris|pupil|eye_glint|nose|moustache_left|moustache_right|mouth_left|mouth_right)$/;

const OUTLINE_COLOR = 0x14110f;
const OUTLINE_WIDTH = 0.045;   // dalam satuan model (sebelum diskala)

/** Gradient 3 tingkat untuk shading toon. */
function makeToonGradient() {
  const data = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Tekstur bayangan lembut berbentuk oval. */
function makeShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, "rgba(20,17,15,0.55)");
  grad.addColorStop(0.6, "rgba(20,17,15,0.28)");
  grad.addColorStop(1, "rgba(20,17,15,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Muat karakter.
 * @param {object} cfg   garageCharacter dari data/garage-scenes.js
 * @param {THREE.Object3D} parent  objek tempat karakter ditambahkan (scene)
 * @param {(x:number,z:number)=>number} groundAt  tinggi lantai di titik (x,z)
 * @returns {Promise<AlifController>}
 */
export async function loadAlifCharacter(cfg, parent, groundAt) {
  const gltf = await new GLTFLoader().loadAsync(cfg.url);
  const model = gltf.scene;                       // ruang model: Z-atas
  model.updateMatrixWorld(true);

  /* ── ukur model (masih Z-atas, transform identitas) ── */
  const bounds = new THREE.Box3().setFromObject(model);
  const rawHeight = bounds.max.z - bounds.min.z;
  const stool = model.getObjectByName("stool_base") ?? model;
  const anchor = new THREE.Box3().setFromObject(stool).getCenter(new THREE.Vector3());
  const scale = cfg.height / rawHeight;

  /* ── bahan: toon + outline ── */
  const gradient = makeToonGradient();
  const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient });
  const outlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide });
  outlineMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWidth = { value: OUTLINE_WIDTH };
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "uniform float uWidth;\nvoid main() {")
      .replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * uWidth;");
  };

  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });

  const geometries = [];
  for (const mesh of meshes) {
    const src = mesh.geometry;
    /* normal halus untuk outline (tanpa celah), normal "creased" untuk shading */
    const smooth = mergeVertices(src.clone());
    smooth.computeVertexNormals();
    const shaded = toCreasedNormals(src, Math.PI / 4);
    geometries.push(smooth, shaded);

    mesh.geometry = shaded;
    mesh.material = toon;
    const outline = new THREE.Mesh(smooth, outlineMat);
    outline.name = `${mesh.name}__outline`;
    mesh.add(outline);
  }

  /* ── kepala: kelompokkan agar bisa menoleh dengan poros di leher ── */
  const neck = model.getObjectByName("neck");
  const head = new THREE.Group();
  head.name = "alif-head";
  if (neck) {
    const nb = new THREE.Box3().setFromObject(neck);
    head.position.set((nb.min.x + nb.max.x) / 2, (nb.min.y + nb.max.y) / 2, nb.max.z - 0.05);
    model.add(head);
    for (const mesh of meshes) {
      if (HEAD_PART.test(mesh.name)) {
        mesh.position.sub(head.position);
        head.add(mesh);
      }
    }
  }

  /* ── susun hirarki: group (dunia) → rig (skala/naik-turun) → model ── */
  const group = new THREE.Group();
  group.name = "alif-character";
  const rig = new THREE.Group();
  rig.scale.setScalar(scale);
  model.rotation.x = -Math.PI / 2;                // Z-atas → Y-atas; wajah menghadap +Z
  // pusatkan pada bangku & letakkan dasar tepat di y = 0
  model.position.set(-anchor.x, -bounds.min.z, anchor.y);
  rig.add(model);
  group.add(rig);

  /* lampu khusus karakter (bahan garasi unlit, jadi tidak terpengaruh) */
  const key  = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(-1.5, 3, 2.5);
  const fill = new THREE.AmbientLight(0xffffff, 1.55);
  group.add(key, key.target, fill);

  /* bayangan oval di lantai */
  const shadowTex = makeShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex, transparent: true, depthWrite: false, opacity: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.scale.set(cfg.height * 0.62, cfg.height * 0.55, 1);
  shadow.renderOrder = 1;
  group.add(shadow);

  group.visible = false;
  parent.add(group);

  /* ── kontrol ── */
  const riseDistance = cfg.height * 1.08;         // cukup untuk tersembunyi di bawah lantai/bingkai
  const anim  = { p: 0 };                         // 0 = tersembunyi, 1 = tampil penuh
  const look  = { yaw: 0, pitch: 0 };
  const ndc   = new THREE.Vector3();
  let layout  = "desktop";
  let shown   = false;

  function applyProgress() {
    const p  = anim.p;
    const sp = THREE.MathUtils.clamp(p, 0, 1);
    group.visible = p > 0.001;
    rig.position.y = -(1 - p) * riseDistance;            // p > 1 = sedikit "melompat" (overshoot)
    rig.scale.setScalar(scale * (0.93 + 0.07 * sp));
    shadowMat.opacity = sp;
    const sh = THREE.MathUtils.lerp(0.55, 1, sp);
    shadow.scale.set(cfg.height * 0.62 * sh, cfg.height * 0.55 * sh, 1);
  }

  function place() {
    const l = cfg[layout] ?? cfg.desktop;
    const [x, z] = l.pos;
    group.position.set(x, groundAt ? groundAt(x, z) : 0, z);
    group.rotation.y = l.yaw ?? 0;
  }
  place();
  applyProgress();

  return {
    group,

    /** Tampilkan: naik dari bawah. */
    show({ animated = true, delay = 0 } = {}) {
      if (shown && anim.p >= 1) return;
      shown = true;
      gsap.killTweensOf(anim);
      if (!animated) { anim.p = 1; applyProgress(); return; }
      gsap.to(anim, {
        p: 1, duration: 1.15, delay, ease: "back.out(1.15)",
        onUpdate: applyProgress,
      });
    },

    /** Sembunyikan: turun ke bawah. */
    hide({ animated = true } = {}) {
      if (!shown && anim.p <= 0) return;
      shown = false;
      gsap.killTweensOf(anim);
      if (!animated) { anim.p = 0; applyProgress(); return; }
      gsap.to(anim, {
        p: 0, duration: 0.6, ease: "power2.in",
        onUpdate: applyProgress,
      });
    },

    /** Pilih layout ("desktop" | "mobile") — posisi berbeda tiap ukuran layar. */
    setLayout(name) {
      if (name === layout) return;
      layout = name;
      place();
    },

    /** Panggil tiap frame. pointer = {x,y} dalam −1…1. */
    update(time, dt, camera, pointer, still) {
      if (!group.visible) return;
      const t = time / 1000;

      if (still) {
        rig.rotation.z = 0;
        head.rotation.set(0, 0, 0);
        return;
      }

      /* napas halus */
      const breath = 1 + Math.sin(t * 1.7) * 0.004;
      rig.scale.y = rig.scale.x * breath;

      /* kepala menoleh ke arah kursor (relatif terhadap posisi karakter di layar) */
      ndc.copy(group.position).project(camera);
      const dx = THREE.MathUtils.clamp((pointer.x - ndc.x) * 0.3, -0.5, 0.5);
      const dy = THREE.MathUtils.clamp((pointer.y + ndc.y) * 0.2, -0.25, 0.25);
      const k = 1 - Math.exp(-dt * 5);
      look.yaw   += (dx - look.yaw) * k;
      look.pitch += (dy - look.pitch) * k;
      head.rotation.z = look.yaw;                          // menoleh kiri-kanan
      head.rotation.x = look.pitch + Math.sin(t * 1.1) * 0.012; // mengangguk
    },

    dispose() {
      gsap.killTweensOf(anim);
      parent.remove(group);
      geometries.forEach((g) => g.dispose());
      toon.dispose(); outlineMat.dispose(); gradient.dispose();
      shadowTex.dispose(); shadowMat.dispose(); shadow.geometry.dispose();
    },
  };
}
