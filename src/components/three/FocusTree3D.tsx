import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FarmTreeSpecies, TreeStage } from '../../types';

interface FocusTree3DProps {
  progressPercent: number; // 0 to 100
  isStudying?: boolean;
  isPremium?: boolean;
  treeSpecies?: FarmTreeSpecies;
  waterTrigger?: number;
  heightClass?: string;
}

export function getTreeStage(percent: number): TreeStage {
  if (percent >= 100) return 'شجرة كاملة';
  if (percent >= 60) return 'شجرة كبيرة';
  if (percent >= 30) return 'شجرة صغيرة';
  if (percent >= 10) return 'برعم';
  return 'بذرة';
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

export const FocusTree3D: React.FC<FocusTree3DProps> = ({
  progressPercent,
  isStudying = false,
  isPremium = false,
  treeSpecies = 'emerald_pine',
  waterTrigger = 0,
  heightClass = 'h-72',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({
    progressPercent,
    isStudying,
    isPremium,
    treeSpecies,
    waterTrigger,
    lastWater: 0,
  });
  propsRef.current.progressPercent = progressPercent;
  propsRef.current.isStudying = isStudying;
  propsRef.current.isPremium = isPremium;
  propsRef.current.treeSpecies = treeSpecies;
  propsRef.current.waterTrigger = waterTrigger;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isDarkDoc = document.documentElement.classList.contains('dark');
    const width = container.clientWidth || 380;
    const height = container.clientHeight || 288;

    const scene = new THREE.Scene();
    const bgHex = isDarkDoc ? 0x0b1120 : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.032);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 2.7, 6.2);
    camera.lookAt(0, 1.35, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(isDarkDoc ? 0xcbd5e1 : 0xffffff, isDarkDoc ? 0x1e293b : 0x64748b, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    keyLight.position.set(4.5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6366f1, 0.85);
    rimLight.position.set(-4, 4, -4);
    scene.add(rimLight);

    // Studio floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDarkDoc ? 0x111827 : 0xe2e8f0,
      roughness: 0.88,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const treeRoot = new THREE.Group();
    scene.add(treeRoot);

    const potMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.25 });
    const potRimMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.28, metalness: 0.4 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x452b1a, roughness: 0.96, metalness: 0.0 });

    const potPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.68, 0.0),
      new THREE.Vector2(0.84, 0.56),
      new THREE.Vector2(0.88, 0.64),
      new THREE.Vector2(0.76, 0.64),
      new THREE.Vector2(0.0, 0.56),
    ];
    const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPoints, 32), potMat);
    potMesh.castShadow = true;
    potMesh.receiveShadow = true;
    treeRoot.add(potMesh);

    const potBand = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.048, 12, 32), potRimMat);
    potBand.rotation.x = Math.PI / 2;
    potBand.position.y = 0.61;
    treeRoot.add(potBand);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.72, 0.08, 28), soilMat);
    soil.position.y = 0.57;
    soil.receiveShadow = true;
    treeRoot.add(soil);

    // Stage 1: Seed
    const stageSeed = new THREE.Group();
    stageSeed.position.y = 0.61;
    const seedShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.65 })
    );
    seedShell.scale.set(1, 1.3, 1);
    seedShell.position.y = 0.1;
    seedShell.castShadow = true;
    const seedCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: 0x5c3a1b, roughness: 0.85 })
    );
    seedCap.position.y = 0.14;
    const shootMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    const tinyShoot = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 12), shootMat);
    tinyShoot.position.set(0.03, 0.3, 0);
    tinyShoot.rotation.z = -0.25;
    stageSeed.add(seedShell, seedCap, tinyShoot);
    treeRoot.add(stageSeed);

    // Stage 2: Sprout
    const stageSprout = new THREE.Group();
    stageSprout.position.y = 0.61;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.04, 0.42, 0.02),
      new THREE.Vector3(-0.02, 0.85, 0),
    ]);
    const sproutStemMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 });
    const sproutStem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 16, 0.05, 10, false), sproutStemMat);
    sproutStem.castShadow = true;
    stageSprout.add(sproutStem);

    const leafGeo = new THREE.SphereGeometry(0.24, 16, 14);
    leafGeo.scale(1.5, 0.32, 0.85);
    const leafMatBright = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.4 });
    const leaf1 = new THREE.Mesh(leafGeo, leafMatBright);
    leaf1.position.set(0.22, 0.78, 0.04);
    leaf1.rotation.z = 0.38;
    const leaf2 = new THREE.Mesh(leafGeo, leafMatBright);
    leaf2.position.set(-0.22, 0.72, -0.04);
    leaf2.rotation.z = -0.42;
    stageSprout.add(leaf1, leaf2);
    treeRoot.add(stageSprout);

    // Stage 3/4/5: Multi-species Tree (Emerald Pine / Sakura / Golden Oak / Crystal Tree / Withered)
    const treeModel = new THREE.Group();
    treeModel.position.y = 0.61;
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4730, roughness: 0.85, metalness: 0.05 });
    const canopyDeep = new THREE.MeshPhysicalMaterial({ color: 0x059669, roughness: 0.45, metalness: 0.08, clearcoat: 0.2 });
    const canopyMid = new THREE.MeshPhysicalMaterial({ color: 0x10b981, roughness: 0.4, metalness: 0.1, clearcoat: 0.25 });
    const canopyTop = new THREE.MeshPhysicalMaterial({ color: 0x34d399, roughness: 0.35, metalness: 0.15, clearcoat: 0.35 });
    const blossomMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3, metalness: 0.1, emissive: 0x000000, emissiveIntensity: 0.3 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 1.55, 16), barkMat);
    trunk.position.y = 0.77;
    trunk.castShadow = true;
    treeModel.add(trunk);

    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.85, 12), barkMat);
    branch1.position.set(0.32, 1.25, 0.08);
    branch1.rotation.z = -0.68;
    branch1.castShadow = true;

    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.8, 12), barkMat);
    branch2.position.set(-0.32, 1.32, -0.1);
    branch2.rotation.z = 0.66;
    branch2.castShadow = true;
    treeModel.add(branch1, branch2);

    const canopyGroup = new THREE.Group();
    canopyGroup.position.y = 1.85;
    const puffs = [
      { pos: [0, 0.38, 0], r: 0.72, mat: canopyMid },
      { pos: [0.55, -0.05, 0.16], r: 0.52, mat: canopyDeep },
      { pos: [-0.56, 0.0, -0.14], r: 0.54, mat: canopyDeep },
      { pos: [0.14, 0.14, 0.48], r: 0.48, mat: canopyMid },
      { pos: [-0.18, 0.16, -0.48], r: 0.48, mat: canopyMid },
      { pos: [0.0, 0.72, 0.04], r: 0.46, mat: canopyTop },
    ];
    for (const p of puffs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), p.mat);
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      m.castShadow = true;
      m.receiveShadow = true;
      canopyGroup.add(m);
    }

    const blossomGroup = new THREE.Group();
    const fruitSpots = [
      [0.48, 0.18, 0.42],
      [-0.45, 0.24, 0.35],
      [0.12, 0.56, 0.42],
      [-0.22, -0.08, 0.54],
      [0.35, -0.12, -0.42],
      [-0.36, 0.44, -0.25],
    ];
    for (const f of fruitSpots) {
      const fruit = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), blossomMat);
      fruit.position.set(f[0], f[1], f[2]);
      blossomGroup.add(fruit);
    }
    canopyGroup.add(blossomGroup);
    treeModel.add(canopyGroup);
    treeRoot.add(treeModel);

    // Floating Aura Sparkles (VIP / Sakura / Crystal)
    const auraParticles: THREE.Mesh[] = [];
    const sparkleMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.6,
    });
    const sparkleGeo = new THREE.OctahedronGeometry(0.06, 0);
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(sparkleGeo, sparkleMat);
      sp.visible = false;
      scene.add(sp);
      auraParticles.push(sp);
    }

    // Watering drops
    const drops: THREE.Mesh[] = [];
    const dropMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.1 });
    const dropGeo = new THREE.SphereGeometry(0.045, 10, 8);
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(dropGeo, dropMat);
      d.visible = false;
      scene.add(d);
      drops.push(d);
    }
    let waterAnimTimer = 0;

    let frameId = 0;
    const clock = new THREE.Clock();
    let disposed = false;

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

    function applySpeciesStyle(species: FarmTreeSpecies, isPrem: boolean) {
      const activeSpecies: FarmTreeSpecies =
        species === 'emerald_pine' && isPrem ? 'golden_oak' : species;

      if (activeSpecies === 'withered') {
        potRimMat.color.setHex(0xef4444);
        barkMat.color.setHex(0x4b3b34);
        canopyDeep.color.setHex(0x57534e);
        canopyMid.color.setHex(0x78716c);
        canopyTop.color.setHex(0xa8a29e);
        canopyDeep.metalness = 0.0;
        canopyMid.metalness = 0.0;
        blossomMat.color.setHex(0xef4444);
        sparkleMat.color.setHex(0xef4444);
        sparkleMat.emissive.setHex(0xef4444);
        canopyGroup.visible = true;
      } else if (activeSpecies === 'sakura') {
        potRimMat.color.setHex(0xf472b6);
        barkMat.color.setHex(0x5b3a2e);
        canopyDeep.color.setHex(0xdb2777);
        canopyMid.color.setHex(0xf472b6);
        canopyTop.color.setHex(0xfbcfe8);
        canopyDeep.metalness = 0.08;
        canopyMid.metalness = 0.1;
        blossomMat.color.setHex(0xfdf2f8);
        blossomMat.emissive.setHex(0xf472b6);
        sparkleMat.color.setHex(0xf9a8d4);
        sparkleMat.emissive.setHex(0xec4899);
      } else if (activeSpecies === 'golden_oak') {
        potRimMat.color.setHex(0xf59e0b);
        barkMat.color.setHex(0x784b2a);
        canopyDeep.color.setHex(0xd97706);
        canopyMid.color.setHex(0xf59e0b);
        canopyTop.color.setHex(0xfde047);
        canopyDeep.metalness = 0.25;
        canopyMid.metalness = 0.35;
        blossomMat.color.setHex(0xfef08a);
        blossomMat.emissive.setHex(0xf59e0b);
        sparkleMat.color.setHex(0xfbbf24);
        sparkleMat.emissive.setHex(0xf59e0b);
      } else if (activeSpecies === 'crystal_tree') {
        potRimMat.color.setHex(0x6366f1);
        barkMat.color.setHex(0x312e81);
        canopyDeep.color.setHex(0x4f46e5);
        canopyMid.color.setHex(0x6366f1);
        canopyTop.color.setHex(0x38bdf8);
        canopyDeep.metalness = 0.45;
        canopyMid.metalness = 0.55;
        canopyTop.clearcoat = 1.0;
        blossomMat.color.setHex(0xa5f3fc);
        blossomMat.emissive.setHex(0x38bdf8);
        sparkleMat.color.setHex(0x818cf8);
        sparkleMat.emissive.setHex(0x6366f1);
      } else {
        // emerald_pine
        potRimMat.color.setHex(0x10b981);
        barkMat.color.setHex(0x6b4730);
        canopyDeep.color.setHex(0x059669);
        canopyMid.color.setHex(0x10b981);
        canopyTop.color.setHex(0x34d399);
        canopyDeep.metalness = 0.05;
        canopyMid.metalness = 0.08;
        blossomMat.color.setHex(0xf59e0b);
        blossomMat.emissive.setHex(0x000000);
        sparkleMat.color.setHex(0x34d399);
        sparkleMat.emissive.setHex(0x10b981);
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.getElapsedTime();
      const { progressPercent: pct, isStudying: studying, isPremium: prem, treeSpecies: spType, waterTrigger: wt } = propsRef.current;

      applySpeciesStyle(spType, Boolean(prem));

      if (wt !== propsRef.current.lastWater) {
        propsRef.current.lastWater = wt;
        waterAnimTimer = 1.6;
        drops.forEach((d, idx) => {
          d.visible = true;
          d.position.set(Math.sin(idx * 2.1) * 0.7, 3.2 + (idx % 4) * 0.3, Math.cos(idx * 1.7) * 0.6);
        });
      }

      if (waterAnimTimer > 0) {
        waterAnimTimer -= dt;
        drops.forEach((d) => {
          d.position.y -= dt * 2.4;
          if (d.position.y < 0.62) d.position.y = 3.1;
        });
        if (waterAnimTimer <= 0) {
          drops.forEach((d) => {
            d.visible = false;
          });
        }
      }

      const stage = getTreeStage(pct);
      stageSeed.visible = stage === 'بذرة';
      stageSprout.visible = stage === 'برعم';
      treeModel.visible = stage === 'شجرة صغيرة' || stage === 'شجرة كبيرة' || stage === 'شجرة كاملة';

      const growthSpeed = prem ? 8.5 : 5;
      if (treeModel.visible) {
        const targetScale =
          stage === 'شجرة صغيرة' ? 0.62 : stage === 'شجرة كبيرة' ? 0.88 : 1.08;
        treeModel.scale.setScalar(THREE.MathUtils.damp(treeModel.scale.x, targetScale, growthSpeed, dt));
        blossomGroup.visible = stage === 'شجرة كاملة' && spType !== 'withered';
      }

      const showAura = spType !== 'withered' && (Boolean(prem) || spType === 'sakura' || spType === 'crystal_tree' || spType === 'golden_oak');
      auraParticles.forEach((sp, i) => {
        sp.visible = showAura;
        if (showAura) {
          const angle = t * (stage === 'شجرة كاملة' ? 1.5 : 0.9) + (i * Math.PI * 2) / auraParticles.length;
          const radius = 1.05 + Math.sin(t * 2 + i) * 0.22;
          sp.position.set(
            Math.cos(angle) * radius,
            1.4 + ((i % 4) * 0.45) + Math.sin(t * 2.2 + i) * 0.25,
            Math.sin(angle) * radius
          );
          sp.rotation.y = t * 2.5 + i;
          sp.rotation.x = t * 1.7;
        }
      });

      const swayAmp = spType === 'withered' ? 0.005 : studying ? 0.055 : 0.022;
      const swayRate = prem ? 2.0 : 1.4;
      treeRoot.rotation.y = Math.sin(t * 0.45) * 0.22;
      canopyGroup.rotation.z = Math.sin(t * swayRate) * swayAmp;
      stageSprout.rotation.z = Math.sin(t * 1.8) * swayAmp * 1.4;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 288;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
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
  }, []);

  return <div ref={mountRef} className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10`} />;
};
