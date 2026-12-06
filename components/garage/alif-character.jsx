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
    const loader = new GLTFLoader();
    loader.load(
      "/models/character/alif.glb",
      (gltf) => {
        const group = new THREE.Group();
        group.name = "alif-character";
        // Posisi: kanan kamera (x positif), ground level, agak ke depan dari target
        group.position.set(1.2, -3, 1.5); // Mulai dari bawah (y: -3)
        group.scale.set(0.8, 0.8, 0.8);
        group.visible = false; // Hidden by default
        
        // Setup materials - enhance for better visibility
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            // Slightly boost material brightness if it exists
            if (o.material) {
              const mat = Array.isArray(o.material) ? o.material : [o.material];
              mat.forEach(m => {
                if (m.emissive) {
                  m.emissiveIntensity = 0.1; // Subtle glow
                }
              });
            }
          }
        });
        
        // Add a spotlight for the character
        const spotLight = new THREE.SpotLight(0xffffff, 0.8);
        spotLight.position.set(1.2, 2.5, 2);
        spotLight.target = group;
        spotLight.angle = Math.PI / 6;
        spotLight.penumbra = 0.3;
        spotLight.castShadow = true;
        spotLight.shadow.mapSize.width = 512;
        spotLight.shadow.mapSize.height = 512;
        group.userData.spotLight = spotLight;
        
        group.add(gltf.scene);
        scene.add(group);
        scene.add(spotLight);
        
        if (onLoad) onLoad(group);
      },
      onProgress,
      onError
    );
  },

  /**
   * Show character dengan animasi pop-up
   */
  show(group, animated = true) {
    if (!group) return;
    
    group.visible = true;
    const spotLight = group.userData.spotLight;
    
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
      
      // Fade in spotlight
      if (spotLight) {
        gsap.fromTo(spotLight, { intensity: 0 }, { intensity: 0.8, duration: 1.2 });
      }
    } else {
      group.position.y = 0;
      group.scale.set(1, 1, 1);
      group.userData.targetY = 0;
      if (spotLight) spotLight.intensity = 0.8;
    }
  },

  /**
   * Hide character dengan animasi pop-down
   */
  hide(group, animated = true) {
    if (!group) return;
    
    const spotLight = group.userData.spotLight;
    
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
      
      // Fade out spotlight
      if (spotLight) {
        gsap.to(spotLight, { intensity: 0, duration: 0.7 });
      }
    } else {
      group.position.y = -3;
      group.scale.set(0.6, 0.6, 0.6);
      group.visible = false;
      if (spotLight) spotLight.intensity = 0;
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
