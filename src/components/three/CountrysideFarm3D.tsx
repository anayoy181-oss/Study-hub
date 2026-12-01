import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowRight, RotateCcw, Trees } from 'lucide-react';

interface CountrysideFarm3DProps {
  treesCompleted: number;
  studentName: string;
  onClose: () => void;
}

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

function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  const flatPlotMask = THREE.MathUtils.smoothstep(distFromCenter, 9, 26);
  const gentleRoll =
    (Math.sin(x * 0.085) * Math.cos(z * 0.075) * 1.15 +
      Math.sin((x + z) * 0.04) * 0.9) *
    flatPlotMask;
  const microUndulation = Math.sin(x * 0.32) * Math.cos(z * 0.28) * 0.06;
  return gentleRoll + microUndulation;
}

function makeGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e7c38';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random();
    ctx.fillStyle =
      shade < 0.35
        ? 'rgba(54, 92, 36, 0.38)'
        : shade < 0.72
        ? 'rgba(98, 145, 62, 0.35)'
        : 'rgba(136, 168, 86, 0.28)';
    ctx.fillRect(x, y, 2 + Math.random() * 3, 4 + Math.random() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function makeWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6f4e37';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const alpha = 0.06 + Math.random() * 0.1;
    ctx.fillStyle = y % 4 === 0 ? `rgba(45, 28, 16, ${alpha})` : `rgba(140, 102, 72, ${alpha})`;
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

  // Weathered timber plank base
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#5a3d28');
  grad.addColorStop(0.5, '#735036');
  grad.addColorStop(1, '#543823');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle grain lines
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = 'rgba(30, 18, 10, 0.14)';
    ctx.fillRect(0, y, 512, 1.5);
  }

  // Carved inner frame
  ctx.strokeStyle = '#e7d7bd';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 472, 216);

  // Crisp engraved Arabic title "أرضي"
  ctx.fillStyle = '#fff9ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 108px Cairo, "IBM Plex Sans Arabic", sans-serif';
  ctx.shadowColor = 'rgba(20, 12, 6, 0.65)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillText('أرضي', 256, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyDomeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#4f86c6');
  grad.addColorStop(0.45, '#8fc1e3');
  grad.addColorStop(0.74, '#dfeaf2');
  grad.addColorStop(0.88, '#f7e5c8');
  grad.addColorStop(1.0, '#dce5cf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sunlit atmospheric clouds
  for (let i = 0; i < 24; i++) {
    const cx = Math.random() * 512;
    const cy = 120 + Math.random() * 190;
    const rx = 45 + Math.random() * 75;
    const ry = 10 + Math.random() * 18;
    const cGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cGrad.addColorStop(0, 'rgba(255, 252, 245, 0.35)');
    cGrad.addColorStop(1, 'rgba(255, 252, 245, 0)');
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

export const CountrysideFarm3D: React.FC<CountrysideFarm3DProps> = ({
  treesCompleted,
  studentName,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const resetCamFnRef = useRef<(() => void) | null>(null);

  const displayTreeCount = Math.max(0, Math.floor(treesCompleted || 0));

  const plotStats = useMemo(() => {
    const renderedTrees = Math.min(displayTreeCount, 60);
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
      scene.background = new THREE.Color(0xcfe2ee);
      scene.fog = new THREE.FogExp2(0xd8e6ec, 0.0145);

      const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 240);
      camera.position.set(0, 7.2, 19.5);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      // Controls with smooth damping
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.4, -1.5);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI * 0.465;
      controls.minPolarAngle = 0.22;
      controls.minDistance = 8;
      controls.maxDistance = 36;
      controls.update();

      resetCamFnRef.current = () => {
        camera.position.set(0, 7.2, 19.5);
        controls.target.set(0, 1.4, -1.5);
        controls.update();
      };

      // Sky Dome
      const skyTex = makeSkyDomeTexture();
      skyTex.anisotropy = maxAniso;
      const skyMesh = new THREE.Mesh(
        new THREE.SphereGeometry(120, 32, 20),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      scene.add(skyMesh);

      // Realistic Golden-Hour Sunlight + Sky/Earth Fill
      const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x3b4d2b, 0.85);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
      sunLight.position.set(22, 26, 16);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 75;
      const d = 20;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const rimFill = new THREE.DirectionalLight(0x9bc4e2, 0.55);
      rimFill.position.set(-18, 10, -16);
      scene.add(rimFill);

      // Undulating Countryside Meadow Terrain
      const grassTex = makeGrassTexture();
      grassTex.anisotropy = maxAniso;
      const terrainGeo = new THREE.PlaneGeometry(140, 140, 88, 88);
      terrainGeo.rotateX(-Math.PI / 2);
      const posAttr = terrainGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        posAttr.setY(i, groundHeightAt(vx, vz));
      }
      terrainGeo.computeVertexNormals();
      const terrainMat = new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.92,
        metalness: 0.02,
      });
      const terrain = new THREE.Mesh(terrainGeo, terrainMat);
      terrain.receiveShadow = true;
      scene.add(terrain);

      // Subtle Country Earth Footpath leading up to the "أرضي" gate
      const pathGeo = new THREE.PlaneGeometry(2.6, 13, 8, 20);
      pathGeo.rotateX(-Math.PI / 2);
      const pAttr = pathGeo.attributes.position;
      for (let i = 0; i < pAttr.count; i++) {
        const px = pAttr.getX(i);
        const pz = pAttr.getZ(i) + 12.5;
        pAttr.setZ(i, pz);
        pAttr.setY(i, groundHeightAt(px, pz) + 0.025);
      }
      pathGeo.computeVertexNormals();
      const pathMat = new THREE.MeshStandardMaterial({
        color: 0x9b8265,
        roughness: 0.96,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const footpath = new THREE.Mesh(pathGeo, pathMat);
      footpath.receiveShadow = true;
      scene.add(footpath);

      // Rustic Wooden Perimeter Fence around Plot (-11..11 X, -10..8 Z) with Front Gate Opening
      const woodTex = makeWoodTexture();
      woodTex.anisotropy = maxAniso;
      const woodMat = new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.86,
        metalness: 0.04,
      });

      const fenceGroup = new THREE.Group();
      const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.35, 10);
      const railGeo = new THREE.BoxGeometry(1, 0.09, 0.07);

      const addFenceSegment = (x1: number, z1: number, x2: number, z2: number, postsCount: number) => {
        for (let i = 0; i <= postsCount; i++) {
          const t = i / postsCount;
          const x = THREE.MathUtils.lerp(x1, x2, t);
          const z = THREE.MathUtils.lerp(z1, z2, t);
          const gy = groundHeightAt(x, z);
          const post = new THREE.Mesh(postGeo, woodMat);
          post.position.set(x, gy + 0.62, z);
          post.castShadow = true;
          post.receiveShadow = true;
          fenceGroup.add(post);

          if (i < postsCount) {
            const nx = THREE.MathUtils.lerp(x1, x2, (i + 1) / postsCount);
            const nz = THREE.MathUtils.lerp(z1, z2, (i + 1) / postsCount);
            const ngy = groundHeightAt(nx, nz);
            const mx = (x + nx) / 2;
            const mz = (z + nz) / 2;
            const mgy = (gy + ngy) / 2;
            const segLen = Math.hypot(nx - x, nz - z);
            const angle = Math.atan2(nz - z, nx - x);

            [0.42, 0.92].forEach((railH) => {
              const rail = new THREE.Mesh(railGeo, woodMat);
              rail.scale.x = segLen;
              rail.position.set(mx, mgy + railH, mz);
              rail.rotation.y = -angle;
              rail.castShadow = true;
              rail.receiveShadow = true;
              fenceGroup.add(rail);
            });
          }
        }
      };

      // Back, Left, Right, and Split Front Fence leaving a central 3.6m entrance gate
      addFenceSegment(-11, -10, 11, -10, 8);
      addFenceSegment(-11, -10, -11, 8, 7);
      addFenceSegment(11, -10, 11, 8, 7);
      addFenceSegment(-11, 8, -2.0, 8, 4);
      addFenceSegment(2.0, 8, 11, 8, 4);
      scene.add(fenceGroup);

      // Gate Arch & Weathered Wooden Sign Reading "أرضي"
      const gateGroup = new THREE.Group();
      const gateYLeft = groundHeightAt(-2.0, 8);
      const gateYRight = groundHeightAt(2.0, 8);
      const tallPostGeo = new THREE.CylinderGeometry(0.15, 0.17, 2.75, 12);

      const gatePostL = new THREE.Mesh(tallPostGeo, woodMat);
      gatePostL.position.set(-2.0, gateYLeft + 1.32, 8);
      gatePostL.castShadow = true;

      const gatePostR = new THREE.Mesh(tallPostGeo, woodMat);
      gatePostR.position.set(2.0, gateYRight + 1.32, 8);
      gatePostR.castShadow = true;

      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 0.22), woodMat);
      crossBeam.position.set(0, Math.max(gateYLeft, gateYRight) + 2.65, 8);
      crossBeam.castShadow = true;

      const ardiTex = makeArdiSignTexture();
      ardiTex.anisotropy = maxAniso;
      const signFaceMat = new THREE.MeshStandardMaterial({
        map: ardiTex,
        roughness: 0.7,
        metalness: 0.05,
      });
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 1.15, 0.14),
        [woodMat, woodMat, woodMat, woodMat, signFaceMat, signFaceMat]
      );
      signBoard.position.set(0, Math.max(gateYLeft, gateYRight) + 2.15, 8.05);
      signBoard.castShadow = true;

      gateGroup.add(gatePostL, gatePostR, crossBeam, signBoard);
      scene.add(gateGroup);

      // Helper to build a realistic composite multi-part deciduous countryside tree
      const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.9, metalness: 0.02 });
      const leafPalette = [0x2f6b2f, 0x3b7d33, 0x4b8b3b, 0x265828];
      const leafMats = leafPalette.map(
        (hex) =>
          new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.78,
            metalness: 0.02,
          })
      );

      const plantedTreeGroups: THREE.Group[] = [];

      function buildRealisticTree(treeIdx: number, scaleMult: number): THREE.Group {
        const tree = new THREE.Group();

        // Tapered trunk anchored at y=0
        const trunkH = 2.0 + seededOffset(treeIdx, 1) * 0.75;
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.28, trunkH, 10),
          barkMat
        );
        trunk.position.y = trunkH * 0.5;
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        tree.add(trunk);

        // Secondary branches
        for (let b = 0; b < 3; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.05, 8), barkMat);
          const ang = (b * Math.PI * 2) / 3 + seededOffset(treeIdx, b + 5) * 0.6;
          br.position.set(Math.cos(ang) * 0.36, trunkH * 0.72, Math.sin(ang) * 0.36);
          br.rotation.z = -Math.cos(ang) * 0.55;
          br.rotation.x = Math.sin(ang) * 0.55;
          br.castShadow = true;
          tree.add(br);
        }

        // Multi-cluster natural foliage canopy (5-7 organic volumes)
        const mainLeafMat = leafMats[treeIdx % leafMats.length];
        const altLeafMat = leafMats[(treeIdx + 1) % leafMats.length];

        const clusters = [
          { x: 0, y: trunkH + 0.55, z: 0, rx: 1.15, ry: 0.95, rz: 1.15, mat: mainLeafMat },
          { x: 0.65, y: trunkH + 0.18, z: 0.32, rx: 0.82, ry: 0.72, rz: 0.82, mat: altLeafMat },
          { x: -0.62, y: trunkH + 0.22, z: -0.26, rx: 0.84, ry: 0.74, rz: 0.82, mat: altLeafMat },
          { x: 0.16, y: trunkH + 0.28, z: -0.64, rx: 0.78, ry: 0.68, rz: 0.78, mat: mainLeafMat },
          { x: -0.22, y: trunkH + 0.16, z: 0.62, rx: 0.76, ry: 0.66, rz: 0.78, mat: mainLeafMat },
          { x: 0.04, y: trunkH + 1.08, z: 0.02, rx: 0.76, ry: 0.66, rz: 0.76, mat: altLeafMat },
        ];

        clusters.forEach((cl, ci) => {
          const geo = new THREE.DodecahedronGeometry(0.92, 1);
          const mesh = new THREE.Mesh(geo, cl.mat);
          mesh.scale.set(cl.rx, cl.ry, cl.rz);
          mesh.position.set(cl.x, cl.y, cl.z);
          mesh.rotation.y = seededOffset(treeIdx, 20 + ci) * Math.PI;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          tree.add(mesh);
        });

        tree.scale.setScalar(scaleMult);
        tree.rotation.y = seededOffset(treeIdx, 99) * Math.PI * 2;
        return tree;
      }

      // Arrange student's earned trees nicely inside the fenced plot (avoiding center footpath z>3 & x near 0)
      const count = plotStats.renderedTrees;
      for (let i = 0; i < count; i++) {
        // Golden spiral + slight organic jitter inside [-8.8..8.8] x [-8..5.6]
        const ratio = (i + 0.5) / Math.max(1, count);
        const angle = i * 2.39996;
        const radius = 2.0 + Math.sqrt(ratio) * 6.8;
        let tx = Math.cos(angle) * radius;
        let tz = Math.sin(angle) * radius * 0.82 - 1.2;
        if (Math.abs(tx) < 1.8 && tz > 1.8) {
          tx = tx >= 0 ? 2.4 : -2.4;
        }
        tx = THREE.MathUtils.clamp(tx, -8.8, 8.8);
        tz = THREE.MathUtils.clamp(tz, -8.2, 5.6);

        const gy = groundHeightAt(tx, tz);
        const naturalScale = 0.82 + seededOffset(i, 42) * 0.42;
        const treeGroup = buildRealisticTree(i, 0.05);
        treeGroup.position.set(tx, gy - 0.02, tz);
        (treeGroup as any).userData = { targetScale: naturalScale, phase: i * 0.9 };
        scene.add(treeGroup);
        plantedTreeGroups.push(treeGroup);
      }

      // Distant background treeline outside the fence for cinematic countryside horizon depth
      for (let j = 0; j < 26; j++) {
        const ang = (j / 26) * Math.PI * 2;
        const dist = 26 + seededOffset(j, 7) * 20;
        const bx = Math.cos(ang) * dist;
        const bz = Math.sin(ang) * dist;
        if (bz > 16 && Math.abs(bx) < 9) continue; // Keep front camera vista unobstructed
        const bgTree = buildRealisticTree(j + 200, 1.15 + seededOffset(j, 9) * 0.55);
        bgTree.position.set(bx, groundHeightAt(bx, bz) - 0.04, bz);
        scene.add(bgTree);
      }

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

        controls.update();

        // Smooth grow-in animation + subtle breeze sway on student's earned trees
        for (const tr of plantedTreeGroups) {
          const target = tr.userData.targetScale || 1;
          const nextS = THREE.MathUtils.damp(tr.scale.x, target, 3.6, dt);
          tr.scale.setScalar(nextS);
          tr.rotation.z = Math.sin(t * 0.85 + tr.userData.phase) * 0.014;
        }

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

  return (
    <div className="fixed inset-0 z-50 bg-[#cfe2ee] overflow-hidden select-none" dir="rtl">
      {webglFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#8fc1e3] via-[#dce8dc] to-[#4e7c38] p-6 text-center">
          <div className="max-w-md rounded-2xl bg-white border border-[#E5E7EB] p-6 shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#FFF0F0] text-[#E60000] flex items-center justify-center mx-auto">
              <Trees className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-[#1A1A1A]">أرضي — مزرعة {studentName}</h2>
            <p className="text-sm text-[#666666]">
              لديك حالياً <strong className="text-[#1A1A1A] tabular-nums">{displayTreeCount}</strong> شجرة مزروعة في أرضك.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-[#E60000] text-white text-xs font-bold cursor-pointer"
            >
              العودة إلى تركيز بلس
            </button>
          </div>
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full" />
      )}

      {/* Minimal Top Navigation Bar (Opaque surface, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none fixed top-4 inset-x-4 flex items-center justify-between z-10">
        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-[#1A1A1A] hover:border-[#E60000] text-xs font-bold shadow-[0_2px_8px_rgba(0,0,0,0.12)] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 text-[#E60000]" />
          <span>العودة لتركيز بلس</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => resetCamFnRef.current?.()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-[#1A1A1A] text-xs font-bold shadow-[0_2px_8px_rgba(0,0,0,0.12)] cursor-pointer"
            title="إعادة ضبط زاوية الكاميرا"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#666666]" />
            <span>زاوية البوابة</span>
          </button>
          <button
            type="button"
            onClick={() => setHudHidden((h) => !h)}
            className="px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-[#1A1A1A] text-xs font-bold shadow-[0_2px_8px_rgba(0,0,0,0.12)] cursor-pointer"
          >
            {hudHidden ? 'إظهار البيانات' : 'إخفاء الشريط'}
          </button>
        </div>
      </div>

      {/* Collapsible Compact Bottom Info Bar (Zero backdrop-blur over WebGL) */}
      {!hudHidden && (
        <div className="pointer-events-none fixed bottom-5 inset-x-4 flex justify-center z-10">
          <div className="pointer-events-auto max-w-xl w-full rounded-2xl bg-white border border-[#E5E7EB] px-5 py-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.15)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFF0F0] border border-[#E60000]/20 text-[#E60000] flex items-center justify-center shrink-0">
                <Trees className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs text-[#666666]">
                  <span className="font-bold text-[#1A1A1A]">أرضي</span>
                  <span aria-hidden="true">·</span>
                  <span>مزرعة {studentName.split(' ')[0]}</span>
                </div>
                <p className="text-xs text-[#666666] mt-0.5">
                  {displayTreeCount === 0
                    ? 'الأرض جاهزة للزراعة — أتمّ جلسة تركيز واجتز اختبارها لتنمو أول شجرة.'
                    : `ينمو في أرضك الآن ${displayTreeCount} شجرة مكتملة من جلسات التركيز الموثقة.`}
                </p>
              </div>
            </div>

            <div className="text-left shrink-0">
              <span className="text-[11px] text-[#666666] block">إجمالي الأشجار</span>
              <span className="text-xl font-extrabold text-[#E60000] tabular-nums">{displayTreeCount}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
