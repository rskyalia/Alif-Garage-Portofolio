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
        group.position.set(2, -3, 1); // Posisi di samping card, mulai dari bawah
        group.scale.set(0.8, 0.8, 0.8);
        group.visible = false; // Hidden by default
        
        // Setup materials
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        
        group.add(gltf.scene);
        scene.add(group);
        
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
    } else {
      group.position.y = 0;
      group.scale.set(1, 1, 1);
    }
  },

  /**
   * Hide character dengan animasi pop-down
   */
  hide(group, animated = true) {
    if (!group) return;
    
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
    } else {
      group.position.y = -3;
      group.scale.set(0.6, 0.6, 0.6);
      group.visible = false;
    }
  },

  /**
   * Idle animation — subtle bobbing
   * Call this in your render loop
   */
  animate(group, time) {
    if (!group || !group.visible) return;
    
    // Subtle floating motion
    const baseY = group.position.y;
    const offset = Math.sin(time * 0.001) * 0.03;
    group.position.y = baseY + offset;
    
    // Slight rotation
    group.rotation.y = Math.sin(time * 0.0005) * 0.1;
  },
};
