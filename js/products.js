import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BRANDS } from './data.js';

export function createProductSystem(scene, renderer, onAddToCart, showToast) {
  const brandMatCache = {};
  const capMatCache = {};
  const interactiveProducts = [];
  const gltfLoader = new GLTFLoader();

  const foilSilverMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.85 });
  const freshStemMat = new THREE.MeshStandardMaterial({ color: 0x2e6b38, roughness: 0.7 });

  function getCapMat(hex) {
    if (!capMatCache[hex]) capMatCache[hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.15 });
    return capMatCache[hex];
  }

  function getBrandMat(key, shiny = false) {
    const ck = key + (shiny ? '_s' : '');
    if (brandMatCache[ck]) return brandMatCache[ck];
    const b = BRANDS[key] || BRANDS.mohalla;
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = b.bg; ctx.fillRect(0, 0, 512, 512);
    const gloss = ctx.createLinearGradient(0, 0, 512, 0);
    gloss.addColorStop(0, 'rgba(255,255,255,0)');
    gloss.addColorStop(0.28, 'rgba(255,255,255,0.16)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = gloss; ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, 0, 512, 66);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, 386, 512, 126);

    if (b.pl) {
      ctx.fillStyle = '#d4a853'; ctx.fillRect(22, 18, 178, 32);
      ctx.fillStyle = '#111'; ctx.font = '800 17px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('★ MOHALLA VALUE', 32, 40);
    }

    // FSSAI Green Veg Mark
    ctx.fillStyle = '#fff'; ctx.fillRect(438, 18, 46, 46);
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 4; ctx.strokeRect(442, 22, 38, 38);
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(461, 41, 11, 0, Math.PI * 2); ctx.fill();

    // Brand Title + Subtitle
    ctx.fillStyle = b.fg; ctx.textAlign = 'center';
    ctx.font = '900 54px -apple-system, sans-serif'; ctx.fillText(b.name, 256, 200, 460);
    ctx.fillStyle = '#fff'; ctx.font = '600 30px -apple-system, sans-serif'; ctx.fillText(b.sub, 256, 262, 450);

    // MRP + Barcode
    ctx.fillStyle = '#fde047'; ctx.font = '900 42px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('₹' + b.price, 30, 462);
    ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = '600 19px sans-serif'; ctx.fillText('MRP (Incl. taxes)', 30, 492);
    ctx.fillStyle = '#fff'; ctx.fillRect(326, 414, 158, 76); ctx.fillStyle = '#111';
    for (let bx = 336; bx < 474; bx += 7) ctx.fillRect(bx, 422, ((bx * 13) % 4) + 1.5, 52);
    ctx.font = '700 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('8901234 567890', 405, 486);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    brandMatCache[ck] = shiny
      ? new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.2, metalness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.16 })
      : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.06 });
    return brandMatCache[ck];
  }

  // Contoured Beveled Geometries
  const bottleBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.15, 0.02), new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.13, 0.65), new THREE.Vector2(0.065, 0.78), new THREE.Vector2(0.065, 0.85), new THREE.Vector2(0.01, 0.86)
  ], 18);
  const oilBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.18, 0.02), new THREE.Vector2(0.19, 0.58),
    new THREE.Vector2(0.12, 0.75), new THREE.Vector2(0.072, 0.84), new THREE.Vector2(0.01, 0.85)
  ], 18);
  const bottleCapGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.09, 14);
  const jarBodyGeo = new THREE.CylinderGeometry(0.17, 0.16, 0.46, 18);
  const jarLidGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.09, 18);
  const dahiGeo = new THREE.CylinderGeometry(0.19, 0.14, 0.34, 18);
  const dahiLidGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.04, 18);
  const sackGeo = new THREE.SphereGeometry(0.32, 16, 12);
  const sackFoldGeo = new RoundedBoxGeometry(0.56, 0.08, 0.12, 2, 0.02);
  const foilBodyGeo = new RoundedBoxGeometry(0.34, 0.50, 0.16, 3, 0.03);
  const foilCrimpGeo = new THREE.BoxGeometry(0.35, 0.045, 0.04);
  const cartonGeo = new RoundedBoxGeometry(0.38, 0.58, 0.24, 2, 0.02);
  const tetraGeo = new RoundedBoxGeometry(0.24, 0.64, 0.24, 2, 0.015);
  const tetraCapGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.06, 10);
  const shampooGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.58, 14);
  const shampooCapGeo = new THREE.CylinderGeometry(0.08, 0.10, 0.10, 14);

  function buildProductMeshGroup(type, brandKey) {
    const b = BRANDS[brandKey] || BRANDS.mohalla;
    const mat = getBrandMat(brandKey, type === 'sodaBottle' || type === 'oilBottle' || type === 'jar' || type === 'foilBag');
    const capMat = getCapMat(b.cap || '#222');
    const grp = new THREE.Group();

    if (type === 'sodaBottle') {
      grp.add(new THREE.Mesh(bottleBodyGeo, mat));
      const cap = new THREE.Mesh(bottleCapGeo, capMat); cap.position.y = 0.89; grp.add(cap);
    } else if (type === 'oilBottle') {
      grp.add(new THREE.Mesh(oilBodyGeo, mat));
      const cap = new THREE.Mesh(bottleCapGeo, capMat); cap.position.y = 0.87; grp.add(cap);
    } else if (type === 'jar') {
      const m = new THREE.Mesh(jarBodyGeo, mat); m.position.y = 0.23; grp.add(m);
      const l = new THREE.Mesh(jarLidGeo, capMat); l.position.y = 0.50; grp.add(l);
    } else if (type === 'dahiCup') {
      const m = new THREE.Mesh(dahiGeo, mat); m.position.y = 0.17; grp.add(m);
      const l = new THREE.Mesh(dahiLidGeo, foilSilverMat); l.position.y = 0.35; grp.add(l);
    } else if (type === 'sack') {
      const m = new THREE.Mesh(sackGeo, mat); m.scale.set(1.05, 1.32, 0.62); m.position.y = 0.42; grp.add(m);
      const f = new THREE.Mesh(sackFoldGeo, capMat); f.position.y = 0.84; grp.add(f);
    } else if (type === 'foilBag') {
      const m = new THREE.Mesh(foilBodyGeo, mat); m.position.y = 0.28; grp.add(m);
      const t = new THREE.Mesh(foilCrimpGeo, foilSilverMat); t.position.y = 0.55; grp.add(t);
      const bo = new THREE.Mesh(foilCrimpGeo, foilSilverMat); bo.position.y = 0.025; grp.add(bo);
    } else if (type === 'tetra') {
      const m = new THREE.Mesh(tetraGeo, mat); m.position.y = 0.32; grp.add(m);
      const c = new THREE.Mesh(tetraCapGeo, capMat); c.position.set(0.05, 0.66, 0.04); grp.add(c);
    } else if (type === 'shampoo') {
      const m = new THREE.Mesh(shampooGeo, mat); m.position.y = 0.29; grp.add(m);
      const c = new THREE.Mesh(shampooCapGeo, capMat); c.position.y = 0.62; grp.add(c);
    } else if (type === 'fruit') {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36 }));
      m.scale.set(1.2, 0.9, 0.9); m.position.y = 0.24; grp.add(m);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.12, 8), freshStemMat);
      s.position.set(0.22, 0.36, 0); s.rotation.z = -0.5; grp.add(s);
    } else if (type === 'veg') {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 }));
      m.position.y = 0.26; grp.add(m);
    } else if (type === 'bread') {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.62 }));
      m.scale.set(1.0, 0.72, 1.5); m.position.y = 0.20; grp.add(m);
    } else {
      const m = new THREE.Mesh(cartonGeo, mat); m.position.y = 0.29; grp.add(m);
    }
    return grp;
  }

  function registerInteractiveMesh(meshOrGrp, type, brandKey, zoneName, shelfTier) {
    const skuMeta = { type, brandKey, zoneName, shelfTier, rootGroup: meshOrGrp };
    meshOrGrp.userData.sku = skuMeta;
    meshOrGrp.traverse(ch => {
      if (ch.isMesh) {
        ch.userData.sku = skuMeta;
        interactiveProducts.push(ch);
      }
    });
  }

  function addProduct(type, brandKey, x, y, z, rotY = 0, zoneName = 'Store Shelf', shelfTier = 'Eye-Level') {
    const grp = buildProductMeshGroup(type, brandKey);
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    registerInteractiveMesh(grp, type, brandKey, zoneName, shelfTier);
    scene.add(grp);
    return grp;
  }

  // Dedicated 360° Studio Inspector Turntable
  const inspCanvas = document.getElementById('inspector-canvas');
  const inspRenderer = new THREE.WebGLRenderer({ canvas: inspCanvas, antialias: true, alpha: true });
  inspRenderer.outputColorSpace = THREE.SRGBColorSpace;
  inspRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const inspScene = new THREE.Scene();
  const inspCam = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
  inspCam.position.set(0, 0.72, 1.95);
  inspCam.lookAt(0, 0.36, 0);
  inspScene.add(new THREE.HemisphereLight(0xfff6e5, 0x263240, 1.4));
  const inspKey = new THREE.DirectionalLight(0xffe8c2, 1.8); inspKey.position.set(2.5, 3.5, 3); inspScene.add(inspKey);
  const inspRim = new THREE.DirectionalLight(0x93c5fd, 1.0); inspRim.position.set(-2.5, 2, -2.5); inspScene.add(inspRim);

  const inspPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.54, 0.08, 32),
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
    currentSKU = sku; inspectorOpen = true; inspRotY = 0.35;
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
    const preview = buildProductMeshGroup(sku.type, sku.brandKey);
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
    registerInteractiveMesh,
    interactiveProducts,
    openInspector,
    closeInspector,
    isInspectorOpen: () => inspectorOpen,
    renderInspector
  };
}
