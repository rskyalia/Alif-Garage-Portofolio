import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gsap } from "@/animations/gsap-config";

/**
 * Karakter 3D di menu Home (Alif / Jerry / model lain).
 *
 * Perilaku:
 *  - show()  → naik pelan dari bawah (pop-up) di samping kartu perkenalan
 *  - hide()  → turun lagi ke bawah (pop-down), lalu tidak dirender
 *  - idle    → bernapas halus; kepala mengikuti arah kursor
 *
 * Modul ini menyesuaikan diri dengan modelnya secara otomatis:
 *  - ARAH ATAS   : model Z-atas (mis. alif.glb) diputar tegak; model Y-atas dibiarkan.
 *  - UKURAN      : diskalakan ke config.height (meter) dari ukuran yang benar-benar terukur.
 *  - LANTAI      : titik terendah model ditaruh tepat di lantai garasi.
 *  - GAYA        : model BERTEKSTUR/BERMATERIAL (mis. jerry-smiths.glb) dipakai apa adanya
 *                  (unlit, senada dengan garasi). Model tanpa material (hanya warna vertex,
 *                  mis. alif.glb) diberi shading toon + outline hitam.
 *  - BANYAK TOKOH: bila satu file memuat beberapa karakter berjajar (jerry-smiths.glb berisi
 *                  Jerry + Evil Jerry), config.keep memilih salah satu: "right" | "left" | "all".
 *
 * Posisi/ukuran diatur di data/garage-scenes.js → `garageCharacter`.
 */

/* Bagian kepala (nama mesh) — ikut menoleh. Mencakup model Alif dan Jerry. */
const HEAD_PART = new RegExp(
  "^(head|left_ear|right_ear|left_ear_inner|right_ear_inner|hair_cap|hair_back|" +
    "swept_hair_lock_\\d+|eyebrow|eye_white|iris|pupil|eye_glint|nose|moustache_left|" +
    "moustache_right|mouth_left|mouth_right)$|^(hair|Head_Jerry|New_eyes|nose_line|Upper_eyelids)",
  "i"
);

const OUTLINE_COLOR = 0x14110f;
const OUTLINE_WIDTH = 0.012;   // relatif terhadap tinggi model (hanya untuk gaya toon)

function makeToonGradient() {
  const data = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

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
 * Pisahkan mesh menjadi kelompok kiri/kanan berdasarkan celah terbesar pada sumbu X.
 * Mengembalikan null bila hanya ada satu tokoh (tidak ada celah berarti).
 */
function splitByLargestGap(meshes, totalWidth) {
  const items = meshes
    .map((m) => ({ m, x: new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).x }))
    .sort((a, b) => a.x - b.x);
  let best = { gap: 0, at: -1 };
  for (let i = 0; i < items.length - 1; i++) {
    const gap = items[i + 1].x - items[i].x;
    if (gap > best.gap) best = { gap, at: i };
  }
  if (best.at < 0 || best.gap < totalWidth * 0.25) return null;
  return {
    left:  items.slice(0, best.at + 1).map((i) => i.m),
    right: items.slice(best.at + 1).map((i) => i.m),
  };
}

/**
 * @param {object} cfg   garageCharacter dari data/garage-scenes.js
 * @param {THREE.Object3D} parent  tempat karakter ditambahkan (scene)
 * @param {(x:number,z:number)=>number} groundAt  tinggi lantai di titik (x,z)
 */
export async function loadAlifCharacter(cfg, parent, groundAt) {
  const gltf = await new GLTFLoader().loadAsync(cfg.url);
  const model = gltf.scene;
  const hasMaterials = (gltf.parser.json.materials?.length ?? 0) > 0;

  /* ── 1. rig: group (dunia) → rig (skala/naik-turun) → model ── */
  const group = new THREE.Group();
  group.name = "alif-character";
  const rig = new THREE.Group();
  rig.add(model);
  group.add(rig);

  /* ── 2. arah atas: putar bila model Z-atas ── */
  model.updateMatrixWorld(true);
  const raw = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  if (raw.z > raw.y * 1.2) model.rotation.x = -Math.PI / 2;   // Z-atas → Y-atas (wajah ke +Z)
  rig.updateMatrixWorld(true);

  /* ── 3. pilih tokoh bila file memuat lebih dari satu ── */
  const allMeshes = [];
  model.traverse((o) => { if (o.isMesh) allMeshes.push(o); });
  const fullWidth = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).x;
  const keep = cfg.keep ?? "all";
  const split = keep === "all" ? null : splitByLargestGap(allMeshes, fullWidth);
  if (split) {
    const drop = keep === "left" ? split.right : split.left;
    drop.forEach((m) => m.removeFromParent());
  }
  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  model.updateMatrixWorld(true);

  /* ── 4. ukur → skala, pusatkan, taruh di lantai ── */
  const bounds = new THREE.Box3().setFromObject(model);
  const size   = bounds.getSize(new THREE.Vector3());
  const scale  = cfg.height / size.y;
  const stool  = model.getObjectByName("stool_base");
  const anchor = (stool ? new THREE.Box3().setFromObject(stool) : bounds).getCenter(new THREE.Vector3());
  model.position.set(-anchor.x, -bounds.min.y, -anchor.z);
  rig.updateMatrixWorld(true);

  /* ── 5. gaya tampilan ── */
  const disposables = [];
  if (!hasMaterials) {
    const gradient = makeToonGradient();
    const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient });
    const outlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide });
    const width = OUTLINE_WIDTH * size.y;
    outlineMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWidth = { value: width };
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", "uniform float uWidth;\nvoid main() {")
        .replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * uWidth;");
    };
    for (const mesh of meshes) {
      const src = mesh.geometry;
      const smooth = mergeVertices(src.clone());
      smooth.computeVertexNormals();
      const shaded = toCreasedNormals(src, Math.PI / 4);
      mesh.geometry = shaded;
      mesh.material = toon;
      const outline = new THREE.Mesh(smooth, outlineMat);
      outline.name = `${mesh.name}__outline`;
      mesh.add(outline);
      disposables.push(smooth, shaded);
    }
    disposables.push(toon, outlineMat, gradient);

    const key  = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-1.5, 3, 2.5);
    group.add(key, key.target, new THREE.AmbientLight(0xffffff, 1.55));
  }
  /* gaya "native": material & tekstur bawaan dipakai apa adanya (unlit, senada dengan garasi) */

  /* ── 6. kepala: kelompokkan agar bisa menoleh (poros di bawah dagu) ── */
  const head = new THREE.Group();
  head.name = "alif-head";
  const headMeshes = meshes.filter((m) => HEAD_PART.test(m.name));
  if (headMeshes.length) {
    const hb = new THREE.Box3();
    headMeshes.forEach((m) => hb.expandByObject(m));
    head.position.set((hb.min.x + hb.max.x) / 2, hb.min.y + (hb.max.y - hb.min.y) * 0.1, (hb.min.z + hb.max.z) / 2);
    rig.add(head);
    rig.updateMatrixWorld(true);
    headMeshes.forEach((m) => head.attach(m));   // attach() mempertahankan transform dunia
  }

  rig.scale.setScalar(scale);

  /* ── 7. bayangan oval di lantai ── */
  const footprint = Math.max(size.x, size.z) * scale;
  const shadowW = Math.max(footprint * 1.6, cfg.height * 0.35);
  const shadowTex = makeShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex, transparent: true, depthWrite: false, opacity: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.renderOrder = 1;
  group.add(shadow);

  group.visible = false;
  parent.add(group);

  /* ── 8. kontrol ── */
  const riseDistance = cfg.height * 1.08;
  const anim = { p: 0 };                          // 0 = tersembunyi, 1 = tampil penuh
  const look = { yaw: 0, pitch: 0 };
  const ndc  = new THREE.Vector3();
  let layout = "desktop";
  let shown  = false;

  function applyProgress() {
    const p  = anim.p;
    const sp = THREE.MathUtils.clamp(p, 0, 1);
    group.visible = p > 0.001;
    rig.position.y = -(1 - p) * riseDistance;     // p > 1 = sedikit "melompat" (overshoot)
    rig.scale.setScalar(scale * (0.93 + 0.07 * sp));
    shadowMat.opacity = sp;
    const sh = THREE.MathUtils.lerp(0.55, 1, sp);
    shadow.scale.set(shadowW * sh, shadowW * 0.85 * sh, 1);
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
      gsap.to(anim, { p: 1, duration: 1.15, delay, ease: "back.out(1.15)", onUpdate: applyProgress });
    },

    /** Sembunyikan: turun ke bawah. */
    hide({ animated = true } = {}) {
      if (!shown && anim.p <= 0) return;
      shown = false;
      gsap.killTweensOf(anim);
      if (!animated) { anim.p = 0; applyProgress(); return; }
      gsap.to(anim, { p: 0, duration: 0.6, ease: "power2.in", onUpdate: applyProgress });
    },

    /** Pilih layout ("desktop" | "mobile"). */
    setLayout(name) {
      if (name === layout) return;
      layout = name;
      place();
    },

    /** Panggil tiap frame. pointer = {x,y} dalam −1…1. */
    update(time, dt, camera, pointer, still) {
      if (!group.visible) return;
      const t = time / 1000;

      if (still) { head.rotation.set(0, 0, 0); return; }

      /* napas halus */
      rig.scale.y = rig.scale.x * (1 + Math.sin(t * 1.7) * 0.004);

      /* kepala menoleh ke arah kursor (relatif terhadap posisi karakter di layar) */
      ndc.copy(group.position).project(camera);
      const dx = THREE.MathUtils.clamp((pointer.x - ndc.x) * 0.3, -0.5, 0.5);
      const dy = THREE.MathUtils.clamp((pointer.y + ndc.y) * 0.2, -0.25, 0.25);
      const k = 1 - Math.exp(-dt * 5);
      look.yaw   += (dx - look.yaw) * k;
      look.pitch += (dy - look.pitch) * k;
      head.rotation.y = look.yaw;                                   // menoleh kiri-kanan
      head.rotation.x = look.pitch + Math.sin(t * 1.1) * 0.012;     // mengangguk
    },

    dispose() {
      gsap.killTweensOf(anim);
      parent.remove(group);
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      disposables.forEach((d) => d.dispose());
      shadowTex.dispose(); shadowMat.dispose(); shadowGeo.dispose();
    },
  };
}
