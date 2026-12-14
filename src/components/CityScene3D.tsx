import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  POND_POS,
  RAMPS,
  SKY_RINGS,
  WORLD_RADIUS,
  buildToyProps,
  distance2D,
} from '../game/stations.ts';
import type { StuntState } from '../game/transitState.ts';

interface CityScene3DProps {
  state: StuntState;
  onToyHit: () => void;
}

interface PropRuntime {
  mesh: THREE.Object3D;
  kind: 'pin' | 'cube' | 'balloon';
  homeX: number;
  homeY: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  hitTimer: number;
}

interface Particle {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  baseScale: number;
}

function createScenicPark(): THREE.Group {
  const group = new THREE.Group();

  // Wide clean lawn
  const lawn = new THREE.Mesh(
    new THREE.CylinderGeometry(WORLD_RADIUS + 8, WORLD_RADIUS + 10, 2, 64),
    new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95 }),
  );
  lawn.position.y = -1;
  lawn.receiveShadow = true;
  group.add(lawn);

  // Soft distant pastel hills around horizon
  const hillColors = [0x4ade80, 0x34d399, 0x6ee7b7];
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const dist = WORLD_RADIUS + 4;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(9 + (i % 3) * 3.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: hillColors[i % hillColors.length], roughness: 0.9 }),
    );
    hill.position.set(Math.cos(angle) * dist, -0.4, Math.sin(angle) * dist);
    group.add(hill);
  }

  // Single wide, clean toy highway loop (radius ~27)
  const roadSegments = 120;
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  for (let i = 0; i < roadSegments; i++) {
    const theta = (i / roadSegments) * Math.PI * 2;
    const rx = Math.sin(theta) * 27;
    const rz = -Math.cos(theta) * 27;
    const tile = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 1.8), roadMat);
    tile.position.set(rx, 0.04, rz);
    tile.rotation.y = theta;
    tile.receiveShadow = true;
    group.add(tile);

    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.9), dashMat);
      dash.position.set(rx, 0.09, rz);
      dash.rotation.y = theta;
      group.add(dash);
    }
  }

  // Clean decorative rounded trees far on outer rim
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + 0.2;
    const r = 44 + (i % 2) * 8;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 7), trunkMat);
    trunk.position.set(Math.cos(angle) * r, 1.1, Math.sin(angle) * r);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1), treeMat);
    crown.position.set(Math.cos(angle) * r, 3.2, Math.sin(angle) * r);
    crown.castShadow = true;
    group.add(trunk, crown);
  }

  return group;
}

function createRainbowRampMesh(colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const stripeColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.35, 6.2),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4 }),
  );
  base.rotation.x = -0.3;
  base.position.y = 0.95;
  base.castShadow = true;
  group.add(base);

  stripeColors.forEach((col, idx) => {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.14, 0.78),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25 }),
    );
    const offsetZ = -2.2 + idx * 0.88;
    stripe.position.set(0, 1.18 - offsetZ * 0.31, offsetZ);
    stripe.rotation.x = -0.3;
    group.add(stripe);
  });

  return group;
}

function createStuntVehicle() {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const wheelPositions: [number, number, number][] = [
    [-1.15, 0.48, 1.35],
    [1.15, 0.48, 1.35],
    [-1.15, 0.48, -1.35],
    [1.15, 0.48, -1.35],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    bodyTiltGroup.add(w);
    wheels.push(w);
  }

  const paintMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

  // 1. Toy Bus
  const busGroup = new THREE.Group();
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.1, 4.1), paintMat);
  busBody.position.y = 1.45;
  busBody.castShadow = true;
  const busRoof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.25, 3.9), creamMat);
  busRoof.position.y = 2.6;
  const busWin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.78, 0.12), winMat);
  busWin.position.set(0, 1.9, 2.06);
  busGroup.add(busBody, busRoof, busWin);
  bodyTiltGroup.add(busGroup);

  // 2. Toy Metro
  const metroGroup = new THREE.Group();
  const metroBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.75, 4.3), paintMat);
  metroBody.position.y = 1.3;
  metroBody.castShadow = true;
  const metroWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 0.12), winMat);
  metroWin.position.set(0, 1.5, 2.16);
  const metroStripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.25, 4.32), creamMat);
  metroStripe.position.y = 0.95;
  metroGroup.add(metroBody, metroWin, metroStripe);
  bodyTiltGroup.add(metroGroup);

  // 3. Hotdog Car
  const hotdogGroup = new THREE.Group();
  const bun = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.95, 2.5, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.65 }),
  );
  bun.rotation.x = Math.PI / 2;
  bun.position.y = 1.25;
  bun.castShadow = true;
  const sausage = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.58, 3.2, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
  );
  sausage.rotation.x = Math.PI / 2;
  sausage.position.y = 1.78;
  const mustard = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.14, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xfef08a }),
  );
  mustard.position.y = 2.35;
  hotdogGroup.add(bun, sausage, mustard);
  bodyTiltGroup.add(hotdogGroup);

  // 4. Rocket Sky Bus
  const rocketGroup = new THREE.Group();
  const rocketBody = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 2.6, 8, 16), paintMat);
  rocketBody.rotation.x = Math.PI / 2;
  rocketBody.position.y = 1.4;
  rocketBody.castShadow = true;
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 14), winMat);
  cockpit.position.set(0, 1.85, 0.95);
  const jetLeft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 1.1, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155 }),
  );
  jetLeft.rotation.x = Math.PI / 2;
  jetLeft.position.set(-0.65, 1.3, -2.15);
  const jetRight = jetLeft.clone();
  jetRight.position.x = 0.65;
  rocketGroup.add(rocketBody, cockpit, jetLeft, jetRight);
  bodyTiltGroup.add(rocketGroup);

  // Wings for Flying Mode
  const wingGeo = new THREE.BoxGeometry(3.2, 0.16, 1.45);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-2.35, 1.4, 0.0);
  leftWing.scale.x = 0.01;
  leftWing.visible = false;
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(2.35, 1.4, 0.0);
  rightWing.scale.x = 0.01;
  rightWing.visible = false;
  bodyTiltGroup.add(leftWing, rightWing);

  // Blob shadow under car (gives instant height perception while flying!)
  const shadowBlob = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.25 }),
  );
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.y = 0.06;

  return {
    root,
    bodyTiltGroup,
    shadowBlob,
    paintMat,
    busGroup,
    metroGroup,
    hotdogGroup,
    rocketGroup,
    leftWing,
    rightWing,
    wheels,
  };
}

export function CityScene3D({ state, onToyHit }: CityScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<StuntState>(state);
  const onToyHitRef = useRef(onToyHit);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    onToyHitRef.current = onToyHit;
  }, [onToyHit]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.Fog(0xbae6fd, 75, 165);

    const camera = new THREE.PerspectiveCamera(46, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 240);
    camera.position.set(0, 18, 28);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 1.25);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(28, 46, 22);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const d = 52;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    scene.add(createScenicPark());

    // Fluffy Sky Clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const cloud = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2), cloudMat);
      cloud.position.set(Math.cos(angle) * 34, 20 + (i % 2) * 3, Math.sin(angle) * 34);
      cloud.scale.set(1.8, 0.7, 1.1);
      scene.add(cloud);
    }

    // 3 Rainbow Ramps
    for (const r of RAMPS) {
      const rampMesh = createRainbowRampMesh(r.color);
      rampMesh.position.set(r.x, 0, r.z);
      rampMesh.rotation.y = r.heading;
      scene.add(rampMesh);
    }

    // Duck Pond + Rubber Duck
    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(POND_POS.radius, POND_POS.radius + 0.4, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }),
    );
    pond.position.set(POND_POS.x, 0.05, POND_POS.z);
    scene.add(pond);

    const rubberDuck = new THREE.Group();
    const duckBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
    );
    duckBody.scale.set(1, 0.8, 1.2);
    const duckHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
    );
    duckHead.position.set(0, 0.8, 0.55);
    const duckBeak = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316 }),
    );
    duckBeak.rotation.x = Math.PI / 2;
    duckBeak.position.set(0, 0.75, 1.1);
    rubberDuck.add(duckBody, duckHead, duckBeak);
    rubberDuck.position.set(POND_POS.x, 0.5, POND_POS.z);
    scene.add(rubberDuck);

    // 5 Big Aerial Sky Rings
    const ringMeshes = SKY_RINGS.map((ring) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(3.2, 0.46, 14, 32),
        new THREE.MeshStandardMaterial({
          color: ring.colorHex,
          emissive: ring.colorHex,
          emissiveIntensity: 0.35,
          roughness: 0.3,
        }),
      );
      m.position.set(ring.x, ring.y, ring.z);
      m.rotation.y = ring.heading;
      scene.add(m);
      return { id: ring.id, mesh: m };
    });

    // Destructible Toy Props (Bowling Pins, Pastel Cube Towers, Balloons)
    const propSpecs = buildToyProps();
    const props: PropRuntime[] = propSpecs.map((spec) => {
      let mesh: THREE.Object3D;
      if (spec.kind === 'pin') {
        const pinGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.44, 1.7, 12),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
        );
        const stripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.34, 0.28, 12),
          new THREE.MeshStandardMaterial({ color: 0xef4444 }),
        );
        stripe.position.y = 0.35;
        pinGroup.add(body, stripe);
        mesh = pinGroup;
      } else if (spec.kind === 'cube') {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 1.8, 1.8),
          new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.45 }),
        );
      } else {
        const bGroup = new THREE.Group();
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(1.05, 14, 14),
          new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.25 }),
        );
        const stringMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6),
          new THREE.MeshStandardMaterial({ color: 0xffffff }),
        );
        stringMesh.position.y = -1.4;
        bGroup.add(sphere, stringMesh);
        mesh = bGroup;
      }
      mesh.position.set(spec.x, spec.y, spec.z);
      mesh.castShadow = true;
      scene.add(mesh);
      return {
        mesh,
        kind: spec.kind,
        homeX: spec.x,
        homeY: spec.y,
        homeZ: spec.z,
        x: spec.x,
        y: spec.y,
        z: spec.z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        rz: 0,
        hitTimer: 0,
      };
    });

    // Particle Pool for Rainbow Trail, Confetti & Water Splashes
    const particleGeo = new THREE.DodecahedronGeometry(0.38);
    const particles: Particle[] = [];
    for (let i = 0; i < 120; i++) {
      const m = new THREE.Mesh(
        particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      m.visible = false;
      scene.add(m);
      particles.push({
        mesh: m,
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 10,
        baseScale: 1,
      });
    }

    let particleCursor = 0;
    const spawnParticles = (
      px: number,
      py: number,
      pz: number,
      count: number,
      colors: number[],
      speedSpread: number,
      upSpeed: number,
      gravity = 14,
      scale = 1,
    ) => {
      for (let i = 0; i < count; i++) {
        const p = particles[particleCursor];
        particleCursor = (particleCursor + 1) % particles.length;
        p.active = true;
        p.life = 0;
        p.maxLife = 0.55 + Math.random() * 0.45;
        p.vx = (Math.random() - 0.5) * speedSpread;
        p.vy = upSpeed * (0.6 + Math.random() * 0.7);
        p.vz = (Math.random() - 0.5) * speedSpread;
        p.gravity = gravity;
        p.baseScale = scale;
        (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colors[i % colors.length]);
        p.mesh.position.set(px, py, pz);
        p.mesh.scale.setScalar(scale);
        p.mesh.visible = true;
      }
    };

    const vehicle = createStuntVehicle();
    scene.add(vehicle.root);
    scene.add(vehicle.shadowBlob);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastResetCounter = stateRef.current.resetCounter;
    let lastBurstCounter = stateRef.current.celebrateBurstCounter;
    let lastEventRef = stateRef.current.lastEvent;
    let trailAccum = 0;
    let squashSpring = 0;
    let shakeTimer = 0;
    const targetCamPos = new THREE.Vector3();

    const rainbowColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7];
    const waterColors = [0x38bdf8, 0x7dd3fc, 0xffffff];

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;

      // Trigger resets
      if (s.resetCounter !== lastResetCounter) {
        lastResetCounter = s.resetCounter;
        for (const pr of props) {
          pr.x = pr.homeX;
          pr.y = pr.homeY;
          pr.z = pr.homeZ;
          pr.vx = 0;
          pr.vy = 0;
          pr.vz = 0;
          pr.rx = 0;
          pr.rz = 0;
          pr.hitTimer = 0;
          pr.mesh.rotation.set(0, 0, 0);
        }
        spawnParticles(s.x, s.altitude + 2, s.z, 18, rainbowColors, 12, 8);
      }

      if (s.celebrateBurstCounter !== lastBurstCounter) {
        lastBurstCounter = s.celebrateBurstCounter;
        spawnParticles(s.x, s.altitude + 2.8, s.z, 22, rainbowColors, 14, 12);
        squashSpring = 0.25;
      }

      if (s.lastEvent && s.lastEvent !== lastEventRef) {
        lastEventRef = s.lastEvent;
        if (s.lastEvent.type === 'rampLaunch') {
          spawnParticles(s.x, s.altitude + 1, s.z, 24, rainbowColors, 14, 10, 8, 1.2);
          squashSpring = 0.35;
          shakeTimer = 0.22;
        } else if (s.lastEvent.type === 'skyRing') {
          spawnParticles(s.lastEvent.ring.x, s.lastEvent.ring.y, s.lastEvent.ring.z, 28, rainbowColors, 18, 10, 6, 1.3);
          squashSpring = 0.25;
        } else if (s.lastEvent.type === 'splash') {
          spawnParticles(s.x, 0.8, s.z, 22, waterColors, 14, 11, 20, 1.1);
        } else if (s.lastEvent.type === 'landed') {
          spawnParticles(s.x, 0.5, s.z, 14, [0xffffff, 0xfef08a], 12, 5, 16, 0.9);
          squashSpring = -0.28;
          shakeTimer = 0.16;
        }
      }

      // Squash-and-stretch decay
      squashSpring *= Math.max(0, 1 - dt * 10);
      const scaleY = 1 + squashSpring;
      const scaleXZ = 1 - squashSpring * 0.45;
      vehicle.bodyTiltGroup.scale.set(scaleXZ, scaleY, scaleXZ);

      // Update vehicle transforms
      vehicle.root.position.set(s.x, s.altitude, s.z);
      vehicle.root.rotation.y = s.heading;
      vehicle.bodyTiltGroup.rotation.z = s.turnBank;
      vehicle.bodyTiltGroup.rotation.x = s.pitchTilt;

      vehicle.shadowBlob.position.set(s.x, 0.06, s.z);
      const shadowScale = Math.max(0.45, 1 - s.altitude * 0.04);
      vehicle.shadowBlob.scale.setScalar(shadowScale);

      vehicle.paintMat.color.set(s.bodyColor);
      vehicle.busGroup.visible = s.vehicleMode === 'bus';
      vehicle.metroGroup.visible = s.vehicleMode === 'metro';
      vehicle.hotdogGroup.visible = s.vehicleMode === 'hotdog';
      vehicle.rocketGroup.visible = s.vehicleMode === 'rocket';

      // Wings deploy
      const wingTarget = s.isFlying ? 1 : 0.01;
      const nextWing = vehicle.leftWing.scale.x + (wingTarget - vehicle.leftWing.scale.x) * Math.min(1, dt * 10);
      vehicle.leftWing.scale.x = nextWing;
      vehicle.rightWing.scale.x = nextWing;
      vehicle.leftWing.visible = nextWing > 0.05;
      vehicle.rightWing.visible = nextWing > 0.05;

      for (const w of vehicle.wheels) {
        w.rotation.x += s.speed * 1.4 * dt;
      }

      // Trail particles during flight or turbo!
      trailAccum += dt * (s.isFlying || s.turboTimer > 0 ? 35 : s.speed > 7 ? 14 : 0);
      while (trailAccum >= 1) {
        trailAccum -= 1;
        const backX = s.x - Math.sin(s.heading) * 2.2;
        const backZ = s.z - Math.cos(s.heading) * 2.2;
        if (s.isFlying || s.turboTimer > 0) {
          spawnParticles(backX, s.altitude + 1.0, backZ, 1, rainbowColors, 2.5, 1.5, 2, 0.9);
        } else {
          spawnParticles(backX, 0.35, backZ, 1, [0xffffff, 0xe2e8f0], 2.0, 2.5, 8, 0.55);
        }
      }

      // Rubber duck bob in pond
      rubberDuck.position.y = 0.5 + Math.sin(elapsed * 3) * 0.14;
      rubberDuck.rotation.y = Math.sin(elapsed * 0.8) * 0.5;

      // Sky Rings spin
      for (const rm of ringMeshes) {
        rm.mesh.rotation.z += dt * 1.2;
        const collected = s.collectedRings.includes(rm.id);
        rm.mesh.scale.setScalar(collected ? 0.3 : 1.0);
      }

      // Toy Props collisions & tumble physics
      for (const pr of props) {
        if (pr.hitTimer > 0) {
          pr.hitTimer -= dt;
          if (pr.hitTimer <= 0) {
            pr.x = pr.homeX;
            pr.y = pr.homeY;
            pr.z = pr.homeZ;
            pr.vx = 0;
            pr.vy = 0;
            pr.vz = 0;
            pr.rx = 0;
            pr.rz = 0;
            pr.mesh.rotation.set(0, 0, 0);
          } else {
            pr.vy -= (pr.kind === 'balloon' ? -6 : 22) * dt;
            pr.x += pr.vx * dt;
            pr.y = Math.max(0.55, pr.y + pr.vy * dt);
            pr.z += pr.vz * dt;
            if (pr.y <= 0.6 && pr.vy < 0) {
              pr.vy = -pr.vy * 0.35;
              pr.vx *= 0.8;
              pr.vz *= 0.8;
            }
            pr.mesh.rotation.x += pr.rx * dt;
            pr.mesh.rotation.z += pr.rz * dt;
          }
        } else {
          if (pr.kind === 'balloon') {
            pr.y = pr.homeY + Math.sin(elapsed * 2.5 + pr.homeX) * 0.35;
          }
          const hitDist = distance2D(s.x, s.z, pr.x, pr.z);
          const hitAlt = Math.abs(s.altitude + 1.2 - pr.y);
          if (hitDist < 2.6 && hitAlt < 2.4 && s.speed > 1.5) {
            const dx = pr.x - s.x || 0.3;
            const dz = pr.z - s.z || 0.3;
            const len = Math.hypot(dx, dz) || 1;
            pr.vx = (dx / len) * (10 + s.speed * 0.55);
            pr.vz = (dz / len) * (10 + s.speed * 0.55);
            pr.vy = pr.kind === 'balloon' ? 10 : 8.5 + Math.random() * 4;
            pr.rx = (Math.random() - 0.5) * 14;
            pr.rz = (Math.random() - 0.5) * 14;
            pr.hitTimer = 8.0;
            shakeTimer = 0.14;
            spawnParticles(pr.x, pr.y + 0.5, pr.z, 10, rainbowColors, 10, 8);
            onToyHitRef.current();
          }
        }
        pr.mesh.position.set(pr.x, pr.y, pr.z);
      }

      // Update active particles
      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        p.vy -= p.gravity * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.2, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        const shrink = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(p.baseScale * shrink);
      }

      // Smooth arcade camera + subtle bump shake
      shakeTimer = Math.max(0, shakeTimer - dt);
      const shakeX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.5 : 0;
      const shakeY = shakeTimer > 0 ? (Math.random() - 0.5) * 0.5 : 0;

      const camBack = s.isFlying ? 25 : 19;
      const camHeight = s.isFlying ? 15 + s.altitude * 0.75 : 12.5;
      const backX = s.x - Math.sin(s.heading) * camBack;
      const backZ = s.z - Math.cos(s.heading) * camBack;

      targetCamPos.set(backX * 0.72 + s.x * 0.28, camHeight, backZ * 0.72 + s.z * 0.28);
      camera.position.lerp(targetCamPos, Math.min(1, dt * 4.5));
      camera.position.x += shakeX;
      camera.position.y += shakeY;
      camera.lookAt(s.x, s.altitude * 0.7 + 1.2, s.z);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full touch-none" />;
}
