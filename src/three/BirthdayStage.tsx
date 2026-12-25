import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { SceneId } from '../types/birthday';
import { createProceduralTextures } from './proceduralTextures';
import { buildGiftBox } from './buildGiftBox';
import { buildBirthdayCake } from './buildBirthdayCake';

export interface BirthdayStageHandle {
  blowOutAllCandles: () => number;
  relightCandles: () => void;
  launchFireworkSalvo: (count?: number) => void;
  replayReveal: () => void;
}

interface BirthdayStageProps {
  sceneId: SceneId;
  onGiftClick: () => void;
  onCandleBlown: (remainingLit: number) => void;
  onFireworkBloom: () => void;
}

interface BalloonObj {
  group: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  swayPhase: number;
  swayAmp: number;
  rotSpeed: number;
  baseY: number;
}

interface ConfettiItem {
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  active: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
  gravity: number;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3(1, 1, 1);
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

export const BirthdayStage = forwardRef<BirthdayStageHandle, BirthdayStageProps>(
  function BirthdayStage({ sceneId, onGiftClick, onCandleBlown, onFireworkBloom }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    const sceneIdRef = useRef<SceneId>(sceneId);
    const callbacksRef = useRef({ onGiftClick, onCandleBlown, onFireworkBloom });
    callbacksRef.current = { onGiftClick, onCandleBlown, onFireworkBloom };

    const apiRef = useRef<BirthdayStageHandle>({
      blowOutAllCandles: () => 0,
      relightCandles: () => {},
      launchFireworkSalvo: () => {},
      replayReveal: () => {},
    });

    const transitionFnRef = useRef<(target: SceneId) => void>(() => {});

    useImperativeHandle(ref, () => ({
      blowOutAllCandles: () => apiRef.current.blowOutAllCandles(),
      relightCandles: () => apiRef.current.relightCandles(),
      launchFireworkSalvo: (count = 4) => apiRef.current.launchFireworkSalvo(count),
      replayReveal: () => apiRef.current.replayReveal(),
    }));

    useEffect(() => {
      sceneIdRef.current = sceneId;
      transitionFnRef.current(sceneId);
    }, [sceneId]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // Detect software WebGL strictly for rendering cost (never changing scene content or UI)
      const isSoftwareGl = (() => {
        try {
          const probe = document.createElement('canvas').getContext('webgl2');
          if (!probe) return true;
          const ext = probe.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
          const gpu = String(probe.getParameter(param));
          probe.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return false;
        }
      })();

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x07030d, 1);
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x07030d);
      scene.fog = new THREE.FogExp2(0x090414, 0.02);

      // Studio environment reflections for gold ribbons, pearl knot, and pedestal
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
      camera.position.set(0, 3.0, 9.4);

      // Balanced 3-point warm/cool studio lighting
      const hemi = new THREE.HemisphereLight(0xd8b4fe, 0x1b0b2e, 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffe1a8, 2.15);
      keyLight.position.set(6, 10, 7);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xff5c93, 1.35);
      rimLight.position.set(-7, 5, -6);
      scene.add(rimLight);

      const accentLight = new THREE.PointLight(0xa855f7, 2.2, 22, 1.6);
      accentLight.position.set(3.5, 2.5, -2.5);
      scene.add(accentLight);

      // Sky flash light used during firework blooms
      const flashLight = new THREE.PointLight(0xffc8dd, 0, 50, 1.4);
      flashLight.position.set(0, 7, -4);
      scene.add(flashLight);

      const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

      // ===== 1. Ambient Starfield & Golden Stardust =====
      const starCount = 520;
      const starPos = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);
      const palette = [
        new THREE.Color(0xfff4d6),
        new THREE.Color(0xff99c4),
        new THREE.Color(0xd8b4fe),
        new THREE.Color(0xf5c86b),
      ];
      for (let i = 0; i < starCount; i++) {
        const radius = 14 + Math.random() * 44;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        starPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        starPos[i * 3 + 1] = radius * Math.cos(phi) * 0.72 + 2;
        starPos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 8;
        const c = palette[i % palette.length];
        starColors[i * 3] = c.r;
        starColors[i * 3 + 1] = c.g;
        starColors[i * 3 + 2] = c.b;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
      const starMat = new THREE.PointsMaterial({
        size: 0.34,
        map: textures.sparkSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      // ===== 2. Floating Luminous Hearts Field =====
      const heartCount = 34;
      const heartPos = new Float32Array(heartCount * 3);
      const heartVel = new Float32Array(heartCount);
      const heartPhase = new Float32Array(heartCount);
      for (let i = 0; i < heartCount; i++) {
        heartPos[i * 3] = (Math.random() - 0.5) * 24;
        heartPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
        heartPos[i * 3 + 2] = -2 - Math.random() * 14;
        heartVel[i] = 0.25 + Math.random() * 0.45;
        heartPhase[i] = Math.random() * Math.PI * 2;
      }
      const heartGeo = new THREE.BufferGeometry();
      heartGeo.setAttribute('position', new THREE.BufferAttribute(heartPos, 3));
      const heartMat = new THREE.PointsMaterial({
        size: 0.92,
        map: textures.heartSprite,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const hearts = new THREE.Points(heartGeo, heartMat);
      scene.add(hearts);

      // ===== 3. Orbiting Gold Bokeh around Hero =====
      const orbitCount = 64;
      const orbitPos = new Float32Array(orbitCount * 3);
      const orbitAngle = new Float32Array(orbitCount);
      const orbitRadius = new Float32Array(orbitCount);
      const orbitHeight = new Float32Array(orbitCount);
      const orbitSpeed = new Float32Array(orbitCount);
      for (let i = 0; i < orbitCount; i++) {
        orbitAngle[i] = Math.random() * Math.PI * 2;
        orbitRadius[i] = 2.6 + Math.random() * 3.4;
        orbitHeight[i] = -0.5 + Math.random() * 4.8;
        orbitSpeed[i] = 0.18 + Math.random() * 0.32;
        orbitPos[i * 3] = Math.cos(orbitAngle[i]) * orbitRadius[i];
        orbitPos[i * 3 + 1] = orbitHeight[i];
        orbitPos[i * 3 + 2] = Math.sin(orbitAngle[i]) * orbitRadius[i];
      }
      const orbitGeo = new THREE.BufferGeometry();
      orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPos, 3));
      const orbitMat = new THREE.PointsMaterial({
        size: 0.26,
        map: textures.glowSprite,
        color: 0xf7cf7d,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const orbitParticles = new THREE.Points(orbitGeo, orbitMat);
      scene.add(orbitParticles);

      // Subtle glossy floor glow ring for grounding Scenes 1-3
      const stageFloorGeo = new THREE.CircleGeometry(18, 64);
      const stageFloorMat = new THREE.MeshStandardMaterial({
        color: 0x0e0619,
        roughness: 0.42,
        metalness: 0.55,
      });
      const stageFloor = new THREE.Mesh(stageFloorGeo, stageFloorMat);
      stageFloor.rotation.x = -Math.PI / 2;
      stageFloor.position.y = -1.6;
      stageFloor.receiveShadow = true;
      scene.add(stageFloor);

      // ===== 4. Hero Gift Box (Scenes 1 & 2) =====
      const giftRig = buildGiftBox(textures);
      giftRig.root.position.set(0, -1.6, 0);
      scene.add(giftRig.root);

      // ===== 5. Balloons Burst Group (Scene 2) =====
      const balloonsGroup = new THREE.Group();
      scene.add(balloonsGroup);
      const balloons: BalloonObj[] = [];

      const balloonProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.08, 0.02),
        new THREE.Vector2(0.04, 0.09),
        new THREE.Vector2(0.18, 0.2),
        new THREE.Vector2(0.42, 0.48),
        new THREE.Vector2(0.46, 0.72),
        new THREE.Vector2(0.36, 0.96),
        new THREE.Vector2(0.18, 1.08),
        new THREE.Vector2(0.0, 1.12),
      ];
      const balloonGeo = new THREE.LatheGeometry(balloonProfile, 24);
      const stringCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, -0.55, 0.05),
        new THREE.Vector3(-0.06, -1.15, -0.04),
        new THREE.Vector3(0.04, -1.7, 0.03),
      ]);
      const stringGeo = new THREE.TubeGeometry(stringCurve, 12, 0.01, 5, false);
      const stringMat = new THREE.MeshBasicMaterial({ color: 0xf7e1b5, transparent: true, opacity: 0.65 });
      const balloonColors = [0xff5c93, 0x9b5de5, 0xf5c86b, 0xffa8c8, 0x6d28d9, 0xf973a2];
      const balloonMats = balloonColors.map(
        (hex) =>
          new THREE.MeshPhysicalMaterial({
            color: hex,
            roughness: 0.16,
            metalness: 0.32,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            iridescence: 0.45,
          }),
      );

      for (let i = 0; i < 22; i++) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(balloonGeo, balloonMats[i % balloonMats.length]);
        body.scale.setScalar(0.82 + Math.random() * 0.42);
        const str = new THREE.Mesh(stringGeo, stringMat);
        g.add(body);
        g.add(str);
        g.visible = false;
        balloonsGroup.add(g);
        balloons.push({
          group: g,
          vx: (Math.random() - 0.5) * 2.8,
          vy: 1.4 + Math.random() * 1.9,
          vz: (Math.random() - 0.5) * 2.2,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 0.28 + Math.random() * 0.32,
          rotSpeed: (Math.random() - 0.5) * 0.9,
          baseY: -0.2,
        });
      }

      // ===== 6. Confetti InstancedMesh Burst (Scenes 2 & 3 Wish) =====
      const confettiCount = 180;
      const confettiGeo = new THREE.PlaneGeometry(0.16, 0.08);
      const confettiMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.35,
        metalness: 0.45,
        side: THREE.DoubleSide,
      });
      const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
      confettiMesh.frustumCulled = false;
      const confettiColors = [0xff5c93, 0xf5c86b, 0xc084fc, 0xffd6e7, 0xfff3c4, 0xa855f7];
      const confettiItems: ConfettiItem[] = [];
      for (let i = 0; i < confettiCount; i++) {
        confettiItems.push({
          px: 0, py: -20, pz: 0,
          vx: 0, vy: 0, vz: 0,
          rx: 0, ry: 0, rz: 0,
          vrx: 0, vry: 0, vrz: 0,
          active: false,
        });
        _color.setHex(confettiColors[i % confettiColors.length]);
        confettiMesh.setColorAt(i, _color);
        _mat4.makeTranslation(0, -20, 0);
        confettiMesh.setMatrixAt(i, _mat4);
      }
      confettiMesh.instanceMatrix.needsUpdate = true;
      if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
      scene.add(confettiMesh);

      const triggerConfettiBurst = (originY = 0.6) => {
        for (let i = 0; i < confettiCount; i++) {
          const it = confettiItems[i];
          const angle = Math.random() * Math.PI * 2;
          const speed = 2.4 + Math.random() * 6.2;
          it.px = (Math.random() - 0.5) * 0.8;
          it.py = originY + (Math.random() - 0.5) * 0.4;
          it.pz = (Math.random() - 0.5) * 0.8;
          it.vx = Math.cos(angle) * speed * 0.72;
          it.vy = 4.2 + Math.random() * 6.8;
          it.vz = Math.sin(angle) * speed * 0.72;
          it.rx = Math.random() * Math.PI;
          it.ry = Math.random() * Math.PI;
          it.rz = Math.random() * Math.PI;
          it.vrx = (Math.random() - 0.5) * 9;
          it.vry = (Math.random() - 0.5) * 9;
          it.vrz = (Math.random() - 0.5) * 9;
          it.active = true;
        }
      };

      const launchBalloons = () => {
        balloons.forEach((b, i) => {
          b.group.visible = true;
          const ang = (i / balloons.length) * Math.PI * 2;
          const r = 0.2 + Math.random() * 0.8;
          b.group.position.set(Math.cos(ang) * r, -0.4, Math.sin(ang) * r);
          b.vx = Math.cos(ang) * (1.2 + Math.random() * 2.2);
          b.vy = 1.6 + Math.random() * 1.9;
          b.vz = Math.sin(ang) * (0.9 + Math.random() * 1.5);
          b.group.scale.setScalar(0.15);
          gsap.to(b.group.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: 0.7,
            delay: i * 0.03,
            ease: 'back.out(1.8)',
          });
        });
      };

      // ===== 7. Hero Interactive 3D Birthday Cake (Scene 3) =====
      const cakeRig = buildBirthdayCake(textures);
      cakeRig.root.position.set(0, -1.6, 0);
      cakeRig.root.scale.setScalar(0.001);
      cakeRig.root.visible = false;
      scene.add(cakeRig.root);

      // ===== 8. Real-Time 3D Fireworks System (Scene 6 & Wish Celebrations) =====
      const MAX_SPARKS = 1400;
      const fwPositions = new Float32Array(MAX_SPARKS * 3);
      const fwColors = new Float32Array(MAX_SPARKS * 3);
      for (let i = 0; i < MAX_SPARKS; i++) {
        fwPositions[i * 3 + 1] = -999;
      }
      const fwGeo = new THREE.BufferGeometry();
      fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPositions, 3));
      fwGeo.setAttribute('color', new THREE.BufferAttribute(fwColors, 3));
      const fwMat = new THREE.PointsMaterial({
        size: 0.42,
        map: textures.glowSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const fwPoints = new THREE.Points(fwGeo, fwMat);
      scene.add(fwPoints);

      const sparks: FireworkSpark[] = [];
      const fwPalettes = [
        [0xff5c93, 0xffd1e6, 0xf5c86b], // Rose & Champagne
        [0xc084fc, 0xff7bb0, 0xffffff], // Violet & Pink
        [0xf5c86b, 0xfff0b8, 0xff8c5a], // Royal Gold
        [0xf472b6, 0xa855f7, 0xfef08a], // Celestial Mix
      ];

      const spawnFireworkBurst = (
        cx: number,
        cy: number,
        cz: number,
        shape: 'peony' | 'ring' | 'heart' = 'peony',
      ) => {
        const pal = fwPalettes[Math.floor(Math.random() * fwPalettes.length)];
        const count = shape === 'heart' ? 92 : shape === 'ring' ? 76 : 110;

        for (let i = 0; i < count; i++) {
          if (sparks.length >= MAX_SPARKS) sparks.shift();
          let vx = 0;
          let vy = 0;
          let vz = 0;

          if (shape === 'heart') {
            const t = (i / count) * Math.PI * 2;
            const hx = 16 * Math.pow(Math.sin(t), 3);
            const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
            const scale = 0.24 + Math.random() * 0.05;
            vx = hx * scale;
            vy = hy * scale;
            vz = (Math.random() - 0.5) * 1.1;
          } else if (shape === 'ring') {
            const t = (i / count) * Math.PI * 2;
            const spd = 4.2 + Math.random() * 0.8;
            vx = Math.cos(t) * spd;
            vy = Math.sin(t) * spd * 0.78;
            vz = (Math.random() - 0.5) * 1.4;
          } else {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const spd = 1.6 + Math.random() * 5.2;
            vx = Math.sin(phi) * Math.cos(theta) * spd;
            vy = Math.cos(phi) * spd;
            vz = Math.sin(phi) * Math.sin(theta) * spd;
          }

          _color.setHex(pal[i % pal.length]);
          sparks.push({
            x: cx,
            y: cy,
            z: cz,
            vx,
            vy,
            vz,
            r: _color.r,
            g: _color.g,
            b: _color.b,
            life: 0,
            maxLife: 1.45 + Math.random() * 0.95,
            gravity: shape === 'heart' ? 1.4 : 2.35,
          });
        }

        // Dynamic sky flash pulse
        flashLight.position.set(cx, cy, cz + 2);
        flashLight.color.setHex(pal[0]);
        flashLight.intensity = 6.5;
        callbacksRef.current.onFireworkBloom();
      };

      const launchFireworkSalvo = (count = 3) => {
        for (let i = 0; i < count; i++) {
          window.setTimeout(() => {
            const x = (Math.random() - 0.5) * 14;
            const y = 2.4 + Math.random() * 4.5;
            const z = -6 - Math.random() * 8;
            const shapes: ('peony' | 'ring' | 'heart')[] = ['peony', 'heart', 'ring', 'peony'];
            spawnFireworkBurst(x, y, z, shapes[(i + Math.floor(Math.random() * shapes.length)) % shapes.length]);
          }, i * 320);
        }
      };

      // ===== Camera & Scene Transition Choreography (GSAP) =====
      const camTarget = { x: 0, y: 1.2, z: 0 };
      const camBase = { x: 0, y: 2.6, z: 8.8 };
      const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
      let giftOpenState = false;
      let autoFwTimer = 0;

      const applySceneTransition = (target: SceneId) => {
        gsap.killTweensOf([
          camBase,
          camTarget,
          giftRig.root.position,
          giftRig.root.scale,
          giftRig.lidGroup.position,
          giftRig.lidGroup.rotation,
          giftRig.innerGlowMesh.material,
          giftRig.innerGlowLight,
          cakeRig.root.scale,
          cakeRig.root.position,
        ]);

        if (target === 'gift') {
          giftOpenState = false;
          stageFloor.visible = true;
          giftRig.root.visible = true;
          cakeRig.root.visible = false;
          balloons.forEach((b) => (b.group.visible = false));

          gsap.to(giftRig.root.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'power3.out' });
          gsap.to(giftRig.root.position, { x: 0, y: -1.6, z: 0, duration: 0.9, ease: 'power3.out' });
          gsap.to(giftRig.lidGroup.position, { x: 0, y: 1.87, z: 0, duration: 0.75, ease: 'bounce.out' });
          gsap.to(giftRig.lidGroup.rotation, { x: 0, y: 0, z: 0, duration: 0.75, ease: 'power2.out' });
          gsap.to(giftRig.innerGlowMesh.material as THREE.MeshBasicMaterial, { opacity: 0, duration: 0.5 });
          gsap.to(giftRig.innerGlowLight, { intensity: 0, duration: 0.5 });
          gsap.to(cakeRig.root.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.45 });
          gsap.to(camBase, { x: 0, y: 2.35, z: 8.6, duration: 1.2, ease: 'power3.inOut' });
          gsap.to(camTarget, { x: 0, y: 0.15, z: 0, duration: 1.2, ease: 'power3.inOut' });
        } else if (target === 'reveal') {
          stageFloor.visible = true;
          giftRig.root.visible = true;
          cakeRig.root.visible = false;
          gsap.to(giftRig.root.scale, { x: 1, y: 1, z: 1, duration: 0.6 });
          gsap.to(giftRig.root.position, { x: 0, y: -1.75, z: 0, duration: 0.7 });
          gsap.to(camBase, { x: 0, y: 2.8, z: 10.6, duration: 1.2, ease: 'power3.inOut' });
          gsap.to(camTarget, { x: 0, y: 1.35, z: 0, duration: 1.2, ease: 'power3.inOut' });

          // Open lid with dramatic spin + golden light + balloons + confetti!
          giftOpenState = true;
          gsap.to(giftRig.lidGroup.position, {
            x: 1.9,
            y: 5.4,
            z: -2.2,
            duration: 1.15,
            ease: 'power3.out',
          });
          gsap.to(giftRig.lidGroup.rotation, {
            x: -0.75,
            y: Math.PI * 1.4,
            z: 0.65,
            duration: 1.25,
            ease: 'power2.out',
          });
          gsap.to(giftRig.innerGlowMesh.material as THREE.MeshBasicMaterial, { opacity: 0.92, duration: 0.55 });
          gsap.to(giftRig.innerGlowLight, { intensity: 7.5, duration: 0.55 });
          launchBalloons();
          triggerConfettiBurst(0.6);
          spawnFireworkBurst(0, 3.6, -4.5, 'heart');
        } else if (target === 'cake') {
          stageFloor.visible = true;
          giftRig.root.visible = false;
          balloons.forEach((b) => (b.group.visible = false));
          cakeRig.root.visible = true;
          cakeRig.root.position.set(0, -1.65, 0);
          gsap.to(cakeRig.root.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 1.05, ease: 'back.out(1.25)' });
          gsap.to(camBase, { x: 0, y: 3.15, z: 8.9, duration: 1.2, ease: 'power3.inOut' });
          gsap.to(camTarget, { x: 0, y: 0.85, z: 0, duration: 1.2, ease: 'power3.inOut' });
        } else if (target === 'gallery') {
          stageFloor.visible = false;
          giftRig.root.visible = false;
          cakeRig.root.visible = false;
          balloons.forEach((b) => (b.group.visible = false));
          gsap.to(camBase, { x: 0, y: 1.4, z: 11.5, duration: 1.2, ease: 'power3.inOut' });
          gsap.to(camTarget, { x: 0, y: 1.0, z: -2, duration: 1.2, ease: 'power3.inOut' });
        } else if (target === 'letter') {
          stageFloor.visible = false;
          giftRig.root.visible = false;
          cakeRig.root.visible = false;
          balloons.forEach((b) => (b.group.visible = false));
          gsap.to(camBase, { x: 0, y: 1.2, z: 12.2, duration: 1.2, ease: 'power3.inOut' });
          gsap.to(camTarget, { x: 0, y: 1.6, z: -3, duration: 1.2, ease: 'power3.inOut' });
        } else if (target === 'finale') {
          stageFloor.visible = false;
          giftRig.root.visible = false;
          cakeRig.root.visible = false;
          balloons.forEach((b) => (b.group.visible = false));
          gsap.to(camBase, { x: 0, y: 1.8, z: 11.8, duration: 1.2, ease: 'power3.inOut' });
          gsap.to(camTarget, { x: 0, y: 2.2, z: -6, duration: 1.2, ease: 'power3.inOut' });
          triggerConfettiBurst(2.4);
          launchFireworkSalvo(4);
          autoFwTimer = 0.6;
        }
      };

      transitionFnRef.current = applySceneTransition;

      // Wire imperative API
      apiRef.current = {
        blowOutAllCandles: () => {
          const count = cakeRig.extinguishAll();
          if (count > 0) {
            triggerConfettiBurst(2.6);
            spawnFireworkBurst(0, 3.8, -5, 'heart');
          }
          callbacksRef.current.onCandleBlown(cakeRig.litCount());
          return count;
        },
        relightCandles: () => {
          cakeRig.relightAll();
          callbacksRef.current.onCandleBlown(cakeRig.litCount());
        },
        launchFireworkSalvo: (count = 4) => launchFireworkSalvo(count),
        replayReveal: () => {
          applySceneTransition('reveal');
        },
      };

      // Initial scene mount
      applySceneTransition(sceneIdRef.current);

      // ===== Pointer Parallax & Raycast Interaction =====
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();

      const onPointerMove = (e: PointerEvent) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      };

      const onCanvasClick = (e: MouseEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);

        const current = sceneIdRef.current;
        if (current === 'gift') {
          const hits = raycaster.intersectObject(giftRig.hitTarget, false);
          if (hits.length > 0) {
            callbacksRef.current.onGiftClick();
          }
        } else if (current === 'cake') {
          const hits = raycaster.intersectObjects(cakeRig.hitProxies, false);
          if (hits.length > 0) {
            const idx = hits[0].object.userData.candleIndex as number;
            const blew = cakeRig.extinguishCandle(idx);
            if (blew) {
              const rem = cakeRig.litCount();
              callbacksRef.current.onCandleBlown(rem);
              if (rem === 0) {
                triggerConfettiBurst(2.6);
                spawnFireworkBurst(0, 3.8, -5, 'heart');
              }
            }
          }
        } else if (current === 'finale') {
          // Click anywhere on the finale sky to burst a firework there!
          const vec = new THREE.Vector3(ndc.x, ndc.y, 0.5).unproject(camera);
          const dir = vec.sub(camera.position).normalize();
          const targetZ = -9;
          const dist = (targetZ - camera.position.z) / (dir.z || -1);
          const pos = camera.position.clone().add(dir.multiplyScalar(Math.min(Math.max(dist, 8), 28)));
          const shapes: ('peony' | 'ring' | 'heart')[] = ['peony', 'heart', 'ring'];
          spawnFireworkBurst(pos.x, pos.y, pos.z, shapes[Math.floor(Math.random() * shapes.length)]);
        }
      };

      const onResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      renderer.domElement.addEventListener('click', onCanvasClick);
      window.addEventListener('resize', onResize);

      // Pre-compile shaders on hardware GPU
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // ===== Animation Loop with Software-WebGL Pacing =====
      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.getElapsedTime();
        const activeScene = sceneIdRef.current;

        // Smooth mouse parallax damping
        pointer.smoothX = THREE.MathUtils.damp(pointer.smoothX, pointer.x, 3.2, dt);
        pointer.smoothY = THREE.MathUtils.damp(pointer.smoothY, pointer.y, 3.2, dt);

        camera.position.x = camBase.x + pointer.smoothX * 1.15;
        camera.position.y = camBase.y + pointer.smoothY * 0.52;
        camera.position.z = camBase.z;
        camera.lookAt(camTarget.x, camTarget.y, camTarget.z);

        // Rotate starfield gently
        stars.rotation.y = elapsed * 0.014;
        stars.rotation.x = Math.sin(elapsed * 0.06) * 0.03;

        // Drift luminous floating hearts upward smoothly
        const hAttr = heartGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < heartCount; i++) {
          let y = hAttr.getY(i) + heartVel[i] * dt;
          let x = hAttr.getX(i) + Math.sin(elapsed * 0.9 + heartPhase[i]) * dt * 0.32;
          if (y > 8.5) {
            y = -6.5;
            x = (Math.random() - 0.5) * 24;
          }
          hAttr.setXY(i, x, y);
        }
        hAttr.needsUpdate = true;

        // Orbiting stardust around hero
        const oAttr = orbitGeo.attributes.position as THREE.BufferAttribute;
        const showOrbit = activeScene === 'gift' || activeScene === 'reveal' || activeScene === 'cake';
        orbitParticles.visible = showOrbit;
        if (showOrbit) {
          for (let i = 0; i < orbitCount; i++) {
            orbitAngle[i] += orbitSpeed[i] * dt;
            const rr = orbitRadius[i] + Math.sin(elapsed * 1.1 + i) * 0.25;
            oAttr.setXYZ(
              i,
              Math.cos(orbitAngle[i]) * rr,
              orbitHeight[i] + Math.sin(elapsed * 1.6 + i * 0.7) * 0.35 - 0.8,
              Math.sin(orbitAngle[i]) * rr,
            );
          }
          oAttr.needsUpdate = true;
        }

        // Scene 1 & 2 gift box animation
        if (giftRig.root.visible) {
          if (!giftOpenState) {
            giftRig.root.rotation.y += dt * 0.52;
            giftRig.root.position.y = -1.6 + Math.sin(elapsed * 1.9) * 0.14;
          } else {
            giftRig.root.rotation.y += dt * 0.28;
          }
        }

        // Scene 2 rising balloons
        if (activeScene === 'reveal') {
          balloons.forEach((b) => {
            if (!b.group.visible) return;
            b.group.position.x += b.vx * dt * 0.35 + Math.sin(elapsed * 1.4 + b.swayPhase) * b.swayAmp * dt;
            b.group.position.y += b.vy * dt * 0.65;
            b.group.position.z += b.vz * dt * 0.35;
            b.group.rotation.z = Math.sin(elapsed * 1.5 + b.swayPhase) * 0.14;
            b.group.rotation.y += b.rotSpeed * dt;
            if (b.group.position.y > 10.5) {
              b.group.position.y = -1.6;
              b.group.position.x = (Math.random() - 0.5) * 9;
            }
          });
        }

        // Update confetti physics
        let anyConfetti = false;
        for (let i = 0; i < confettiCount; i++) {
          const it = confettiItems[i];
          if (!it.active) continue;
          anyConfetti = true;
          it.vy -= 4.2 * dt; // gravity
          it.vx *= Math.pow(0.45, dt);
          it.vz *= Math.pow(0.45, dt);
          it.px += (it.vx + Math.sin(elapsed * 3 + i) * 0.45) * dt;
          it.py += it.vy * dt;
          it.pz += (it.vz + Math.cos(elapsed * 2.6 + i) * 0.35) * dt;
          it.rx += it.vrx * dt;
          it.ry += it.vry * dt;
          it.rz += it.vrz * dt;
          if (it.py < -5.2) {
            it.active = false;
            it.py = -25;
          }
          _vec3.set(it.px, it.py, it.pz);
          _euler.set(it.rx, it.ry, it.rz);
          _quat.setFromEuler(_euler);
          _mat4.compose(_vec3, _quat, _scale);
          confettiMesh.setMatrixAt(i, _mat4);
        }
        if (anyConfetti) {
          confettiMesh.instanceMatrix.needsUpdate = true;
        }

        // Scene 3 birthday cake gentle turntable & candle flames
        if (cakeRig.root.visible) {
          cakeRig.root.rotation.y += dt * 0.24;
          cakeRig.update(elapsed, dt);
        }

        // Scene 6 automatic grand fireworks show
        if (activeScene === 'finale') {
          autoFwTimer -= dt;
          if (autoFwTimer <= 0) {
            autoFwTimer = 1.05 + Math.random() * 0.85;
            const x = (Math.random() - 0.5) * 14;
            const y = 2.0 + Math.random() * 4.6;
            const z = -6 - Math.random() * 9;
            const shapes: ('peony' | 'ring' | 'heart')[] = ['peony', 'heart', 'ring', 'peony'];
            spawnFireworkBurst(x, y, z, shapes[Math.floor(Math.random() * shapes.length)]);
          }
        }

        // Update firework sparks
        if (sparks.length > 0) {
          const pArr = fwGeo.attributes.position.array as Float32Array;
          const cArr = fwGeo.attributes.color.array as Float32Array;
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life += dt;
            if (s.life >= s.maxLife) {
              sparks.splice(i, 1);
              continue;
            }
            s.vy -= s.gravity * dt;
            s.vx *= Math.pow(0.42, dt);
            s.vy *= Math.pow(0.56, dt);
            s.vz *= Math.pow(0.42, dt);
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.z += s.vz * dt;
          }
          for (let i = 0; i < MAX_SPARKS; i++) {
            if (i < sparks.length) {
              const s = sparks[i];
              const fade = 1 - Math.pow(s.life / s.maxLife, 1.5);
              pArr[i * 3] = s.x;
              pArr[i * 3 + 1] = s.y;
              pArr[i * 3 + 2] = s.z;
              cArr[i * 3] = s.r * fade;
              cArr[i * 3 + 1] = s.g * fade;
              cArr[i * 3 + 2] = s.b * fade;
            } else {
              pArr[i * 3 + 1] = -999;
            }
          }
          fwGeo.attributes.position.needsUpdate = true;
          fwGeo.attributes.color.needsUpdate = true;
        }

        // Decay sky flash smoothly
        if (flashLight.intensity > 0.02) {
          flashLight.intensity = THREE.MathUtils.damp(flashLight.intensity, 0, 4.8, dt);
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        gsap.killTweensOf([camBase, camTarget]);
        window.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('click', onCanvasClick);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        giftRig.dispose();
        cakeRig.dispose();
        textures.dispose();
        starGeo.dispose();
        starMat.dispose();
        heartGeo.dispose();
        heartMat.dispose();
        orbitGeo.dispose();
        orbitMat.dispose();
        stageFloorGeo.dispose();
        stageFloorMat.dispose();
        balloonGeo.dispose();
        stringGeo.dispose();
        stringMat.dispose();
        balloonMats.forEach((m) => m.dispose());
        confettiGeo.dispose();
        confettiMat.dispose();
        fwGeo.dispose();
        fwMat.dispose();
        envTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <>
        <div
          ref={mountRef}
          className="fixed inset-0 z-0 h-full w-full"
          aria-hidden="true"
        />
        {contextLost && (
          <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#090414] text-center text-[#faf5ff]">
            <div className="max-w-sm px-6">
              <p className="font-display text-3xl text-[#f5c86b]">Restoring 3D Stage…</p>
              <p className="mt-2 text-sm text-[#e9d5ff]/75">
                Graphics context was paused briefly. Resuming the celebration automatically.
              </p>
            </div>
          </div>
        )}
      </>
    );
  },
);
