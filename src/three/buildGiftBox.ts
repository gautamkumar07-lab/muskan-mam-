import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';

export interface GiftBoxRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  lidGroup: THREE.Group;
  innerGlowMesh: THREE.Mesh;
  innerGlowLight: THREE.PointLight;
  hitTarget: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds a composite multi-part luxury 3D gift box:
 * - velvet purple base box with metallic gold bottom trim & corner pillars
 * - recessed inner dark chamber + glowing champagne-gold surprise core
 * - cross satin gold ribbons on base & lid
 * - separate beveled lid resting flush on the base
 * - sculpted 4-loop satin bow + hanging ribbon tails + pearl center knot
 * - soft radial contact shadow disc grounded cleanly beneath the box
 */
export function buildGiftBox(textures: ProceduralTextureSet): GiftBoxRig {
  const root = new THREE.Group();
  root.name = 'gift_box_root';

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

  // Materials with strong roughness & metalness contrast
  const velvetMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.velvetAlbedo,
      bumpMap: textures.velvetBump,
      bumpScale: 0.018,
      roughness: 0.78,
      metalness: 0.08,
      sheen: 0.85,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xc084fc),
    }),
  );

  const goldRibbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.goldRibbonAlbedo,
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
    }),
  );

  const roseGoldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7b2c8,
      roughness: 0.2,
      metalness: 0.94,
    }),
  );

  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160727,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.BackSide,
    }),
  );

  // Subtle grounded contact shadow beneath the box
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(5.6, 5.6));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.01;
  root.add(shadowPlane);

  // Subtle golden halo ring beneath pedestal
  const ringGeo = trackGeo(new THREE.RingGeometry(1.95, 2.04, 64));
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf5c86b,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  root.add(ring);

  // Base body group (bottom-centered at y = 0)
  const bodyGroup = new THREE.Group();
  const baseW = 2.4;
  const baseH = 1.95;
  const baseD = 2.4;

  // Main velvet box
  const boxGeo = trackGeo(new THREE.BoxGeometry(baseW, baseH, baseD));
  const boxMesh = new THREE.Mesh(boxGeo, velvetMat);
  boxMesh.position.y = baseH / 2;
  boxMesh.castShadow = true;
  boxMesh.receiveShadow = true;
  bodyGroup.add(boxMesh);

  // Interior dark shell visible when lid pops off
  const innerShellGeo = trackGeo(new THREE.BoxGeometry(baseW - 0.16, baseH - 0.12, baseD - 0.16));
  const innerShell = new THREE.Mesh(innerShellGeo, interiorMat);
  innerShell.position.y = baseH / 2 + 0.08;
  bodyGroup.add(innerShell);

  // Bottom champagne gold plinth trim
  const plinthGeo = trackGeo(new THREE.BoxGeometry(baseW + 0.12, 0.14, baseD + 0.12));
  const plinthMesh = new THREE.Mesh(plinthGeo, roseGoldTrimMat);
  plinthMesh.position.y = 0.07;
  bodyGroup.add(plinthMesh);

  // 4 Gold vertical corner accent pillars
  const cornerGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, baseH + 0.02, 12));
  const half = baseW / 2;
  const corners = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  for (const [cx, cz] of corners) {
    const corner = new THREE.Mesh(cornerGeo, roseGoldTrimMat);
    corner.position.set(cx, baseH / 2, cz);
    bodyGroup.add(corner);
  }

  // Cross satin ribbon bands wrapping the base
  const ribbonW = 0.34;
  const ribXGeo = trackGeo(new THREE.BoxGeometry(baseW + 0.055, baseH + 0.015, ribbonW));
  const ribX = new THREE.Mesh(ribXGeo, goldRibbonMat);
  ribX.position.y = baseH / 2;
  bodyGroup.add(ribX);

  const ribZGeo = trackGeo(new THREE.BoxGeometry(ribbonW, baseH + 0.015, baseD + 0.055));
  const ribZ = new THREE.Mesh(ribZGeo, goldRibbonMat);
  ribZ.position.y = baseH / 2;
  bodyGroup.add(ribZ);

  // Inner glowing surprise core (shines out brightly when lid lifts!)
  const glowCoreGeo = trackGeo(new THREE.SphereGeometry(0.56, 24, 24));
  const glowCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd584,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const innerGlowMesh = new THREE.Mesh(glowCoreGeo, glowCoreMat);
  innerGlowMesh.position.y = baseH - 0.1;
  bodyGroup.add(innerGlowMesh);

  const innerGlowLight = new THREE.PointLight(0xffb55a, 0, 12, 1.5);
  innerGlowLight.position.y = baseH + 0.3;
  bodyGroup.add(innerGlowLight);

  root.add(bodyGroup);

  // Lid group (pivot near top of base)
  const lidGroup = new THREE.Group();
  const lidW = 2.62;
  const lidH = 0.46;
  const lidD = 2.62;
  lidGroup.position.set(0, baseH - 0.08, 0);

  const lidBoxGeo = trackGeo(new THREE.BoxGeometry(lidW, lidH, lidD));
  const lidMesh = new THREE.Mesh(lidBoxGeo, velvetMat);
  lidMesh.position.y = lidH / 2;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidGroup.add(lidMesh);

  // Subtle gold rim along bottom lip of the lid
  const lidTrimGeo = trackGeo(new THREE.BoxGeometry(lidW + 0.06, 0.055, lidD + 0.06));
  const lidTrim = new THREE.Mesh(lidTrimGeo, roseGoldTrimMat);
  lidTrim.position.y = 0.03;
  lidGroup.add(lidTrim);

  // Ribbon bands across lid
  const lidRibXGeo = trackGeo(new THREE.BoxGeometry(lidW + 0.05, lidH + 0.04, ribbonW));
  const lidRibX = new THREE.Mesh(lidRibXGeo, goldRibbonMat);
  lidRibX.position.y = lidH / 2 + 0.01;
  lidGroup.add(lidRibX);

  const lidRibZGeo = trackGeo(new THREE.BoxGeometry(ribbonW, lidH + 0.04, lidD + 0.05));
  const lidRibZ = new THREE.Mesh(lidRibZGeo, goldRibbonMat);
  lidRibZ.position.y = lidH / 2 + 0.01;
  lidGroup.add(lidRibZ);

  // Sculpted 6-loop golden satin bow on top of the lid
  const bowGroup = new THREE.Group();
  bowGroup.position.y = lidH + 0.04;

  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.45, 0.42, 0.14),
    new THREE.Vector3(0.88, 0.34, 0),
    new THREE.Vector3(0.76, 0.05, -0.08),
    new THREE.Vector3(0, 0.02, 0),
  ]);
  const loopGeo = trackGeo(new THREE.TubeGeometry(loopCurve, 28, 0.095, 10, false));
  const loopCount = 6;
  for (let i = 0; i < loopCount; i++) {
    const loop = new THREE.Mesh(loopGeo, goldRibbonMat);
    loop.rotation.y = (i / loopCount) * Math.PI * 2;
    loop.rotation.z = i % 2 === 0 ? 0.08 : -0.06;
    loop.scale.set(i % 2 === 0 ? 1.05 : 0.85, i % 2 === 0 ? 1.08 : 0.82, 1.0);
    loop.castShadow = true;
    bowGroup.add(loop);
  }

  // Hanging ribbon tails
  for (const side of [-1, 1]) {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0),
      new THREE.Vector3(side * 0.42, 0.04, 0.56),
      new THREE.Vector3(side * 0.82, 0.01, 0.96),
      new THREE.Vector3(side * 0.98, -0.14, 1.24),
    ]);
    const tailGeo = trackGeo(new THREE.TubeGeometry(tailCurve, 20, 0.065, 8, false));
    const tail = new THREE.Mesh(tailGeo, goldRibbonMat);
    tail.scale.set(1, 0.35, 1);
    bowGroup.add(tail);
  }

  // Center pearl knot
  const knotGeo = trackGeo(new THREE.SphereGeometry(0.18, 24, 24));
  const knotMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe4ec,
      roughness: 0.14,
      metalness: 0.2,
      clearcoat: 1.0,
      iridescence: 0.8,
    }),
  );
  const knot = new THREE.Mesh(knotGeo, knotMat);
  knot.position.y = 0.14;
  knot.scale.set(1, 0.8, 1);
  bowGroup.add(knot);

  lidGroup.add(bowGroup);
  root.add(lidGroup);

  // Invisible click proxy for fast raycasting on layer 1
  const hitGeo = trackGeo(new THREE.BoxGeometry(3.0, 3.2, 3.0));
  const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const hitTarget = new THREE.Mesh(hitGeo, hitMat);
  hitTarget.position.y = 1.5;
  hitTarget.name = 'gift_hit_target';
  hitTarget.userData = { interactType: 'gift' };
  root.add(hitTarget);

  return {
    root,
    bodyGroup,
    lidGroup,
    innerGlowMesh,
    innerGlowLight,
    hitTarget,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
