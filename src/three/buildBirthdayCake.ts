import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';

export interface CandleData {
  id: number;
  group: THREE.Group;
  flameMesh: THREE.Mesh;
  haloSprite: THREE.Sprite;
  light: THREE.PointLight;
  hitProxy: THREE.Mesh;
  isLit: boolean;
  smokeTime: number;
  flickerOffset: number;
}

export interface BirthdayCakeRig {
  root: THREE.Group;
  candles: CandleData[];
  hitProxies: THREE.Mesh[];
  update: (elapsed: number, dt: number) => void;
  extinguishCandle: (index: number) => boolean;
  extinguishAll: () => number;
  relightAll: () => void;
  litCount: () => number;
  dispose: () => void;
}

interface SmokeWisp {
  sprite: THREE.Sprite;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  origin: THREE.Vector3;
}

/**
 * Builds a composite luxury 3-tier 3D birthday cake on a scalloped champagne-gold pedestal stand
 * with pearl bead frosting rims (InstancedMesh), glossy rose-gold chocolate drips, berry/rosebud
 * garnishes, and 7 interactive flickering candles with raycast click proxies and smoke wisps.
 */
export function buildBirthdayCake(textures: ProceduralTextureSet): BirthdayCakeRig {
  const root = new THREE.Group();
  root.name = 'birthday_cake_root';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Contact shadow disc grounded under pedestal
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(6.8, 6.8));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  root.add(shadow);

  // Materials
  const goldStandMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4c76b,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.4,
    }),
  );

  const tierBottomMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b185f, // royal velvet plum
      roughness: 0.68,
      metalness: 0.05,
      sheen: 0.6,
      sheenColor: new THREE.Color(0xc084fc),
    }),
  );

  const tierMidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff8bb4, // blush rose buttercream
      map: textures.frostingSwirl,
      roughness: 0.62,
      metalness: 0.02,
    }),
  );

  const tierTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5fa, // pearl ivory buttercream
      map: textures.frostingSwirl,
      roughness: 0.58,
      metalness: 0.02,
    }),
  );

  const dripMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6a15c,
      roughness: 0.16,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  const pearlMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffeef6,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.9,
      iridescence: 0.6,
    }),
  );

  const candleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.cakeStripes,
      roughness: 0.42,
      metalness: 0.05,
    }),
  );

  // Scalloped gold cake pedestal (LatheGeometry)
  const standProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.45, 0.0),
    new THREE.Vector2(1.42, 0.1),
    new THREE.Vector2(0.85, 0.22),
    new THREE.Vector2(0.32, 0.42),
    new THREE.Vector2(0.28, 0.68),
    new THREE.Vector2(0.55, 0.84),
    new THREE.Vector2(2.35, 0.92),
    new THREE.Vector2(2.42, 1.0),
    new THREE.Vector2(2.34, 1.06),
    new THREE.Vector2(0.0, 1.06),
  ];
  const standGeo = trackGeo(new THREE.LatheGeometry(standProfile, 48));
  const standMesh = new THREE.Mesh(standGeo, goldStandMat);
  standMesh.castShadow = true;
  standMesh.receiveShadow = true;
  root.add(standMesh);

  // Helper to add a cake tier + piped pearl trim ring + subtle glossy drip teardrops
  const tiers = [
    { r: 1.98, h: 1.02, yBase: 1.06, mat: tierBottomMat, pearls: 32, drips: 18 },
    { r: 1.44, h: 0.92, yBase: 2.08, mat: tierMidMat, pearls: 24, drips: 14 },
    { r: 0.96, h: 0.78, yBase: 3.00, mat: tierTopMat, pearls: 18, drips: 10 },
  ];

  // Collect all pearl bead matrices into one InstancedMesh
  const totalPearls = tiers.reduce((acc, t) => acc + t.pearls, 0);
  const pearlGeo = trackGeo(new THREE.SphereGeometry(0.072, 12, 12));
  const pearlInst = new THREE.InstancedMesh(pearlGeo, pearlMat, totalPearls);
  const dummy = new THREE.Object3D();
  let pearlIdx = 0;

  // Drip spheres
  const dripHeadGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const dripStemGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.044, 1, 10));

  for (const t of tiers) {
    const cylGeo = trackGeo(new THREE.CylinderGeometry(t.r, t.r, t.h, 48));
    const mesh = new THREE.Mesh(cylGeo, t.mat);
    mesh.position.y = t.yBase + t.h / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Subtle beveled frosting collar on top edge
    const collarGeo = trackGeo(new THREE.TorusGeometry(t.r - 0.02, 0.055, 12, 48));
    const collar = new THREE.Mesh(collarGeo, dripMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = t.yBase + t.h - 0.01;
    root.add(collar);

    // Pearl beads along base rim of each tier
    for (let i = 0; i < t.pearls; i++) {
      const ang = (i / t.pearls) * Math.PI * 2;
      dummy.position.set(
        Math.cos(ang) * (t.r + 0.03),
        t.yBase + 0.055,
        Math.sin(ang) * (t.r + 0.03),
      );
      const s = 0.92 + (i % 2) * 0.16;
      dummy.scale.set(s, s * 0.9, s);
      dummy.updateMatrix();
      pearlInst.setMatrixAt(pearlIdx++, dummy.matrix);
    }

    // Glossy rose-gold drips running down sides
    for (let i = 0; i < t.drips; i++) {
      const ang = (i / t.drips) * Math.PI * 2 + 0.12;
      const len = 0.18 + ((i * 37) % 100) / 100 * 0.36;
      const x = Math.cos(ang) * (t.r + 0.008);
      const z = Math.sin(ang) * (t.r + 0.008);
      const stem = new THREE.Mesh(dripStemGeo, dripMat);
      stem.scale.set(1, len, 1);
      stem.position.set(x, t.yBase + t.h - len / 2 - 0.02, z);
      root.add(stem);

      const head = new THREE.Mesh(dripHeadGeo, dripMat);
      head.position.set(x, t.yBase + t.h - len - 0.02, z);
      head.scale.set(0.9, 1.15, 0.9);
      root.add(head);
    }
  }
  pearlInst.instanceMatrix.needsUpdate = true;
  pearlInst.computeBoundingSphere();
  root.add(pearlInst);

  // Decorative berry / rosebud garnishes around top outer edge
  const berryGeo = trackGeo(new THREE.SphereGeometry(0.11, 16, 16));
  const berryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe63574,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.85,
    }),
  );
  const topY = 3.78;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    const berry = new THREE.Mesh(berryGeo, berryMat);
    berry.position.set(Math.cos(a) * 0.8, topY + 0.08, Math.sin(a) * 0.8);
    berry.scale.set(1, 0.88, 1);
    root.add(berry);
  }

  // 7 Interactive striped candles arranged on the top tier (1 center + 6 ring)
  const candles: CandleData[] = [];
  const hitProxies: THREE.Mesh[] = [];
  const smokeWisps: SmokeWisp[] = [];

  const candlePositions: [number, number, number][] = [[0, topY, 0]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    candlePositions.push([Math.cos(a) * 0.52, topY, Math.sin(a) * 0.52]);
  }

  const holderGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.085, 0.07, 14));
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.62, 16));
  const wickGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6));
  const wickMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1a1216 }));

  // Teardrop flame via LatheGeometry
  const flamePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.052, 0.04),
    new THREE.Vector2(0.058, 0.1),
    new THREE.Vector2(0.036, 0.18),
    new THREE.Vector2(0.012, 0.25),
    new THREE.Vector2(0.0, 0.29),
  ];
  const flameGeo = trackGeo(new THREE.LatheGeometry(flamePts, 16));
  const proxyGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 1.15, 10));
  const proxyMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));

  candlePositions.forEach(([cx, cy, cz], idx) => {
    const cGroup = new THREE.Group();
    const tallScale = idx === 0 ? 1.18 : 0.96 + (idx % 2) * 0.08;
    cGroup.position.set(cx, cy, cz);

    const holder = new THREE.Mesh(holderGeo, goldStandMat);
    holder.position.y = 0.035;
    cGroup.add(holder);

    const wax = new THREE.Mesh(bodyGeo, candleMat);
    wax.scale.y = tallScale;
    wax.position.y = 0.06 + (0.62 * tallScale) / 2;
    wax.castShadow = true;
    cGroup.add(wax);

    const wickY = 0.06 + 0.62 * tallScale;
    const wick = new THREE.Mesh(wickGeo, wickMat);
    wick.position.y = wickY + 0.04;
    cGroup.add(wick);

    const flameMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd56a,
        transparent: true,
        opacity: 0.96,
      }),
    );
    const flameMesh = new THREE.Mesh(flameGeo, flameMat);
    flameMesh.position.y = wickY + 0.07;
    cGroup.add(flameMesh);

    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xffae52,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.position.y = wickY + 0.21;
    haloSprite.scale.set(0.75, 0.85, 1);
    cGroup.add(haloSprite);

    // Only add real PointLight on center candle + 2 alternating outer candles to keep shader cost silky smooth
    const light = new THREE.PointLight(0xffb85c, idx === 0 ? 2.8 : idx % 2 === 1 ? 1.2 : 0, 5.5, 1.8);
    light.position.y = wickY + 0.25;
    cGroup.add(light);

    const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
    hitProxy.position.y = 0.58;
    hitProxy.userData = { interactType: 'candle', candleIndex: idx };
    cGroup.add(hitProxy);
    hitProxies.push(hitProxy);

    root.add(cGroup);
    candles.push({
      id: idx,
      group: cGroup,
      flameMesh,
      haloSprite,
      light,
      hitProxy,
      isLit: true,
      smokeTime: 0,
      flickerOffset: idx * 1.7 + Math.random() * 2,
    });
  });

  // Pre-build reusable smoke wisp pool
  const smokeMatProto = new THREE.SpriteMaterial({
    map: textures.glowSprite,
    color: 0xdcc8f0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  materials.push(smokeMatProto);

  const spawnSmoke = (worldPos: THREE.Vector3) => {
    for (let i = 0; i < 6; i++) {
      const mat = smokeMatProto.clone();
      materials.push(mat);
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(worldPos);
      sprite.scale.setScalar(0.14);
      root.add(sprite);
      smokeWisps.push({
        sprite,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.28,
        vy: 0.55 + Math.random() * 0.35,
        vz: (Math.random() - 0.5) * 0.28,
        origin: worldPos.clone(),
      });
    }
  };

  const extinguishCandle = (index: number): boolean => {
    const c = candles[index];
    if (!c || !c.isLit) return false;
    c.isLit = false;
    c.flameMesh.visible = false;
    c.haloSprite.visible = false;
    c.light.intensity = 0;
    const localTip = new THREE.Vector3(c.group.position.x, c.group.position.y + 0.78, c.group.position.z);
    spawnSmoke(localTip);
    return true;
  };

  const extinguishAll = (): number => {
    let count = 0;
    candles.forEach((_, idx) => {
      if (extinguishCandle(idx)) count++;
    });
    return count;
  };

  const relightAll = () => {
    candles.forEach((c, idx) => {
      c.isLit = true;
      c.flameMesh.visible = true;
      c.haloSprite.visible = true;
      c.light.intensity = idx === 0 ? 2.8 : idx % 2 === 1 ? 1.2 : 0;
    });
  };

  const update = (elapsed: number, dt: number) => {
    // Flicker lit candle flames smoothly
    candles.forEach((c, idx) => {
      if (!c.isLit) return;
      const wave =
        Math.sin(elapsed * 9.5 + c.flickerOffset) * 0.08 +
        Math.cos(elapsed * 15.2 + c.flickerOffset * 1.4) * 0.05;
      c.flameMesh.scale.set(1 + wave * 0.6, 1 + wave * 1.35, 1 + wave * 0.6);
      c.flameMesh.rotation.z = wave * 1.4;
      c.haloSprite.scale.set(0.76 + wave * 0.35, 0.86 + wave * 0.4, 1);
      if (idx === 0) c.light.intensity = 2.65 + wave * 1.1;
      else if (idx % 2 === 1) c.light.intensity = 1.15 + wave * 0.5;
    });

    // Update rising smoke wisps
    for (let i = smokeWisps.length - 1; i >= 0; i--) {
      const w = smokeWisps[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        root.remove(w.sprite);
        (w.sprite.material as THREE.SpriteMaterial).dispose();
        smokeWisps.splice(i, 1);
        continue;
      }
      const p = w.life / w.maxLife;
      w.sprite.position.x = w.origin.x + w.vx * w.life + Math.sin(w.life * 4.2 + i) * 0.08;
      w.sprite.position.y = w.origin.y + w.vy * w.life;
      w.sprite.position.z = w.origin.z + w.vz * w.life;
      const s = 0.14 + p * 0.55;
      w.sprite.scale.set(s, s, 1);
      (w.sprite.material as THREE.SpriteMaterial).opacity = (1 - p) * 0.42;
    }
  };

  return {
    root,
    candles,
    hitProxies,
    update,
    extinguishCandle,
    extinguishAll,
    relightAll,
    litCount: () => candles.filter((c) => c.isLit).length,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
