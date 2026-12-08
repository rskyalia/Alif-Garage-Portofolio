# Karakter Alif (3D)

Karakter `public/models/character/alif.glb` muncul **hanya di menu Home**, di samping kartu perkenalan.

| Kejadian | Efek |
|---|---|
| Pintu garasi selesai terbuka (Home) | Karakter **naik pelan dari bawah layar** |
| Pindah ke menu lain | Karakter **turun ke bawah** lalu tidak dirender |
| Kembali ke Home | Naik lagi, ± saat kamera hampir tiba |
| Idle | Bernapas halus, **kepala menoleh mengikuti kursor** |
| `prefers-reduced-motion` | Muncul/hilang seketika, tanpa idle |

## File
- `alif-character.jsx` — loader + animasi (`loadAlifCharacter`)
- `garage-canvas.jsx` — memanggil karakter saat pindah scene
- `data/garage-scenes.js` → `garageCharacter` — **model, posisi, ukuran, layout mobile**

## Ganti model
Cukup ubah `url` di `garageCharacter`. Modul menyesuaikan diri otomatis:

| Hal | Cara kerja |
|---|---|
| Arah atas | Model Z-atas (mis. `alif.glb`) diputar tegak; model Y-atas (mis. Jerry) dibiarkan |
| Ukuran | Diskalakan ke `height` (meter) dari ukuran yang terukur |
| Lantai | Titik terendah model ditaruh tepat di lantai garasi |
| Gaya | Model **bertekstur** (Jerry) dipakai apa adanya. Model **tanpa material** (`alif.glb`, hanya warna vertex) diberi shading toon + outline hitam |
| Banyak tokoh | `jerry-smiths.glb` memuat **Jerry + Evil Jerry (bersenjata)**. `keep: "right"` = Jerry biasa, `"left"` = Evil Jerry, `"all"` = semua |

## Mengatur posisi / ukuran
```js
export const garageCharacter = {
  url:       "/models/character/jerry-smiths.glb",
  appearsOn: "home",
  height:    1.8,
  keep:      "right",
  desktop:   { pos: [-0.95, 0.35], yaw: -0.2 },  // [x, z] di lantai; yaw = putaran
  mobile:    { pos: [-0.95, 0.35], yaw: -0.2 },  // dipakai saat layar portrait
};
```
Koordinat garasi: x kiri(-) → kanan(+), z belakang(-0.7, pintu) → depan(+6.7).
Naikkan `x` untuk bergeser ke kanan layar; naikkan `z` untuk mendekati kamera
(kaki turun di layar — jaga agar tidak tertimpa tombol dock di kanan bawah).

## Catatan
- `alif.glb` hanya memiliki **satu mata** (satu set mesh `eye_white/iris/pupil`).
