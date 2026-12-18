import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BRANDS } from './data.js';

// Clean square & rectangular retail box dimensions per SKU category
const BOX_DIMS = {
  sack:       [0.48, 0.66, 0.28], // 5kg Atta / Basmati Rice box-pack
  carton:     [0.40, 0.54, 0.24], // Tea, Masala, Maggi, Cereals, Biscuits
  foilBag:    [0.38, 0.50, 0.22], // Chips, Dal, Salt, Surf Excel retail box
  tetra:      [0.30, 0.58, 0.30], // Square Milk & Juice tetra carton
  oilBottle:  [0.32, 0.62, 0.26], // Cooking Oil / Ketchup square pack
  sodaBottle: [0.30, 0.56, 0.30], // Chilled drink square pack
  jar:        [0.34, 0.44, 0.34], // Square Coffee / Ghee / Nutella / Oats box
  dahiCup:    [0.34, 0.34, 0.34], // Perfect cube Curd / Ice Cream tub
  shampoo:    [0.30, 0.54, 0.22]  // Personal care retail box
};

export function createProductSystem(scene, renderer, onAddToCart, showToast) {
  const labelMatCache = {};
  const sideMatCache = {};
  const topMatCache = {};
  const boxMatCache = {};
  const geoCache = {};
  const interactiveProducts = [];
  const queuedInstances = new Map();
  let flushScheduled = false;

  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const freshStemMat = new THREE.MeshStandardMaterial({ color: 0x2e6b38, roughness: 0.7 });

  function getBoxGeo(type) {
    if (!geoCache[type]) {
      const [w, h, d] = BOX_DIMS[type] || BOX_DIMS.carton;
      geoCache[type] = new THREE.BoxGeometry(w, h, d);
    }
    return geoCache[type];
  }

  function getBoxHeight(type) {
    return (BOX_DIMS[type] || BOX_DIMS.carton)[1];
  }

  function getSideMat(hex) {
    if (!sideMatCache[hex]) {
      sideMatCache[hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.52, metalness: 0.04 });
    }
    return sideMatCache[hex];
  }

  function getTopMat(hex) {
    if (!topMatCache[hex]) {
      const c = new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.16);
      topMatCache[hex] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.04 });
    }
    return topMatCache[hex];
  }

  // Crisp 256×256 printed retail box front texture (auto-upgrades if ./images/products/<key>.jpg exists)
  function getPackMat(key) {
    if (labelMatCache[key]) return labelMatCache[key];

    const b = BRANDS[key] || BRANDS.mohalla;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = b.bg;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle cardboard border & graphic stripe
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);

    ctx.fillStyle = b.pl ? '#d4a853' : 'rgba(255,255,255,0.16)';
    ctx.fillRect(6, 6, 244, 30);
    ctx.fillStyle = b.pl ? '#111' : '#fff';
    ctx.font = '800 11px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(b.pl ? '★ MOHALLA VALUE' : 'FRESH RETAIL PACK', 14, 25);

    // FSSAI Green Veg Dot
    ctx.fillStyle = '#fff'; ctx.fillRect(220, 9, 22, 22);
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2; ctx.strokeRect(222, 11, 18, 18);
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(231, 20, 5, 0, Math.PI * 2); ctx.fill();

    // Bold Brand Banner
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(14, 54, 228, 56);
    ctx.fillStyle = b.fg;
    ctx.textAlign = 'center';
    ctx.font = '900 30px -apple-system, sans-serif';
    ctx.fillText(b.name, 128, 92, 214);

    // Variant & Unit Tag
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px -apple-system, sans-serif';
    ctx.fillText(b.sub, 128, 134, 224);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(74, 148, 108, 22);
    ctx.fillStyle = '#111827';
    ctx.font = '800 12px sans-serif';
    ctx.fillText(b.unit, 128, 163);

    // Bottom MRP & Barcode strip
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(6, 192, 244, 58);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('₹' + b.price, 16, 226);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 9px sans-serif';
    ctx.fillText('MRP Incl. taxes', 16, 242);

    ctx.fillStyle = '#fff'; ctx.fillRect(162, 202, 78, 38);
    ctx.fillStyle = '#111';
    for (let bx = 167; bx < 235; bx += 4) ctx.fillRect(bx, 206, ((bx * 7) % 2) + 1, 28);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.04 });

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
    const top = getTopMat(b.bg);
    // +X, -X, +Y (top), -Y (bottom), +Z (front label), -Z (back label)
    boxMatCache[brandKey] = [side, side, top, side, face, face];
    return boxMatCache[brandKey];
  }

  function finalizeInstances() {
    flushScheduled = false;
    if (queuedInstances.size === 0) return;

    const mat4 = new THREE.Matrix4();
    queuedInstances.forEach((items, key) => {
      if (!items.length) return;
      const [type, brandKey] = key.split('|');
      const geo = getBoxGeo(type);
      const halfH = getBoxHeight(type) / 2;
      const instMesh = new THREE.InstancedMesh(geo, makeBoxMaterials(brandKey), items.length);

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        mat4.makeRotationY(it.rotY || 0);
        mat4.setPosition(it.x, it.y + halfH, it.z);
        instMesh.setMatrixAt(i, mat4);
      }

      instMesh.instanceMatrix.needsUpdate = true;
      instMesh.computeBoundingSphere();
      instMesh.receiveShadow = true;
      instMesh.userData.sku = items[0];
      instMesh.userData.instanceSKUs = items;

      interactiveProducts.push(instMesh);
      scene.add(instMesh);
    });

    queuedInstances.clear();
  }

  // Auto-flushes via queueMicrotask so shelves are ALWAYS populated even if store.js doesn't call finalizeInstances()
  function addProduct(type, brandKey, x, y, z, rotY = 0, zoneName = 'Store Shelf', shelfTier = 'Eye-Level') {
    const key = `${type}|${brandKey}`;
    if (!queuedInstances.has(key)) queuedInstances.set(key, []);
    queuedInstances.get(key).push({ type, brandKey, x, y, z, rotY, zoneName, shelfTier });

    if (!flushScheduled) {
      flushScheduled = true;
      queueMicrotask(finalizeInstances);
    }
  }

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
    const mesh = new THREE.Mesh(getBoxGeo(type), makeBoxMaterials(brandKey));
    mesh.position.y = getBoxHeight(type) / 2;
    grp.add(mesh);
    return grp;
  }

  // Dedicated 360° Studio Product Inspector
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
    currentSKU = sku; inspectorOpen = true; inspRotY = 0.3;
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
