// Helper to locate pickable product meshes from products.js regardless of export name
function getPickableSKUs() {
  if (productSys.pickables?.length) return productSys.pickables;
  if (productSys.skuMeshes?.length) return productSys.skuMeshes;
  if (productSys.clickableMeshes?.length) return productSys.clickableMeshes;
  if (productSys.interactables?.length) return productSys.interactables;
  if (typeof productSys.getPickables === 'function') return productSys.getPickables();
  if (!getPickableSKUs._cached) {
    const found = [];
    scene.traverse(obj => {
      if (obj.isMesh && (obj.userData?.brandKey || obj.userData?.bk || obj.userData?.sku || obj.userData?.isSKU)) {
        found.push(obj);
      }
    });
    getPickableSKUs._cached = found;
  }
  return getPickableSKUs._cached;
}

window.addEventListener('mousemove', e => {
  if (!gameStarted || productSys.isInspectorOpen()) return;
  if (isDragging) {
    const dx = e.clientX - lastMX, dy = e.clientY - lastMY;
    lastMX = e.clientX; lastMY = e.clientY;
    if (tourActive) { tourActive = false; setCameraMode('3rd'); }
    if (camMode === 'drone') droneAngle -= dx * 0.0055;
    else {
      player.yaw -= dx * 0.005;
      player.pitch = Math.max(-0.6, Math.min(0.5, player.pitch - dy * 0.0038));
    }
    hoverTooltip.classList.remove('show');
    canvas.style.cursor = 'grabbing';
    return;
  }

  mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);

  const hits = raycaster.intersectObjects(getPickableSKUs(), true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj && !obj.userData?.brandKey && !obj.userData?.bk && !obj.userData?.sku) {
      obj = obj.parent;
    }
    if (obj) {
      const data = obj.userData.sku || obj.userData;
      const bKey = data.brandKey || data.bk || data.key;
      const brand = BRANDS[bKey];
      hoveredSKU = obj.userData.sku ? obj.userData.sku : { ...data, brandKey: bKey, mesh: obj };

      if (brand) {
        hoverTooltip.innerHTML = `<strong>${brand.name}</strong> · ₹${brand.price}<br><span>${brand.margin}% margin · Click to inspect</span>`;
        hoverTooltip.style.left = Math.min(e.clientX + 16, window.innerWidth - 220) + 'px';
        hoverTooltip.style.top = Math.min(e.clientY + 16, window.innerHeight - 70) + 'px';
        hoverTooltip.classList.add('show');
      }
      canvas.style.cursor = 'pointer';
      return;
    }
  }

  hoveredSKU = null;
  hoverTooltip.classList.remove('show');
  canvas.style.cursor = 'default';
});

canvas.addEventListener('wheel', e => {
  if (!gameStarted || productSys.isInspectorOpen()) return;
  if (camMode === 'drone') {
    droneDist = Math.max(18, Math.min(82, droneDist + e.deltaY * 0.04));
  }
}, { passive: true });

// =========================================================================
// 6. INTERACTION, COLLISION PHYSICS & MOBILE TOUCH CONTROLS
// =========================================================================
const interactPrompt = document.getElementById('interact-prompt');
const comboBarFill = document.getElementById('combo-fill') || document.getElementById('combo-bar');

function dist2D(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

function tryInteract() {
  // 1. Checkout at A1 POS
  if (readyToCheckout && dist2D(player.x, player.z, 5.5, -8.2) < 4.8) {
    completeCheckout();
    return;
  }

  // 2. Golden Bonus Pick
  if (goldenPick && !goldenPick.taken && dist2D(player.x, player.z, goldenPick.item.x, goldenPick.item.z) < 4.2) {
    pickItem(goldenPick, true);
    return;
  }

  // 3. Active VIP Mission Target
  for (const t of activeTargets) {
    if (!t.done && dist2D(player.x, player.z, t.item.x, t.item.z) < 4.2) {
      pickItem(t, false);
      return;
    }
  }

  // 4. Dairy / Beverage Fridge Doors
  const doors = world.fridgeDoors || [];
  for (const d of doors) {
    const dx = d.x ?? d.pivot?.position?.x ?? 0;
    const dz = d.z ?? d.pivot?.position?.z ?? 0;
    if (dist2D(player.x, player.z, dx, dz) < 5.0) {
      d.open = !d.open;
      d.targetAngle = d.open ? (d.openAngle ?? -Math.PI * 0.48) : 0;
      audio.playFridgeDoor();
      showToast(d.open ? 'Cooler door opened' : 'Cooler door closed');
      return;
    }
  }

  // 5. Fallback: Inspect hovered SKU
  if (hoveredSKU) {
    productSys.openInspector(hoveredSKU);
  }
}

function updateInteractPrompt() {
  if (!interactPrompt) return;
  if (!gameStarted || productSys.isInspectorOpen()) {
    interactPrompt.classList.remove('show');
    return;
  }

  let msg = '';
  if (readyToCheckout && dist2D(player.x, player.z, 5.5, -8.2) < 4.8) {
    msg = '[E] Complete VIP Checkout at A1 POS';
  } else if (goldenPick && !goldenPick.taken && dist2D(player.x, player.z, goldenPick.item.x, goldenPick.item.z) < 4.2) {
    msg = `[E] Grab Golden Pick: ${goldenPick.item.name}`;
  } else {
    const nearTarget = activeTargets.find(t => !t.done && dist2D(player.x, player.z, t.item.x, t.item.z) < 4.2);
    if (nearTarget) {
      msg = `[E] Pick ${nearTarget.item.name} (${nearTarget.item.zone})`;
    } else {
      const nearDoor = (world.fridgeDoors || []).find(d => {
        const dx = d.x ?? d.pivot?.position?.x ?? 0;
        const dz = d.z ?? d.pivot?.position?.z ?? 0;
        return dist2D(player.x, player.z, dx, dz) < 5.0;
      });
      if (nearDoor) msg = nearDoor.open ? '[E] Close Cooler Door' : '[E] Open Cooler Door';
    }
  }

  if (msg) {
    interactPrompt.textContent = msg;
    interactPrompt.classList.add('show');
  } else {
    interactPrompt.classList.remove('show');
  }
}

// Solid AABB Collision Resolution (supports {minX,maxX,minZ,maxZ}, THREE.Box3, or {x,z,hw,hd}/{x,z,w,d})
function resolveCollision(nx, nz) {
  const R = 0.85;
  let x = Math.max(-45, Math.min(75, nx));
  let z = Math.max(-75, Math.min(45, nz));

  const colliders = world.colliders || [];
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    let minX, maxX, minZ, maxZ;
    if (c.isBox3) {
      minX = c.min.x; maxX = c.max.x; minZ = c.min.z; maxZ = c.max.z;
    } else if (c.minX !== undefined) {
      minX = c.minX; maxX = c.maxX; minZ = c.minZ; maxZ = c.maxZ;
    } else {
      const hw = c.hw ?? (c.w ? c.w * 0.5 : 0.5);
      const hd = c.hd ?? (c.d ? c.d * 0.5 : 0.5);
      minX = c.x - hw; maxX = c.x + hw; minZ = c.z - hd; maxZ = c.z + hd;
    }

    if (x + R > minX && x - R < maxX && z + R > minZ && z - R < maxZ) {
      const penLeft = (x + R) - minX;
      const penRight = maxX - (x - R);
      const penTop = (z + R) - minZ;
      const penBottom = maxZ - (z - R);
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);

      if (minPen === penLeft) x = minX - R;
      else if (minPen === penRight) x = maxX + R;
      else if (minPen === penTop) z = minZ - R;
      else z = maxZ + R;
    }
  }
  return { x, z };
}

// Optional Mobile / Touch Controls (safely bound only if present in index.html)
const joyInput = { x: 0, y: 0 };
const joyBase = document.getElementById('joy-base') || document.getElementById('joy-zone');
const joyStick = document.getElementById('joy-stick') || document.getElementById('joy-knob');
if (joyBase && joyStick) {
  let joyTouchId = null;
  const maxR = 38;
  joyBase.addEventListener('touchstart', e => {
    const t = e.changedTouches[0]; joyTouchId = t.identifier;
  }, { passive: true });
  joyBase.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier !== joyTouchId) continue;
      const rect = joyBase.getBoundingClientRect();
      const dx = t.clientX - (rect.left + rect.width / 2);
      const dy = t.clientY - (rect.top + rect.height / 2);
      const dist = Math.min(maxR, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      joyStick.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;
      joyInput.x = (Math.cos(ang) * dist) / maxR;
      joyInput.y = (Math.sin(ang) * dist) / maxR;
    }
  }, { passive: true });
  const resetJoy = () => {
    joyTouchId = null; joyInput.x = 0; joyInput.y = 0;
    joyStick.style.transform = 'translate(0px, 0px)';
  };
  joyBase.addEventListener('touchend', resetJoy);
  joyBase.addEventListener('touchcancel', resetJoy);
}

// Touch Look on Canvas
let lookTouchId = null, lastTX = 0, lastTY = 0;
canvas.addEventListener('touchstart', e => {
  if (!gameStarted || productSys.isInspectorOpen()) return;
  const t = e.changedTouches[0];
  lookTouchId = t.identifier; lastTX = t.clientX; lastTY = t.clientY;
}, { passive: true });
canvas.addEventListener('touchmove', e => {
  if (!gameStarted || productSys.isInspectorOpen()) return;
  for (const t of e.changedTouches) {
    if (t.identifier !== lookTouchId) continue;
    const dx = t.clientX - lastTX, dy = t.clientY - lastTY;
    lastTX = t.clientX; lastTY = t.clientY;
    if (camMode === 'drone') droneAngle -= dx * 0.007;
    else {
      player.yaw -= dx * 0.006;
      player.pitch = Math.max(-0.6, Math.min(0.5, player.pitch - dy * 0.0045));
    }
  }
}, { passive: true });
canvas.addEventListener('touchend', () => { lookTouchId = null; });

const mobileJumpBtn = document.getElementById('jump-btn') || document.getElementById('btn-jump');
if (mobileJumpBtn) {
  mobileJumpBtn.addEventListener('click', () => {
    if (gameStarted && player.onGround) { player.vy = 12.2; player.onGround = false; audio.playJump(); }
  });
}
const mobileInteractBtn = document.getElementById('interact-btn') || document.getElementById('btn-interact');
if (mobileInteractBtn) {
  mobileInteractBtn.addEventListener('click', () => { if (gameStarted) tryInteract(); });
}

// Start Overlay & Audio Mute Button
const startBtn = document.getElementById('start-btn') || document.getElementById('enter-btn');
const startScreen = document.getElementById('start-screen') || document.getElementById('splash') || document.getElementById('intro-overlay');
if (startBtn) {
  startBtn.addEventListener('click', () => {
    audio.init();
    gameStarted = true;
    if (startScreen) startScreen.style.display = 'none';
    setCameraMode('3rd');
    startMission(0);
    showToast('Welcome to Mohalla Mart 2.0 · WASD to move, Click SKUs to inspect');
  });
} else {
  // Auto-start if no splash button exists
  gameStarted = true;
  startMission(0);
}

const muteBtn = document.getElementById('mute-btn');
if (muteBtn) {
  muteBtn.addEventListener('click', e => {
    audio.init();
    const muted = audio.toggleMute();
    e.currentTarget.classList.toggle('active', !muted);
    showToast(muted ? 'Store Audio Muted' : 'Store Audio ON');
  });
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================================
// 7. MAIN ANIMATION LOOP
// =========================================================================
const clock = new THREE.Clock();
const tmpVec = new THREE.Vector3();
const basketWorldPos = new THREE.Vector3();
const targetCamPos = new THREE.Vector3();
const targetLookAt = new THREE.Vector3();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // --- Player Movement & Physics ---
  let isMoving = false;
  let isRunning = false;

  if (gameStarted && !productSys.isInspectorOpen()) {
    let forward = 0, strafe = 0;
    if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) strafe += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) strafe -= 1;

    if (Math.abs(joyInput.x) > 0.08 || Math.abs(joyInput.y) > 0.08) {
      strafe += joyInput.x;
      forward -= joyInput.y;
    }

    const len = Math.hypot(forward, strafe);
    if (len > 0.01) {
      isMoving = true;
      isRunning = !!(keys['ShiftLeft'] || keys['ShiftRight']);
      forward /= Math.max(1, len);
      strafe /= Math.max(1, len);

      if (tourActive) { tourActive = false; setCameraMode('3rd'); }

      const speed = isRunning ? 15.0 : 9.2;
      const refYaw = camMode === 'drone' ? droneAngle : player.yaw;
      const moveX = (-Math.sin(refYaw) * forward + Math.cos(refYaw) * strafe) * speed * dt;
      const moveZ = (-Math.cos(refYaw) * forward - Math.sin(refYaw) * strafe) * speed * dt;

      if (camMode === 'drone') {
        player.yaw = Math.atan2(-moveX, -moveZ);
      }

      const resolved = resolveCollision(player.x + moveX, player.z + moveZ);
      player.x = resolved.x;
      player.z = resolved.z;

      if (player.onGround) {
        player.stepTimer -= dt * (isRunning ? 1.55 : 1.0);
        if (player.stepTimer <= 0) {
          audio.playStep();
          player.stepTimer = 0.42;
        }
      }
    }

    // Gravity & Jump
    if (!player.onGround || player.y > 0) {
      player.vy -= 32.0 * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
        player.onGround = true;
      }
    }

    // Combo Timer Decay
    if (comboTimer > 0) {
      comboTimer = Math.max(0, comboTimer - dt);
      if (comboBarFill) comboBarFill.style.width = `${(comboTimer / COMBO_MAX) * 100}%`;
      if (comboTimer === 0 && combo > 1) {
        combo = 1;
        updateScoreUI();
      }
    }
  }

  // --- Pulse Mission & Checkout Floor Rings ---
  const ringPulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
  activeTargets.forEach(t => {
    if (!t.done && t.ring) t.ring.scale.setScalar(ringPulse);
  });
  if (goldenPick && !goldenPick.taken && goldenPick.ring) {
    goldenPick.ring.scale.setScalar(1 + Math.sin(elapsed * 6.5) * 0.12);
    goldenPick.ring.rotation.z = elapsed * 1.4;
  }
  if (checkoutRing.visible) checkoutRing.scale.setScalar(ringPulse);

  // --- Animate Flying Picked Items into Player Basket ---
  const basket = charSys.getPlayerBasket?.();
  if (basket) basket.getWorldPosition(basketWorldPos);
  else basketWorldPos.set(player.x, player.y + 3.2, player.z);

  for (let i = flyingItems.length - 1; i >= 0; i--) {
    const f = flyingItems[i];
    f.t += dt * 2.4;
    if (f.t >= 1) {
      scene.remove(f.mesh);
      f.mesh.geometry.dispose();
      f.mesh.material.dispose();
      if (basket) {
        const count = basket.children.length - 1;
        const mini = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.24, 0.24),
          new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.45 })
        );
        mini.position.set(((count % 3) - 1) * 0.22, 0.18 + Math.floor(count / 3) * 0.2, 0);
        basket.add(mini);
      }
      flyingItems.splice(i, 1);
    } else {
      f.mesh.position.lerpVectors(f.start, basketWorldPos, f.t);
      f.mesh.position.y += Math.sin(f.t * Math.PI) * 3.4;
      f.mesh.rotation.x += dt * 6;
      f.mesh.rotation.y += dt * 8;
    }
  }

  // --- Smoothly Animate Cooler / Fridge Doors ---
  const doors = world.fridgeDoors || [];
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    if (d.pivot && d.targetAngle !== undefined) {
      d.pivot.rotation.y += (d.targetAngle - d.pivot.rotation.y) * Math.min(1, dt * 8);
    }
  }

  // --- Update Modular Subsystems (Characters, World Traffic/Mist, Product Inspector) ---
  charSys.update?.(dt, player, isMoving, isRunning, camMode);
  world.update?.(dt, elapsed, player);
  productSys.update?.(dt, elapsed);
  updateInteractPrompt();

  // --- Camera Rig ---
  if (tourActive) {
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  } else if (camMode === '1st') {
    const bob = isMoving && player.onGround ? Math.sin(elapsed * (isRunning ? 14 : 9.5)) * 0.12 : 0;
    const eyeY = player.y + 5.2 + bob;
    targetCamPos.set(player.x, eyeY, player.z);
    targetLookAt.set(
      player.x - Math.sin(player.yaw) * Math.cos(player.pitch) * 10,
      eyeY + Math.sin(player.pitch) * 10,
      player.z - Math.cos(player.yaw) * Math.cos(player.pitch) * 10
    );
    smoothCamPos.lerp(targetCamPos, 0.35);
    smoothLookAt.lerp(targetLookAt, 0.35);
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  } else if (camMode === '3rd') {
    const backDist = 11.5;
    targetCamPos.set(
      player.x + Math.sin(player.yaw) * backDist,
      player.y + 7.2 - player.pitch * 4.5,
      player.z + Math.cos(player.yaw) * backDist
    );
    targetLookAt.set(
      player.x - Math.sin(player.yaw) * 4.5,
      player.y + 3.8 + player.pitch * 3.0,
      player.z - Math.cos(player.yaw) * 4.5
    );
    smoothCamPos.lerp(targetCamPos, 0.12);
    smoothLookAt.lerp(targetLookAt, 0.14);
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  } else {
    // Drone / Attract Overview
    if (!gameStarted) droneAngle += dt * 0.14;
    const cx = 15, cz = -19;
    targetCamPos.set(
      cx + Math.sin(droneAngle) * droneDist,
      droneDist * 0.72,
      cz + Math.cos(droneAngle) * droneDist
    );
    targetLookAt.set(cx, 2, cz);
    smoothCamPos.lerp(targetCamPos, 0.08);
    smoothLookAt.lerp(targetLookAt, 0.08);
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  }

  // --- Project 3D Spec Overlay Pins to Screen ---
  if (specMode) {
    const hw = window.innerWidth * 0.5, hh = window.innerHeight * 0.5;
    for (let i = 0; i < specPinEls.length; i++) {
      const p = specPinEls[i];
      tmpVec.set(p.x, p.y ?? 6.5, p.z).project(camera);
      if (tmpVec.z > 1) {
        p.el.style.opacity = '0';
      } else {
        p.el.style.opacity = '1';
        p.el.style.left = (tmpVec.x * hw + hw) + 'px';
        p.el.style.top = (-tmpVec.y * hh + hh) + 'px';
      }
    }
  }

  // --- Render Frame ---
  if (bloomEnabled) composer.render();
  else renderer.render(scene, camera);
}

animate();