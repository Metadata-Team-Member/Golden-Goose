import * as THREE from "three";
import { createGoldenGoose, createSanctuaryProps } from "./models.js";

const MAX_VAULT_EGGS = 40;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Precompute neat layered positions for golden eggs stacked inside the vault.
 */
function buildVaultEggPositions(count) {
  const positions = [];
  const layers = [
    { y: 0.48, rings: [{ r: 0, n: 1 }, { r: 0.44, n: 6 }, { r: 0.84, n: 10 }] },
    { y: 0.90, rings: [{ r: 0, n: 1 }, { r: 0.42, n: 6 }, { r: 0.80, n: 9 }] },
    { y: 1.32, rings: [{ r: 0, n: 1 }, { r: 0.40, n: 6 }] },
  ];
  for (const layer of layers) {
    for (const ring of layer.rings) {
      for (let i = 0; i < ring.n; i++) {
        if (positions.length >= count) return positions;
        const a = (i / ring.n) * Math.PI * 2 + layer.y * 1.1;
        positions.push({
          x: Math.cos(a) * ring.r,
          y: layer.y,
          z: Math.sin(a) * ring.r,
          rx: Math.sin(a) * 0.16,
          rz: Math.cos(a) * 0.16,
        });
      }
    }
  }
  return positions;
}

export function createSceneController(canvas, viewportEl) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, 16 / 8.3, 0.1, 80);
  const target = new THREE.Vector3(0.35, 1.15, 0.0);

  // Orbit state (relative to default camera angles)
  const orbit = {
    yaw: 0.0,
    pitch: 0.0,
    zoom: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  };

  // --- Lighting rig ---
  const hemiLight = new THREE.HemisphereLight(0xd9e8ff, 0x26354d, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.25);
  keyLight.position.set(5.5, 9.2, 6.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7ac7ff, 0.9);
  rimLight.position.set(-6.5, 5.2, -5.8);
  scene.add(rimLight);

  const vaultGlow = new THREE.PointLight(0xffcb52, 2.4, 7.5, 1.6);
  vaultGlow.position.set(2.95, 1.75, 0.8);
  scene.add(vaultGlow);

  const gooseGlow = new THREE.PointLight(0xffe08a, 1.5, 6.5, 1.5);
  gooseGlow.position.set(-0.55, 2.1, 0.85);
  scene.add(gooseGlow);

  // --- World Props & Hero Goose ---
  const props = createSanctuaryProps();
  scene.add(props.group);

  const mainStageGroup = new THREE.Group();
  // Move sanctuary elements that hide during Act 5 comparison into mainStageGroup?
  // Even simpler: keep props.group visible, and slide compareGroup up in front while main goose steps gently back!
  const goose = createGoldenGoose();
  goose.root.position.set(-0.65, 0.28, 0.15);
  goose.root.rotation.y = -0.22;
  props.group.add(goose.root);

  // --- Pool of stacked golden eggs in vault ---
  const eggPositions = buildVaultEggPositions(MAX_VAULT_EGGS);
  const vaultEggs = [];
  for (let i = 0; i < MAX_VAULT_EGGS; i++) {
    const mesh = new THREE.Mesh(props.eggGeo, props.goldEggMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    const p = eggPositions[i];
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.set(p.rx, 0, p.rz);
    props.vaultGroup.add(mesh);
    vaultEggs.push(mesh);
  }

  // Rolling egg along the chute
  const rollingEgg = new THREE.Mesh(props.eggGeo, props.goldEggMat);
  rollingEgg.castShadow = true;
  rollingEgg.visible = false;
  props.group.add(rollingEgg);

  // --- Golden Sparkles (thriving mood) ---
  const sparkleCount = 26;
  const sparkleMeshes = [];
  const sparkleGeo = new THREE.OctahedronGeometry(0.065, 0);
  const sparkleMat = new THREE.MeshStandardMaterial({
    color: 0xffe999,
    emissive: 0xf5c542,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  for (let i = 0; i < sparkleCount; i++) {
    const s = new THREE.Mesh(sparkleGeo, sparkleMat);
    props.group.add(s);
    sparkleMeshes.push({
      mesh: s,
      angle: (i / sparkleCount) * Math.PI * 2,
      radius: 0.85 + (i % 5) * 0.26,
      speed: 0.55 + (i % 4) * 0.22,
      phase: (i * 1.37) % (Math.PI * 2),
      atVault: i % 3 === 0,
    });
  }

  // --- Stress Steam Puffs (overdrive / collapse mood) ---
  const steamCount = 12;
  const steamMeshes = [];
  const steamGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xb8c6db,
    roughness: 0.95,
    transparent: true,
    opacity: 0.55,
  });
  for (let i = 0; i < steamCount; i++) {
    const m = new THREE.Mesh(steamGeo, steamMat);
    m.visible = false;
    props.group.add(m);
    steamMeshes.push({ mesh: m, seed: i / steamCount });
  }

  // --- Pointer Orbit & Zoom ---
  function onPointerDown(e) {
    if (e.button !== 0) return;
    orbit.dragging = true;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!orbit.dragging) return;
    const dx = e.clientX - orbit.lastX;
    const dy = e.clientY - orbit.lastY;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    orbit.yaw = THREE.MathUtils.clamp(orbit.yaw - dx * 0.006, -0.95, 0.95);
    orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.0045, -0.32, 0.42);
  }
  function onPointerUp(e) {
    orbit.dragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }
  function onWheel(e) {
    e.preventDefault();
    orbit.zoom = THREE.MathUtils.clamp(orbit.zoom + e.deltaY * 0.0008, 0.72, 1.38);
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  function resetCamera() {
    orbit.yaw = 0;
    orbit.pitch = 0;
    orbit.zoom = 1.0;
  }

  function resize() {
    const w = viewportEl.clientWidth || 960;
    const h = viewportEl.clientHeight || 500;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const healthyPlumage = new THREE.Color(0xfff5db);
  const stressedPlumage = new THREE.Color(0xdcc9a8);
  const collapsedPlumage = new THREE.Color(0x7c8696);

  const healthyGold = new THREE.Color(0xf7c948);
  const collapsedGold = new THREE.Color(0x6d6a5e);

  const warmKeyColor = new THREE.Color(0xfff1d6);
  const overdriveKeyColor = new THREE.Color(0xffb566);
  const collapseKeyColor = new THREE.Color(0x88a8d8);

  const lushLeafColor = new THREE.Color(0x46c27e);
  const wiltedLeafColor = new THREE.Color(0x7a7358);

  const activeKeyColor = new THREE.Color();

  /**
   * Render one frame for the given deterministic story state.
   */
  function render(state) {
    const sec = state.timeMs * 0.001;

    // 1. Lighting mood
    activeKeyColor.copy(warmKeyColor);
    if (state.overdriveMix > 0) {
      activeKeyColor.lerp(overdriveKeyColor, state.overdriveMix * 0.85);
    }
    if (state.collapseMix > 0) {
      activeKeyColor.lerp(collapseKeyColor, state.collapseMix * 0.9);
    }
    keyLight.color.copy(activeKeyColor);
    keyLight.intensity = lerp(2.25, 1.15, state.collapseMix) + state.overdriveMix * 0.25;
    vaultGlow.intensity = lerp(2.5, 0.35, state.collapseMix) * (state.eggs > 0 ? 1 : 0.2);
    gooseGlow.intensity = lerp(1.65, 0.1, state.collapseMix);

    // 2. Goose expression & body animation
    const stress = state.overdriveMix;
    const dead = state.collapseMix;

    goose.plumageMat.color.copy(healthyPlumage);
    if (stress > 0) goose.plumageMat.color.lerp(stressedPlumage, stress);
    if (dead > 0) goose.plumageMat.color.lerp(collapsedPlumage, dead);
    goose.plumageMat.emissiveIntensity = lerp(0.18, 0.0, Math.max(stress * 0.5, dead));

    goose.goldTrimMat.color.copy(healthyGold).lerp(collapsedGold, dead);
    goose.goldTrimMat.emissiveIntensity = lerp(0.22, 0.0, dead);

    // Breathing + gentle lay bounce or frantic shake or slumped stillness
    const breathe = Math.sin(sec * 2.4) * 0.03 * (1 - dead);
    const tremor = stress * Math.sin(sec * 36) * 0.045 * (1 - dead);
    const layHop = state.layPulse * 0.14 * (1 - dead);
    goose.bodyGroup.position.set(tremor, breathe + layHop - dead * 0.14, 0);
    goose.bodyGroup.rotation.z = -dead * 0.26 + stress * Math.sin(sec * 24) * 0.05;

    // Neck & head posture
    goose.neckPivot.rotation.z =
      Math.sin(sec * 1.8) * 0.05 * (1 - dead)
      - stress * 0.28
      - dead * 0.88;
    goose.headGroup.rotation.y = Math.sin(sec * 1.2) * 0.14 * (1 - dead);
    goose.headGroup.rotation.z = dead * 0.35 + stress * Math.sin(sec * 18) * 0.08;

    // Wings: gentle rustle when happy/laying, rapid flutter under overdrive, drooping when collapsed
    const happyFlap = Math.sin(sec * 4.5) * 0.06 + state.layPulse * 0.38;
    const stressFlap = stress * Math.sin(sec * 28) * 0.42;
    const wingLift = (1 - dead) * (happyFlap + stressFlap) - dead * 0.45;
    goose.leftWing.rotation.x = -wingLift;
    goose.rightWing.rotation.x = wingLift;

    // Eyelids: natural periodic blink when happy, wide-open when stressed, closed when collapsed
    const blinkCycle = (sec % 4.2);
    const blink = blinkCycle > 4.04 ? Math.sin(((blinkCycle - 4.04) / 0.16) * Math.PI) : 0;
    const lidClose = dead > 0.2 ? lerp(0.0, 0.92, dead) : stress > 0.25 ? -0.18 : blink * 0.85;
    for (const lid of goose.eyelids) {
      lid.rotation.x = -0.82 + lidClose * 0.95;
    }

    // 3. Care station (water vibrancy + plant health)
    props.leafMat.color.copy(wiltedLeafColor).lerp(lushLeafColor, state.careLevel);
    props.waterMat.opacity = lerp(0.22, 0.92, state.careLevel);
    props.waterMat.emissiveIntensity = lerp(0.05, 0.48, state.careLevel);
    for (const foliage of props.plants) {
      const s = lerp(0.55, 1.0, state.careLevel);
      foliage.scale.set(s, s, s);
      foliage.rotation.z = lerp(0.32, 0, state.careLevel);
    }

    // 4. Extraction throttle needle (0 -> far left, 1x -> lower left, 10x -> far right)
    const normalizedRate = Math.min(1, state.rate / 10);
    const needleAngle = THREE.MathUtils.degToRad(120 - normalizedRate * 240);
    props.needlePivot.rotation.z = needleAngle;
    props.dialFaceMat.emissiveIntensity = 0.25 + state.overdriveMix * 0.75;

    // 5. Overhead squeeze press (kept well above frame when inactive or in comparison)
    props.pressGroup.position.y = lerp(6.6, 2.35, state.pressDrop);
    props.pressGroup.visible = state.pressDrop > 0.01 && state.compareMix < 0.2;

    // 6. Stacked golden eggs in vault
    const visibleEggs = Math.min(MAX_VAULT_EGGS, state.eggs);
    for (let i = 0; i < MAX_VAULT_EGGS; i++) {
      vaultEggs[i].visible = i < visibleEggs;
    }

    // 7. Rolling egg on chute
    if (state.eggTravel >= 0 && state.compareMix < 0.5) {
      rollingEgg.visible = true;
      const pt = props.chuteCurve.getPointAt(Math.min(0.999, Math.max(0, state.eggTravel)));
      rollingEgg.position.set(pt.x, pt.y + 0.18, pt.z);
      rollingEgg.rotation.z = -state.eggTravel * Math.PI * 3.5;
    } else {
      rollingEgg.visible = false;
    }

    // 8. Golden sparkles when healthy & thriving
    const sparkleStrength = Math.max(0, (state.capability - 50) / 50) * (1 - state.overdriveMix * 0.7);
    for (const sp of sparkleMeshes) {
      sp.mesh.visible = sparkleStrength > 0.05 && state.compareMix < 0.5;
      if (!sp.mesh.visible) continue;
      const a = sp.angle + sec * sp.speed;
      const cx = sp.atVault ? 2.95 : -0.65;
      const cz = sp.atVault ? 0.12 : 0.15;
      sp.mesh.position.set(
        cx + Math.cos(a) * sp.radius,
        0.95 + ((sec * 0.45 + sp.phase) % 2.1),
        cz + Math.sin(a) * sp.radius
      );
      const pulse = (0.55 + 0.45 * Math.sin(sec * 4.5 + sp.phase)) * sparkleStrength;
      sp.mesh.scale.setScalar(pulse);
      sp.mesh.rotation.y = sec * 2.1;
    }

    // 9. Stress steam puffs during overdrive/collapse
    const steamStrength = Math.max(state.overdriveMix, state.collapseMix * 0.65);
    for (const st of steamMeshes) {
      st.mesh.visible = steamStrength > 0.15 && state.compareMix < 0.4;
      if (!st.mesh.visible) continue;
      const life = (sec * 0.85 + st.seed) % 1;
      st.mesh.position.set(
        -0.65 + Math.sin(life * 6 + st.seed * 12) * 0.42,
        1.45 + life * 1.9,
        0.15 + Math.cos(life * 5 + st.seed * 10) * 0.35
      );
      const sc = (0.4 + life * 1.15) * steamStrength * (1 - life * 0.6);
      st.mesh.scale.setScalar(Math.max(0.01, sc));
    }

    // 10. Act 5 side-by-side comparison diorama
    const cm = state.compareMix;
    props.compareGroup.visible = cm > 0.01;
    props.compareGroup.position.y = lerp(-4.5, 0.0, cm);
    // Gently recede main sanctuary props during comparison so both columns shine clearly
    const mainFadeY = lerp(0, -4.2, cm);
    goose.root.position.y = 0.28 + mainFadeY;
    props.nestGroup.position.y = mainFadeY;
    props.careGroup.position.y = mainFadeY;
    props.vaultGroup.position.y = mainFadeY;
    props.chuteGroup.position.y = mainFadeY;
    props.chuteGroup.visible = cm < 0.85;

    // 11. Camera choreography + user orbit offset
    const baseDist = lerp(11.3, 12.1, cm) * orbit.zoom;
    const baseYaw = Math.sin(sec * 0.14) * 0.08 + orbit.yaw;
    const basePitch = lerp(0.34, 0.28, cm) + orbit.pitch;

    target.set(lerp(0.32, 0.0, cm), lerp(1.18, 1.55, cm), 0.05);
    camera.position.set(
      target.x + Math.sin(baseYaw) * Math.cos(basePitch) * baseDist,
      target.y + Math.sin(basePitch) * baseDist,
      target.z + Math.cos(baseYaw) * Math.cos(basePitch) * baseDist
    );
    camera.lookAt(target);

    renderer.render(scene, camera);
  }

  resize();
  viewportEl.classList.remove("loading");

  return { render, resize, resetCamera };
}
