import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowRight, Compass, Eye, EyeOff, RotateCcw, Sparkles, Trees, Waves } from 'lucide-react';
import { playSoftClick } from '../../utils/sound';

interface DesertOasisFarm3DProps {
  treesCompleted: number;
  studentName: string;
  onClose: () => void;
}

type CameraPresetId = 'overview' | 'riverbank' | 'gate';

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Winding turquoise river centerline X(z) */
function riverCenterX(z: number): number {
  return Math.sin(z * 0.14 + 0.4) * 3.8 + Math.cos(z * 0.06) * 1.4;
}

/** River half-width with subtle organic widening */
function riverHalfWidth(z: number): number {
  return 2.35 + Math.sin(z * 0.19) * 0.35;
}

/** Sculpted golden sand dune & riverbank depression heightfield */
function oasisHeightAt(x: number, z: number): number {
  const cx = riverCenterX(z);
  const hw = riverHalfWidth(z);
  const distToRiver = Math.abs(x - cx);

  // Riverbed channel trough
  const riverCarve = 1 - THREE.MathUtils.smoothstep(distToRiver, hw * 0.65, hw + 2.4);
  const channelDepth = -1.15 * riverCarve;

  // Flat fertile oasis plot around center (-11..11) for trees & gate
  const distFromPlot = Math.hypot(x * 0.85, z);
  const duneMask = THREE.MathUtils.smoothstep(distFromPlot, 11, 34);

  const duneWaves =
    (Math.sin(x * 0.085 + z * 0.05) * 2.1 +
      Math.cos(z * 0.09 - x * 0.04) * 1.65 +
      Math.sin((x - z) * 0.045) * 1.35) *
    duneMask;

  // Gentle wind-rippled sand micro-relief
  const windRipple = Math.sin(x * 0.45 + z * 0.25) * 0.05 * (1 - riverCarve);

  return Math.max(-1.25, channelDepth + duneWaves + windRipple + 0.12);
}

function makeOasisTerrainTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Base warm desert sand gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#e3be7d');
  grad.addColorStop(0.5, '#d8af69');
  grad.addColorStop(1, '#cfa159');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Sand wind-drift grains
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random();
    ctx.fillStyle =
      r < 0.35
        ? 'rgba(182, 134, 65, 0.24)'
        : r < 0.7
        ? 'rgba(245, 221, 168, 0.28)'
        : 'rgba(155, 110, 52, 0.16)';
    ctx.fillRect(x, y, 2 + Math.random() * 4, 1.5 + Math.random() * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

function makeWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c5335';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const alpha = 0.08 + Math.random() * 0.1;
    ctx.fillStyle = y % 4 === 0 ? `rgba(42, 24, 12, ${alpha})` : `rgba(164, 118, 82, ${alpha})`;
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeArdiSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#5a3a22');
  grad.addColorStop(0.5, '#7a5133');
  grad.addColorStop(1, '#4c301c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = 'rgba(22, 12, 4, 0.16)';
    ctx.fillRect(0, y, 512, 1.5);
  }

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 7;
  ctx.strokeRect(20, 20, 472, 216);

  ctx.fillStyle = '#FFFBEB';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 108px Cairo, Tajawal, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillText('أرضي', 256, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDesertSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1D4ED8');
  grad.addColorStop(0.38, '#38BDF8');
  grad.addColorStop(0.68, '#BAE6FD');
  grad.addColorStop(0.84, '#FDE68A');
  grad.addColorStop(1.0, '#F5D08A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft golden-hour haze wisps
  for (let i = 0; i < 18; i++) {
    const cx = Math.random() * 512;
    const cy = 140 + Math.random() * 190;
    const rx = 50 + Math.random() * 85;
    const ry = 10 + Math.random() * 18;
    const cGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cGrad.addColorStop(0, 'rgba(255, 251, 235, 0.34)');
    cGrad.addColorStop(1, 'rgba(255, 251, 235, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededOffset(index: number, seed: number): number {
  const x = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const DesertOasisFarm3D: React.FC<DesertOasisFarm3DProps> = ({
  treesCompleted,
  studentName,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const setPresetFnRef = useRef<((preset: CameraPresetId) => void) | null>(null);

  const displayTreeCount = Math.max(0, Math.floor(treesCompleted || 0));

  const plotStats = useMemo(() => {
    const renderedTrees = Math.min(displayTreeCount, 64);
    return { renderedTrees };
  }, [displayTreeCount]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const isSoftwareGl = detectSoftwareGl();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xdbeafe);
      scene.fog = new THREE.FogExp2(0xf3dfb6, 0.012);

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.25, 260);
      camera.position.set(1.5, 9.2, 22.0);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.4, -1.5);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI * 0.465;
      controls.minPolarAngle = 0.2;
      controls.minDistance = 7;
      controls.maxDistance = 42;
      controls.update();

      const applyPreset = (preset: CameraPresetId) => {
        if (preset === 'overview') {
          camera.position.set(1.5, 9.2, 22.0);
          controls.target.set(0, 1.4, -1.5);
        } else if (preset === 'riverbank') {
          camera.position.set(8.5, 4.4, 9.8);
          controls.target.set(0.5, 0.8, -1.0);
        } else {
          camera.position.set(0, 4.2, 16.5);
          controls.target.set(0, 1.8, 7.5);
        }
        controls.update();
      };
      setPresetFnRef.current = applyPreset;

      // Sky Dome
      const skyTex = makeDesertSkyTexture();
      skyTex.anisotropy = maxAniso;
      const skyMesh = new THREE.Mesh(
        new THREE.SphereGeometry(135, 32, 20),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      scene.add(skyMesh);

      // Warm Golden Desert Sun + Oasis Sky Bounce
      const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xb48446, 0.9);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xffe8b6, 2.35);
      sunLight.position.set(24, 28, 18);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 80;
      const d = 22;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const turquoiseRim = new THREE.DirectionalLight(0x38bdf8, 0.55);
      turquoiseRim.position.set(-16, 8, -18);
      scene.add(turquoiseRim);

      // Vertex-Colored Sculpted Desert Dunes + Lush Green Riverbank Oasis Terrain
      const sandTex = makeOasisTerrainTexture();
      sandTex.anisotropy = maxAniso;
      const terrainGeo = new THREE.PlaneGeometry(150, 150, 110, 110);
      terrainGeo.rotateX(-Math.PI / 2);

      const posAttr = terrainGeo.attributes.position;
      const colors = new Float32Array(posAttr.count * 3);
      const sandColor = new THREE.Color('#f7e6c4');
      const lushGreenColor = new THREE.Color('#4d9b42');
      const wetBankColor = new THREE.Color('#84a955');
      const tmpColor = new THREE.Color();

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const vy = oasisHeightAt(vx, vz);
        posAttr.setY(i, vy);

        const distRiver = Math.abs(vx - riverCenterX(vz));
        const hw = riverHalfWidth(vz);
        const lushFactor = 1 - THREE.MathUtils.smoothstep(distRiver, hw + 0.3, hw + 5.8);
        const bankWet = 1 - THREE.MathUtils.smoothstep(distRiver, hw - 0.2, hw + 1.4);

        tmpColor.copy(sandColor).lerp(lushGreenColor, lushFactor * 0.92).lerp(wetBankColor, bankWet * 0.55);
        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
      }
      terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      terrainGeo.computeVertexNormals();

      const terrainMat = new THREE.MeshStandardMaterial({
        map: sandTex,
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.02,
      });
      const terrain = new THREE.Mesh(terrainGeo, terrainMat);
      terrain.receiveShadow = true;
      scene.add(terrain);

      // Winding Flowing Turquoise River with Custom onBeforeCompile Animated Waves & Shimmer
      const riverGeo = new THREE.PlaneGeometry(16, 150, 28, 120);
      riverGeo.rotateX(-Math.PI / 2);
      const rPos = riverGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const localX = rPos.getX(i);
        const vz = rPos.getZ(i);
        const cx = riverCenterX(vz);
        const hw = riverHalfWidth(vz);
        // Morph plane width dynamically along the winding centerline
        const nx = cx + (localX / 8) * (hw + 1.15);
        rPos.setX(i, nx);
        rPos.setY(i, -0.26);
      }
      riverGeo.computeVertexNormals();

      const waterUniforms = { uTime: { value: 0 } };
      const riverMat = new THREE.MeshPhysicalMaterial({
        color: 0x06b6d4,
        emissive: 0x0e7490,
        emissiveIntensity: 0.22,
        roughness: 0.14,
        metalness: 0.08,
        transmission: 0.25,
        transparent: true,
        opacity: 0.9,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      });
      riverMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = waterUniforms.uTime;
        shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float ripple1 = sin(transformed.z * 0.85 + uTime * 2.2) * 0.045;
          float ripple2 = cos(transformed.x * 1.4 - uTime * 1.7) * 0.03;
          transformed.y += ripple1 + ripple2;
          `
        );
      };
      const riverMesh = new THREE.Mesh(riverGeo, riverMat);
      riverMesh.receiveShadow = true;
      scene.add(riverMesh);

      // Rustic Wooden Bridge Crossing the Turquoise Oasis River near Gate
      const woodTex = makeWoodTexture();
      woodTex.anisotropy = maxAniso;
      const woodMat = new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.85,
        metalness: 0.05,
      });

      const bridgeZ = 4.2;
      const bridgeCx = riverCenterX(bridgeZ);
      const bridgeGroup = new THREE.Group();
      const plankGeo = new THREE.BoxGeometry(0.42, 0.1, 2.5);
      for (let p = -7; p <= 7; p++) {
        const px = p * 0.46;
        const archY = Math.cos((p / 7) * (Math.PI / 2)) * 0.55 + 0.18;
        const plank = new THREE.Mesh(plankGeo, woodMat);
        plank.position.set(bridgeCx + px, archY, bridgeZ);
        plank.rotation.z = -(p / 7) * 0.14;
        plank.castShadow = true;
        plank.receiveShadow = true;
        bridgeGroup.add(plank);
      }
      scene.add(bridgeGroup);

      // Gate Arch & Carved Wooden Sign Reading "أرضي"
      const gateGroup = new THREE.Group();
      const gateZ = 8.4;
      const gateYLeft = Math.max(0.1, oasisHeightAt(-2.1, gateZ));
      const gateYRight = Math.max(0.1, oasisHeightAt(2.1, gateZ));
      const tallPostGeo = new THREE.CylinderGeometry(0.16, 0.19, 2.9, 12);

      const gatePostL = new THREE.Mesh(tallPostGeo, woodMat);
      gatePostL.position.set(-2.1, gateYLeft + 1.4, gateZ);
      gatePostL.castShadow = true;

      const gatePostR = new THREE.Mesh(tallPostGeo, woodMat);
      gatePostR.position.set(2.1, gateYRight + 1.4, gateZ);
      gatePostR.castShadow = true;

      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.24, 0.24), woodMat);
      crossBeam.position.set(0, Math.max(gateYLeft, gateYRight) + 2.8, gateZ);
      crossBeam.castShadow = true;

      const ardiTex = makeArdiSignTexture();
      ardiTex.anisotropy = maxAniso;
      const signFaceMat = new THREE.MeshStandardMaterial({
        map: ardiTex,
        roughness: 0.65,
        metalness: 0.08,
      });
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 1.25, 0.16),
        [woodMat, woodMat, woodMat, woodMat, signFaceMat, signFaceMat]
      );
      signBoard.position.set(0, Math.max(gateYLeft, gateYRight) + 2.25, gateZ + 0.06);
      signBoard.castShadow = true;

      gateGroup.add(gatePostL, gatePostR, crossBeam, signBoard);
      scene.add(gateGroup);

      // Smooth Riverbank Decorative Stones
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa89f91, roughness: 0.88, metalness: 0.04 });
      const stoneGeo = new THREE.DodecahedronGeometry(0.35, 1);
      for (let s = 0; s < 34; s++) {
        const sz = -26 + s * 1.6;
        const side = s % 2 === 0 ? -1 : 1;
        const sx = riverCenterX(sz) + side * (riverHalfWidth(sz) + 0.55 + seededOffset(s, 3) * 0.9);
        const sy = oasisHeightAt(sx, sz);
        const stone = new THREE.Mesh(stoneGeo, stoneMat);
        stone.position.set(sx, sy + 0.1, sz);
        stone.scale.set(
          0.7 + seededOffset(s, 11) * 0.9,
          0.45 + seededOffset(s, 12) * 0.45,
          0.7 + seededOffset(s, 13) * 0.8
        );
        stone.rotation.y = seededOffset(s, 14) * Math.PI * 2;
        stone.castShadow = true;
        stone.receiveShadow = true;
        scene.add(stone);
      }

      // Composite 3D Oasis Tree Builders (Date Palms + Lush Fruit Trees)
      const palmBarkMat = new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.9, metalness: 0.02 });
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65, metalness: 0.04, side: THREE.DoubleSide });
      const palmLeafDarkMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.68, metalness: 0.04, side: THREE.DoubleSide });
      const fruitDateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.1 });
      const canopyGreens = [0x16a34a, 0x15803d, 0x22c55e, 0x10b981].map(
        (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.75, metalness: 0.02 })
      );

      const plantedTreeGroups: THREE.Group[] = [];

      function buildDatePalm(treeIdx: number, scaleMult: number): THREE.Group {
        const palm = new THREE.Group();
        const segs = 7;
        const curveLean = (seededOffset(treeIdx, 2) - 0.5) * 0.45;
        let topX = 0;
        let topY = 0;

        for (let k = 0; k < segs; k++) {
          const rBot = 0.24 - k * 0.018;
          const rTop = 0.21 - k * 0.018;
          const segH = 0.54;
          const seg = new THREE.Mesh(
            new THREE.CylinderGeometry(rTop, rBot, segH, 9),
            palmBarkMat
          );
          const xOff = Math.sin((k / segs) * 1.4) * curveLean;
          seg.position.set(xOff, k * (segH * 0.92) + segH * 0.5, 0);
          seg.rotation.z = -curveLean * 0.22 * (k / segs);
          seg.castShadow = true;
          seg.receiveShadow = true;
          palm.add(seg);
          topX = xOff;
          topY = (k + 1) * (segH * 0.92);
        }

        // Date Fruit Clusters hanging beneath crown
        for (let dIdx = 0; dIdx < 3; dIdx++) {
          const a = (dIdx * Math.PI * 2) / 3;
          const cluster = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), fruitDateMat);
          cluster.scale.set(0.85, 1.35, 0.85);
          cluster.position.set(topX + Math.cos(a) * 0.28, topY - 0.18, Math.sin(a) * 0.28);
          palm.add(cluster);
        }

        // Arched Palm Fronds Crown
        const frondCount = 9;
        const frondGeo = new THREE.ConeGeometry(0.28, 2.05, 5);
        frondGeo.translate(0, 1.0, 0);
        frondGeo.rotateX(Math.PI * 0.36);

        for (let f = 0; f < frondCount; f++) {
          const ang = (f / frondCount) * Math.PI * 2 + seededOffset(treeIdx, f + 9) * 0.25;
          const frond = new THREE.Mesh(frondGeo, f % 2 === 0 ? palmLeafMat : palmLeafDarkMat);
          frond.position.set(topX, topY, 0);
          frond.rotation.y = ang;
          frond.rotation.x = 0.15 + (f % 3) * 0.12;
          frond.scale.set(1.2, 0.35, 1.05);
          frond.castShadow = true;
          palm.add(frond);
        }

        palm.scale.setScalar(scaleMult);
        palm.rotation.y = seededOffset(treeIdx, 88) * Math.PI * 2;
        return palm;
      }

      function buildOasisFruitTree(treeIdx: number, scaleMult: number): THREE.Group {
        const tree = new THREE.Group();
        const trunkH = 1.9 + seededOffset(treeIdx, 1) * 0.55;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.27, trunkH, 9), palmBarkMat);
        trunk.position.y = trunkH * 0.5;
        trunk.castShadow = true;
        tree.add(trunk);

        const mainMat = canopyGreens[treeIdx % canopyGreens.length];
        const altMat = canopyGreens[(treeIdx + 1) % canopyGreens.length];
        const puffs = [
          { x: 0, y: trunkH + 0.5, z: 0, s: 1.05, m: mainMat },
          { x: 0.55, y: trunkH + 0.15, z: 0.25, s: 0.78, m: altMat },
          { x: -0.55, y: trunkH + 0.2, z: -0.22, s: 0.78, m: altMat },
          { x: 0.12, y: trunkH + 0.22, z: -0.52, s: 0.72, m: mainMat },
          { x: -0.15, y: trunkH + 0.95, z: 0.05, s: 0.68, m: altMat },
        ];
        puffs.forEach((p) => {
          const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 1), p.m);
          mesh.scale.set(p.s, p.s * 0.85, p.s);
          mesh.position.set(p.x, p.y, p.z);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          tree.add(mesh);
        });

        // Golden citrus fruits
        for (let f = 0; f < 4; f++) {
          const a = (f * Math.PI) / 2;
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), fruitDateMat);
          orb.position.set(Math.cos(a) * 0.75, trunkH + 0.25 + (f % 2) * 0.28, Math.sin(a) * 0.75);
          tree.add(orb);
        }

        tree.scale.setScalar(scaleMult);
        tree.rotation.y = seededOffset(treeIdx, 77) * Math.PI * 2;
        return tree;
      }

      // Place student's earned trees along the fertile green oasis riverbanks (skipping river channel itself)
      const count = plotStats.renderedTrees;
      let placed = 0;
      let attempt = 0;
      while (placed < count && attempt < count * 5 + 30) {
        attempt++;
        const side = attempt % 2 === 0 ? 1 : -1;
        const z = -12 + ((attempt * 1.618) % 1) * 19.2;
        const cx = riverCenterX(z);
        const hw = riverHalfWidth(z);
        const bankDist = hw + 1.3 + seededOffset(attempt, 5) * 5.2;
        const tx = THREE.MathUtils.clamp(cx + side * bankDist, -11.5, 11.5);
        const tz = THREE.MathUtils.clamp(z, -12, 7.0);

        // Keep clear of bridge & front gate center
        if (Math.abs(tz - gateZ) < 2.2 && Math.abs(tx) < 2.8) continue;
        if (Math.abs(tz - bridgeZ) < 1.8 && Math.abs(tx - bridgeCx) < 3.4) continue;

        const gy = oasisHeightAt(tx, tz);
        const naturalScale = 0.84 + seededOffset(placed, 41) * 0.42;
        const treeGroup =
          placed % 3 === 1
            ? buildOasisFruitTree(placed, 0.05)
            : buildDatePalm(placed, 0.05);
        treeGroup.position.set(tx, gy - 0.04, tz);
        (treeGroup as any).userData = { targetScale: naturalScale, phase: placed * 0.85 };
        scene.add(treeGroup);
        plantedTreeGroups.push(treeGroup);
        placed++;
      }

      // Ambient Background Oasis Date Palms along far desert riverbanks
      for (let j = 0; j < 20; j++) {
        const side = j % 2 === 0 ? 1 : -1;
        const bz = -36 + j * 3.8;
        if (bz > 11 && bz < 26) continue; // Keep camera front view clear
        const bx = riverCenterX(bz) + side * (riverHalfWidth(bz) + 2.4 + seededOffset(j, 19) * 4.5);
        const by = oasisHeightAt(bx, bz);
        const bgPalm = buildDatePalm(j + 300, 1.05 + seededOffset(j, 21) * 0.45);
        bgPalm.position.set(bx, by - 0.05, bz);
        scene.add(bgPalm);
      }

      // Floating Golden Sunlight Motes
      const moteCount = 110;
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = (Math.random() - 0.5) * 32;
        motePos[i * 3 + 1] = 1.0 + Math.random() * 8.5;
        motePos[i * 3 + 2] = (Math.random() - 0.5) * 28;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = new THREE.PointsMaterial({
        color: 0xfef08a,
        size: 0.14,
        transparent: true,
        opacity: 0.65,
      });
      const motes = new THREE.Points(moteGeo, moteMat);
      scene.add(motes);

      let frameId = 0;
      let disposed = false;
      const clock = new THREE.Clock();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function tick() {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const t = clock.getElapsedTime();

        waterUniforms.uTime.value = t;
        controls.update();

        // Celebratory grow-in + gentle desert breeze sway
        for (const tr of plantedTreeGroups) {
          const target = tr.userData.targetScale || 1;
          const nextS = THREE.MathUtils.damp(tr.scale.x, target, 3.8, dt);
          tr.scale.setScalar(nextS);
          tr.rotation.z = Math.sin(t * 0.9 + tr.userData.phase) * 0.018;
        }

        motes.position.y = Math.sin(t * 0.55) * 0.25;
        motes.rotation.y = t * 0.02;

        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      }

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      if (!isSoftwareGl) renderer.compile(scene, camera);
      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        controls.dispose();
        scene.traverse((obj: any) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose());
            else obj.material.dispose();
          }
        });
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglFailed(true);
    }
  }, [plotStats.renderedTrees]);

  const handlePreset = (preset: CameraPresetId) => {
    playSoftClick();
    setActivePreset(preset);
    setPresetFnRef.current?.(preset);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#dbeafe] overflow-hidden select-none" dir="rtl">
      {webglFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#38BDF8] via-[#FDE68A] to-[#D8AF69] p-6 text-center">
          <div className="max-w-md rounded-3xl bg-white border border-slate-200 border-b-4 border-b-slate-300 p-7 shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center mx-auto">
              <Trees className="w-7 h-7" />
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F172A]">
              واحة أرضي — مزرعة {studentName}
            </h2>
            <p className="text-sm text-[#475569]">
              لديك حالياً <strong className="text-[#10B981] tabular-nums">{displayTreeCount}</strong> نخلة وشجرة مثمرة تروى من نهر الفيروز في واحتك.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-3d btn-3d-primary w-full py-3 text-xs font-extrabold"
            >
              العودة إلى مذاكرة بلس
            </button>
          </div>
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full" />
      )}

      {/* Top Opaque Control Bar (Zero backdrop-filter over WebGL canvas) */}
      <div className="pointer-events-none fixed top-4 inset-x-4 flex flex-wrap items-center justify-between gap-2 z-10">
        <button
          type="button"
          onClick={() => {
            playSoftClick();
            onClose();
          }}
          className="pointer-events-auto btn-3d btn-3d-ghost inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold"
        >
          <ArrowRight className="w-4 h-4 text-[#4F46E5]" />
          <span>العودة لمذاكرة بلس</span>
        </button>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white/95 dark:bg-[#111827]/95 border border-slate-200 dark:border-slate-700 rounded-2xl p-1 shadow-lg">
            {[
              { id: 'overview' as const, label: 'نظرة شاملة', icon: Compass },
              { id: 'riverbank' as const, label: 'ضفة النهر', icon: Waves },
              { id: 'gate' as const, label: 'عند البوابة', icon: RotateCcw },
            ].map((p) => {
              const Icon = p.icon;
              const active = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePreset(p.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition ${
                    active
                      ? 'bg-[#4F46E5] text-white'
                      : 'text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{p.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftClick();
              setHudHidden((h) => !h);
            }}
            className="btn-3d btn-3d-ghost px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            {hudHidden ? <Eye className="w-3.5 h-3.5 text-[#10B981]" /> : <EyeOff className="w-3.5 h-3.5 text-[#4F46E5]" />}
            <span>{hudHidden ? 'إظهار البيانات' : 'إخفاء الشريط'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Compact Opaque Bottom HUD (Zero backdrop-filter over WebGL) */}
      {!hudHidden && (
        <div className="pointer-events-none fixed bottom-5 inset-x-4 flex justify-center z-10">
          <div className="pointer-events-auto max-w-2xl w-full rounded-2xl bg-[#FFFFFF] dark:bg-[#111827] border border-slate-200 dark:border-slate-700 border-b-4 border-b-slate-300 dark:border-b-slate-950 px-5 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] flex items-center justify-center shrink-0">
                <Trees className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#475569] dark:text-slate-300">
                  <span className="font-extrabold text-[#0F172A] dark:text-white">واحة أرضي</span>
                  <span aria-hidden="true">·</span>
                  <span>مزرعة {studentName.split(' ')[0]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#06B6D4] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> نهر الفيروز
                  </span>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                  {displayTreeCount === 0
                    ? 'واحتك جاهزة — أكمل جلسة تركيز واجتز اختبار الـ 20 سؤال لتنمو أول نخلة.'
                    : `ينمو على ضفاف النهر في واحتك الآن ${displayTreeCount} نخلة وشجرة مثمرة موثقة!`}
                </p>
              </div>
            </div>

            <div className="text-left shrink-0 px-3.5 py-1.5 rounded-xl bg-[#F4F6FB] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-bold text-[#475569] dark:text-slate-400 block">إجمالي الأشجار</span>
              <span className="text-xl font-extrabold text-[#10B981] tabular-nums">{displayTreeCount}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
