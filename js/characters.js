import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Automatically loads your custom clothed humans from ./models/ first.
// Falls back to properly scaled Xbot.glb (no armored Soldier) if ./models/ is empty.
const CDN_FALLBACK = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/Xbot.glb';

export function createCharacterSystem(scene, showToast) {
  const loader = new GLTFLoader();
  const mixers = [];
  const npcs = [];
  let playerActor = null;

  const shC = document.createElement('canvas');
  shC.width = 128; shC.height = 128;
  const sCtx = shC.getContext('2d');
  const sg = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(0,0,0,0.42)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 128, 128);
  const footShadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false });
  const basketMat = new THREE.MeshStandardMaterial({ color: 0x1F5C3A, roughness: 0.5 });

  function findClip(clips, keywords) {
    if (!clips || !clips.length) return null;
    for (const kw of keywords) {
      const hit = clips.find(c => c.name.toLowerCase().includes(kw));
      if (hit) return hit;
    }
    return clips[0];
  }

  // Bug-proof height measurement using live bone world Y positions (immune to SkinnedMesh Box3 glitches)
  function measureRigVerticalSpan(model) {
    const bones = [];
    model.traverse(n => { if (n.isBone) bones.push(n); });
    if (bones.length >= 4) {
      const v = new THREE.Vector3();
      let minY = Infinity, maxY = -Infinity;
      for (const b of bones) {
        b.getWorldPosition(v);
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
      }
      const span = maxY - minY;
      if (span > 0.1) {
        return { minY, height: span * 1.06, usedBones: true };
      }
    }
    const box = new THREE.Box3().setFromObject(model);
    const h = box.max.y - box.min.y;
    return { minY: box.min.y, height: h > 0.1 ? h : 1.75, usedBones: false };
  }

  function createActorFromGLTF(gltf, opts = {}) {
    const { targetHeight = 5.5, facingOffset = 0, tintHex = null, hasBasket = false } = opts;
    const root = new THREE.Group();
    scene.add(root);

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), footShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    const model = SkeletonUtils.clone(gltf.scene);
    model.rotation.y = facingOffset;
    root.add(model);

    model.traverse(node => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        node.frustumCulled = false;
        if (tintHex && node.material && node.material.color) {
          node.material = node.material.clone();
          node.material.color.lerp(new THREE.Color(tintHex), 0.55);
        }
      }
    });

    // Bind mixer & evaluate 1 idle frame BEFORE measuring so skeleton world matrices are exact
    const mixer = new THREE.AnimationMixer(model);
    mixers.push(mixer);

    const idleClip = findClip(gltf.animations, ['idle', 'stand', 'survey']);
    const walkClip = findClip(gltf.animations, ['walk']);
    const runClip  = findClip(gltf.animations, ['run', 'sprint']);

    const actions = {
      idle: idleClip ? mixer.clipAction(idleClip) : null,
      walk: walkClip ? mixer.clipAction(walkClip) : null,
      run:  runClip  ? mixer.clipAction(runClip)  : null
    };

    if (actions.idle) actions.idle.play();
    mixer.update(0.016);
    root.updateMatrixWorld(true);

    // Measure & apply safe uniform scale (preserves any existing internal GLB scale)
    const first = measureRigVerticalSpan(model);
    const sc = THREE.MathUtils.clamp(targetHeight / first.height, 0.01, 10);
    model.scale.multiplyScalar(sc);

    // Re-measure after scaling to plant shoes cleanly at y = 0
    root.updateMatrixWorld(true);
    const second = measureRigVerticalSpan(model);
    const footClearance = second.usedBones ? 0.10 : 0.0;
    model.position.y -= (second.minY - footClearance);

    let basket = null;
    if (hasBasket) {
      basket = new THREE.Group();
      basket.position.set(0.68, 2.35, 0.42);
      basket.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.95), basketMat));
      root.add(basket);
    }

    let currentState = 'idle';
    function setState(state) {
      if (state === currentState) return;
      const next = actions[state] || actions.idle;
      const prev = actions[currentState];
      if (!next) return;
      if (prev && prev !== next) prev.fadeOut(0.22);
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.22).play();
      currentState = state;
    }

    return { root, model, mixer, basket, setState };
  }

  function loadGLTF(url) {
    return new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
  }

  async function loadLocalOrCDN(localPath) {
    try {
      const gltf = await loadGLTF(localPath);
      return { gltf, isLocal: true };
    } catch {
      const gltf = await loadGLTF(CDN_FALLBACK);
      return { gltf, isLocal: false };
    }
  }

  async function loadAllCharacters() {
    showToast('Loading 3D characters...');
    const [playerPack, shopperPack, cashierPack] = await Promise.all([
      loadLocalOrCDN('./models/player.glb'),
      loadLocalOrCDN('./models/shopper.glb'),
      loadLocalOrCDN('./models/cashier.glb')
    ]);

    playerActor = createActorFromGLTF(playerPack.gltf, {
      targetHeight: 5.6,
      tintHex: playerPack.isLocal ? null : '#2d5a7b',
      hasBasket: true
    });

    const loopPath = [
      [17, -4.5], [25.25, -9], [25.25, -28.8], [10.75, -29.2],
      [10.75, -10.5], [3.75, -10.5], [3.75, -28.8], [17.75, -28.8], [17.75, -10], [8.5, -8.8]
    ];

    const npcConfigs = [
      { name: 'Cashier · POS 1',         x: 3.6,  z: -4.1,  rotY: Math.PI,      tint: '#1F5C3A', pack: cashierPack, lines: ['Express counter open for 8 items or fewer.', 'Mohalla Parivar Club gives 3% instant savings!'] },
      { name: 'Cashier · WhatsApp Desk', x: 7.2,  z: -4.1,  rotY: Math.PI,      tint: '#1F5C3A', pack: cashierPack, lines: ['WhatsApp order for Wing C packed and waiting at A4.', 'Same store price online and in-store.'] },
      { name: 'Fresh Associate · F3',    x: 26.8, z: -25.6, rotY: -Math.PI / 2, tint: '#2e7d32', pack: cashierPack, lines: ['6:30 am mandi batch — fresh palak & Ratnagiri Alphonso!', 'We weigh produce right here to keep billing fast.'] },
      { name: 'Delivery Rider · A4',     x: 11.5, z: -2.6,  rotY: 0,            tint: '#d4a853', pack: shopperPack, waypoints: [[11.5, -2.6], [16.8, -1.5], [16.8, 5.2], [11.5, 5.2], [16.8, -1.5]], lines: ['Collecting packed bags from A4 without entering aisles.', '45-minute WhatsApp delivery across Kandivali.'] },
      { name: 'Shopper · Fresh Zone',    start: 1, tint: '#b45309', pack: shopperPack, hasBasket: true, lines: ['Alphonso mangoes look fresh — way better picking in person!'] },
      { name: 'Shopper · Cold Wall',     start: 3, tint: '#1d4ed8', pack: shopperPack, hasBasket: true, lines: ['Milk and warm ladi pav right beside each other — smart layout.'] },
      { name: 'Shopper · Staples Wall',  start: 5, tint: '#9f1239', pack: shopperPack, hasBasket: true, lines: ['Mohalla Select dal is ₹30 cheaper right beside the national brand.'] },
      { name: 'Shopper · Aisle 2',       start: 7, tint: '#6d28d9', pack: shopperPack, hasBasket: true, lines: ['4.5 ft aisles feel spacious even with shopping baskets.'] }
    ];

    npcConfigs.forEach(cfg => {
      let waypoints = cfg.waypoints || null;
      let startX = cfg.x, startZ = cfg.z;
      if (cfg.start !== undefined) {
        waypoints = loopPath.slice(cfg.start).concat(loopPath.slice(0, cfg.start));
        startX = waypoints[0][0]; startZ = waypoints[0][1];
      }
      const actor = createActorFromGLTF(cfg.pack.gltf, {
        targetHeight: 5.45,
        tintHex: cfg.pack.isLocal ? null : cfg.tint,
        hasBasket: !!cfg.hasBasket
      });
      actor.root.position.set(startX, 0, startZ);
      actor.root.rotation.y = cfg.rotY || 0;
      npcs.push({
        name: cfg.name, actor, x: startX, z: startZ,
        waypoints, wpIdx: 0, speed: 2.4 + Math.random() * 0.5,
        lines: cfg.lines, pauseTimer: 0
      });
    });

    showToast(shopperPack.isLocal ? 'Custom Clothed Humans Loaded!' : 'Characters Scaled & Ready (Add models/*.glb for custom humans)');
  }

  function swapPlayerGLB(file) {
    const url = URL.createObjectURL(file);
    loader.load(url, gltf => {
      const oldPos = playerActor ? playerActor.root.position.clone() : new THREE.Vector3(17, 0, -2.8);
      if (playerActor) scene.remove(playerActor.root);
      playerActor = createActorFromGLTF(gltf, { targetHeight: 5.6, hasBasket: true });
      playerActor.root.position.copy(oldPos);
      showToast('Custom .GLB Character Loaded!');
      URL.revokeObjectURL(url);
    }, undefined, () => {
      showToast('Could not load .GLB file');
      URL.revokeObjectURL(url);
    });
  }

  function updateCharacters(dt, player, moving, sprinting, camMode, gameStarted) {
    for (const m of mixers) m.update(dt);

    if (playerActor) {
      playerActor.root.visible = (camMode !== '1st');
      playerActor.root.position.set(player.x, player.y, player.z);
      playerActor.root.rotation.y = player.yaw + Math.PI;
      playerActor.setState(moving ? (sprinting ? 'run' : 'walk') : 'idle');
    }

    let closestNPC = null, closestDist = 999;
    for (const n of npcs) {
      let npcMoving = false;
      if (n.waypoints) {
        const tgt = n.waypoints[n.wpIdx];
        const dx = tgt[0] - n.x, dz = tgt[1] - n.z, d = Math.hypot(dx, dz);
        if (Math.hypot(player.x - n.x, player.z - n.z) < 2.4 || n.pauseTimer > 0) {
          if (n.pauseTimer > 0) n.pauseTimer -= dt;
        } else if (d < 0.65) {
          n.wpIdx = (n.wpIdx + 1) % n.waypoints.length;
          if (Math.random() < 0.45) n.pauseTimer = 3.0;
        } else {
          npcMoving = true;
          n.x += (dx / d) * n.speed * dt;
          n.z += (dz / d) * n.speed * dt;
          n.actor.root.position.set(n.x, 0, n.z);
          n.actor.root.rotation.y = Math.atan2(dx, dz);
        }
      }
      n.actor.setState(npcMoving ? 'walk' : 'idle');
      const dist = Math.hypot(n.x - player.x, n.z - player.z);
      if (gameStarted && dist < 7.2 && dist < closestDist) { closestDist = dist; closestNPC = n; }
    }
    return closestNPC;
  }

  return {
    loadAllCharacters,
    swapPlayerGLB,
    getPlayerBasket: () => playerActor?.basket || null,
    updateCharacters,
    npcs
  };
}
