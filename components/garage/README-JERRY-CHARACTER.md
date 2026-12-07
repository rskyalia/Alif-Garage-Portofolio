# 3D Character Jerry Smith - Documentation

## Overview
Jerry Smith character from Rick and Morty yang muncul di halaman Home dengan:
- ✨ **Pop-up animation** smooth dari bawah
- 🎭 **Toon/cel-shaded** rendering style
- 👀 **Head tracking** mengikuti cursor
- 😮‍💨 **Breathing animation** saat idle

## Files & Structure

```
├── public/models/character/
│   ├── jerry-smiths.glb         (5.46 MB - Jerry model)
│   └── alif.glb                 (556 KB - Original backup)
├── components/garage/
│   ├── alif-character.jsx       (Advanced character loader)
│   └── garage-canvas.jsx        (Scene integration)
└── data/
    └── garage-scenes.js         (Character configuration)
```

## Model Specifications

- **File**: `jerry-smiths.glb`
- **Size**: 5.46 MB
- **Format**: GLTF Binary
- **Colors**: Vertex colors (no external textures)
- **Original Axis**: Z-up (auto-converted to Y-up)
- **Configured Height**: 1.55 meters (character + stool)

## Configuration

**Location**: `data/garage-scenes.js`

```javascript
export const garageCharacter = {
  url:       "/models/character/jerry-smiths.glb",
  appearsOn: "home",              // Only visible on this page
  height:    1.55,                 // Total height in meters
  desktop:   { 
    pos: [-0.95, 0.35],           // [x, z] in garage coordinate
    yaw: -0.2                      // Rotation in radians
  },
  mobile:    { 
    pos: [-0.95, 0.35], 
    yaw: -0.2 
  },
};
```

### Position Explanation
- **X**: -0.95 (left side, next to home card)
- **Y**: Auto-calculated (floor height)
- **Z**: 0.35 (near entrance)
- **Yaw**: -0.2 rad ≈ -11.5° (facing slightly left)

## Features

### 1. Pop-up Animation
```
Hidden state (below floor)
         ↓
    Rise smoothly (1.15s)
         ↓
    Slight overshoot (back.out easing)
         ↓
    Settle at floor level
```

**Characteristics**:
- Duration: 1.15 seconds
- Easing: `back.out(1.15)` - bounce effect
- Scale: 93% → 100%
- Shadow: Fades in and grows

### 2. Pop-down Animation
```
Visible state (at floor)
         ↓
    Sink smoothly (0.8s)
         ↓
    Accelerate down (back.in easing)
         ↓
    Hidden below floor
```

**Characteristics**:
- Duration: 0.8 seconds
- Easing: `back.in(1.3)`
- Fully hidden when complete

### 3. Idle Animations

#### Breathing
- Subtle vertical motion
- Continuous smooth cycle
- Natural rhythm

#### Head Tracking
- **Follows**: Mouse/cursor position
- **Range**: Limited natural movement
- **Smoothing**: Damped interpolation
- **Parts**: Head, ears, eyes, hair move together

**Tracked head parts** (regex):
```javascript
/^(head|left_ear|right_ear|left_ear_inner|right_ear_inner|
   hair_cap|hair_back|swept_hair_lock_\d+|eyebrow|
   eye_white|iris|pupil|eye_glint|nose|
   moustache_left|moustache_right|mouth_left|mouth_right)$/
```

### 4. Visual Style

#### Toon Shading
- **Technique**: Cel-shaded/NPR (Non-Photorealistic Rendering)
- **Gradient**: 3-level gradient map
  - Level 1: Shadow (120, 120, 120)
  - Level 2: Mid-tone (200, 200, 200)
  - Level 3: Highlight (255, 255, 255)
- **Material**: `MeshToonMaterial`
- **Colors**: Vertex colors from model

#### Black Outline
- **Width**: 0.045 units (adjustable)
- **Color**: `#14110f` (dark brown-black)
- **Technique**: Inverted hull method
  - BackSide rendering
  - Vertices pushed along normals
  - Separate outline mesh per object

#### Shadow
- **Type**: Soft oval blob shadow
- **Texture**: Procedural radial gradient
- **Opacity**: Fades with character
- **Size**: Scales 55% → 100% during show
- **Offset**: Slight polygon offset to prevent z-fighting

### 5. Lighting System

**Dedicated lights** (independent from garage):

```javascript
// Key Light (main illumination)
const key = new THREE.DirectionalLight(0xffffff, 1.5);
key.position.set(-1.5, 3, 2.5);

// Fill Light (ambient soft fill)
const fill = new THREE.AmbientLight(0xffffff, 1.55);
```

## Technical Implementation

### Geometry Processing Pipeline

```
1. Load GLTF → Extract meshes
         ↓
2. Merge vertices → Remove duplicates
         ↓
3. Compute smooth normals → For outline
         ↓
4. Apply creased normals → For toon shading (45° threshold)
         ↓
5. Create dual meshes:
   - Surface mesh (creased normals, toon material)
   - Outline mesh (smooth normals, backside material)
         ↓
6. Transform: Z-up → Y-up rotation
         ↓
7. Scale to configured height
         ↓
8. Position at floor level
```

### Hierarchy Structure

```
Group (alif-character)
  │
  ├─ Rig (scaling & vertical animation)
  │   └─ Model (rotated Z→Y)
  │       ├─ Body meshes
  │       ├─ Stool meshes
  │       └─ Head group (pivots at neck)
  │           ├─ Head mesh
  │           ├─ Ears
  │           ├─ Hair
  │           └─ Face parts
  │
  ├─ Key Light (directional)
  ├─ Fill Light (ambient)
  └─ Shadow (plane with radial gradient)
```

## API Reference

### `loadAlifCharacter(cfg, parent, groundAt)`

Main async loader function.

**Parameters**:
- `cfg` (Object) - Configuration from `garageCharacter`
  - `url` (String) - Path to .glb file
  - `height` (Number) - Desired height in meters
  - `desktop/mobile` (Object) - Layout configs
- `parent` (THREE.Object3D) - Scene to add character to
- `groundAt` (Function) - `(x, z) => y` - Floor height function

**Returns**: `Promise<AlifController>`

**Example**:
```javascript
const character = await loadAlifCharacter(
  garageCharacter,
  scene,
  (x, z) => 0  // Flat floor at y=0
);
```

### Controller Object

#### Methods

##### `show({ animated = true, delay = 0 })`
Show character with pop-up animation.

```javascript
character.show(); // Animated
character.show({ animated: false }); // Instant
character.show({ delay: 0.5 }); // 500ms delay
```

##### `hide({ animated = true })`
Hide character with pop-down animation.

```javascript
character.hide(); // Animated
character.hide({ animated: false }); // Instant
```

##### `setLayout(mode)`
Switch between "desktop" and "mobile" positioning.

```javascript
character.setLayout("mobile");
character.setLayout("desktop");
```

##### `update(camera)`
Update idle animations and head tracking. **Call every frame**.

```javascript
function animate() {
  character.update(camera);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
```

#### Properties

- `group` (THREE.Group) - Root character group

## Integration Example

### Full Implementation

```javascript
import { loadAlifCharacter } from "@/components/garage/alif-character";
import { garageCharacter } from "@/data/garage-scenes";

let character = null;

async function initCharacter(scene) {
  // Load character
  character = await loadAlifCharacter(
    garageCharacter,
    scene,
    (x, z) => 0 // Assuming flat floor
  );
  
  // Show on home page
  if (currentPage === 'home') {
    character.show({ animated: true, delay: 0.5 });
  }
}

// In render loop
function animate() {
  if (character) {
    character.update(camera);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// On navigation
function onNavigate(newPage) {
  if (!character) return;
  
  if (newPage === 'home') {
    character.show({ animated: true });
  } else {
    character.hide({ animated: true });
  }
}

// Responsive layout
function onResize() {
  if (!character) return;
  
  const isMobile = window.innerWidth < 768;
  character.setLayout(isMobile ? "mobile" : "desktop");
}
```

## Customization Guide

### Adjust Height

Edit in `data/garage-scenes.js`:
```javascript
height: 1.8, // Taller
height: 1.3, // Shorter
```

### Adjust Position

```javascript
desktop: { 
  pos: [-1.5, 0.5],  // Further left, further back
  yaw: 0.3           // Face more to the right
}
```

### Adjust Animation Speed

Edit in `components/garage/alif-character.jsx`:

```javascript
// Show animation
gsap.to(anim, {
  p: 1, 
  duration: 1.5,  // Slower (was 1.15)
  ease: "back.out(1.3)"
});

// Hide animation
gsap.to(anim, {
  p: 0, 
  duration: 0.5,  // Faster (was 0.8)
  ease: "back.in(1.3)"
});
```

### Adjust Outline Thickness

```javascript
const OUTLINE_WIDTH = 0.06; // Thicker (was 0.045)
const OUTLINE_WIDTH = 0.03; // Thinner
```

### Adjust Lighting

```javascript
// Brighter key light
const key = new THREE.DirectionalLight(0xffffff, 2.0);

// Warmer fill light
const fill = new THREE.AmbientLight(0xfff4e6, 1.55);
```

### Adjust Toon Gradient

```javascript
function makeToonGradient() {
  // Adjust RGB values for different shading levels
  const data = new Uint8Array([
    80,  80,  80,  255,  // Darker shadows
    180, 180, 180, 255,  // Darker mid-tones
    255, 255, 255, 255   // Keep highlights
  ]);
  // ... rest of code
}
```

## Troubleshooting

### Character doesn't appear

1. **Check console** for loading errors
2. **Verify file path**: `/models/character/jerry-smiths.glb`
3. **Check page**: Only shows on `appearsOn: "home"`
4. **Check visibility**: `character.group.visible`

### Character is black/dark

- Lighting system is separate from garage
- Increase key/fill light intensity
- Check vertex colors in model

### Character doesn't track cursor

- Ensure `character.update(camera)` is called every frame
- Check if head parts exist in model (naming convention)
- Verify camera is passed correctly

### Animation is jerky

- Ensure consistent frame rate
- Check GSAP is not being killed prematurely
- Verify no competing animations on same properties

### Outline too thick/thin

- Adjust `OUTLINE_WIDTH` constant
- Scale is applied before outline offset
- May need adjustment per model size

## Model Requirements

To create custom character models:

### Must Have
- ✅ GLTF/GLB format
- ✅ Vertex colors (no textures)
- ✅ Mesh named `stool_base` for anchor point
- ✅ Mesh named `neck` for head pivot

### Head Tracking Parts (optional)
- `head`, `neck`
- `left_ear`, `right_ear`
- `eye_white`, `iris`, `pupil`
- `nose`, `mouth_left`, `mouth_right`
- `hair_cap`, `hair_back`, `swept_hair_lock_*`

### Best Practices
- Keep polygon count reasonable (<50k triangles)
- Use clean topology
- Z-up axis (auto-converted)
- Scale doesn't matter (auto-fitted to height)

## Performance Metrics

- **Draw Calls**: 2x per mesh (surface + outline)
- **Vertices**: ~20k-50k (depends on model detail)
- **Textures**: 2 small procedural textures
  - Toon gradient: 3x1 pixels
  - Shadow: 128x128 pixels
- **Lights**: 2 dedicated (not shadowed)
- **Memory**: ~5-10 MB (model + geometry copies)

## Browser Compatibility

- ✅ Chrome/Edge (87+)
- ✅ Firefox (78+)
- ✅ Safari (14+)
- ✅ Mobile browsers (WebGL 2.0)

**Note**: Requires WebGL 2.0 for best quality. Falls back gracefully on WebGL 1.0.

---

**Character Model**: Jerry Smith from Rick and Morty  
**Style**: Cartoon/Toon-shaded  
**Updated**: Model changed from alif.glb to jerry-smiths.glb
