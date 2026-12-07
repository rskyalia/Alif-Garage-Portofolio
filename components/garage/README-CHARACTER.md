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
- `data/garage-scenes.js` → `garageCharacter` — **posisi, ukuran, layout mobile**

## Mengatur posisi / ukuran
Edit `garageCharacter` di `data/garage-scenes.js`:

```js
export const garageCharacter = {
  url:       "/models/character/alif.glb",
  appearsOn: "home",             // id scene tempat karakter muncul
  height:    1.55,               // tinggi karakter + bangku (meter)
  desktop:   { pos: [-0.95, 0.35], yaw: -0.2 },  // [x, z] di lantai; yaw = putaran
  mobile:    { pos: [-0.95, 0.35], yaw: -0.2 },  // dipakai saat layar portrait
};
```
Tinggi lantai dihitung otomatis. Koordinat garasi: x kiri(-) → kanan(+), z belakang(-0.7, pintu) → depan(+6.7).
Untuk pindah ke kanan layar naikkan `x`; untuk lebih dekat kamera naikkan `z`
(kaki akan turun di layar — jaga agar tidak tertimpa tombol dock di kanan bawah).

## Catatan teknis
- Model hanya berisi bentuk + warna vertex (tanpa material) dan berorientasi Z-atas;
  modul memutarnya tegak, menskalakan ke `height`, dan menaruhnya di lantai.
- Tampilan: shading toon 3 tingkat + outline hitam (inverted hull) agar senada dengan garasi.
- Model hanya memiliki **satu mata** (satu set mesh `eye_white/iris/pupil`).
- `jerry-smiths.glb` tidak dipakai oleh kode mana pun.
