import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildStoreAndWorld(scene, renderer, productSys) {
  const colliders = [];
  const fridgeDoors = [];
  const mistParticles = [];
  const vehicles = [];

  // Texture helpers (sRGB)
  function addNoise(ctx, w, h, amt = 10) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * amt;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
  }
  function makeTileTex(baseHex, groutHex, rx, ry) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256); addNoise(ctx, 256, 256, 8);
    ctx.strokeStyle = groutHex; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, 253, 253);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
  }
  function makePlasterTex(hex) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); ctx.fillStyle = hex; ctx.fillRect(0, 0, 256, 256); addNoise(ctx, 256, 256, 10);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
  }
  function makeWoodTex(baseHex, grainHex) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d'); ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = grainHex;
    for (let x = 0; x < 256; x += 12) { ctx.globalAlpha = 0.22; ctx.fillRect(x, 0, 4, 256); }
    ctx.globalAlpha = 1; addNoise(ctx, 256, 256, 8);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
  }
  function makeSignTex(title, bg, fg, sub, w = 512, h = 128) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(212,168,83,0.55)'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 ${sub ? Math.floor(h * 0.34) : Math.floor(h * 0.44)}px -apple-system, sans-serif`;
    ctx.fillText(title, w / 2, sub ? h * 0.37 : h * 0.52);
    if (sub) { ctx.fillStyle = '#eab308'; ctx.font = `700 ${Math.floor(h * 0.19)}px -apple-system, sans-serif`; ctx.fillText(sub, w / 2, h * 0.74); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function makeTempTex(tempStr, label) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#0c1824'; ctx.fillRect(0, 0, 256, 72);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 250, 66);
    ctx.fillStyle = '#38bdf8'; ctx.font = '800 28px monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(tempStr, 240, 38);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 17px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(label, 14, 38);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function makePriceRailTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 32;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 512, 32);
    for (let x = 8; x < 500; x += 64) {
      ctx.fillStyle = '#1F5C3A'; ctx.fillRect(x, 4, 48, 24);
      ctx.fillStyle = '#fff'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('₹' + (45 + ((x * 7) % 240)), x + 24, 21);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
  }
  function makeShadowTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d'); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(10, 10, 108, 108);
    return new THREE.CanvasTexture(c);
  }

  // Shared PBR Materials
  const salesFloorMat = new THREE.MeshStandardMaterial({ map: makeTileTex('#E0DCD4', '#bfbbb3', 15, 17), roughness: 0.32, metalness: 0.08 });
  const backFloorMat = new THREE.MeshStandardMaterial({ map: makeTileTex('#B5B5B5', '#969696', 15, 3), roughness: 0.82 });
  const wheatWallMat = new THREE.MeshStandardMaterial({ map: makePlasterTex('#E8D3A6'), roughness: 0.85 });
  const freshWallMat = new THREE.MeshStandardMaterial({ map: makePlasterTex('#5DA54B'), roughness: 0.78 });
  const warmWhiteMat = new THREE.MeshStandardMaterial({ map: makePlasterTex('#F7F4EC'), roughness: 0.84 });
  const coolWallMat = new THREE.MeshStandardMaterial({ map: makePlasterTex('#E6F0F5'), roughness: 0.75 });
  const heritageGreenMat = new THREE.MeshStandardMaterial({ color: 0x1F5C3A, roughness: 0.48 });
  const freshDeepMat = new THREE.MeshStandardMaterial({ color: 0x3E8E41, roughness: 0.58 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xC96F4A, roughness: 0.56 });
  const teakMat = new THREE.MeshStandardMaterial({ map: makeWoodTex('#B88A57', '#8f663a'), roughness: 0.54 });
  const oakMat = new THREE.MeshStandardMaterial({ map: makeWoodTex('#D9A05B', '#b57e3e'), roughness: 0.56 });
  const shelfSteelMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.32, metalness: 0.25 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.34, metalness: 0.72 });
  const ssMat = new THREE.MeshStandardMaterial({ color: 0xc2cad2, roughness: 0.24, metalness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.22, metalness: 0.88 });
  const priceRailMat = new THREE.MeshBasicMaterial({ map: makePriceRailTex() });
  const warmFilamentMat = new THREE.MeshBasicMaterial({ color: 0xffe2a3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, transmission: 0.35 });
  const rectShadowMat = new THREE.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, depthWrite: false });
  const kraftMat = new THREE.MeshStandardMaterial({ color: 0xc29b6c, roughness: 0.85 });

  // Sky Dome
  const skyC = document.createElement('canvas'); skyC.width = 256; skyC.height = 256;
  const sCtx = skyC.getContext('2d'), sg = sCtx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0, '#4a759e'); sg.addColorStop(0.32, '#82a7c4'); sg.addColorStop(0.49, '#e8cda8');
  sg.addColorStop(0.56, '#f2c288'); sg.addColorStop(0.68, '#b5a28c'); sg.addColorStop(1, '#59524a');
  sCtx.fillStyle = sg; sCtx.fillRect(0, 0, 256, 256);
  const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
  skyDome.position.set(15, 0, -20); scene.add(skyDome);

  // Architectural Lights (Tuned for Three.js r160 physically correct lighting)
  scene.add(new THREE.HemisphereLight(0xfcf6e8, 0x4b5159, 0.9));
  const sunLight = new THREE.DirectionalLight(0xffe7c2, 1.5);
  sunLight.position.set(36, 28, 38); sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048); sunLight.shadow.bias = -0.0005;
  sunLight.shadow.camera.near = 6; sunLight.shadow.camera.far = 120;
  sunLight.shadow.camera.left = -38; sunLight.shadow.camera.right = 38;
  sunLight.shadow.camera.top = 38; sunLight.shadow.camera.bottom = -38;
  scene.add(sunLight);

  [[5.5,7.2,-6,0xffd082,5.5,18],[22,7.2,-12.8,0xffd082,5.8,18],[28,7.2,-29.2,0xffc878,6.0,16],
   [27.2,7.6,-15.5,0xfff8eb,4.5,16],[27.2,7.6,-21.5,0xfff8eb,4.2,16],
   [3.75,8.4,-19.5,0xfffaf0,3.2,16],[10.75,8.4,-19.5,0xfffaf0,3.2,16],[17.75,8.4,-19.5,0xfffaf0,3.2,16],
   [5,4.4,-32.3,0xd8f1ff,3.8,10],[11,4.6,-32.3,0xd8f1ff,3.8,10],[17,4.6,-32.3,0xd8f1ff,3.8,10],[21,4.4,-32.3,0xd8f1ff,3.4,10]]
   .forEach(([x, y, z, col, int, dist]) => {
     const p = new THREE.PointLight(col, int, dist, 1); p.position.set(x, y, z); scene.add(p);
   });

  function addCollider(x1, x2, z1, z2, height) {
    colliders.push({ minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2), height });
  }
  function addContactShadow(x1, x2, z1, z2, pad = 0.5) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x2 - x1) + pad, Math.abs(z2 - z1) + pad), rectShadowMat);
    m.rotation.x = -Math.PI / 2; m.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2); scene.add(m);
  }
  function addBox(x1, x2, z1, z2, y1, y2, mat, collide = false, castShadow = true, bevel = false) {
    const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1), d = Math.abs(z2 - z1);
    const geo = bevel ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.06, w * 0.1, h * 0.1, d * 0.1)) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = castShadow; m.receiveShadow = true; scene.add(m);
    if (collide) addCollider(x1, x2, z1, z2, y2);
    return m;
  }

  // Exact 30 × 40 ft Store Shell
  addBox(0, 30, 0, -34, -0.15, 0, salesFloorMat, false, false);
  addBox(0, 30, -34, -40, -0.15, 0, backFloorMat, false, false);
  addBox(-0.4, 0, 0, -40, 0, 10, wheatWallMat, true);
  addBox(30, 30.4, 0, -10, 0, 10, warmWhiteMat, true);
  addBox(30, 30.4, -10, -24.5, 0, 10, freshWallMat, true);
  addBox(30, 30.4, -24.5, -40, 0, 10, warmWhiteMat, true);
  addBox(0, 30, -40, -40.4, 0, 10, coolWallMat, true);
  addBox(0, 24, -33.8, -34.2, 0, 10, coolWallMat, true);
  addBox(27, 30, -33.8, -34.2, 0, 10, coolWallMat, true);
  addBox(24, 27, -33.8, -34.2, 7.5, 10, coolWallMat);
  addBox(0, 14, -0.08, 0.08, 0, 8, glassMat, true, false);
  addBox(20, 30, -0.08, 0.08, 0, 8, glassMat, true, false);
  [0.12, 7, 13.92, 20.08, 25, 29.88].forEach(mx => addBox(mx - 0.1, mx + 0.1, -0.15, 0.15, 0, 8, darkMetalMat));

  const fascia = new THREE.Mesh(
    new RoundedBoxGeometry(30.4, 2, 0.42, 2, 0.04),
    new THREE.MeshStandardMaterial({ map: makeSignTex('MOHALLA MART', '#1F5C3A', '#FFFFFF', 'DEKHO · CHUNO · BHAROSA KARO', 1024, 160), emissive: 0x164229, emissiveIntensity: 0.45, roughness: 0.5 })
  );
  fascia.position.set(15, 9, 0.15); scene.add(fascia);

  // Ceiling & Suspended Lighting Rig
  const ceilingGroup = new THREE.Group();
  const ceilSlab = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.25, 40.4), new THREE.MeshStandardMaterial({ map: makeTileTex('#f2f1ec', '#dedcd5', 15, 20), roughness: 0.88 }));
  ceilSlab.position.set(15, 10.12, -20); ceilingGroup.add(ceilSlab);

  const linearLedMat = new THREE.MeshBasicMaterial({ color: 0xfffdf5 });
  [3.75, 10.75, 17.75, 25.25].forEach(lx => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 16), darkMetalMat); bar.position.set(lx, 8.65, -20); ceilingGroup.add(bar);
    const diff = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 15.8), linearLedMat); diff.rotation.x = Math.PI / 2; diff.position.set(lx, 8.57, -20); ceilingGroup.add(diff);
    [-13, -27].forEach(cz => { const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4), darkMetalMat); cab.position.set(lx, 9.35, cz); ceilingGroup.add(cab); });
  });
  const trackRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 16), darkMetalMat); trackRail.position.set(26.5, 9.1, -17.5); ceilingGroup.add(trackRail);
  [-11.5,-14,-16.5,-19,-21.5,-24].forEach(tz => { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 10), darkMetalMat); sp.position.set(26.5, 8.85, tz); sp.rotation.z = -0.45; ceilingGroup.add(sp); });
  [[3.8,-6],[7.2,-6],[22,-12.7],[28.2,-29.2]].forEach(([px, pz]) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.3), darkMetalMat); cord.position.set(px, 8.85, pz); ceilingGroup.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.42, 18), brassMat); shade.position.set(px, 7.65, pz); ceilingGroup.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), warmFilamentMat); bulb.position.set(px, 7.45, pz); ceilingGroup.add(bulb);
  });
  scene.add(ceilingGroup);

  [{x:3.75,z:-14.5,t:'1 · KITCHEN BASICS'},{x:10.75,z:-14.5,t:'2 · SNACKS & COOKING'},{x:17.75,z:-14.5,t:'3 · HOME & CARE'},{x:25.25,z:-16.5,t:'4 · FRESH & BREAKFAST'}]
    .forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.08), new THREE.MeshBasicMaterial({ map: makeSignTex(s.t, '#f8fafc', '#2B2B2B', null, 512, 96) })); b.position.set(s.x, 8.1, s.z); scene.add(b); });

  function getTierLabel(li, total) {
    if (li === 0) return 'Bottom Bulk Deck';
    if (li === total - 1) return 'Top Visibility Tier';
    return (li === Math.floor(total / 2) || li === Math.floor(total / 2) + 1) ? 'Eye-Level Buy Zone' : 'Reach-Level Tier';
  }

  function buildOpenRack(cfg) {
    const { x1, x2, z1, z2, h, levels, frameMat, doubleSided, faceA, faceB, endWood = true, warmCove = false, zoneLabel = 'Grocery Aisle' } = cfg;
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2), minZ = Math.min(z1, z2), maxZ = Math.max(z1, z2);
    const midX = (minX + maxX) / 2, midZ = (minZ + maxZ) / 2, isLongZ = (maxZ - minZ) > (maxX - minX);
    addCollider(minX, maxX, minZ, maxZ, h); addContactShadow(minX, maxX, minZ, maxZ, 0.55);
    addBox(minX, maxX, minZ, maxZ, 0, 0.36, darkMetalMat, false, false, true);
    if (isLongZ) {
      const bx = doubleSided ? midX : (minX < 2 ? minX + 0.08 : maxX - 0.08);
      addBox(bx - 0.04, bx + 0.04, minZ, maxZ, 0.36, h, frameMat, false, false);
      if (endWood) { addBox(minX, maxX, minZ, minZ + 0.1, 0, h, teakMat, false, true, true); addBox(minX, maxX, maxZ - 0.1, maxZ, 0, h, teakMat, false, true, true); }
    } else {
      const bz = doubleSided ? midZ : (maxZ > -2 ? maxZ - 0.08 : minZ + 0.08);
      addBox(minX, maxX, bz - 0.04, bz + 0.04, 0.36, h, frameMat, false, false);
    }
    levels.forEach((sy, li) => {
      const tier = getTierLabel(li, levels.length);
      addBox(minX + 0.04, maxX - 0.04, minZ + 0.04, maxZ - 0.04, sy - 0.06, sy, frameMat, false, false);
      if (warmCove && li === levels.length - 1) {
        const cove = new THREE.Mesh(new THREE.BoxGeometry(isLongZ ? 0.08 : (maxX - minX - 0.2), 0.05, isLongZ ? (maxZ - minZ - 0.2) : 0.08), warmFilamentMat);
        cove.position.set(midX, sy - 0.09, midZ); scene.add(cove);
      }
      if (isLongZ) {
        const rL = new THREE.Mesh(new THREE.PlaneGeometry(maxZ - minZ - 0.2, 0.09), priceRailMat); rL.position.set(minX + 0.02, sy - 0.03, midZ); rL.rotation.y = -Math.PI / 2; scene.add(rL);
        const rR = new THREE.Mesh(new THREE.PlaneGeometry(maxZ - minZ - 0.2, 0.09), priceRailMat); rR.position.set(maxX - 0.02, sy - 0.03, midZ); rR.rotation.y = Math.PI / 2; scene.add(rR);
        for (let pz = minZ + 0.55; pz <= maxZ - 0.55; pz += 0.86) {
          const a = faceA[(li * 3 + Math.floor(Math.abs(pz * 1.5))) % faceA.length];
          if (doubleSided) {
            productSys.addProduct(a[0], a[1], minX + 0.55, sy, pz, -Math.PI / 2, zoneLabel, tier);
            const b = faceB[(li * 3 + Math.floor(Math.abs(pz * 1.5))) % faceB.length];
            productSys.addProduct(b[0], b[1], maxX - 0.55, sy, pz, Math.PI / 2, zoneLabel, tier);
          } else {
            productSys.addProduct(a[0], a[1], minX < 2 ? maxX - 0.55 : minX + 0.55, sy, pz, minX < 2 ? Math.PI / 2 : -Math.PI / 2, zoneLabel, tier);
          }
        }
      } else {
        for (let px = minX + 0.45; px <= maxX - 0.45; px += 0.72) {
          const a = faceA[(li * 2 + Math.floor(Math.abs(px * 2))) % faceA.length];
          productSys.addProduct(a[0], a[1], px, sy, midZ, 0, zoneLabel, tier);
        }
      }
    });
  }

  // Shelving Zones
  buildOpenRack({ x1:0,x2:1.5,z1:-10,z2:-31,h:7,levels:[.42,1.55,2.7,3.85,4.95],frameMat:shelfSteelMat,doubleSided:false,warmCove:true,zoneLabel:'S1 · Staples Wall',faceA:[['sack','aashirvaad'],['sack','mohalla'],['sack','indiagate'],['sack','daawat'],['oilBottle','fortune'],['oilBottle','saffola'],['jar','amulghee'],['foilBag','sampann'],['foilBag','tatasalt']] });
  const rationSign = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.9), new THREE.MeshStandardMaterial({ map: makeSignTex('ROZ KA RATION', '#1F5C3A', '#FFFFFF', 'MOHALLA & BRANDED STAPLES', 512, 96), roughness: 0.72 }));
  rationSign.position.set(1.52, 6.45, -20.5); rationSign.rotation.y = Math.PI / 2; scene.add(rationSign);

  buildOpenRack({ x1:6,x2:8.5,z1:-13,z2:-27,h:5,levels:[.42,1.45,2.5,3.55,4.45],frameMat:shelfSteelMat,doubleSided:true,zoneLabel:'G1 · Tea & Snacks',faceA:[['carton','everest'],['carton','tatatea'],['carton','redlabel'],['jar','nescafe']],faceB:[['foilBag','lays'],['foilBag','laysyellow'],['foilBag','kurkure'],['foilBag','haldiram'],['carton','parleg'],['carton','oreo']] });
  buildOpenRack({ x1:13,x2:15.5,z1:-13,z2:-27,h:5,levels:[.42,1.45,2.5,3.55,4.45],frameMat:shelfSteelMat,doubleSided:true,zoneLabel:'G2 · Instant & Care',faceA:[['carton','maggi'],['oilBottle','kissan'],['jar','nutella']],faceB:[['shampoo','dove'],['carton','colgate'],['foilBag','surf']] });
  buildOpenRack({ x1:20,x2:22.5,z1:-18,z2:-27,h:5,levels:[.42,1.45,2.5,3.55,4.45],frameMat:shelfSteelMat,doubleSided:true,zoneLabel:'G3 · Home & Breakfast',faceA:[['foilBag','surf'],['shampoo','dove'],['carton','colgate']],faceB:[['carton','kelloggs'],['jar','quaker'],['tetra','realjuice']] });
  buildOpenRack({ x1:6,x2:8.5,z1:-11.5,z2:-13,h:4.5,levels:[.45,1.6,2.75,3.8],frameMat:terracottaMat,doubleSided:false,warmCove:true,zoneLabel:'E1 · Promo End-Cap',faceA:[['foilBag','haldiram'],['carton','maggi'],['carton','tatatea']],endWood:false });
  buildOpenRack({ x1:13,x2:15.5,z1:-11.5,z2:-13,h:4.5,levels:[.45,1.6,2.75,3.8],frameMat:terracottaMat,doubleSided:false,warmCove:true,zoneLabel:'E2 · Breakfast End-Cap',faceA:[['carton','kelloggs'],['foilBag','mohalla'],['tetra','realjuice']],endWood:false });

  // A1 Billing Counter & Front Zone
  addContactShadow(1.5, 9.5, -5, -7, 0.65);
  addBox(1.5, 9.5, -5, -7, 0, 2.84, heritageGreenMat, true, true, true);
  addBox(1.4, 9.6, -4.9, -7.1, 2.84, 3.04, darkMetalMat, false, true, true);
  [3.4, 7.2].forEach(px => {
    addBox(px - 0.42, px + 0.42, -5.7, -6.02, 3.04, 3.78, darkMetalMat, false, true, true);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.48), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    scr.position.set(px, 3.45, -6.04); scr.rotation.y = Math.PI; scene.add(scr);
  });
  buildOpenRack({ x1:9.5,x2:10.5,z1:-5,z2:-7,h:4,levels:[.6,1.6,2.6,3.45],frameMat:terracottaMat,doubleSided:false,zoneLabel:'A2 · Queue Impulse',faceA:[['carton','dairymilk'],['carton','parleg']],endWood:false });
  buildOpenRack({ x1:1.5,x2:9.5,z1:-.2,z2:-1.2,h:5,levels:[.8,2,3.2,4.3],frameMat:teakMat,doubleSided:false,zoneLabel:'A3 · Back Counter',faceA:[['shampoo','dove'],['carton','colgate'],['carton','dairymilk']],endWood:false });
  addContactShadow(10, 13, -0.2, -1.5, 0.45); addBox(10, 13, -0.2, -1.5, 0, 5, heritageGreenMat, true, true, true);
  [0.8, 2.2, 3.6].forEach(ky => { for (let kx = 10.5; kx <= 12.5; kx += 0.95) addBox(kx - 0.32, kx + 0.32, -0.45, -1.2, ky, ky + 0.92, kraftMat); });
  addContactShadow(21, 22.5, -1, -2.5, 0.45); addBox(21, 22.5, -1, -2.5, 0, 2.2, darkMetalMat, true, true, true);
  addBox(14.6, 19.4, -0.4, -2.6, 0, 0.05, new THREE.MeshStandardMaterial({ map: makeWoodTex('#a88459', '#876740'), roughness: 0.92 }), false, false);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e6b38, roughness: 0.78 });
  [[13,-1.4],[28.6,-1.4]].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.4, 1.05, 14), terracottaMat); pot.position.set(px, 0.52, pz); pot.castShadow = true; scene.add(pot);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.55, 8), teakMat); st.position.set(px, 1.75, pz); scene.add(st);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 1), leafMat); cr.position.set(px, 2.85, pz); cr.castShadow = true; scene.add(cr);
    addCollider(px - 0.55, px + 0.55, pz - 0.55, pz + 0.55, 3.8);
  });
  addBox(23.6, 25.6, -4.85, -5.05, 0, 4.3, teakMat, true, true, true);
  const easel = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.3), new THREE.MeshStandardMaterial({ map: makeSignTex('MANDI BATCH 6:30 AM', '#181c20', '#f8fafc', 'FRESH PALAK & ALPHONSO', 384, 256), roughness: 0.85 }));
  easel.position.set(24.6, 3.35, -4.83); scene.add(easel);

  // Fresh Island F1, Fresh Wall F2, Weigh F3, Bakery B1
  addContactShadow(20, 24, -10.5, -15, 0.65); addBox(20, 24, -10.5, -15, 0, 2.75, teakMat, true, true, true);
  const fruitDefs = [{col:0xf59e0b,sx:1.2,sy:.9,sz:.9},{col:0xfacc15,sx:1.5,sy:.45,sz:.45},{col:0xdc2626,sx:1,sy:.95,sz:1},{col:0x9f1239,sx:1,sy:1,sz:1},{col:0xf97316,sx:1,sy:.95,sz:1},{col:0x65a30d,sx:.65,sy:.65,sz:.65}];
  let fIdx = 0;
  for (let rx = 0; rx < 2; rx++) {
    for (let rz = 0; rz < 3; rz++) {
      const cx = 20.95 + rx * 2.1, cz = -11.25 - rz * 1.5;
      addBox(cx - 0.85, cx + 0.85, cz - 0.58, cz + 0.58, 2.75, 3.04, freshDeepMat, false, true, true);
      const fd = fruitDefs[fIdx++], fMat = new THREE.MeshStandardMaterial({ color: fd.col, roughness: 0.38 });
      const binGrp = new THREE.Group();
      for (let k = 0; k < 7; k++) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), fMat); orb.scale.set(fd.sx, fd.sy, fd.sz);
        orb.position.set(cx - 0.52 + (k % 3) * 0.52, 3.16 + (k >= 6 ? 0.22 : 0), cz - 0.22 + Math.floor((k % 6) / 3) * 0.44);
        binGrp.add(orb);
      }
      productSys.registerInteractiveMesh(binGrp, 'fruit', 'alphonso', 'F1 · Fresh Island', 'Center Hero Table');
      scene.add(binGrp);
    }
  }
  const pickSign = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 0.08), new THREE.MeshStandardMaterial({ map: makeSignTex("TODAY'S PICK", '#181c20', '#fde047', 'ALPHONSO MANGO', 320, 192), roughness: 0.85 }));
  pickSign.position.set(22, 3.85, -10.55); scene.add(pickSign);

  addCollider(28, 30, -10, -24.5, 5); addContactShadow(28, 30, -10, -24.5, 0.55);
  const vegColors = [0x15803d, 0x22c55e, 0xf1f5f9, 0xdc2626, 0xf97316, 0x6b21a8, 0xeab308, 0xa16207, 0xd6b88e];
  [1.1, 2.5, 3.9].forEach((vy, ti) => {
    addBox(28.05, 29.85, -10, -24.5, vy - 0.1, vy, darkMetalMat, false, false);
    for (let vz = -10.9; vz >= -23.6; vz -= 1.8) {
      const crate = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.36, 1.5, 2, 0.03), freshDeepMat);
      crate.position.set(28.95, vy + 0.2, vz); crate.rotation.z = 0.2; scene.add(crate);
      const vMat = new THREE.MeshStandardMaterial({ color: vegColors[(ti * 3 + Math.floor(Math.abs(vz))) % vegColors.length], roughness: 0.65 });
      const vGrp = new THREE.Group();
      for (let v = 0; v < 6; v++) {
        const veg = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 1), vMat);
        veg.position.set(28.55 + (v % 2) * 0.65, vy + 0.44 + (v % 2) * 0.12, vz - 0.4 + Math.floor(v / 2) * 0.4);
        vGrp.add(veg);
      }
      productSys.registerInteractiveMesh(vGrp, 'veg', 'palak', 'F2 · Fresh Produce Wall', 'CRI 90+ Slanted Crate');
      scene.add(vGrp);
    }
  });

  addContactShadow(28, 30, -24.5, -27, 0.5); addBox(28, 30, -24.5, -27, 0, 3, teakMat, true, true, true); addBox(28.4, 29.4, -25.2, -26.3, 3, 3.3, ssMat);
  const scaleScr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  scaleScr.position.set(28.38, 3.62, -25.75); scaleScr.rotation.y = -Math.PI / 2; scene.add(scaleScr);

  addCollider(28.5, 30, -27, -31.5, 6); addContactShadow(28.5, 30, -27, -31.5, 0.5);
  const breadMat = new THREE.MeshStandardMaterial({ color: 0xc27830, roughness: 0.7 }), pavMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.65 });
  [1.0, 2.2, 3.4, 4.6].forEach((by, bi) => {
    addBox(28.5, 29.9, -27, -31.5, by - 0.08, by, oakMat, false, false);
    if (bi === 3) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 4.2), warmFilamentMat); st.position.set(28.7, by - 0.1, -29.25); scene.add(st); }
    for (let bz = -27.6; bz >= -30.9; bz -= 1.05) {
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), bi >= 2 ? pavMat : breadMat);
      loaf.scale.set(1, 0.72, 1.5); loaf.position.set(29.15, by + 0.18, bz);
      productSys.registerInteractiveMesh(loaf, 'bread', 'ladipav', 'B1 · Warm Bakery Rack', 'Warm 2700K Oak Deck');
      scene.add(loaf);
    }
  });

  // Cold Wall C1–C5 & Backroom K1–K3
  [
    {x1:3,x2:7,h:6,temp:'-18°C',label:'C1 FREEZER',prods:[['dahiCup','kwality'],['foilBag','mohalla']],open:false},
    {x1:7,x2:11,h:6.5,temp:'4°C',label:'C2 MILK & CURD',prods:[['tetra','amultaaza'],['tetra','amulgold'],['dahiCup','amuldahi']],open:false},
    {x1:11,x2:15,h:6.5,temp:'4°C',label:'C3 PANEER',prods:[['carton','amulbutter'],['foilBag','mohalla']],open:false},
    {x1:15,x2:19,h:6.5,temp:'3°C',label:'C4 COLD DRINKS',prods:[['sodaBottle','coke'],['sodaBottle','thumsup'],['sodaBottle','sprite'],['sodaBottle','maaza'],['sodaBottle','bisleri']],open:false},
    {x1:19,x2:23,h:6,temp:'5°C',label:'C5 READY COOK',prods:[['foilBag','idbatter'],['carton','maggi']],open:true}
  ].forEach(c => {
    const cx = (c.x1 + c.x2) / 2;
    addContactShadow(c.x1, c.x2, -31.5, -34, 0.55);
    addBox(c.x1, c.x2, -33.7, -34, 0, c.h, coolWallMat, true);
    addBox(c.x1, c.x2, -31.5, -34, 0, 0.7, darkMetalMat, true, true, true);
    addBox(c.x1, c.x2, -31.5, -34, c.h - 0.55, c.h, darkMetalMat);
    addBox(c.x1, c.x1 + 0.2, -31.5, -34, 0, c.h, darkMetalMat);
    addBox(c.x2 - 0.2, c.x2, -31.5, -34, 0, c.h, darkMetalMat);
    addCollider(c.x1, c.x2, -31.5, -34, c.h);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.14), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
    strip.position.set(cx, c.h - 0.62, -31.85); scene.add(strip);
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.45), new THREE.MeshBasicMaterial({ map: makeTempTex(c.temp, c.label) }));
    tp.position.set(cx, c.h - 0.28, -31.48); scene.add(tp);

    [1.0, 2.2, 3.4, 4.5].forEach((cy, li) => {
      addBox(c.x1 + 0.22, c.x2 - 0.22, -31.8, -33.6, cy - 0.06, cy, shelfSteelMat, false, false);
      for (let x = c.x1 + 0.65; x <= c.x2 - 0.65; x += 0.78) {
        const p = c.prods[(li + Math.floor(x * 2)) % c.prods.length];
        productSys.addProduct(p[0], p[1], x, cy, -32.6, 0, c.label, getTierLabel(li, 4));
      }
    });

    if (!c.open) {
      const doorW = (c.x2 - c.x1) - 0.4, doorH = c.h - 1.25;
      const pivot = new THREE.Group(); pivot.position.set(c.x1 + 0.2, 0.7 + doorH / 2, -31.5);
      const dg = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.06), glassMat);
      dg.position.set(doorW / 2, 0, 0); pivot.add(dg);
      const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.25), brassMat);
      hdl.position.set(doorW - 0.22, 0, 0.11); pivot.add(hdl);
      scene.add(pivot); fridgeDoors.push({ pivot, angle: 0, wasOpen: false, cx, cz: -31.5 });
    } else {
      const mistMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22 });
      for (let m = 0; m < 10; m++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), mistMat);
        p.position.set(c.x1 + 0.4 + Math.random() * 3.2, 1 + Math.random() * 4, -31.4);
        scene.add(p); mistParticles.push({ mesh: p, baseY: p.position.y, phase: Math.random() * 6.28 });
      }
    }
  });

  addBox(0, 12, -34, -40, 0, 6, coolWallMat, true);
  addBox(13, 21, -37.5, -40, 0, 3, ssMat, true, true, true);
  addBox(25, 30, -37.5, -40, 0, 6, darkMetalMat, true);

  // 3D Retail Footfall Heatmap
  const heatGroup = new THREE.Group(); heatGroup.visible = false;
  function makeHeatBlob(inCol, midCol) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, inCol); g.addColorStop(0.5, midCol); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const hotTex = makeHeatBlob('rgba(239,68,68,0.82)', 'rgba(234,179,8,0.45)');
  const warmTex = makeHeatBlob('rgba(234,179,8,0.72)', 'rgba(34,197,94,0.38)');
  const coolTex = makeHeatBlob('rgba(34,197,94,0.55)', 'rgba(59,130,246,0.28)');
  [[24.8,-14,12,hotTex],[12.5,-29.6,13,hotTex],[5.5,-8.5,10,hotTex],[10,-11.2,8.5,warmTex],[3.8,-20,9.5,warmTex],[17,-4.2,9,coolTex],[17.8,-20,9,coolTex]].forEach(([hx, hz, sz, tex]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(hx, 0.05, hz); heatGroup.add(m);
  });
  scene.add(heatGroup);

  // 1-ft Architectural Spec Grid
  const specGrid = new THREE.GridHelper(40, 40, 0xd4a853, 0x85755a);
  specGrid.position.set(15, 0.03, -20); specGrid.visible = false; scene.add(specGrid);

  // Kandivali Street, Flanking Shops, Towers & Traffic
  const asphaltMat = new THREE.MeshStandardMaterial({ map: makePlasterTex('#363a42'), roughness: 0.9 });
  const footpathMat = new THREE.MeshStandardMaterial({ map: makeTileTex('#c4beb4', '#9e988e', 24, 6), roughness: 0.85 });
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.86 });
  addBox(-115, 145, 95, -135, -0.35, -0.15, asphaltMat, false, false);
  addBox(-45, 75, 9, -48, -0.15, -0.02, footpathMat, false, false);
  addBox(-115, 145, 41, 33, -0.15, -0.02, footpathMat, false, false);
  const lanePaint = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  for (let rx = -85; rx <= 115; rx += 10) addBox(rx, rx + 5, 20.8, 21.2, -0.14, -0.11, lanePaint, false, false);
  for (let zx = 13.5; zx <= 20.5; zx += 1.4) addBox(zx, zx + 0.7, 9.8, 32.2, -0.14, -0.11, lanePaint, false, false);

  function buildShop(x1, x2, title, sub, hex) {
    addBox(x1, x2, 0, -34, 0, 10, new THREE.MeshStandardMaterial({ map: makePlasterTex('#d6cfc2'), roughness: 0.88 }), true);
    const f = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1 - 0.4, 2, 0.35), new THREE.MeshStandardMaterial({ map: makeSignTex(title, hex, '#fff', sub, 512, 128), roughness: 0.7 }));
    f.position.set((x1 + x2) / 2, 9, 0.15); scene.add(f);
  }
  buildShop(-24, -0.5, 'VERANDA CAFÉ', 'ARTISAN COFFEE', '#4a3525');
  buildShop(30.5, 54, 'KANDIVALI CHEMIST', '24×7 PHARMACY', '#1e4d5c');

  const towerCols = ['#dfd5c5','#d4c3b0','#e5dcd0','#cbb8a3','#d9cab8'];
  const winMat = new THREE.MeshStandardMaterial({ color: 0x4b6378, roughness: 0.22, metalness: 0.35 });
  function buildTower(x, z, w, d, h, idx) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: makePlasterTex(towerCols[idx % 5]), roughness: 0.88 }));
    m.position.set(x, h / 2 - 0.15, z); scene.add(m); addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h);
    for (let wy = 5.5; wy < h - 2.5; wy += 4.2) {
      const wx = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.68, 1.3), winMat); wx.position.set(x, wy, z + d / 2 + 0.08); scene.add(wx);
      const wx2 = wx.clone(); wx2.position.set(x, wy, z - d / 2 - 0.08); wx2.rotation.y = Math.PI; scene.add(wx2);
    }
  }
  [-36,-10,16,42,68].forEach((bx, i) => buildTower(bx, 49, 19, 14, 30 + (i * 7) % 22, i));
  [-20,-48].forEach((bz, i) => { buildTower(-38, bz, 18, 18, 28 + i * 8, i + 1); buildTower(68, bz, 18, 18, 30 + i * 6, i + 3); });
  [-18,10,38,64].forEach((bx, i) => buildTower(bx, -58, 20, 14, 32 + (i * 5) % 18, i + 2));

  [[-6,7.2],[6.5,7.2],[24.5,7.2],[36,7.2]].forEach(([tx, tz]) => {
    addBox(tx - 0.9, tx + 0.9, tz - 0.9, tz + 0.9, 0, 0.85, footpathMat, true);
    addBox(tx - 0.24, tx + 0.24, tz - 0.24, tz + 0.24, 0.85, 4.3, teakMat);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 1), treeMat); cr.position.set(tx, 6.2, tz); cr.castShadow = true; scene.add(cr);
  });

  // Vehicles
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff4d2 }), tailMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9 }), rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.8 });
  const carGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.35 });

  function spawnVehicle(type, startX, z, dir, speed, bodyColor, isCab = false) {
    const g = new THREE.Group(), isSUV = type === 'suv', isAuto = type === 'auto';
    const len = isSUV ? 15 : isAuto ? 8.8 : 13.5, wid = isSUV ? 6.2 : isAuto ? 4.3 : 5.7, hgt = isSUV ? 5.8 : isAuto ? 5.7 : 4.9, wRad = isSUV ? 1.12 : isAuto ? 0.72 : 1.02;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(len + 1.4, wid + 1.2), rectShadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = -0.12; g.add(sh);
    const bMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.45 }), topMat = new THREE.MeshStandardMaterial({ color: isCab || isAuto ? 0xeab308 : bodyColor, roughness: 0.3 });
    if (isAuto) {
      const l = new THREE.Mesh(new RoundedBoxGeometry(7.8, 2, 4.1, 2, 0.15), bMat); l.position.set(-0.2, 1.7, 0); g.add(l);
      const c = new THREE.Mesh(new RoundedBoxGeometry(6.2, 2.7, 3.95, 2, 0.15), topMat); c.position.set(-0.7, 4.05, 0); g.add(c);
    } else {
      const lh = isSUV ? 2.15 : 1.8, l = new THREE.Mesh(new RoundedBoxGeometry(len, lh, wid, 2, 0.2), bMat); l.position.set(0, wRad + lh * 0.42, 0); g.add(l);
      const cl = isSUV ? 9.4 : 7, ch = hgt - (wRad + lh * 0.92), cab = new THREE.Mesh(new RoundedBoxGeometry(cl, ch, wid - 0.65, 2, 0.2), topMat);
      cab.position.set(isSUV ? -1.1 : -0.6, wRad + lh * 0.92 + ch / 2, 0); g.add(cab);
      const fg = new THREE.Mesh(new THREE.BoxGeometry(0.16, ch * 1.1, wid - 0.85), carGlassMat); fg.position.set((isSUV ? -1.1 : -0.6) + cl / 2 + 0.35, wRad + lh * 0.92 + ch * 0.48, 0); fg.rotation.z = 0.46; g.add(fg);
    }
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, wid * 0.78), headMat); hl.position.set(len / 2 + 0.04, wRad + 0.95, 0); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, wid * 0.78), tailMat); tl.position.set(-len / 2 - 0.04, wRad + 0.95, 0); g.add(tl);
    const wheels = [], wGeo = new THREE.CylinderGeometry(wRad, wRad, 0.68, 16), rGeo = new THREE.CylinderGeometry(wRad * 0.58, wRad * 0.58, 0.72, 12);
    (isAuto ? [[3.1,0],[-2.8,-(wid/2-.2)],[-2.8,wid/2-.2]] : [[len*.32,-(wid/2-.15)],[len*.32,wid/2-.15],[-len*.32,-(wid/2-.15)],[-len*.32,wid/2-.15]]).forEach(([wx, wz]) => {
      const wg = new THREE.Group(), t = new THREE.Mesh(wGeo, tireMat); t.rotation.x = Math.PI / 2; wg.add(t);
      const r = new THREE.Mesh(rGeo, rimMat); r.rotation.x = Math.PI / 2; wg.add(r); wg.position.set(wx, wRad, wz); g.add(wg); wheels.push(wg);
    });
    g.position.set(startX, 0, z); if (dir < 0) g.rotation.y = Math.PI; scene.add(g);
    vehicles.push({ mesh: g, wheels, dir, speed, z, halfLen: len / 2 + 0.3, halfWid: wid / 2 + 0.3 });
  }
  spawnVehicle('sedan', -68, 14.5, 1, 14, 0x18181b, true);
  spawnVehicle('suv',   -18, 14.5, 1, 14, 0xe2e8f0, false);
  spawnVehicle('auto',   36, 14.5, 1, 12, 0x18181b, true);
  spawnVehicle('suv',    92, 26.5, -1, 15, 0x334155, false);
  spawnVehicle('sedan',  34, 26.5, -1, 14, 0x18181b, true);
  spawnVehicle('sedan', -26, 26.5, -1, 14, 0x7f1d1d, false);

  return { colliders, ceilingGroup, fridgeDoors, mistParticles, vehicles, heatGroup, specGrid };
}
