import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BRANDS } from './data.js';

const BOTTLE_BODY_COLORS = {
  fortune:  0xf4c430, saffola:  0xe5b828, kissan:   0xb91c1c,
  coke:     0x1b0b07, thumsup:  0x140805, sprite:   0x16a34a,
  maaza:    0xf59e0b, bisleri:  0xc8eeff, nescafe:  0x2c140c,
  nutella:  0x3b1d12, amulghee: 0xeab308, quaker:   0x1e3a8a,
  dove:     0xf8fafc
};

export function createProductSystem(scene, renderer, onAddToCart, showToast) {
  const labelMatCache = {};
  const sideMatCache = {};
  const capMatCache = {};
  const bodyMatCache = {};
  const boxMatCache = {};
  const interactiveProducts = [];
  const queuedInstances = new Map();

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const foilSilverMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.25, metalness: 0.78 });
  const freshStemMat = new THREE.MeshStandardMaterial({ color: 0x2e6b38, roughness: 0.7 });

  function getCapMat(hex) {
    if (!capMatCache[hex]) capMatCache[hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, metalness: 0.1 });
    return capMatCache[hex];
  }

  function getSideMat(hex) {
    if (!sideMatCache[hex]) sideMatCache[hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, metalness: 0.04 });
    return sideMatCache[hex];
  }

  function getBottleBodyMat(key) {
    if (bodyMatCache[key]) return bodyMatCache[key];
    const col = BOTTLE_BODY_COLORS[key] ?? 0xdbeafe;
    bodyMatCache[key] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.2, metalness: 0.12 });
    return bodyMatCache[key];
  }

  // Fast 256×256 packshot generator + automatic photo override from ./images/products/<key>.jpg
  function getPackMat(key) {
    if (labelMatCache[key]) return labelMatCache[key];

    const b = BRANDS[key] || BRANDS.mohalla;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 160, 256, 96);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 145);
    ctx.bezierCurveTo(80, 118, 170, 178, 256, 138);
    ctx.lineTo(256, 188); ctx.lineTo(0, 188); ctx.closePath(); ctx.fill();

    ctx.fillStyle = b.pl ? '#d4a853' : 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, 0, 256, 30);
    ctx.fillStyle = b.pl ? '#111' : '#fff';
    ctx.font = '800 10px -apple-system, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(b.pl ? '★ MOHALLA VALUE' : 'AUTHENTIC STOCK', 12, 19);

    ctx.fillStyle = '#fff'; ctx.fillRect(222, 5, 22, 22);
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2; ctx.strokeRect(224, 7, 18, 18);
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(233, 16, 5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(14, 58, 228, 52);
    ctx.fillStyle = b.fg; ctx.textAlign = 'center';
    ctx.font = '900 29px -apple-system, sans-serif'; ctx.fillText(b.name, 128, 94, 214);

    ctx.fillStyle = '#fff'; ctx.font = '700 16px -apple-system, sans-serif';
    ctx.fillText(b.sub, 128, 134, 226);

    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(78, 148, 100, 20);
    ctx.fillStyle = '#111827'; ctx.font = '800 11px sans-serif'; ctx.fillText(b.unit, 128, 162);

    ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(0, 196, 256, 60);
    ctx.fillStyle = '#fde047'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('₹' + b.price, 14, 228);
    ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = '600 9px sans-serif';
    ctx.fillText('MRP Incl. taxes', 14, 244);

    ctx.fillStyle = '#fff'; ctx.fillRect(164, 206, 80, 40);
    ctx.fillStyle = '#111';
    for (let bx = 169; bx < 238; bx += 4) ctx.fillRect(bx, 210, ((bx * 7) % 2) + 1, 28);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.05 });

    texLoader.load(
      `./images/products/${key}.jpg`,
      realTex => {
        realTex.colorSpace = THREE.SRGBColorSpace;
        mat.map = realTex;
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );

    labelMatCache[key] = mat;
    return mat;
  }

  function makeBoxMaterials(brandKey) {
    if (boxMatCache[brandKey]) return boxMatCache[brandKey];
    const b = BRANDS[brandKey] || BRANDS.mohalla;
    const face = getPackMat(brandKey);
    const side = getSideMat(b.bg);
    boxMatCache[brandKey] = [side, side, side, side, face, face];
    return boxMatCache[brandKey];
  }

  // Tapered stand-up pouch (upright Atta / Rice / Dal / Chips geometry)
  function createStandUpPouchGeo(w, h, d, topTaper = 0.35) {
    const geo = new THREE.BoxGeometry(w, h, d, 1, 2, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = (y + h / 2) / h;
      pos.setZ(i, pos.getZ(i) * (1.0 - (1.0 - topTaper) * t * t));
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Lightweight shared retail geometries
  const sodaBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.145, 0.02), new THREE.Vector2(0.15, 0.50),
    new THREE.Vector2(0.12, 0.68), new THREE.Vector2(0.055, 0.80), new THREE.Vector2(0.055, 0.86), new THREE.Vector2(0.01, 0.87)
  ], 10);
  const sodaLabelGeo = new THREE.CylinderGeometry(0.153, 0.153, 0.34, 10, 1, true);

  const oilBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.175, 0.02), new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.12, 0.74), new THREE.Vector2(0.062, 0.84), new THREE.Vector2(0.01, 0.85)
  ], 10);
  const oilLabelGeo = new THREE.CylinderGeometry(0.183, 0.183, 0.38, 10, 1, true);
  const bottleCapGeo = new THREE.CylinderGeometry(0.062, 0.064, 0.085, 8);

  const jarBodyGeo = new THREE.CylinderGeometry(0.165, 0.158, 0.46, 10);
  const jarLabelGeo = new THREE.CylinderGeometry(0.168, 0.165, 0.30, 10, 1, true);
  const jarLidGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.085, 10);

  const dahiGeo = new THREE.CylinderGeometry(0.185, 0.14, 0.34, 10);
  const dahiLabelGeo = new THREE.CylinderGeometry(0.175, 0.152, 0.22, 10, 1, true);
  const dahiLidGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.035, 10);

  const sackBodyGeo = createStandUpPouchGeo(0.50, 0.78, 0.28, 0.34);
  const foilBodyGeo = createStandUpPouchGeo(0.36, 0.52, 0.16, 0.32);
  const foilCrimpGeo = new THREE.BoxGeometry(0.36, 0.036, 0.03);

  const cartonGeo = new THREE.BoxGeometry(0.38, 0.58, 0.22);
  const tetraGeo = new THREE.BoxGeometry(0.24, 0.64, 0.24);
  const tetraCapGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.055, 8);
  const shampooGeo = new THREE.CylinderGeometry(0.115, 0.135, 0.58, 10);
  const shampooLabelGeo = new THREE.CylinderGeometry(0.125, 0.134, 0.36, 10, 1, true);
  const shampooCapGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.10, 8);

  // Blueprint of parts for each product type (shared by both InstancedMesh batcher & 360° Inspector)
  function getProductParts(type, brandKey) {
    const b = BRANDS[brandKey] || BRANDS.mohalla;
    const capMat = getCapMat(b.cap || '#222');

    if (type === 'sodaBottle') {
      return [
        { geo: sodaBodyGeo,  mat: getBottleBodyMat(brandKey), oy: 0 },
        { geo: sodaLabelGeo, mat: getPackMat(brandKey),       oy: 0.32, rotY: Math.PI },
        { geo: bottleCapGeo, mat: capMat,                     oy: 0.89 }
      ];
    }
    if (type === 'oilBottle') {
      return [
        { geo: oilBodyGeo,   mat: getBottleBodyMat(brandKey), oy: 0 },
        { geo: oilLabelGeo,  mat: getPackMat(brandKey),       oy: 0.34, rotY: Math.PI },
        { geo: bottleCapGeo, mat: capMat,                     oy: 0.87 }
      ];
    }
    if (type === 'jar') {
      return [
        { geo: jarBodyGeo,  mat: getBottleBodyMat(brandKey), oy: 0.23 },
        { geo: jarLabelGeo, mat: getPackMat(brandKey),       oy: 0.23, rotY: Math.PI },
        { geo: jarLidGeo,   mat: capMat,                     oy: 0.50 }
      ];
    }
    if (type === 'dahiCup') {
      return [
        { geo: dahiGeo,      mat: getSideMat('#f8fafc'), oy: 0.17 },
        { geo: dahiLabelGeo, mat: getPackMat(brandKey),  oy: 0.17, rotY: Math.PI },
        { geo: dahiLidGeo,   mat: foilSilverMat,         oy: 0.35 }
      ];
    }
    if (type === 'sack') {
      return [{ geo: sackBodyGeo, mat: makeBoxMaterials(brandKey), oy: 0.39 }];
    }
    if (type === 'foilBag') {
      return [
        { geo: foilBodyGeo,  mat: makeBoxMaterials(brandKey), oy: 0.27 },
        { geo: foilCrimpGeo, mat: foilSilverMat,              oy: 0.53 }
      ];
    }
    if (type === 'tetra') {
      return [
        { geo: tetraGeo,    mat: makeBoxMaterials(brandKey), oy: 0.32 },
        { geo: tetraCapGeo, mat: capMat, ox: 0.05, oy: 0.66, oz: 0.04 }
      ];
    }
    if (type === 'shampoo') {
      return [
        { geo: shampooGeo,      mat: getBottleBodyMat(brandKey), oy: 0.29 },
        { geo: shampooLabelGeo, mat: getPackMat(brandKey),       oy: 0.29, rotY: Math.PI },
        { geo: shampooCapGeo,   mat: capMat,                     oy: 0.62 }
      ];
    }
    return [{ geo: cartonGeo, mat: makeBoxMaterials(brandKey), oy: 0.29 }];
  }

  // Queue shelf products during store build (zero draw calls until finalizeInstances)
  function addProduct(type, brandKey, x, y, z, rotY = 0, zoneName = 'Store Shelf', shelfTier = 'Eye-Level') {
    const key = `${type}|${brandKey}`;
    if (!queuedInstances.has(key)) queuedInstances.set(key, []);
    queuedInstances.get(key).push({ type, brandKey, x, y, z, rotY, zoneName, shelfTier });
  }

  // Collapse all queued shelf products into ~70 GPU-instanced draw calls
  function finalizeInstances() {
    const parentMat = new THREE.Matrix4();
    const localMat = new THREE.Matrix4();
    const finalMat = new THREE.Matrix4();

    queuedInstances.forEach((items, key) => {
      if (!items.length) return;
      const [type, brandKey] = key.split('|');
      const parts = getProductParts(type, brandKey);

      parts.forEach((part, partIdx) => {
        const instMesh = new THREE.InstancedMesh(part.geo, part.mat, items.length);
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          parentMat.makeRotationY(it.rotY || 0);
          parentMat.setPosition(it.x, it.y, it.z);

          localMat.makeRotationY(part.rotY || 0);
          localMat.setPosition(part.ox || 0, part.oy || 0, part.oz || 0);

          finalMat.multiplyMatrices(parentMat, localMat);
          instMesh.setMatrixAt(i, finalMat);
        }
        instMesh.instanceMatrix.needsUpdate = true;
        instMesh.computeBoundingSphere();
        instMesh.receiveShadow = true;

        // Register only the primary body InstancedMesh for fast raycasting
        if (partIdx === 0) {
          instMesh.userData.sku = items[0];
          instMesh.userData.instanceSKUs = items;
          interactiveProducts.push(instMesh);
        }
        scene.add(instMesh);
      });
    });

    queuedInstances.clear();
  }

  // Register pre-built InstancedMeshes (F1 fruits, F2 veggies, B1 bakery)
  function registerInteractiveMesh(meshOrGrp, type, brandKey, zoneName, shelfTier) {
    const skuMeta = { type, brandKey, zoneName, shelfTier, rootGroup: meshOrGrp };
    meshOrGrp.userData.sku = skuMeta;
    if (meshOrGrp.isMesh) {
      interactiveProducts.push(meshOrGrp);
    } else if (meshOrGrp.children?.[0]?.isMesh) {
      meshOrGrp.children[0].userData.sku = skuMeta;
      interactiveProducts.push(meshOrGrp.children[0]);
    }
  }

  // Single 3D model builder for the 360° Studio Inspector preview
  function buildInspectorPreview(type, brandKey) {
    const grp = new THREE.Group();
    if (type === 'fruit') {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36 }));
      m.scale.set(1.2, 0.9, 0.9); m.position.y = 0.24; grp.add(m);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.12, 8), freshStemMat);
      s.position.set(0.22, 0.36, 0); s.rotation.z = -0.5; grp.add(s);
      return grp;
    }
    if (type === 'veg') {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 }));
      m.position.y = 0.26; grp.add(m);
      return grp;
    }
    if (type === 'bread') {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.62 }));
      m.scale.set(1.0, 0.72, 1.5); m.position.y = 0.20; grp.add(m);
      return grp;
    }
    getProductParts(type, brandKey).forEach(p => {
      const mesh = new THREE.Mesh(p.geo, p.mat);
      mesh.position.set(p.ox || 0, p.oy || 0, p.oz || 0);
      mesh.rotation.y = p.rotY || 0;
      grp.add(mesh);
    });
    return grp;
  }

  // Dedicated 360° Studio Inspector Turntable
  const inspCanvas = document.getElementById('inspector-canvas');
  const inspRenderer = new THREE.WebGLRenderer({ canvas: inspCanvas, antialias: true, alpha: true });
  inspRenderer.outputColorSpace = THREE.SRGBColorSpace;
  inspRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  const inspScene = new THREE.Scene();
  const inspCam = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
  inspCam.position.set(0, 0.72, 1.95);
  inspCam.lookAt(0, 0.36, 0);
  inspScene.add(new THREE.HemisphereLight(0xfff6e5, 0x263240, 1.4));
  const inspKey = new THREE.DirectionalLight(0xffe8c2, 1.8); inspKey.position.set(2.5, 3.5, 3); inspScene.add(inspKey);
  const inspRim = new THREE.DirectionalLight(0x93c5fd, 1.0); inspRim.position.set(-2.5, 2, -2.5); inspScene.add(inspRim);

  const inspPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.54, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x1c232b, roughness: 0.3, metalness: 0.55 })
  );
  inspPedestal.position.y = -0.04;
  inspScene.add(inspPedestal);
  const inspPivot = new THREE.Group();
  inspScene.add(inspPivot);

  let inspectorOpen = false, currentSKU = null, inspDragging = false, inspLastX = 0, inspRotY = 0.4;
  inspCanvas.addEventListener('mousedown', e => { inspDragging = true; inspLastX = e.clientX; });
  window.addEventListener('mouseup', () => { inspDragging = false; });
  window.addEventListener('mousemove', e => { if (inspDragging && inspectorOpen) { inspRotY += (e.clientX - inspLastX) * 0.012; inspLastX = e.clientX; } });

  function openInspector(sku) {
    currentSKU = sku; inspectorOpen = true; inspRotY = 0.25;
    const b = BRANDS[sku.brandKey] || BRANDS.mohalla;
    document.getElementById('insp-badge').textContent = b.pl ? '★ MOHALLA PRIVATE LABEL' : 'NATIONAL BRAND SKU';
    document.getElementById('insp-brand').textContent = b.name;
    document.getElementById('insp-title').textContent = b.sub;
    document.getElementById('insp-mrp').textContent = '₹' + b.price;
    document.getElementById('insp-unit').textContent = `${b.unit} · Inclusive of GST`;
    document.getElementById('insp-zone').textContent = sku.zoneName;
    document.getElementById('insp-margin').textContent = `${b.margin}% Gross Margin`;
    document.getElementById('insp-tier').textContent = sku.shelfTier;
    document.getElementById('insp-role').textContent = b.role;
    document.getElementById('insp-strategy').textContent = b.note;

    while (inspPivot.children.length) inspPivot.remove(inspPivot.children[0]);
    const preview = buildInspectorPreview(sku.type, sku.brandKey);
    const box = new THREE.Box3().setFromObject(preview);
    const sz = box.getSize(new THREE.Vector3());
    const sc = 0.72 / Math.max(sz.x, sz.y, sz.z, 0.2);
    preview.scale.setScalar(sc);
    preview.position.y = -box.min.y * sc;
    inspPivot.add(preview);

    document.getElementById('inspector-backdrop').classList.add('open');
    const rect = inspCanvas.getBoundingClientRect();
    inspRenderer.setSize(rect.width || 340, rect.height || 340, false);
    inspCam.aspect = (rect.width || 340) / (rect.height || 340);
    inspCam.updateProjectionMatrix();
    document.getElementById('hover-tooltip').classList.remove('show');
  }

  function closeInspector() {
    inspectorOpen = false;
    document.getElementById('inspector-backdrop').classList.remove('open');
  }

  document.getElementById('insp-close').addEventListener('click', closeInspector);
  document.getElementById('inspector-backdrop').addEventListener('click', e => { if (e.target.id === 'inspector-backdrop') closeInspector(); });
  document.getElementById('insp-add-cart').addEventListener('click', () => {
    if (!currentSKU) return;
    onAddToCart(currentSKU.brandKey, currentSKU.zoneName);
    closeInspector();
  });
  document.getElementById('insp-swap-glb').addEventListener('click', () => document.getElementById('sku-glb-input').click());
  document.getElementById('sku-glb-input').addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    gltfLoader.load(url, gltf => {
      while (inspPivot.children.length) inspPivot.remove(inspPivot.children[0]);
      const obj = gltf.scene;
      const box = new THREE.Box3().setFromObject(obj);
      const sz = box.getSize(new THREE.Vector3());
      const sc = 0.72 / Math.max(sz.x, sz.y, sz.z, 0.01);
      obj.scale.setScalar(sc); obj.position.y = -box.min.y * sc;
      inspPivot.add(obj);
      showToast('Custom .GLB Product Loaded!');
      URL.revokeObjectURL(url);
    }, undefined, () => { showToast('Invalid .GLB file'); URL.revokeObjectURL(url); });
  });

  function renderInspector(dt) {
    if (!inspectorOpen) return;
    if (!inspDragging) inspRotY += dt * 0.65;
    inspPivot.rotation.y = inspRotY;
    inspRenderer.render(inspScene, inspCam);
  }

  return {
    addProduct,
    finalizeInstances,
    registerInteractiveMesh,
    interactiveProducts,
    openInspector,
    closeInspector,
    isInspectorOpen: () => inspectorOpen,
    renderInspector
  };
}
