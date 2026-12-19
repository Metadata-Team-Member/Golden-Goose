import * as THREE from "three";

/**
 * Create a smooth ovoid golden egg geometry via LatheGeometry.
 */
export function createEggGeometry(radius = 0.22, height = 0.31) {
  const pts = [];
  const segs = 20;
  for (let i = 0; i <= segs; i++) {
    const v = i / segs; // 0 = bottom, 1 = top
    const angle = v * Math.PI;
    // Asymmetric egg taper: fuller at bottom, gently narrower at top
    const taper = 1.0 - 0.16 * Math.pow(v, 1.6);
    const r = Math.sin(angle) * radius * taper;
    const y = (v - 0.5) * height * 2;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build the sculpted, articulated 3D Golden Goose.
 */
export function createGoldenGoose() {
  const root = new THREE.Group();

  const plumageMat = new THREE.MeshStandardMaterial({
    color: 0xfff5db,
    roughness: 0.42,
    metalness: 0.14,
    emissive: 0x3b2a08,
    emissiveIntensity: 0.16,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf7c948,
    roughness: 0.25,
    metalness: 0.72,
    emissive: 0x5c3d04,
    emissiveIntensity: 0.18,
  });

  const beakMat = new THREE.MeshStandardMaterial({
    color: 0xe8832a,
    roughness: 0.36,
    metalness: 0.08,
  });

  const eyeScleraMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
  });

  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x101726,
    roughness: 0.08,
    metalness: 0.2,
  });

  const eyelidMat = new THREE.MeshStandardMaterial({
    color: 0xe6d7b6,
    roughness: 0.55,
  });

  // Body pivot for breathing / stress trembling / slump
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Sculpted plump goose body using scaled sphere + breast/tail lathe
  const bodyGeo = new THREE.SphereGeometry(0.72, 28, 22);
  bodyGeo.scale(1.26, 0.86, 0.92);
  const bodyMesh = new THREE.Mesh(bodyGeo, plumageMat);
  bodyMesh.position.set(0, 0.62, 0);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Golden breast sheen crest
  const chestGeo = new THREE.SphereGeometry(0.54, 20, 16);
  chestGeo.scale(0.85, 0.72, 0.78);
  const chestMesh = new THREE.Mesh(chestGeo, goldTrimMat);
  chestMesh.position.set(0.46, 0.56, 0);
  bodyGroup.add(chestMesh);

  // Sculpted tail feathers (3 layered fans)
  const tailGroup = new THREE.Group();
  tailGroup.position.set(-0.78, 0.72, 0);
  for (let i = -1; i <= 1; i++) {
    const featherGeo = new THREE.ConeGeometry(0.19, 0.62, 12);
    featherGeo.scale(1, 1, 0.42);
    const feather = new THREE.Mesh(featherGeo, i === 0 ? goldTrimMat : plumageMat);
    feather.rotation.z = Math.PI * 0.36;
    feather.rotation.y = i * 0.22;
    feather.position.set(-0.14, 0.08, i * 0.14);
    feather.castShadow = true;
    tailGroup.add(feather);
  }
  bodyGroup.add(tailGroup);

  // Articulated Wings (left & right)
  function makeWing(side) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(0.08, 0.74, side * 0.56);

    const wingGeo = new THREE.SphereGeometry(0.56, 20, 16);
    wingGeo.scale(1.28, 0.62, 0.26);
    const mainWing = new THREE.Mesh(wingGeo, plumageMat);
    mainWing.position.set(-0.14, -0.04, side * 0.08);
    mainWing.rotation.y = side * -0.14;
    mainWing.castShadow = true;
    wingPivot.add(mainWing);

    // Golden primary feather accent strip
    const tipGeo = new THREE.SphereGeometry(0.44, 16, 12);
    tipGeo.scale(1.25, 0.38, 0.16);
    const tipWing = new THREE.Mesh(tipGeo, goldTrimMat);
    tipWing.position.set(-0.28, -0.12, side * 0.14);
    tipWing.rotation.y = side * -0.18;
    wingPivot.add(tipWing);

    return wingPivot;
  }

  const leftWing = makeWing(1);
  const rightWing = makeWing(-1);
  bodyGroup.add(leftWing, rightWing);

  // Graceful curved neck + head pivot
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0.62, 0.84, 0);
  bodyGroup.add(neckPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.24, 0.34, 0),
    new THREE.Vector3(0.16, 0.74, 0),
    new THREE.Vector3(0.24, 1.02, 0),
  ]);
  const neckGeo = new THREE.TubeGeometry(neckCurve, 22, 0.205, 16, false);
  const neckMesh = new THREE.Mesh(neckGeo, plumageMat);
  neckMesh.castShadow = true;
  neckPivot.add(neckMesh);

  // Golden collar ring around base of neck (subtle crown/sanctuary motif)
  const collarGeo = new THREE.TorusGeometry(0.25, 0.042, 12, 24);
  const collar = new THREE.Mesh(collarGeo, goldTrimMat);
  collar.position.set(0.18, 0.22, 0);
  collar.rotation.x = Math.PI * 0.5;
  collar.rotation.y = -0.35;
  neckPivot.add(collar);

  // Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0.26, 1.08, 0);
  neckPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.28, 22, 18);
  headGeo.scale(1.12, 0.96, 0.94);
  const headMesh = new THREE.Mesh(headGeo, plumageMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Golden crown feather tuft
  const crestGeo = new THREE.ConeGeometry(0.075, 0.24, 10);
  const crest1 = new THREE.Mesh(crestGeo, goldTrimMat);
  crest1.position.set(-0.04, 0.28, 0);
  crest1.rotation.z = 0.36;
  headGroup.add(crest1);

  const crest2 = new THREE.Mesh(crestGeo, goldTrimMat);
  crest2.scale.set(0.75, 0.75, 0.75);
  crest2.position.set(-0.12, 0.23, 0);
  crest2.rotation.z = 0.68;
  headGroup.add(crest2);

  // Sculpted beak (upper & lower)
  const upperBeakGeo = new THREE.ConeGeometry(0.13, 0.38, 14);
  upperBeakGeo.scale(1, 1, 0.78);
  const upperBeak = new THREE.Mesh(upperBeakGeo, beakMat);
  upperBeak.rotation.z = -Math.PI * 0.5;
  upperBeak.position.set(0.38, -0.01, 0);
  upperBeak.castShadow = true;
  headGroup.add(upperBeak);

  const lowerBeakGeo = new THREE.ConeGeometry(0.095, 0.28, 12);
  lowerBeakGeo.scale(1, 1, 0.72);
  const lowerBeak = new THREE.Mesh(lowerBeakGeo, beakMat);
  lowerBeak.rotation.z = -Math.PI * 0.54;
  lowerBeak.position.set(0.33, -0.09, 0);
  headGroup.add(lowerBeak);

  // Expressive Eyes with eyelids
  const eyelids = [];
  for (const side of [1, -1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0.12, 0.06, side * 0.22);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), eyeScleraMat);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), eyePupilMat);
    pupil.position.set(0.036, 0.005, side * 0.025);
    eyeGroup.add(pupil);

    // Specular sparkle catchlight
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeScleraMat);
    glint.position.set(0.065, 0.026, side * 0.042);
    eyeGroup.add(glint);

    // Eyelid hemisphere
    const lidGeo = new THREE.SphereGeometry(0.078, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const lid = new THREE.Mesh(lidGeo, eyelidMat);
    lid.rotation.x = -0.7;
    eyeGroup.add(lid);
    eyelids.push(lid);

    headGroup.add(eyeGroup);
  }

  // Webbed feet tucked on the nest
  for (const side of [1, -1]) {
    const footGeo = new THREE.CylinderGeometry(0.14, 0.19, 0.06, 6);
    footGeo.scale(1.4, 1, 0.9);
    const foot = new THREE.Mesh(footGeo, beakMat);
    foot.position.set(0.16, 0.05, side * 0.34);
    bodyGroup.add(foot);
  }

  return {
    root,
    bodyGroup,
    neckPivot,
    headGroup,
    leftWing,
    rightWing,
    tailGroup,
    eyelids,
    plumageMat,
    goldTrimMat,
  };
}

/**
 * Build the woven straw nest, sanctuary plinth, care station, chute, vault, throttle, and press.
 */
export function createSanctuaryProps() {
  const group = new THREE.Group();

  // Main sanctuary circular plinth (dark slate + warm oak deck + brass ring)
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x18253d, roughness: 0.72, metalness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.68, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a938, roughness: 0.3, metalness: 0.78 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x26344a, roughness: 0.45, metalness: 0.62 });

  const plinthLower = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.65, 0.46, 48), baseMat);
  plinthLower.position.y = -0.45;
  plinthLower.receiveShadow = true;
  group.add(plinthLower);

  const plinthDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 5.1, 0.22, 48), woodMat);
  plinthDeck.position.y = -0.11;
  plinthDeck.receiveShadow = true;
  group.add(plinthDeck);

  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(5.02, 0.075, 12, 64), brassMat);
  brassRim.rotation.x = Math.PI * 0.5;
  brassRim.position.y = -0.02;
  group.add(brassRim);

  // --- Woven Golden-Straw Nest (centre-left) ---
  const nestGroup = new THREE.Group();
  nestGroup.position.set(-0.65, 0.0, 0.15);
  group.add(nestGroup);

  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xc99a44,
    roughness: 0.85,
    metalness: 0.05,
  });

  const nestPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.95, 0.02),
    new THREE.Vector2(1.26, 0.22),
    new THREE.Vector2(1.36, 0.48),
    new THREE.Vector2(1.18, 0.56),
    new THREE.Vector2(0.95, 0.28),
    new THREE.Vector2(0.01, 0.16),
  ];
  const nestBowl = new THREE.Mesh(new THREE.LatheGeometry(nestPts, 28), strawMat);
  nestBowl.castShadow = true;
  nestBowl.receiveShadow = true;
  nestGroup.add(nestBowl);

  // Woven rim rings
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.24 - i * 0.04, 0.095, 10, 28),
      strawMat
    );
    ring.rotation.x = Math.PI * 0.5 + (i - 1) * 0.04;
    ring.position.y = 0.24 + i * 0.13;
    ring.castShadow = true;
    nestGroup.add(ring);
  }

  // --- Care Station (left side: water trough, seed bowl, lush garden planters) ---
  const careGroup = new THREE.Group();
  careGroup.position.set(-3.05, 0.0, 0.45);
  group.add(careGroup);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b8ea8, roughness: 0.78 });
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.78), stoneMat);
  trough.position.set(0, 0.21, 0.35);
  trough.castShadow = true;
  trough.receiveShadow = true;
  careGroup.add(trough);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x45d1e8,
    roughness: 0.12,
    metalness: 0.25,
    emissive: 0x10556e,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.9,
  });
  const waterSurface = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.62), waterMat);
  waterSurface.position.set(0, 0.41, 0.35);
  careGroup.add(waterSurface);

  // Seed bowl
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0x3a6a8a, roughness: 0.45 });
  const seedBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.24, 18), bowlMat);
  seedBowl.position.set(0.35, 0.12, -0.58);
  seedBowl.castShadow = true;
  careGroup.add(seedBowl);

  const seedsMat = new THREE.MeshStandardMaterial({ color: 0xe6be5c, roughness: 0.8 });
  const seedMound = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), seedsMat);
  seedMound.position.set(0.35, 0.22, -0.58);
  careGroup.add(seedMound);

  // Two stylised garden planters whose foliage responds to careLevel
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x46c27e,
    roughness: 0.58,
    emissive: 0x0e3b22,
    emissiveIntensity: 0.2,
  });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb86544, roughness: 0.7 });
  const plants = [];

  for (const [px, pz, scale] of [[-0.55, -0.95, 1.0], [0.55, 1.25, 0.82]]) {
    const planter = new THREE.Group();
    planter.position.set(px, 0, pz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * scale, 0.24 * scale, 0.42 * scale, 14), potMat);
    pot.position.y = 0.21 * scale;
    pot.castShadow = true;
    planter.add(pot);

    const foliage = new THREE.Group();
    foliage.position.y = 0.42 * scale;
    for (let j = 0; j < 5; j++) {
      const angle = (j / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24 * scale, 12, 10), leafMat);
      leaf.scale.set(0.75, 1.35, 0.75);
      leaf.position.set(Math.cos(angle) * 0.16 * scale, 0.18 * scale + (j % 2) * 0.1 * scale, Math.sin(angle) * 0.16 * scale);
      leaf.castShadow = true;
      foliage.add(leaf);
    }
    planter.add(foliage);
    careGroup.add(planter);
    plants.push(foliage);
  }

  // --- Curved Golden Egg Chute (nest -> vault) ---
  const chuteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 0.62, 0.15),
    new THREE.Vector3(1.18, 0.56, 0.22),
    new THREE.Vector3(1.92, 0.44, 0.16),
    new THREE.Vector3(2.65, 0.58, 0.1),
  ]);

  const chuteGroup = new THREE.Group();
  group.add(chuteGroup);

  const railOffset = 0.16;
  for (const dz of [-railOffset, railOffset]) {
    const shifted = chuteCurve.getPoints(20).map((p) => new THREE.Vector3(p.x, p.y, p.z + dz));
    const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shifted), 24, 0.036, 10, false);
    const rail = new THREE.Mesh(railGeo, brassMat);
    rail.castShadow = true;
    chuteGroup.add(rail);
  }

  // Chute support posts
  for (const [sx, sy] of [[1.18, 0.52], [1.92, 0.40]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, sy, 10), darkMetalMat);
    post.position.set(sx, sy * 0.5, 0.18);
    chuteGroup.add(post);
  }

  // --- Compounding Value Vault / Glass Basket (right side) ---
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(2.95, 0.0, 0.12);
  group.add(vaultGroup);

  const vaultBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.26, 24), darkMetalMat);
  vaultBase.position.y = 0.13;
  vaultBase.receiveShadow = true;
  vaultGroup.add(vaultBase);

  const vaultRimBottom = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 10, 32), brassMat);
  vaultRimBottom.rotation.x = Math.PI * 0.5;
  vaultRimBottom.position.y = 0.26;
  vaultGroup.add(vaultRimBottom);

  const vaultRimTop = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 10, 32), brassMat);
  vaultRimTop.rotation.x = Math.PI * 0.5;
  vaultRimTop.position.y = 1.98;
  vaultGroup.add(vaultRimTop);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9eeff,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.62,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const vaultWall = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.72, 28, 1, true), glassMat);
  vaultWall.position.y = 1.12;
  vaultGroup.add(vaultWall);

  // Brass vertical ribs on vault
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.72, 8), brassMat);
    rib.position.set(Math.cos(a) * 1.16, 1.12, Math.sin(a) * 1.16);
    vaultGroup.add(rib);
  }

  // --- Extraction Throttle Gauge (back-centre) ---
  const throttleGroup = new THREE.Group();
  throttleGroup.position.set(0.35, 0.0, -2.35);
  group.add(throttleGroup);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.35, 0.56), darkMetalMat);
  stand.position.y = 0.675;
  stand.castShadow = true;
  throttleGroup.add(stand);

  const dialBacking = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.14, 32), darkMetalMat);
  dialBacking.rotation.x = Math.PI * 0.5;
  dialBacking.position.set(0, 1.65, 0.16);
  dialBacking.castShadow = true;
  throttleGroup.add(dialBacking);

  const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 12, 36), brassMat);
  dialRing.position.set(0, 1.65, 0.24);
  throttleGroup.add(dialRing);

  const dialFaceMat = new THREE.MeshStandardMaterial({
    color: 0x0f1a2e,
    roughness: 0.4,
    emissive: 0x0c1b33,
    emissiveIntensity: 0.35,
  });
  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), dialFaceMat);
  dialFace.position.set(0, 1.65, 0.235);
  throttleGroup.add(dialFace);

  // Colour-coded + shaped tick segments on dial face (1x teal -> 5x amber -> 10x red)
  const tickColors = [0x4fd1c5, 0x4fd1c5, 0x4fd1c5, 0xf5c542, 0xff9f43, 0xff9f43, 0xff6b6b, 0xff6b6b, 0xff4757];
  for (let i = 0; i < tickColors.length; i++) {
    const a = THREE.MathUtils.degToRad(210 - i * 30);
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.16, 0.03),
      new THREE.MeshStandardMaterial({ color: tickColors[i], emissive: tickColors[i], emissiveIntensity: 0.45 })
    );
    tick.position.set(Math.cos(a) * 0.52, 1.65 + Math.sin(a) * 0.52, 0.25);
    tick.rotation.z = a - Math.PI * 0.5;
    throttleGroup.add(tick);
  }

  // Rotating throttle needle
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 1.65, 0.27);
  const needle = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.58, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe49e, emissiveIntensity: 0.35 })
  );
  needle.position.y = 0.22;
  needlePivot.add(needle);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), brassMat);
  needlePivot.add(hub);
  throttleGroup.add(needlePivot);

  // --- Overhead Squeeze Press (retracts cleanly above nest when inactive) ---
  const pressGroup = new THREE.Group();
  pressGroup.position.set(-0.65, 4.9, 0.15);
  group.add(pressGroup);

  const pressMat = new THREE.MeshStandardMaterial({
    color: 0x3b485e,
    roughness: 0.38,
    metalness: 0.72,
  });
  const warnStripeMat = new THREE.MeshStandardMaterial({
    color: 0xff8c38,
    roughness: 0.35,
    emissive: 0x702400,
    emissiveIntensity: 0.35,
  });

  const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 16), pressMat);
  pistonRod.position.y = 1.25;
  pressGroup.add(pistonRod);

  const pressHead = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 0.32, 24), pressMat);
  pressHead.castShadow = true;
  pressGroup.add(pressHead);

  const pressCollar = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 10, 32), warnStripeMat);
  pressCollar.rotation.x = Math.PI * 0.5;
  pressCollar.position.y = -0.1;
  pressGroup.add(pressCollar);

  // --- Act 5 Side-by-Side Comparison Diorama ---
  const compareGroup = new THREE.Group();
  compareGroup.position.set(0, -4.2, 0.35);
  compareGroup.visible = false;
  group.add(compareGroup);

  const leftColMat = new THREE.MeshStandardMaterial({
    color: 0xb84a4a,
    roughness: 0.45,
    metalness: 0.25,
    emissive: 0x451212,
    emissiveIntensity: 0.3,
  });
  const rightColMat = new THREE.MeshStandardMaterial({
    color: 0xf5c542,
    roughness: 0.25,
    metalness: 0.68,
    emissive: 0x6b4705,
    emissiveIntensity: 0.28,
  });

  // Left: Extract All Now (stalled short pillar at 11 eggs)
  const leftBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.24, 28), darkMetalMat);
  leftBase.position.set(-2.35, 0.12, 0);
  compareGroup.add(leftBase);

  const leftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 1.15, 24), leftColMat);
  leftBar.position.set(-2.35, 0.82, 0);
  leftBar.castShadow = true;
  compareGroup.add(leftBar);

  // Right: Steward & Compound (tall golden pillar at 38+ eggs)
  const rightBase = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.24, 28), darkMetalMat);
  rightBase.position.set(2.35, 0.12, 0);
  compareGroup.add(rightBase);

  const rightBar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 3.25, 24), rightColMat);
  rightBar.position.set(2.35, 1.86, 0);
  rightBar.castShadow = true;
  compareGroup.add(rightBar);

  // Decorative egg stacks on top of both comparison pillars
  const eggGeo = createEggGeometry(0.18, 0.25);
  const goldEggMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    roughness: 0.18,
    metalness: 0.82,
    emissive: 0x6e4a05,
    emissiveIntensity: 0.24,
  });
  const dullEggMat = new THREE.MeshStandardMaterial({
    color: 0x998756,
    roughness: 0.55,
    metalness: 0.35,
  });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const e = new THREE.Mesh(eggGeo, dullEggMat);
    e.position.set(-2.35 + Math.cos(a) * 0.36, 1.62, Math.sin(a) * 0.36);
    e.rotation.z = Math.cos(a) * 0.18;
    compareGroup.add(e);
  }

  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI * 2;
    const r = i === 6 ? 0 : 0.42;
    const y = i === 6 ? 3.92 : 3.72;
    const e = new THREE.Mesh(eggGeo, goldEggMat);
    e.position.set(2.35 + Math.cos(a) * r, y, Math.sin(a) * r);
    e.rotation.z = Math.cos(a) * 0.12;
    compareGroup.add(e);
  }

  return {
    group,
    nestGroup,
    careGroup,
    waterMat,
    leafMat,
    plants,
    chuteCurve,
    chuteGroup,
    vaultGroup,
    needlePivot,
    dialFaceMat,
    pressGroup,
    compareGroup,
    eggGeo,
    goldEggMat,
  };
}
