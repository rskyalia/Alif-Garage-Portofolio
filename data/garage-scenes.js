/**
 * Garage scenes — satu menu navbar = satu sudut pandang (POV) di dalam garasi.
 *
 * Koordinat dalam meter (skala model garage.glb):
 *   x : kiri (-4.2) → kanan (+4.2)
 *   y : lantai (0) → atap (±3)
 *   z : dinding belakang / pintu masuk (-0.7) → dinding depan (6.7)
 *
 * cam.pos     posisi mata kamera
 * cam.target  titik yang dilihat
 * cam.fov     field of view vertikal (derajat) untuk layar 16:9
 * panel       sisi layar tempat kartu konten muncul ("left" | "right");
 *             objek 3D otomatis digeser ke sisi sebaliknya.
 *
 * Untuk mengubah sudut pandang, cukup edit angka di sini.
 */
export const garageScenes = [
  {
    id: "home",
    label: "Home",
    spot: "The entrance",
    panel: "left",
    cam: { pos: [-0.4, 1.55, 4.3], target: [-1.6, 1.3, -0.7], fov: 52 },
  },
  {
    id: "show",
    label: "Show",
    spot: "The shelf",
    panel: "right",
    cam: { pos: [0.7, 1.55, 4.3], target: [0.45, 1.3, -0.7], fov: 50 },
  },
  {
    id: "projects",
    label: "Projects",
    spot: "The workbench",
    panel: "left",
    cam: { pos: [1.5, 1.9, 4.2], target: [-3.2, 1.0, 4.6], fov: 55 },
  },
  {
    id: "about",
    label: "About",
    spot: "The corkboard",
    panel: "right",
    cam: { pos: [1.0, 2.15, 4.9], target: [-4.1, 1.8, 4.85], fov: 52 },
  },
  {
    id: "resume",
    label: "Resume",
    spot: "The clipboard",
    panel: "left",
    cam: { pos: [0.35, 1.55, 5.4], target: [0.09, 0.98, 4.5], fov: 46 },
  },
];

export const CV_PATH = "/curriculumvitae/alif'sresume.pdf";
export const GARAGE_MODEL_URL = "/models/garage.glb";

/**
 * Karakter di menu Home — muncul hanya di scene `appearsOn`, di samping kartu.
 *
 * url      file model (public/models/character/…)
 *          • jerry-smiths.glb  → bertekstur, dipakai apa adanya
 *          • alif.glb          → hanya warna vertex, otomatis diberi gaya toon + outline
 * height   tinggi karakter dalam meter
 * keep     bila satu file berisi beberapa tokoh berjajar:
 *          jerry-smiths.glb memuat Jerry + Evil Jerry (bersenjata) →
 *          "right" = Jerry biasa, "left" = Evil Jerry, "all" = semuanya
 * desktop  { pos: [x, z] di lantai garasi, yaw: putaran (radian; + = menghadap ke kanan layar) }
 * mobile   layout alternatif untuk layar portrait (kartu menjadi bottom-sheet)
 *
 * Tinggi lantai dihitung otomatis; cukup atur x dan z.
 */
export const garageCharacter = {
  url: "/models/character/jerry-smiths.glb",
  appearsOn: "home",
  height: 1.8,
  keep: "right",
  desktop: { pos: [-0.82, 1.9], yaw: -0.2 },
  mobile: { pos: [-0.82, 1.9], yaw: -0.2 },
};
