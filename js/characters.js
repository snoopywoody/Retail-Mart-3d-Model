import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Automatically checks your local ./models/ folder first.
// Fallback is Khronos CC0 CesiumMan.glb (real clothed walking human instead of Xbot mannequin).
const CDN_HUMAN = 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/CesiumMan/glTF-Binary/CesiumMan.glb';
const CDN_BACKUP = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/Xbot.glb';

export function createCharacterSystem(scene, showToast) {
  const loader = new GLTFLoader();
  const mixers = [];
  const npcs = [];
  let playerActor = null;

  const shC = document.createElement('canvas');
  shC.width = 64; shC.height = 64;
  const sCtx = shC.getContext('2d');
  const sg = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  sg.addColorStop(0, 'rgba(0,0,0,0.40)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 64, 64);
  const footShadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false });
  const basketMat = new THREE.MeshStandardMaterial({ color: 0x1F5C3A, roughness: 0.55 });

  function findClip(clips, keywords) {
    if (!clips || !clips.length) return null;
    for (const kw of keywords) {
      const hit = clips.find(c => c.name.toLowerCase().includes(kw));
      if (hit) return hit;
    }
    return null;
  }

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
      if (span > 0.1) return { minY, height: span * 1.07, usedBones: true };
    }
    const box = new THREE.Box3().setFromObject(model);
    const h = box.max.y - box.min.y;
    return { minY: box.min.y, height: h > 0.1 ? h : 1.75, usedBones: false };
  }

  function createActorFromGLTF(gltf, opts = {}) {
    const { targetHeight = 5.5, facingOffset = 0, hasBasket = false } = opts;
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
        node.receiveShadow = false;
        node.frustumCulled = false;
      }
    });

    const mixer = new THREE.AnimationMixer(model);
    mixers.push(mixer);

    const clips = gltf.animations || [];
    const singleClipMode = clips.length === 1;
    const idleClip = findClip(clips, ['idle', 'stand', 'survey']);
    const walkClip = findClip(clips, ['walk']) || (singleClipMode ? clips[0] : null);
    const runClip  = findClip(clips, ['run', 'sprint']);

    const actions = {
      idle: idleClip ? mixer.clipAction(idleClip) : null,
      walk: walkClip ? mixer.clipAction(walkClip) : null,
      run:  runClip  ? mixer.clipAction(runClip)  : null
    };

    if (singleClipMode && actions.walk) {
      actions.walk.play();
      actions.walk.paused = true;
      actions.walk.time = 0;
    } else if (actions.idle) {
      actions.idle.play();
    } else if (actions.walk) {
      actions.walk.play();
    }

    mixer.update(0.016);
    root.updateMatrixWorld(true);

    const first = measureRigVerticalSpan(model);
    const sc = THREE.MathUtils.clamp(targetHeight / first.height, 0.01, 10);
    model.scale.multiplyScalar(sc);

    root.updateMatrixWorld(true);
    const second = measureRigVerticalSpan(model);
    const footClearance = second.usedBones ? 0.08 : 0.0;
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
      currentState = state;
      if (singleClipMode && actions.walk) {
        if (state === 'idle') {
          actions.walk.paused = true;
          actions.walk.time = 0;
        } else {
          actions.walk.paused = false;
          actions.walk.timeScale = state === 'run' ? 1.65 : 1.05;
        }
        return;
      }
      const next = actions[state] || actions.idle || actions.walk;
      if (!next) return;
      Object.values(actions).forEach(a => { if (a && a !== next) a.fadeOut(0.2); });
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.2).play();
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
      try {
        const gltf = await loadGLTF(CDN_HUMAN);
        return { gltf, isLocal: false };
      } catch {
        const gltf = await loadGLTF(CDN_BACKUP);
        return { gltf, isLocal: false };
      }
    }
  }

  async function loadAllCharacters() {
    showToast('Loading human characters...');
    const [playerPack, shopperPack, cashierPack] = await Promise.all([
      loadLocalOrCDN('./models/player.glb'),
      loadLocalOrCDN('./models/shopper.glb'),
      loadLocalOrCDN('./models/cashier.glb')
    ]);

    playerActor = createActorFromGLTF(playerPack.gltf, { targetHeight: 5.65, hasBasket: true });

    const loopPath = [
      [17, -4.5], [25.25, -9], [25.25, -28.8], [10.75, -29.2],
      [10.75, -10.5], [3.75, -10.5], [3.75, -28.8], [17.75, -28.8], [17.75, -10], [8.5, -8.8]
    ];

    // 6 optimized store NPCs (smooth on integrated laptop GPUs)
    const npcConfigs = [
      { name: 'Cashier · POS 1',         x: 3.6,  z: -4.1,  rotY: Math.PI,      h: 5.45, pack: cashierPack, lines: ['Express counter open for 8 items or fewer.', 'Mohalla Parivar Club gives 3% instant savings!'] },
      { name: 'Cashier · WhatsApp Desk', x: 7.2,  z: -4.1,  rotY: Math.PI,      h: 5.55, pack: cashierPack, lines: ['WhatsApp order for Wing C packed and waiting at A4.', 'Same store price online and in-store.'] },
      { name: 'Fresh Associate · F3',    x: 26.8, z: -25.6, rotY: -Math.PI / 2, h: 5.40, pack: cashierPack, lines: ['6:30 am mandi batch — fresh palak & Ratnagiri Alphonso!', 'We weigh produce right here to keep billing fast.'] },
      { name: 'Shopper · Fresh Zone',    start: 1, h: 5.45, pack: shopperPack, hasBasket: true, lines: ['Alphonso mangoes look fresh — way better picking in person!'] },
      { name: 'Shopper · Cold Wall',     start: 4, h: 5.60, pack: shopperPack, hasBasket: true, lines: ['Milk and warm ladi pav right beside each other — smart layout.'] },
      { name: 'Shopper · Staples Wall',  start: 7, h: 5.35, pack: shopperPack, hasBasket: true, lines: ['Mohalla Select dal is ₹30 cheaper right beside the national brand.'] }
    ];

    npcConfigs.forEach(cfg => {
      let waypoints = cfg.waypoints || null;
      let startX = cfg.x, startZ = cfg.z;
      if (cfg.start !== undefined) {
        waypoints = loopPath.slice(cfg.start).concat(loopPath.slice(0, cfg.start));
        startX = waypoints[0][0]; startZ = waypoints[0][1];
      }
      const actor = createActorFromGLTF(cfg.pack.gltf, { targetHeight: cfg.h, hasBasket: !!cfg.hasBasket });
      actor.root.position.set(startX, 0, startZ);
      actor.root.rotation.y = cfg.rotY || 0;
      npcs.push({
        name: cfg.name, actor, x: startX, z: startZ,
        waypoints, wpIdx: 0, speed: 2.5 + Math.random() * 0.4,
        lines: cfg.lines, pauseTimer: 0
      });
    });

    showToast(shopperPack.isLocal ? 'Custom Humans Loaded!' : 'Human Figurines Ready!');
  }

  function swapPlayerGLB(file) {
    const url = URL.createObjectURL(file);
    loader.load(url, gltf => {
      const oldPos = playerActor ? playerActor.root.position.clone() : new THREE.Vector3(17, 0, -2.8);
      if (playerActor) scene.remove(playerActor.root);
      playerActor = createActorFromGLTF(gltf, { targetHeight: 5.65, hasBasket: true });
      playerActor.root.position.copy(oldPos);
      showToast('Custom .GLB Human Loaded!');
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
