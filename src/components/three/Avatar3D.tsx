import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AvatarConfig, AvatarState } from '../../types';

const TOP_COLORS: Record<string, number> = {
  tee_cream: 0xfff8e7,
  tee_sage: 0x38bdf8,
  hoodie_forest: 0x2ea5e8,
  hoodie_orange: 0xffc91f,
  sweater_knit: 0xff2e4d,
  varsity_pro: 0x111111,
};

const PANTS_COLORS: Record<string, number> = {
  chinos_beige: 0xe6d7b8,
  denim_indigo: 0x2ea5e8,
  joggers_charcoal: 0x222222,
  trousers_olive: 0x6ed95b,
};

const SHOE_COLORS: Record<string, number> = {
  sneakers_white: 0xffffff,
  boots_tan: 0x8b5a36,
  runners_orange: 0xff2e4d,
  loafers_dark: 0x111111,
};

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

interface Avatar3DProps {
  config: AvatarConfig;
  state?: AvatarState;
  heightClass?: string;
}

export const Avatar3D: React.FC<Avatar3DProps> = ({
  config,
  state = 'idle',
  heightClass = 'h-72',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<AvatarState>(state);
  stateRef.current = state;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 320;
    const height = container.clientHeight || 288;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfff8e7);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 1.38, 3.85);
    camera.lookAt(0, 1.08, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xffffff, 0x38bdf8, 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff6dc, 1.5);
    key.position.set(3, 5, 4);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    // Pedestal floor
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.02, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0xe0f4fe, roughness: 0.65 })
    );
    pedestal.position.y = -0.04;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const root = new THREE.Group();
    scene.add(root);

    const skinMat = new THREE.MeshStandardMaterial({ color: config.skinColor, roughness: 0.52 });
    const hairMat = new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.72 });
    const topMat = new THREE.MeshStandardMaterial({ color: TOP_COLORS[config.top] ?? 0x38bdf8, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: PANTS_COLORS[config.pants] ?? 0xe6d7b8, roughness: 0.74 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: SHOE_COLORS[config.shoes] ?? 0xffffff, roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });

    // Legs & Shoes
    const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.56, 8, 12), pantsMat);
    leftLeg.position.set(-0.15, 0.44, 0);
    const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.56, 8, 12), pantsMat);
    rightLeg.position.set(0.15, 0.44, 0);

    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.28), shoeMat);
    leftShoe.position.set(-0.15, 0.06, 0.05);
    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.28), shoeMat);
    rightShoe.position.set(0.15, 0.06, 0.05);
    root.add(leftLeg, rightLeg, leftShoe, rightShoe);

    // Upper body pivot
    const upperBody = new THREE.Group();
    upperBody.position.y = 0.8;
    root.add(upperBody);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 10, 16), topMat);
    torso.scale.set(1.06, 1.0, 0.78);
    torso.position.y = 0.3;
    torso.castShadow = true;
    upperBody.add(torso);

    // Optional Varsity stripe or Hoodie pocket
    if (config.top.startsWith('hoodie') || config.top === 'varsity_pro') {
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.16, 0.06),
        new THREE.MeshStandardMaterial({ color: config.top === 'varsity_pro' ? 0xffc91f : 0x38bdf8, roughness: 0.7 })
      );
      pocket.position.set(0, 0.14, 0.2);
      upperBody.add(pocket);
    }

    // Accessory: Backpack
    if (config.accessory === 'backpack_leather') {
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.46, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.55 })
      );
      pack.position.set(0, 0.3, -0.25);
      upperBody.add(pack);
    }

    // Arms
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.34, 0.52, 0);
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.36, 8, 12), topMat);
    leftArm.position.y = -0.2;
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), skinMat);
    leftHand.position.y = -0.42;
    leftArmGroup.add(leftArm, leftHand);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.34, 0.52, 0);
    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.36, 8, 12), topMat);
    rightArm.position.y = -0.2;
    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), skinMat);
    rightHand.position.y = -0.42;
    rightArmGroup.add(rightArm, rightHand);

    if (config.accessory === 'smart_watch') {
      const watch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.04, 14),
        new THREE.MeshStandardMaterial({ color: 0xff2e4d, roughness: 0.2, metalness: 0.5 })
      );
      watch.position.y = -0.36;
      rightArmGroup.add(watch);
    }
    upperBody.add(leftArmGroup, rightArmGroup);

    // Neck & Head Group
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.72;
    upperBody.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.16, 12), skinMat);
    neck.position.y = 0.05;
    headGroup.add(neck);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.33, 28, 24), skinMat);
    if (config.faceShape === 'square') headMesh.scale.set(1.06, 0.98, 0.96);
    else if (config.faceShape === 'round') headMesh.scale.set(1.08, 0.96, 1.02);
    else headMesh.scale.set(0.96, 1.08, 0.96);
    headMesh.position.y = 0.34;
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.065, 12, 10);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.33, 0.33, 0);
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.33, 0.33, 0);
    headGroup.add(earL, earR);

    // Eyes
    const eyeGroupL = new THREE.Group();
    const eyeGroupR = new THREE.Group();
    const eyeWhiteL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), whiteMat);
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), darkMat);
    pupilL.position.z = 0.036;
    eyeGroupL.add(eyeWhiteL, pupilL);
    eyeGroupL.position.set(-0.115, 0.36, 0.285);

    const eyeWhiteR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), whiteMat);
    const pupilR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), darkMat);
    pupilR.position.z = 0.036;
    eyeGroupR.add(eyeWhiteR, pupilR);
    eyeGroupR.position.set(0.115, 0.36, 0.285);
    headGroup.add(eyeGroupL, eyeGroupR);

    // Eyebrows
    const browWidth = config.eyebrows === 'bold' ? 0.12 : 0.105;
    const browHeight = config.eyebrows === 'bold' ? 0.028 : 0.018;
    const browL = new THREE.Mesh(new THREE.BoxGeometry(browWidth, browHeight, 0.02), hairMat);
    browL.position.set(-0.115, 0.45, 0.305);
    const browR = new THREE.Mesh(new THREE.BoxGeometry(browWidth, browHeight, 0.02), hairMat);
    browR.position.set(0.115, 0.45, 0.305);
    if (config.eyebrows === 'arched') {
      browL.rotation.z = 0.14;
      browR.rotation.z = -0.14;
    }
    headGroup.add(browL, browR);

    // Nose
    const noseScale = config.nose === 'button' ? 0.036 : config.nose === 'sharp' ? 0.048 : 0.042;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(noseScale, 10, 8), skinMat);
    nose.position.set(0, 0.29, 0.335);
    headGroup.add(nose);

    // Mouth
    const mouthColor = config.mouth === 'grin' ? 0xffffff : 0x8f3f36;
    const mouthW = config.mouth === 'focused' ? 0.08 : 0.13;
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(mouthW * 0.5, 0.015, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: mouthColor, roughness: 0.4 })
    );
    mouth.rotation.x = Math.PI;
    mouth.position.set(0, 0.20, 0.315);
    headGroup.add(mouth);

    // Beard
    if (config.beard !== 'none') {
      const beardOpacity = config.beard === 'stubble' ? 0.65 : 1;
      const beardMat = new THREE.MeshStandardMaterial({
        color: config.hairColor,
        roughness: 0.85,
        transparent: beardOpacity < 1,
        opacity: beardOpacity,
      });
      const jawRadius = config.beard === 'full' ? 0.345 : 0.325;
      const beardMesh = new THREE.Mesh(
        new THREE.SphereGeometry(jawRadius, 22, 16, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.4),
        beardMat
      );
      beardMesh.position.set(0, 0.32, 0.03);
      headGroup.add(beardMesh);
    }

    // Glasses
    if (config.glasses !== 'none') {
      const frameColor = config.glasses === 'round_gold' ? 0xffc91f : 0x111111;
      const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.25, metalness: 0.75 });
      const lensRadius = config.glasses === 'wayfarer' ? 0.085 : 0.075;
      const gL = new THREE.Mesh(new THREE.TorusGeometry(lensRadius, 0.012, 8, 20), frameMat);
      gL.position.set(-0.115, 0.36, 0.335);
      const gR = new THREE.Mesh(new THREE.TorusGeometry(lensRadius, 0.012, 8, 20), frameMat);
      gR.position.set(0.115, 0.36, 0.335);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.015), frameMat);
      bridge.position.set(0, 0.37, 0.338);
      headGroup.add(gL, gR, bridge);
    }

    // Hair Styles
    if (config.hairStyle !== 'bald') {
      if (config.hairStyle === 'hijab') {
        const hijabMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.65 });
        const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.37, 24, 18), hijabMat);
        wrap.position.set(0, 0.36, -0.02);
        const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, 0.26, 20), hijabMat);
        drape.position.set(0, 0.07, 0.01);
        headGroup.add(wrap, drape);
      } else {
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.345, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
          hairMat
        );
        cap.position.set(0, 0.38, -0.015);
        headGroup.add(cap);

        if (config.hairStyle === 'curly') {
          for (let i = 0; i < 9; i++) {
            const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), hairMat);
            const ang = (i / 9) * Math.PI * 2;
            puff.position.set(Math.cos(ang) * 0.24, 0.62, Math.sin(ang) * 0.22);
            headGroup.add(puff);
          }
        } else if (config.hairStyle === 'spiky') {
          for (let i = -2; i <= 2; i++) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 8), hairMat);
            spike.position.set(i * 0.08, 0.72, 0.06);
            spike.rotation.z = -i * 0.22;
            headGroup.add(spike);
          }
        } else if (config.hairStyle === 'long_wave' || config.hairStyle === 'bob') {
          const backLen = config.hairStyle === 'long_wave' ? 0.48 : 0.26;
          const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, backLen, 18), hairMat);
          backHair.position.set(0, 0.32 - backLen * 0.35, -0.09);
          headGroup.add(backHair);
        } else if (config.hairStyle === 'bun') {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), hairMat);
          bun.position.set(0, 0.71, -0.14);
          headGroup.add(bun);
        }
      }
    }

    // Hats
    if (config.hat !== 'none') {
      const hatColor = config.hat === 'beanie_orange' ? 0xffc91f : config.hat === 'bucket_cream' ? 0xfff8e7 : 0x2ea5e8;
      const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.7 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.365, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hatMat);
      dome.position.set(0, 0.44, 0);
      headGroup.add(dome);
      if (config.hat === 'cap_forest') {
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.025, 20, 1, false, -0.9, 1.8), hatMat);
        brim.position.set(0, 0.48, 0.14);
        headGroup.add(brim);
      } else if (config.hat === 'bucket_cream') {
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.06, 24, 1, true), hatMat);
        brim.position.set(0, 0.43, 0);
        headGroup.add(brim);
      }
    }

    if (config.accessory === 'headband') {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.03, 10, 24),
        new THREE.MeshStandardMaterial({ color: 0xff2e4d, roughness: 0.6 })
      );
      band.rotation.x = Math.PI / 2 - 0.35;
      band.position.set(0, 0.54, 0.02);
      headGroup.add(band);
    }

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
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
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
      const st = stateRef.current;

      let targetRootY = 0;
      let targetHeadX = 0;
      let targetArmZ = 0.12;
      let eyeScaleY = 1;

      if (st === 'focusing') {
        targetHeadX = 0.14;
        targetArmZ = 0.25;
        root.rotation.y = Math.sin(t * 0.6) * 0.08;
      } else if (st === 'celebrating') {
        targetRootY = Math.abs(Math.sin(t * 5.2)) * 0.28;
        targetArmZ = 2.45;
        root.rotation.y = Math.sin(t * 3) * 0.3;
      } else if (st === 'resting') {
        targetRootY = Math.sin(t * 1.5) * 0.04;
        targetHeadX = -0.05 + Math.sin(t * 0.9) * 0.04;
        targetArmZ = 0.45;
        eyeScaleY = 0.72;
        root.rotation.y = Math.sin(t * 0.5) * 0.22;
      } else if (st === 'sleeping') {
        targetHeadX = 0.26 + Math.sin(t * 1.4) * 0.04;
        headGroup.rotation.z = 0.18;
        eyeScaleY = 0.15;
        root.rotation.y = 0;
      } else {
        headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, 0, 6, dt);
        root.rotation.y = Math.sin(t * 0.9) * 0.14;
      }

      root.position.y = THREE.MathUtils.damp(root.position.y, targetRootY, 10, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadX, 6, dt);
      leftArmGroup.rotation.z = THREE.MathUtils.damp(leftArmGroup.rotation.z, -targetArmZ, 8, dt);
      rightArmGroup.rotation.z = THREE.MathUtils.damp(rightArmGroup.rotation.z, targetArmZ, 8, dt);
      eyeGroupL.scale.y = THREE.MathUtils.damp(eyeGroupL.scale.y, eyeScaleY, 10, dt);
      eyeGroupR.scale.y = THREE.MathUtils.damp(eyeGroupR.scale.y, eyeScaleY, 10, dt);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 288;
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
  }, [config]);

  return (
    <div className="relative w-full">
      <div ref={mountRef} className={`w-full ${heightClass} rounded-2xl overflow-hidden`} />
      {state === 'sleeping' && (
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#111111] text-[#FFC91F] text-xs font-extrabold">
          نايم · مش موجود
        </div>
      )}
      {state === 'resting' && (
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#6ED95B] text-[#111111] text-xs font-extrabold">
          وقت الاستراحة · ريّح عينيك
        </div>
      )}
    </div>
  );
};

interface AvatarBadgeProps {
  config?: AvatarConfig;
  size?: number;
  isPremium?: boolean | number;
  avatarUrl?: string;
  name?: string;
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  size = 40,
  isPremium = false,
  avatarUrl = '',
  name = '',
}) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase()
      : (parts[0]?.slice(0, 2) || 'SH').toUpperCase();

  return (
    <div className="relative inline-flex shrink-0">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name || 'صورة الطالب'}
          referrerPolicy="no-referrer"
          style={{ width: size, height: size }}
          className={`rounded-full object-cover shrink-0 bg-[var(--sh-elevated)] ${
            isPremium
              ? 'ring-2 ring-[#F59E0B] border border-white'
              : 'border border-[var(--sh-border)]'
          }`}
        />
      ) : (
        <div
          style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
          className={`rounded-full shrink-0 flex items-center justify-center font-extrabold tracking-tight select-none ${
            isPremium
              ? 'bg-[#6D28D9] text-[#A3E635] ring-2 ring-[#F59E0B] border border-white'
              : 'bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635] border border-[#6D28D9]/30'
          }`}
        >
          {initials}
        </div>
      )}
      {Boolean(isPremium) && (
        <span
          className="absolute -bottom-0.5 -left-0.5 w-4 h-4 rounded-full bg-[#D97706] border-2 border-white flex items-center justify-center shadow-xs"
          title="عضوية VIP"
        >
          <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 fill-white">
            <path d="M2 12L1 5l4 3 3-5 3 5 4-3-1 7H2z" />
          </svg>
        </span>
      )}
    </div>
  );
};
