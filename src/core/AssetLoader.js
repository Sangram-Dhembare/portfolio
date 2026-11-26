import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export class AssetLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.gltfLoader.setDRACOLoader(dracoLoader);
    this.textureLoader = new THREE.TextureLoader();
    this.cache = new Map();
  }

  /**
   * Attempts to load an optional .glb file from /models/<filename>.
   * Returns null gracefully if the user hasn't dropped a custom .glb file yet.
   */
  async loadOptionalGLB(url) {
    if (this.cache.has(url)) return this.cache.get(url);
    try {
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok) return null;
      const contentType = head.headers.get('content-type') || '';
      if (contentType.includes('text/html')) return null;

      const gltf = await this.gltfLoader.loadAsync(url);
      this.cache.set(url, gltf);
      return gltf;
    } catch {
      return null;
    }
  }

  /**
   * Clones a loaded GLTF scene (preserving skinning/bones) and normalizes its height and ground pivot.
   */
  cloneNormalized(gltf, targetHeight = 2.0, tintHex = null) {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (tintHex !== null && obj.material) {
          obj.material = obj.material.clone();
          if (obj.material.color) obj.material.color.setHex(tintHex);
        }
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = size.y > 0.001 ? targetHeight / size.y : 1;
    clone.scale.setScalar(scale);

    // Recompute bounds to sit cleanly on y = 0
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    clone.position.set(-center.x, -scaledBox.min.y, -center.z);

    const wrapper = new THREE.Group();
    wrapper.add(clone);
    return { group: wrapper, animations: gltf.animations || [] };
  }

  loadTexture(url, onLoad, onError) {
    return this.textureLoader.load(url, onLoad, undefined, onError);
  }
}
