import * as THREE from 'three';

export interface ProceduralTextureSet {
  glowSprite: THREE.CanvasTexture;
  heartSprite: THREE.CanvasTexture;
  sparkSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  velvetAlbedo: THREE.CanvasTexture;
  velvetBump: THREE.CanvasTexture;
  goldRibbonAlbedo: THREE.CanvasTexture;
  frostingSwirl: THREE.CanvasTexture;
  cakeStripes: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const anisotropy = Math.min(maxAnisotropy || 1, 8);

  // 1. Soft glowing bokeh orb sprite
  const [glowC, glowCtx] = makeCanvas(128, 128);
  const gGrad = glowCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gGrad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  gGrad.addColorStop(0.22, 'rgba(255, 232, 245, 0.85)');
  gGrad.addColorStop(0.55, 'rgba(245, 180, 215, 0.25)');
  gGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  glowCtx.fillStyle = gGrad;
  glowCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glowC);
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 2. Soft luminous heart sprite
  const [heartC, heartCtx] = makeCanvas(128, 128);
  heartCtx.translate(64, 66);
  heartCtx.beginPath();
  heartCtx.moveTo(0, 34);
  heartCtx.bezierCurveTo(-50, 2, -54, -40, -24, -42);
  heartCtx.bezierCurveTo(-6, -44, 0, -26, 0, -20);
  heartCtx.bezierCurveTo(0, -26, 6, -44, 24, -42);
  heartCtx.bezierCurveTo(54, -40, 50, 2, 0, 34);
  heartCtx.closePath();
  const hGrad = heartCtx.createRadialGradient(0, -8, 4, 0, -4, 48);
  hGrad.addColorStop(0, 'rgba(255, 240, 246, 1)');
  hGrad.addColorStop(0.45, 'rgba(255, 110, 165, 0.92)');
  hGrad.addColorStop(1, 'rgba(180, 30, 95, 0.0)');
  heartCtx.shadowColor = 'rgba(255, 92, 147, 0.9)';
  heartCtx.shadowBlur = 16;
  heartCtx.fillStyle = hGrad;
  heartCtx.fill();
  const heartSprite = new THREE.CanvasTexture(heartC);
  heartSprite.colorSpace = THREE.SRGBColorSpace;

  // 3. Sharp four-point starlight spark sprite
  const [sparkC, sparkCtx] = makeCanvas(128, 128);
  const sGrad = sparkCtx.createRadialGradient(64, 64, 1, 64, 64, 58);
  sGrad.addColorStop(0, 'rgba(255,255,255,1)');
  sGrad.addColorStop(0.25, 'rgba(255,230,170,0.85)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sparkCtx.fillStyle = sGrad;
  sparkCtx.fillRect(0, 0, 128, 128);
  sparkCtx.fillStyle = 'rgba(255,255,255,0.92)';
  sparkCtx.beginPath();
  sparkCtx.moveTo(64, 8);
  sparkCtx.lineTo(71, 57);
  sparkCtx.lineTo(120, 64);
  sparkCtx.lineTo(71, 71);
  sparkCtx.lineTo(64, 120);
  sparkCtx.lineTo(57, 71);
  sparkCtx.lineTo(8, 64);
  sparkCtx.lineTo(57, 57);
  sparkCtx.closePath();
  sparkCtx.fill();
  const sparkSprite = new THREE.CanvasTexture(sparkC);
  sparkSprite.colorSpace = THREE.SRGBColorSpace;

  // 4. Radial ground contact shadow
  const [csC, csCtx] = makeCanvas(256, 256);
  const csGrad = csCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  csGrad.addColorStop(0.45, 'rgba(5, 1, 12, 0.44)');
  csGrad.addColorStop(0.78, 'rgba(10, 3, 22, 0.14)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(csC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 5. Royal velvet purple gift wrap albedo with subtle woven diamond sheen
  const [vC, vCtx] = makeCanvas(512, 512);
  const vBg = vCtx.createLinearGradient(0, 0, 512, 512);
  vBg.addColorStop(0, '#2c1152');
  vBg.addColorStop(0.5, '#3b1566');
  vBg.addColorStop(1, '#240b42');
  vCtx.fillStyle = vBg;
  vCtx.fillRect(0, 0, 512, 512);
  vCtx.strokeStyle = 'rgba(245, 200, 107, 0.08)';
  vCtx.lineWidth = 1.5;
  const step = 48;
  for (let i = -512; i < 1024; i += step) {
    vCtx.beginPath();
    vCtx.moveTo(i, 0);
    vCtx.lineTo(i + 512, 512);
    vCtx.stroke();
    vCtx.beginPath();
    vCtx.moveTo(i + 512, 0);
    vCtx.lineTo(i, 512);
    vCtx.stroke();
  }
  // Tiny subtle golden dust flecks
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random() * 1.4;
    vCtx.fillStyle = `rgba(255, 210, 150, ${0.04 + Math.random() * 0.08})`;
    vCtx.beginPath();
    vCtx.arc(x, y, r, 0, Math.PI * 2);
    vCtx.fill();
  }
  const velvetAlbedo = new THREE.CanvasTexture(vC);
  velvetAlbedo.colorSpace = THREE.SRGBColorSpace;
  velvetAlbedo.anisotropy = anisotropy;

  // 6. Linear velvet bump map (no SRGB)
  const [vbC, vbCtx] = makeCanvas(256, 256);
  vbCtx.fillStyle = '#808080';
  vbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const val = 108 + Math.floor(Math.random() * 44);
    vbCtx.fillStyle = `rgb(${val},${val},${val})`;
    vbCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const velvetBump = new THREE.CanvasTexture(vbC);
  velvetBump.wrapS = velvetBump.wrapT = THREE.RepeatWrapping;
  velvetBump.repeat.set(2, 2);

  // 7. Brushed champagne gold satin ribbon texture
  const [grC, grCtx] = makeCanvas(256, 256);
  const grGrad = grCtx.createLinearGradient(0, 0, 256, 0);
  grGrad.addColorStop(0, '#c8922f');
  grGrad.addColorStop(0.25, '#f6d178');
  grGrad.addColorStop(0.5, '#ffeab0');
  grGrad.addColorStop(0.75, '#eab857');
  grGrad.addColorStop(1, '#c8922f');
  grCtx.fillStyle = grGrad;
  grCtx.fillRect(0, 0, 256, 256);
  grCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  for (let y = 0; y < 256; y += 3) {
    grCtx.beginPath();
    grCtx.moveTo(0, y);
    grCtx.lineTo(256, y);
    grCtx.stroke();
  }
  const goldRibbonAlbedo = new THREE.CanvasTexture(grC);
  goldRibbonAlbedo.colorSpace = THREE.SRGBColorSpace;
  goldRibbonAlbedo.anisotropy = anisotropy;

  // 8. Soft cake buttercream frosting texture
  const [fC, fCtx] = makeCanvas(512, 256);
  fCtx.fillStyle = '#f8f0f6';
  fCtx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 16) {
    fCtx.strokeStyle = y % 32 === 0 ? 'rgba(255, 210, 228, 0.35)' : 'rgba(255, 255, 255, 0.45)';
    fCtx.lineWidth = 6;
    fCtx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + Math.sin((x / 512) * Math.PI * 8) * 3.5;
      if (x === 0) fCtx.moveTo(x, yy);
      else fCtx.lineTo(x, yy);
    }
    fCtx.stroke();
  }
  const frostingSwirl = new THREE.CanvasTexture(fC);
  frostingSwirl.colorSpace = THREE.SRGBColorSpace;
  frostingSwirl.wrapS = frostingSwirl.wrapT = THREE.RepeatWrapping;
  frostingSwirl.anisotropy = anisotropy;

  // 9. Diagonal pastel gold-rose birthday candle stripes
  const [csCandle, csCandleCtx] = makeCanvas(128, 256);
  csCandleCtx.fillStyle = '#fff5fa';
  csCandleCtx.fillRect(0, 0, 128, 256);
  csCandleCtx.strokeStyle = '#ff6b9d';
  csCandleCtx.lineWidth = 18;
  for (let y = -128; y < 384; y += 54) {
    csCandleCtx.beginPath();
    csCandleCtx.moveTo(0, y);
    csCandleCtx.lineTo(128, y + 64);
    csCandleCtx.stroke();
  }
  csCandleCtx.strokeStyle = '#f5c86b';
  csCandleCtx.lineWidth = 4;
  for (let y = -104; y < 384; y += 54) {
    csCandleCtx.beginPath();
    csCandleCtx.moveTo(0, y);
    csCandleCtx.lineTo(128, y + 64);
    csCandleCtx.stroke();
  }
  const cakeStripes = new THREE.CanvasTexture(csCandle);
  cakeStripes.colorSpace = THREE.SRGBColorSpace;
  cakeStripes.wrapS = cakeStripes.wrapT = THREE.RepeatWrapping;
  cakeStripes.anisotropy = anisotropy;

  return {
    glowSprite,
    heartSprite,
    sparkSprite,
    contactShadow,
    velvetAlbedo,
    velvetBump,
    goldRibbonAlbedo,
    frostingSwirl,
    cakeStripes,
    dispose: () => {
      glowSprite.dispose();
      heartSprite.dispose();
      sparkSprite.dispose();
      contactShadow.dispose();
      velvetAlbedo.dispose();
      velvetBump.dispose();
      goldRibbonAlbedo.dispose();
      frostingSwirl.dispose();
      cakeStripes.dispose();
    },
  };
}
