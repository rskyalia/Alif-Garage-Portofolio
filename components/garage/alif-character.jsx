import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { gsap } from "@/animations/gsap-config";

/**
 * AlifCharacter — loader untuk model 3D karakter Alif
 * 
 * API:
 *  - load(scene, onLoad, onProgress, onError)
 *    Memuat model dan menambahkannya ke scene
 * 
 *  - show(group, animated = true)
 *    Menampilkan character dengan animasi pop-up dari bawah
 * 
 *  - hide(group, animated = true)
 *    Menyembunyikan character dengan animasi pop-down ke bawah
 * 
 *  - animate(group, time)
 *    Menambahkan idle animation (bobbing) — panggil di render loop
 */
export const AlifCharacter = {
  /**
   * Load character model
   */
  load(scene, onLoad, onProgress, onError) {
    console.log('[AlifCharacter] Starting load from /models/character/alif.glb');
    const loader = new GLTFLoader();
    loader.load(
      "/models/character/alif.glb",
      (gltf) => {
        console.log('[AlifCharacter] GLTF loaded successfully', gltf);
        const group = new THREE.Group();
        group.name = "alif-character";
        // Posisi: kanan kamera (x positif), ground level, agak ke depan dari target
        group.position.set(1.2, -3, 1.5); // Mulai dari bawah (y: -3)
        group.scale.set(0.8, 0.8, 0.8);
        group.visible = false; // Hidden by default
        
        console.log('[AlifCharacter] Group created at position:', group.position);
        
        // Setup materials - fix black rendering issue
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            console.log('[AlifCharacter] Found mesh:', o.name, o.material);
            o.castShadow = true;
            o.receiveShadow = true;
            
            // Fix material rendering
            if (o.material) {
              const materials = Array.isArray(o.material) ? o.material : [o.material];
              materials.forEach(m => {
                // Ensure material is properly configured
                m.side = THREE.FrontSide;
                m.needsUpdate = true;
                
                // If material is too dark, adjust properties
                if (m.color) {
                  console.log('[AlifCharacter] Material color:', m.color);
                  // Keep original color but ensure it's not pure black
                  if (m.color.r === 0 && m.color.g === 0 && m.color.b === 0) {
                    m.color.setHex(0x808080); // Set to gray if black
                    console.log('[AlifCharacter] Adjusted black material to gray');
                  }
                }
                
                // Ensure proper lighting response
                if (m.type === 'MeshStandardMaterial' || m.type === 'MeshPhysicalMaterial') {
                  m.metalness = m.metalness ?? 0.1;
                  m.roughness = m.roughness ?? 0.8;
                }
                
                // Add slight emissive for visibility
                if (m.emissive && m.emissive.r === 0 && m.emissive.g === 0 && m.emissive.b === 0) {
                  m.emissive.setHex(0x111111);
                  m.emissiveIntensity = 0.2;
                }
                
                // Ensure textures are using correct color space
                if (m.map) {
                  m.map.colorSpace = THREE.SRGBColorSpace;
                  m.map.needsUpdate = true;
                }
              });
            }
          }
        });
        
        // Add a spotlight for the character
        const spotLight = new THREE.SpotLight(0xffffff, 1.2); // Increased intensity
        spotLight.position.set(1.2, 2.5, 2);
        spotLight.target = group;
        spotLight.angle = Math.PI / 6;
        spotLight.penumbra = 0.3;
        spotLight.castShadow = true;
        spotLight.shadow.mapSize.width = 512;
        spotLight.shadow.mapSize.height = 512;
        group.userData.spotLight = spotLight;
        
        // Add ambient light to ensure character is visible
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        group.userData.ambientLight = ambientLight;
        
        group.add(gltf.scene);
        scene.add(group);
        scene.add(spotLight);
        scene.add(ambientLight);
        
        console.log('[AlifCharacter] Character added to scene');
        console.log('[AlifCharacter] Scene children count:', scene.children.length);
        
        if (onLoad) onLoad(group);
      },
      (xhr) => {
        const percent = xhr.total > 0 ? (xhr.loaded / xhr.total * 100) : 0;
        console.log('[AlifCharacter] Loading:', percent.toFixed(2) + '%');
        if (onProgress) onProgress(xhr);
      },
      (error) => {
        console.error('[AlifCharacter] Load error:', error);
        if (onError) onError(error);
      }
    );
  },

  /**
   * Show character dengan animasi pop-up
   */
  show(group, animated = true) {
    console.log('[AlifCharacter] show() called, animated:', animated, 'group:', group);
    if (!group) return;
    
    group.visible = true;
    console.log('[AlifCharacter] Character visibility set to true, position:', group.position);
    
    const spotLight = group.userData.spotLight;
    const ambientLight = group.userData.ambientLight;
    
    if (animated) {
      // Pop-up dari bawah dengan bounce
      gsap.killTweensOf(group.position);
      gsap.killTweensOf(group.scale);
      
      gsap.fromTo(
        group.position,
        { y: -3 },
        {
          y: 0,
          duration: 1.2,
          ease: "back.out(1.4)",
          onComplete: () => {
            group.userData.targetY = 0;
            console.log('[AlifCharacter] Animation complete, final position:', group.position);
          }
        }
      );
      
      gsap.fromTo(
        group.scale,
        { x: 0.6, y: 0.6, z: 0.6 },
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 1.2,
          ease: "back.out(1.4)",
        }
      );
      
      // Fade in lights
      if (spotLight) {
        gsap.fromTo(spotLight, { intensity: 0 }, { intensity: 1.2, duration: 1.2 });
      }
      if (ambientLight) {
        gsap.fromTo(ambientLight, { intensity: 0 }, { intensity: 0.5, duration: 1.2 });
      }
    } else {
      group.position.y = 0;
      group.scale.set(1, 1, 1);
      group.userData.targetY = 0;
      if (spotLight) spotLight.intensity = 1.2;
      if (ambientLight) ambientLight.intensity = 0.5;
      console.log('[AlifCharacter] Character shown instantly at:', group.position);
    }
  },

  /**
   * Hide character dengan animasi pop-down
   */
  hide(group, animated = true) {
    if (!group) return;
    
    const spotLight = group.userData.spotLight;
    const ambientLight = group.userData.ambientLight;
    
    if (animated) {
      gsap.killTweensOf(group.position);
      gsap.killTweensOf(group.scale);
      
      gsap.to(group.position, {
        y: -3,
        duration: 0.7,
        ease: "back.in(1.3)",
      });
      
      gsap.to(group.scale, {
        x: 0.6,
        y: 0.6,
        z: 0.6,
        duration: 0.7,
        ease: "back.in(1.3)",
        onComplete: () => {
          group.visible = false;
        },
      });
      
      // Fade out lights
      if (spotLight) {
        gsap.to(spotLight, { intensity: 0, duration: 0.7 });
      }
      if (ambientLight) {
        gsap.to(ambientLight, { intensity: 0, duration: 0.7 });
      }
    } else {
      group.position.y = -3;
      group.scale.set(0.6, 0.6, 0.6);
      group.visible = false;
      if (spotLight) spotLight.intensity = 0;
      if (ambientLight) ambientLight.intensity = 0;
    }
  },

  /**
   * Idle animation — subtle bobbing
   * Call this in your render loop
   */
  animate(group, time) {
    if (!group || !group.visible) return;
    
    // Store target Y position if not exists
    if (group.userData.targetY === undefined) {
      group.userData.targetY = group.position.y;
    }
    
    // Subtle floating motion
    const offset = Math.sin(time * 0.001) * 0.03;
    group.position.y = group.userData.targetY + offset;
    
    // Slight rotation
    group.rotation.y = Math.sin(time * 0.0005) * 0.1;
  },
};
