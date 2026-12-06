# 3D Character Alif - Documentation

## Overview
Character 3D Alif yang muncul di halaman Home dengan animasi smooth pop-up dari bawah dan pop-down saat berpindah halaman.

## Files
- `alif-character.jsx` - Module untuk load, show, hide, dan animate character
- `garage-canvas.jsx` - Integrasi character ke dalam scene 3D
- `/public/models/character/alif.glb` - Model 3D character

## Features

### 1. **Pop-up Animation** (Show)
- Karakter muncul dari bawah (y: -3 → 0)
- Durasi: 1.2 detik
- Easing: `back.out(1.4)` untuk efek bounce
- Scale dari 0.6 → 1.0
- Spotlight fade in bersamaan

### 2. **Pop-down Animation** (Hide)
- Karakter turun ke bawah (y: 0 → -3)
- Durasi: 0.7 detik
- Easing: `back.in(1.3)`
- Scale mengecil 1.0 → 0.6
- Spotlight fade out bersamaan

### 3. **Idle Animation**
- Floating motion (bobbing): amplitude 0.03m
- Slight rotation: ±0.1 radian
- Smooth sine wave animation
- Hanya aktif saat character visible

### 4. **Lighting**
- Dedicated spotlight untuk character
- Intensity: 0.8
- Angle: π/6 (30 derajat)
- Penumbra: 0.3 (soft edge)
- Shadow enabled

## Position & Coordinates

Character berada di koordinat garasi:
- **X**: 1.2 (kanan dari center)
- **Y**: 0 (ground level saat muncul, -3 saat hidden)
- **Z**: 1.5 (agak ke depan)

Spotlight position:
- **X**: 1.2 (sama dengan character)
- **Y**: 2.5 (atas character)
- **Z**: 2.0 (sedikit ke belakang)

## Behavior

### Visibility Rules
- ✅ **Muncul**: Hanya di halaman Home (index 0)
- ❌ **Hidden**: Di semua halaman lainnya (Show, Projects, About, Resume)

### Animation Triggers
- **Page Load**: Jika start di Home, character muncul tanpa animasi
- **Navigate to Home**: Character pop-up dengan animasi
- **Navigate away from Home**: Character pop-down dengan animasi

### Performance
- Model dimuat setelah scene utama ready
- Shadow casting enabled untuk realism
- Material emissive intensity: 0.1 untuk subtle glow

## API Reference

### `AlifCharacter.load(scene, onLoad, onProgress, onError)`
Memuat model character dan menambahkannya ke scene.

**Parameters:**
- `scene` (THREE.Scene) - Target scene
- `onLoad` (Function) - Callback setelah load berhasil, menerima group object
- `onProgress` (Function) - Callback progress loading (optional)
- `onError` (Function) - Callback jika load gagal (optional)

### `AlifCharacter.show(group, animated = true)`
Menampilkan character dengan pop-up animation.

**Parameters:**
- `group` (THREE.Group) - Character group object dari load()
- `animated` (Boolean) - true = dengan animasi, false = instant

### `AlifCharacter.hide(group, animated = true)`
Menyembunyikan character dengan pop-down animation.

**Parameters:**
- `group` (THREE.Group) - Character group object
- `animated` (Boolean) - true = dengan animasi, false = instant

### `AlifCharacter.animate(group, time)`
Idle animation - dipanggil di render loop.

**Parameters:**
- `group` (THREE.Group) - Character group object
- `time` (Number) - Timestamp dari requestAnimationFrame

## Usage Example

```javascript
// Load character
AlifCharacter.load(scene, (group) => {
  characterGroup = group;
  
  // Show on home page
  if (currentPage === 'home') {
    AlifCharacter.show(group);
  }
});

// In render loop
function animate(time) {
  AlifCharacter.animate(characterGroup, time);
  renderer.render(scene, camera);
}

// On page change
function onPageChange(newPage) {
  if (newPage === 'home') {
    AlifCharacter.show(characterGroup, true);
  } else {
    AlifCharacter.hide(characterGroup, true);
  }
}
```

## Customization

### Adjust Position
Edit koordinat di `load()`:
```javascript
group.position.set(1.2, -3, 1.5); // x, y, z
```

### Adjust Animation Speed
Edit durasi di `show()` dan `hide()`:
```javascript
duration: 1.2, // seconds
```

### Adjust Bounce Effect
Edit easing curves:
```javascript
ease: "back.out(1.4)", // nilai lebih tinggi = bounce lebih kuat
```

### Adjust Idle Motion
Edit amplitude dan frequency di `animate()`:
```javascript
const offset = Math.sin(time * 0.001) * 0.03; // frequency * amplitude
```

## Troubleshooting

### Character tidak muncul
- Cek file `alif.glb` ada di `/public/models/character/`
- Cek console untuk error loading
- Pastikan berada di halaman Home

### Animasi tidak smooth
- Pastikan `animate()` dipanggil di render loop
- Cek `targetY` sudah diset setelah show animation complete
- Pastikan tidak ada conflict dengan GSAP tweens lain

### Character terlalu gelap/terang
- Adjust spotlight intensity di `load()`
- Adjust material emissive intensity
- Cek lighting scene utama

### Position tidak pas
- Adjust koordinat x, y, z di `load()`
- Lihat koordinat kamera di `garage-scenes.js` untuk referensi
- Test di berbagai ukuran layar (responsive)

## Future Improvements

Potential enhancements:
- [ ] Add interaction (click/hover effects)
- [ ] Add facial animation or expressions
- [ ] Add sound effects on appear/disappear
- [ ] Add wave/greeting animation on first load
- [ ] Mobile optimization (adjust scale/position)
- [ ] Add particle effects (sparkles, dust)
