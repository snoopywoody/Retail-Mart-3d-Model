import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function createCharacterSystem(scene, showToast) {
  const loader = new GLTFLoader();
  const npcs = [];
  let playerActor = null;
  let customPlayerMesh = null;

  // Soft ground contact shadow under every character
  const shC = document.createElement('canvas');
  shC.width = 64; shC.height = 64;
  const sCtx = shC.getContext('2d');
  const sg = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  sg.addColorStop(0, 'rgba(0,0,0,0.40)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 64, 64);
  const footShadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shC), transparent: true, depthWrite: false });

  // Shared human geometries (reused across all characters for 60 FPS)
  const sculptedHeadGeo = (() => {
    const geo = new THREE.SphereGeometry(1, 18, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y < 0) {
        const t = Math.min(1, -y);
        x *= (1 - 0.34 * t * t);
        z *= (z > 0 ? 1 - 0.08 * t : 1 - 0.34 * t);
      }
      pos.setXYZ(i, x * 0.24, y * 0.34, z * 0.27);
    }
    geo.computeVertexNormals();
    return geo;
  })();

  const maleTorsoGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.00), new THREE.Vector2(0.41, 0.08), new THREE.Vector2(0.39, 0.65),
    new THREE.Vector2(0.48, 1.38), new THREE.Vector2(0.53, 1.78), new THREE.Vector2(0.26, 1.94),
    new THREE.Vector2(0.13, 2.02), new THREE.Vector2(0.12, 2.24), new THREE.Vector2(0.01, 2.26)
  ], 14);

  const femaleTorsoGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.00), new THREE.Vector2(0.42, 0.08), new THREE.Vector2(0.33, 0.65),
    new THREE.Vector2(0.43, 1.35), new THREE.Vector2(0.45, 1.74), new THREE.Vector2(0.22, 1.90),
    new THREE.Vector2(0.11, 2.00), new THREE.Vector2(0.10, 2.20), new THREE.Vector2(0.01, 2.22)
  ], 14);

  const pelvisGeo = new THREE.SphereGeometry(0.40, 10, 8);
  const thighGeo = new THREE.CylinderGeometry(0.16, 0.12, 1.22, 10);
  const calfGeo = new THREE.CylinderGeometry(0.115, 0.085, 1.18, 10);
  const shoeGeo = new THREE.BoxGeometry(0.29, 0.18, 0.76);
  const soleGeo = new THREE.BoxGeometry(0.31, 0.06, 0.82);
  const shoulderGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const upperArmGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.90, 8);
  const foreArmGeo = new THREE.CylinderGeometry(0.085, 0.068, 0.84, 8);
  const handGeo = new THREE.BoxGeometry(0.13, 0.18, 0.07);
  const eyeWhiteGeo = new THREE.SphereGeometry(0.033, 8, 8);
  const irisGeo = new THREE.CircleGeometry(0.018, 8);
  const browGeo = new THREE.BoxGeometry(0.082, 0.016, 0.02);
  const earGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const noseGeo = new THREE.ConeGeometry(0.032, 0.11, 6);
  const lipGeo = new THREE.BoxGeometry(0.095, 0.022, 0.024);

  // Shared accent materials
  const heritageGreenMat = new THREE.MeshStandardMaterial({ color: 0x1F5C3A, roughness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.45 });
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf5f2eb });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x26180f });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.65 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
  const badgeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const SKIN_TONES = [0xd8a986, 0xc7926b, 0xb27b56, 0x996444];

  function createHumanFigurine(cfg) {
    const {
      shirtHex = '#3b6485',
      pantsHex = '#1f2937',
      skinIdx = 0,
      isFemale = false,
      hasBeard = false,
      hasApron = false,
      hasDupatta = false,
      dupattaHex = '#991b1b',
      hasBasket = false,
      hasHelmet = false,
      hasBackpack = false
    } = cfg;

    const root = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.82 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.86 });
    const skinMat = new THREE.MeshStandardMaterial({ color: SKIN_TONES[skinIdx % SKIN_TONES.length], roughness: 0.62 });
    const hairMat = new THREE.MeshStandardMaterial({ color: skinIdx % 2 === 0 ? 0x1a1412 : 0x281f1a, roughness: 0.78 });
    const lipMat = new THREE.MeshStandardMaterial({ color: isFemale ? 0xa95452 : 0x985b52, roughness: 0.55 });

    // Contact shadow
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), footShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.018;
    root.add(sh);

    const upperBody = new THREE.Group();
    root.add(upperBody);

    // Torso & Pelvis
    const torso = new THREE.Mesh(isFemale ? femaleTorsoGeo : maleTorsoGeo, shirtMat);
    torso.position.y = 2.68;
    torso.scale.set(1, 1, 0.68);
    upperBody.add(torso);

    const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
    pelvis.position.y = 2.66;
    pelvis.scale.set(1, 0.68, 0.68);
    root.add(pelvis);

    // Optional Kurti / Dupatta / Staff Apron / Rider Backpack
    if (isFemale && !hasApron) {
      const kurtiHem = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.48, 0.72, 12), shirtMat);
      kurtiHem.position.y = 2.42;
      kurtiHem.scale.set(1, 1, 0.7);
      upperBody.add(kurtiHem);
    }
    if (hasDupatta) {
      const dupMat = new THREE.MeshStandardMaterial({ color: dupattaHex, roughness: 0.8 });
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 1.55, 8), dupMat);
      drape.position.set(-0.22, 3.65, 0.22);
      drape.rotation.z = -0.25;
      upperBody.add(drape);
    }
    if (hasApron) {
      const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.45, 1.85, 12), heritageGreenMat);
      apron.position.set(0, 3.32, 0.04);
      apron.scale.set(1.03, 1, 0.68);
      upperBody.add(apron);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.03), badgeMat);
      badge.position.set(0.18, 4.05, 0.28);
      upperBody.add(badge);
    }
    if (hasBackpack) {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.22, 0.68), heritageGreenMat);
      pack.position.set(0, 3.72, -0.46);
      upperBody.add(pack);
    }

    // Head with facial features & hairstyle (faces +Z)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 5.24, 0);
    upperBody.add(headPivot);

    headPivot.add(new THREE.Mesh(sculptedHeadGeo, skinMat));

    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.position.set(0, -0.04, 0.265);
    nose.rotation.x = Math.PI / 2 - 0.3;
    headPivot.add(nose);

    [-0.082, 0.082].forEach(ex => {
      const ew = new THREE.Mesh(eyeWhiteGeo, scleraMat);
      ew.position.set(ex, 0.025, 0.232);
      headPivot.add(ew);
      const ir = new THREE.Mesh(irisGeo, irisMat);
      ir.position.set(ex, 0.025, 0.266);
      headPivot.add(ir);
      const br = new THREE.Mesh(browGeo, hairMat);
      br.position.set(ex, 0.082, 0.25);
      br.rotation.z = ex < 0 ? 0.08 : -0.08;
      headPivot.add(br);
    });

    const lips = new THREE.Mesh(lipGeo, lipMat);
    lips.position.set(0, -0.145, 0.245);
    headPivot.add(lips);

    [-0.23, 0.23].forEach(ex => {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.38, 1.3, 0.8);
      ear.position.set(ex, -0.01, -0.01);
      headPivot.add(ear);
    });

    if (hasBeard && !isFemale) {
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46), hairMat);
      beard.scale.set(0.96, 0.9, 1.04);
      beard.position.set(0, -0.125, 0.035);
      headPivot.add(beard);
    }

    if (hasHelmet) {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), heritageGreenMat);
      helm.position.y = 0.05;
      headPivot.add(helm);
    } else {
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.265, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      hairCap.scale.set(0.96, 1.25, 1.08);
      hairCap.position.set(0, 0.04, -0.015);
      headPivot.add(hairCap);

      if (isFemale) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), hairMat);
        bun.position.set(0, -0.02, -0.28);
        headPivot.add(bun);
      } else {
        const sweep = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), hairMat);
        sweep.scale.set(1.25, 0.45, 0.72);
        sweep.position.set(0.02, 0.25, 0.12);
        headPivot.add(sweep);
      }
    }

    // Articulated Legs
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.20, 2.66, 0);
      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.y = -0.61;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -1.22;
      hip.add(knee);

      const calf = new THREE.Mesh(calfGeo, pantsMat);
      calf.position.y = -0.59;
      knee.add(calf);

      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(0, -1.41, 0.13);
      knee.add(sole);

      const upper = new THREE.Mesh(shoeGeo, shoeMat);
      upper.position.set(0, -1.29, 0.10);
      knee.add(upper);

      root.add(hip);
      return { hip, knee };
    }

    // Articulated Arms
    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * (isFemale ? 0.52 : 0.60), 4.48, 0);
      shoulder.add(new THREE.Mesh(shoulderGeo, shirtMat));

      const upper = new THREE.Mesh(upperArmGeo, shirtMat);
      upper.position.y = -0.45;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.90;
      shoulder.add(elbow);

      const fore = new THREE.Mesh(foreArmGeo, skinMat);
      fore.position.y = -0.42;
      elbow.add(fore);

      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.set(0, -0.90, 0.02);
      elbow.add(hand);

      upperBody.add(shoulder);
      return { shoulder, elbow };
    }

    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    const armL = makeArm(-1);
    const armR = makeArm(1);

    let basket = null;
    if (hasBasket) {
      basket = new THREE.Group();
      basket.position.set(0.66, 2.52, 0.40);
      basket.add(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.50, 0.92), heritageGreenMat));
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.96), darkMetalMat);
      rim.position.y = 0.25;
      basket.add(rim);
      upperBody.add(basket);
    }

    if (isFemale) root.scale.setScalar(0.94); // 5.30 ft female vs 5.65 ft male
    scene.add(root);

    return { root, upperBody, headPivot, legL, legR, armL, armR, basket };
  }

  function animateFigurine(rig, moving, sprinting, t, phaseOffset) {
    rig.upperBody.position.y = Math.sin(t * 2.2 + phaseOffset) * 0.02;
    if (moving) {
      const cycle = t * (sprinting ? 12.0 : 8.2) + phaseOffset;
      const swing = Math.sin(cycle) * 0.45;
      rig.legL.hip.rotation.x = swing;
      rig.legR.hip.rotation.x = -swing;
      rig.legL.knee.rotation.x = Math.max(0, -Math.cos(cycle) * 0.42);
      rig.legR.knee.rotation.x = Math.max(0, Math.cos(cycle) * 0.42);
      rig.armL.shoulder.rotation.x = -swing * 0.65;
      rig.armL.elbow.rotation.x = -0.22 - Math.max(0, swing * 0.3);
      rig.armR.shoulder.rotation.x = rig.basket ? -0.18 : swing * 0.65;
      rig.armR.elbow.rotation.x = rig.basket ? -0.35 : -0.22;
      rig.upperBody.rotation.y = Math.sin(cycle) * 0.04;
    } else {
      rig.legL.hip.rotation.x *= 0.85;
      rig.legR.hip.rotation.x *= 0.85;
      rig.legL.knee.rotation.x *= 0.85;
      rig.legR.knee.rotation.x *= 0.85;
      rig.armL.shoulder.rotation.x *= 0.85;
      rig.armL.elbow.rotation.x *= 0.85;
      rig.armR.shoulder.rotation.x = rig.basket ? -0.16 : rig.armR.shoulder.rotation.x * 0.85;
      rig.armR.elbow.rotation.x = rig.basket ? -0.32 : rig.armR.elbow.rotation.x * 0.85;
      rig.upperBody.rotation.y *= 0.85;
    }
  }

  async function loadAllCharacters() {
    // Playable Shopper
    playerActor = createHumanFigurine({
      shirtHex: '#3d6382',
      pantsHex: '#1f2937',
      skinIdx: 0,
      isFemale: false,
      hasBeard: true,
      hasBasket: true
    });

    const loopPath = [
      [17, -4.5], [25.25, -9], [25.25, -28.8], [10.75, -29.2],
      [10.75, -10.5], [3.75, -10.5], [3.75, -28.8], [17.75, -28.8], [17.75, -10], [8.5, -8.8]
    ];

    const npcConfigs = [
      { name: 'Cashier · POS 1',         x: 3.6,  z: -4.1,  rotY: Math.PI,      shirtHex: '#f1f5f9', pantsHex: '#1f2937', hasApron: true, isFemale: true, skinIdx: 0, lines: ['Express counter open for 8 items or fewer.', 'Mohalla Parivar Club gives 3% instant savings!'] },
      { name: 'Cashier · WhatsApp Desk', x: 7.2,  z: -4.1,  rotY: Math.PI,      shirtHex: '#f1f5f9', pantsHex: '#1f2937', hasApron: true, isFemale: false, hasBeard: true, skinIdx: 1, lines: ['WhatsApp order for Wing C packed and waiting at A4.', 'Same store price online and in-store.'] },
      { name: 'Fresh Associate · F3',    x: 26.8, z: -25.6, rotY: -Math.PI / 2, shirtHex: '#f1f5f9', pantsHex: '#1f2937', hasApron: true, isFemale: true, skinIdx: 2, lines: ['6:30 am mandi batch — fresh palak & Ratnagiri Alphonso!', 'We weigh produce right here to keep billing fast.'] },
      { name: 'Delivery Rider · A4',     x: 11.5, z: -2.6,  rotY: 0,            shirtHex: '#1F5C3A', pantsHex: '#1f2937', hasHelmet: true, hasBackpack: true, skinIdx: 3, waypoints: [[11.5, -2.6], [16.8, -1.5], [16.8, 5.2], [11.5, 5.2], [16.8, -1.5]], lines: ['Collecting packed bags from A4 without entering aisles.', '45-minute WhatsApp delivery across Kandivali.'] },
      { name: 'Shopper · Fresh Zone',    start: 1, shirtHex: '#d97706', pantsHex: '#f5f0e6', hasDupatta: true, dupattaHex: '#991b1b', isFemale: true, skinIdx: 0, hasBasket: true, lines: ['Alphonso mangoes look fresh — way better picking in person!'] },
      { name: 'Shopper · Cold Wall',     start: 3, shirtHex: '#2563eb', pantsHex: '#1e293b', isFemale: false, hasBeard: true, skinIdx: 1, hasBasket: true, lines: ['Milk and warm ladi pav right beside each other — smart layout.'] },
      { name: 'Shopper · Staples Wall',  start: 5, shirtHex: '#c96f4a', pantsHex: '#27272a', isFemale: true, skinIdx: 2, hasBasket: true, lines: ['Mohalla Select dal is ₹30 cheaper right beside the national brand.'] },
      { name: 'Shopper · Aisle 2',       start: 7, shirtHex: '#4d6b53', pantsHex: '#1f2937', isFemale: false, skinIdx: 3, hasBasket: true, lines: ['4.5 ft aisles feel spacious even with shopping baskets.'] }
    ];

    npcConfigs.forEach((cfg, idx) => {
      let waypoints = cfg.waypoints || null;
      let startX = cfg.x, startZ = cfg.z;
      if (cfg.start !== undefined) {
        waypoints = loopPath.slice(cfg.start).concat(loopPath.slice(0, cfg.start));
        startX = waypoints[0][0];
        startZ = waypoints[0][1];
      }
      const rig = createHumanFigurine(cfg);
      rig.root.position.set(startX, 0, startZ);
      rig.root.rotation.y = cfg.rotY || 0;
      npcs.push({
        name: cfg.name,
        rig,
        x: startX,
        z: startZ,
        waypoints,
        wpIdx: 0,
        speed: 2.3 + (idx % 3) * 0.25,
        lines: cfg.lines,
        pauseTimer: 0
      });
    });

    showToast('Mohalla Mart Store Ready!');
  }

  // Optional custom .GLB swap via top-right GLB button still works
  function swapPlayerGLB(file) {
    const url = URL.createObjectURL(file);
    loader.load(url, gltf => {
      if (customPlayerMesh) scene.remove(customPlayerMesh);
      customPlayerMesh = gltf.scene;
      const box = new THREE.Box3().setFromObject(customPlayerMesh);
      const h = box.max.y - box.min.y;
      if (h > 0.05) {
        const s = 5.6 / h;
        customPlayerMesh.scale.setScalar(s);
        customPlayerMesh.position.y = -box.min.y * s;
      }
      if (playerActor) playerActor.root.visible = false;
      scene.add(customPlayerMesh);
      showToast('Custom .GLB Avatar Loaded!');
      URL.revokeObjectURL(url);
    }, undefined, () => {
      showToast('Could not load .GLB file');
      URL.revokeObjectURL(url);
    });
  }

  let animTime = 0;
  function updateCharacters(dt, player, moving, sprinting, camMode, gameStarted) {
    animTime += dt;

    if (customPlayerMesh) {
      customPlayerMesh.visible = (camMode !== '1st');
      customPlayerMesh.position.set(player.x, player.y, player.z);
      customPlayerMesh.rotation.y = player.yaw + Math.PI;
    } else if (playerActor) {
      playerActor.root.visible = (camMode !== '1st');
      playerActor.root.position.set(player.x, player.y, player.z);
      playerActor.root.rotation.y = player.yaw + Math.PI;
      animateFigurine(playerActor, moving, sprinting, animTime, 0);
    }

    let closestNPC = null, closestDist = 999;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      let npcMoving = false;
      if (n.waypoints) {
        const tgt = n.waypoints[n.wpIdx];
        const dx = tgt[0] - n.x, dz = tgt[1] - n.z, d = Math.hypot(dx, dz);
        if (Math.hypot(player.x - n.x, player.z - n.z) < 2.3 || n.pauseTimer > 0) {
          if (n.pauseTimer > 0) n.pauseTimer -= dt;
          n.rig.headPivot.rotation.y = Math.sin(animTime * 1.1 + i) * 0.24;
        } else if (d < 0.65) {
          n.wpIdx = (n.wpIdx + 1) % n.waypoints.length;
          if (Math.random() < 0.45) n.pauseTimer = 3.0;
        } else {
          npcMoving = true;
          n.x += (dx / d) * n.speed * dt;
          n.z += (dz / d) * n.speed * dt;
          n.rig.root.position.set(n.x, 0, n.z);
          n.rig.root.rotation.y = Math.atan2(dx, dz);
          n.rig.headPivot.rotation.y *= 0.9;
        }
      } else {
        n.rig.headPivot.rotation.y = Math.sin(animTime * 0.85 + i) * 0.22;
      }
      animateFigurine(n.rig, npcMoving, false, animTime, i * 1.7);

      const dist = Math.hypot(n.x - player.x, n.z - player.z);
      if (gameStarted && dist < 7.2 && dist < closestDist) {
        closestDist = dist;
        closestNPC = n;
      }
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
