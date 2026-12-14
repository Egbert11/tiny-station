import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  DESTRUCTIBLE_PROPS,
  SKY_RINGS,
  STATIONS,
  ZONES,
  distance2D,
  sampleLoopPoint,
} from '../game/stations.ts';
import type { TransitState } from '../game/transitState.ts';

export type EasterEggKind = 'giraffe' | 'tree' | 'cloud' | 'trafficLight' | 'fireStation' | 'bridge' | 'switch';

interface CityScene3DProps {
  state: TransitState;
  onEasterEgg: (kind: EasterEggKind) => void;
  onPropHit: () => void;
}

interface PropRuntime {
  mesh: THREE.Object3D;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  respawnTimer: number;
}

function tagInteractive(obj: THREE.Object3D, egg: EasterEggKind): void {
  obj.traverse((child) => {
    child.userData.egg = egg;
  });
}

function createRoadRings(): THREE.Group {
  const group = new THREE.Group();
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 });

  const addRing = (shortcut: boolean, count: number) => {
    for (let i = 0; i < count; i++) {
      const p = sampleLoopPoint(i / count, shortcut);
      const tile = new THREE.Mesh(new THREE.BoxGeometry(shortcut ? 2.6 : 3.8, 0.1, 1.3), roadMat);
      tile.position.set(p.x, 0.04, p.z);
      tile.rotation.y = p.heading;
      tile.receiveShadow = true;
      group.add(tile);

      if (i % 2 === 0) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.7), stripeMat);
        stripe.position.set(p.x, 0.08, p.z);
        stripe.rotation.y = p.heading;
        group.add(stripe);
      }
    }
  };

  addRing(false, 130);
  addRing(true, 100);
  return group;
}

function createLandmark(id: (typeof STATIONS)[number]['id'], colorHex: string): {
  group: THREE.Group;
  giraffeNeck?: THREE.Group;
  treeGroup?: THREE.Group;
} {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.3, 4.8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }),
  );
  base.position.y = 0.15;
  base.receiveShadow = true;
  group.add(base);

  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

  if (id === 'zoo') {
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 0.65), mainMat);
    archLeft.position.set(-1.3, 1.5, 0);
    const archRight = archLeft.clone();
    archRight.position.x = 1.3;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.85, 0.85), mainMat);
    archTop.position.set(0, 3.1, 0);

    // Clickable Giraffe Easter Egg!
    const giraffe = new THREE.Group();
    giraffe.position.set(1.3, 0.3, 1.3);
    const gBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.7, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24 }),
    );
    gBody.position.y = 0.9;
    const gNeck = new THREE.Group();
    gNeck.position.set(0, 1.2, 0.4);
    const neckMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24 }),
    );
    neckMesh.position.y = 0.9;
    const headMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.4, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b }),
    );
    headMesh.position.set(0, 1.85, 0.15);
    gNeck.add(neckMesh, headMesh);
    giraffe.add(gBody, gNeck);
    tagInteractive(giraffe, 'giraffe');

    group.add(archLeft, archRight, archTop, giraffe);
    return { group, giraffeNeck: gNeck };
  }

  if (id === 'hospital') {
    const building = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 2.6), whiteMat);
    building.position.set(0, 1.85, 0);
    building.castShadow = true;
    const crossMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.2), crossMat);
    crossV.position.set(0, 2.3, 1.35);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.2), crossMat);
    crossH.position.set(0, 2.3, 1.35);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 2.8), mainMat);
    roof.position.set(0, 3.7, 0);
    group.add(building, crossV, crossH, roof);
    return { group };
  }

  if (id === 'fire') {
    const hall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 2.8), mainMat);
    hall.position.set(-0.3, 1.45, 0);
    hall.castShadow = true;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.4, 1.2), mainMat);
    tower.position.set(1.3, 2.35, -0.6);
    tower.castShadow = true;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.6, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xfef08a }),
    );
    door.position.set(-0.3, 1.0, 1.42);
    group.add(hall, tower, door);
    tagInteractive(group, 'fireStation');
    return { group };
  }

  // Park with clickable apple tree!
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }),
  );
  pond.position.set(-0.7, 0.32, 0.5);
  group.add(pond);

  const treeGroup = new THREE.Group();
  treeGroup.position.set(1.1, 0.3, -0.4);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 1.3, 7),
    new THREE.MeshStandardMaterial({ color: 0x92400e }),
  );
  trunk.position.y = 0.65;
  const crown = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.25),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }),
  );
  crown.position.y = 1.95;
  crown.castShadow = true;
  const appleMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
  const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), appleMat);
  apple1.position.set(0.7, 1.7, 0.8);
  const apple2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), appleMat);
  apple2.position.set(-0.6, 2.1, 0.9);
  treeGroup.add(trunk, crown, apple1, apple2);
  tagInteractive(treeGroup, 'tree');
  group.add(treeGroup);

  return { group, treeGroup };
}

function createVehicleRig() {
  const root = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const wheelPos: [number, number, number][] = [
    [-1.05, 0.42, 1.3],
    [1.05, 0.42, 1.3],
    [-1.05, 0.42, -1.3],
    [1.05, 0.42, -1.3],
  ];
  for (const [wx, wy, wz] of wheelPos) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    root.add(w);
    wheels.push(w);
  }

  const paintMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2 });

  // 1. Bus
  const busGroup = new THREE.Group();
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 4.0), paintMat);
  busBody.position.y = 1.45;
  busBody.castShadow = true;
  const busRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.25, 3.85),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }),
  );
  busRoof.position.y = 2.65;
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 0.1), winMat);
  frontWin.position.set(0, 1.95, 2.02);
  const busDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.3, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8 }),
  );
  busDoor.position.set(1.06, 1.05, 0.8);
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const wiperLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), wiperMat);
  wiperLeft.position.set(-0.45, 1.7, 2.08);
  const wiperRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), wiperMat);
  wiperRight.position.set(0.45, 1.7, 2.08);
  busGroup.add(busBody, busRoof, frontWin, busDoor, wiperLeft, wiperRight);
  root.add(busGroup);

  // 2. Metro
  const metroGroup = new THREE.Group();
  const metroCar1 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.7, 3.8), paintMat);
  metroCar1.position.set(0, 1.2, 0.2);
  metroCar1.castShadow = true;
  const metroWin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 0.1), winMat);
  metroWin.position.set(0, 1.45, 2.12);
  metroGroup.add(metroCar1, metroWin);
  root.add(metroGroup);

  // 3. Hotdog Car!
  const hotdogGroup = new THREE.Group();
  const bun = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.95, 2.4, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.7 }),
  );
  bun.rotation.x = Math.PI / 2;
  bun.position.y = 1.15;
  bun.castShadow = true;
  const sausage = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 3.1, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  );
  sausage.rotation.x = Math.PI / 2;
  sausage.position.y = 1.68;
  const mustard = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.14, 2.7),
    new THREE.MeshStandardMaterial({ color: 0xfef08a }),
  );
  mustard.position.y = 2.24;
  hotdogGroup.add(bun, sausage, mustard);
  root.add(hotdogGroup);

  // 4. Fire Bus!
  const firebusGroup = new THREE.Group();
  const fireBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 2.0, 4.1),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }),
  );
  fireBody.position.y = 1.35;
  fireBody.castShadow = true;
  const ladder = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.22, 3.3),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4 }),
  );
  ladder.position.set(0, 2.48, -0.2);
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1 });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.35, 10), beaconMat);
  beacon.position.set(0, 2.55, 1.35);
  firebusGroup.add(fireBody, ladder, beacon);
  root.add(firebusGroup);

  // Extra Trailing Cars (carCount 2 or 3)
  const extraCars: THREE.Mesh[] = [];
  for (let c = 0; c < 2; c++) {
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.55, 3.1), paintMat);
    trailer.position.set(0, 1.15, -3.9 - c * 3.5);
    trailer.castShadow = true;
    trailer.visible = false;
    root.add(trailer);
    extraCars.push(trailer);
  }

  // Deployable Wings for Flying Mode!
  const wingGeo = new THREE.BoxGeometry(2.6, 0.14, 1.2);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-2.1, 1.4, 0.1);
  leftWing.scale.x = 0.01;
  leftWing.visible = false;
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(2.1, 1.4, 0.1);
  rightWing.scale.x = 0.01;
  rightWing.visible = false;
  root.add(leftWing, rightWing);

  // Mud Splats
  const mudGroup = new THREE.Group();
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
  const mudOffsets: [number, number, number][] = [
    [1.08, 0.9, 0.4],
    [-1.08, 1.1, -0.5],
    [0.4, 1.2, 2.06],
  ];
  for (const [mx, my, mz] of mudOffsets) {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), mudMat);
    blob.position.set(mx, my, mz);
    mudGroup.add(blob);
  }
  mudGroup.visible = false;
  root.add(mudGroup);

  // Headlight beam
  const headlightGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.1 });
  const beamGeo = new THREE.ConeGeometry(1.5, 5.8, 16, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, headlightGlow);
  beam.position.set(0, 0.9, 4.9);
  root.add(beam);

  return {
    root,
    paintMat,
    busGroup,
    metroGroup,
    hotdogGroup,
    firebusGroup,
    extraCars,
    busDoor,
    wiperLeft,
    wiperRight,
    leftWing,
    rightWing,
    mudGroup,
    headlightGlow,
    beaconMat,
    wheels,
  };
}

export function CityScene3D({ state, onEasterEgg, onPropHit }: CityScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<TransitState>(state);
  const onEasterEggRef = useRef(onEasterEgg);
  const onPropHitRef = useRef(onPropHit);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    onEasterEggRef.current = onEasterEgg;
    onPropHitRef.current = onPropHit;
  }, [onEasterEgg, onPropHit]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.Fog(0xdbeafe, 55, 130);

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 220);
    camera.position.set(0, 22, 34);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(24, 40, 20);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const d = 40;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    // Toy island ground
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(40, 42, 1.5, 48),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95 }),
    );
    ground.position.y = -0.75;
    ground.receiveShadow = true;
    scene.add(ground);

    scene.add(createRoadRings());

    // Landmarks + animated Easter Eggs
    let giraffeNeck: THREE.Group | undefined;
    let parkTree: THREE.Group | undefined;
    for (const st of STATIONS) {
      const len = Math.hypot(st.x, st.z) || 1;
      const nx = st.x / len;
      const nz = st.z / len;
      const built = createLandmark(st.id, st.color);
      built.group.position.set(st.x + nx * 5.2, 0, st.z + nz * 5.2);
      built.group.lookAt(st.x, 0, st.z);
      scene.add(built.group);
      if (built.giraffeNeck) giraffeNeck = built.giraffeNeck;
      if (built.treeGroup) parkTree = built.treeGroup;

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.6 }),
      );
      pad.position.set(st.x, 0.08, st.z);
      scene.add(pad);
    }

    // Mud Puddle
    const mudMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.4, 0.1, 18),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.3 }),
    );
    mudMesh.position.set(ZONES.mud.x, 0.06, ZONES.mud.z);
    scene.add(mudMesh);

    // Car Wash Arch + Bubble Particles
    const washGroup = new THREE.Group();
    washGroup.position.set(ZONES.carwash.x, 0, ZONES.carwash.z);
    const washArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.45, 10, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }),
    );
    washArch.position.y = 1.6;
    const washPad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.6, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd }),
    );
    washPad.position.y = 0.06;
    washGroup.add(washArch, washPad);
    const bubbles: THREE.Mesh[] = [];
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.32 + (i % 3) * 0.12, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
      );
      b.position.set(Math.cos(i) * 1.8, 1 + (i % 4) * 0.7, Math.sin(i) * 1.8);
      b.visible = false;
      washGroup.add(b);
      bubbles.push(b);
    }
    scene.add(washGroup);

    // Charger Station
    const chargerGroup = new THREE.Group();
    chargerGroup.position.set(ZONES.charger.x, 0, ZONES.charger.z);
    const chargerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: 0xfef08a }),
    );
    chargerPad.position.y = 0.06;
    const chargerPillar = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.8, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x22c55e }),
    );
    chargerPillar.position.set(0, 1.4, -2.2);
    const chargerOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.8 }),
    );
    chargerOrb.position.set(0, 3.4, -2.2);
    chargerGroup.add(chargerPad, chargerPillar, chargerOrb);
    scene.add(chargerGroup);

    // Burning House + Flames + Water Spray
    const burnGroup = new THREE.Group();
    burnGroup.position.set(ZONES.burningHouse.x, 0, ZONES.burningHouse.z);
    const houseBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.4, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a }),
    );
    houseBody.position.y = 1.2;
    const houseRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 1.6, 4),
      new THREE.MeshStandardMaterial({ color: 0xd97706 }),
    );
    houseRoof.rotation.y = Math.PI / 4;
    houseRoof.position.y = 3.2;
    const flameGroup = new THREE.Group();
    flameGroup.position.y = 3.9;
    const flame1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 0.9 }),
    );
    const flame2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.3, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1 }),
    );
    flame2.position.set(0.4, 0.2, 0.2);
    flameGroup.add(flame1, flame2);
    const sprayDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8 }),
      );
      drop.visible = false;
      burnGroup.add(drop);
      sprayDrops.push(drop);
    }
    burnGroup.add(houseBody, houseRoof, flameGroup);
    scene.add(burnGroup);

    // River + Drawbridge (Clickable!)
    const river = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }),
    );
    river.position.set(ZONES.bridge.x, 0.03, ZONES.bridge.z);
    river.rotation.y = 0.4;
    scene.add(river);

    const bridgePivot = new THREE.Group();
    bridgePivot.position.set(ZONES.bridge.x - 2.4, 0.22, ZONES.bridge.z);
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.28, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }),
    );
    bridgeDeck.position.set(2.4, 0, 0);
    bridgePivot.add(bridgeDeck);
    tagInteractive(bridgePivot, 'bridge');
    scene.add(bridgePivot);

    // Rainbow Ramp
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.35, 5.0),
      new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xf472b6, emissiveIntensity: 0.25 }),
    );
    ramp.position.set(ZONES.ramp.x, 0.65, ZONES.ramp.z);
    ramp.rotation.x = -0.32;
    ramp.rotation.y = Math.PI / 2;
    scene.add(ramp);

    // Track Switch Sign (Clickable!)
    const switchSign = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xa855f7 }),
    );
    switchSign.position.set(ZONES.switch.x, 1.1, ZONES.switch.z);
    tagInteractive(switchSign, 'switch');
    scene.add(switchSign);

    // Crosswalk + Traffic Light (Clickable!) + Duck
    for (let s = -2; s <= 2; s++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 3.6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      bar.position.set(ZONES.crosswalk.x + s * 0.85, 0.07, ZONES.crosswalk.z);
      scene.add(bar);
    }
    const tlPole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.8, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    tlPole.position.set(ZONES.crosswalk.x, 1.9, ZONES.crosswalk.z - 2.6);
    const tlMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 });
    const tlBulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 14), tlMat);
    tlBulb.position.set(ZONES.crosswalk.x, 3.9, ZONES.crosswalk.z - 2.6);
    tagInteractive(tlPole, 'trafficLight');
    tagInteractive(tlBulb, 'trafficLight');
    scene.add(tlPole, tlBulb);

    const duckGroup = new THREE.Group();
    const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    duckBody.position.y = 0.5;
    duckGroup.add(duckBody);
    scene.add(duckGroup);

    // Sky Rings (5 glowing rainbow rings)
    const ringMeshes = SKY_RINGS.map((ring) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(2.4, 0.35, 12, 28),
        new THREE.MeshStandardMaterial({ color: ring.colorHex, emissive: ring.colorHex, emissiveIntensity: 0.4 }),
      );
      m.position.set(ring.x, ring.y, ring.z);
      scene.add(m);
      return { id: ring.id, mesh: m };
    });

    // Clickable Clouds
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2), cloudMat);
      c.position.set((i - 1.5) * 14, 15.5, i % 2 === 0 ? -12 : 12);
      c.scale.set(1.6, 0.75, 1.1);
      tagInteractive(c, 'cloud');
      cloudGroup.add(c);
    }
    scene.add(cloudGroup);

    // Destructible Props
    const propsRuntime: PropRuntime[] = DESTRUCTIBLE_PROPS.map((p) => {
      let mesh: THREE.Object3D;
      if (p.kind === 'box') {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      } else if (p.kind === 'cone') {
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
      } else {
        mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
      }
      mesh.position.set(p.x, 0.6, p.z);
      mesh.castShadow = true;
      scene.add(mesh);
      return { mesh, homeX: p.x, homeZ: p.z, x: p.x, y: 0.6, z: p.z, vx: 0, vy: 0, vz: 0, respawnTimer: 0 };
    });

    // Rain particles
    const rainCount = 350;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 70;
      rainPos[i * 3 + 1] = Math.random() * 26;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.3, transparent: true, opacity: 0.8 }),
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    const vehicle = createVehicleRig();
    scene.add(vehicle.root);

    // Raycaster for direct 3D Easter Egg taps!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let giraffeBounce = 0;
    let treeShake = 0;

    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const egg = hit.object.userData.egg as EasterEggKind | undefined;
        if (egg) {
          if (egg === 'giraffe') giraffeBounce = 1.6;
          if (egg === 'tree') treeShake = 1.6;
          onEasterEggRef.current(egg);
          break;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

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
    const targetCamPos = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;

      // Vehicle position, heading, altitude & mode
      vehicle.root.position.set(s.x, s.altitude, s.z);
      vehicle.root.rotation.y = s.heading;
      vehicle.paintMat.color.set(s.bodyColor);
      vehicle.busGroup.visible = s.vehicleMode === 'bus';
      vehicle.metroGroup.visible = s.vehicleMode === 'metro';
      vehicle.hotdogGroup.visible = s.vehicleMode === 'hotdog';
      vehicle.firebusGroup.visible = s.vehicleMode === 'firebus';
      vehicle.extraCars[0].visible = s.carCount >= 2;
      vehicle.extraCars[1].visible = s.carCount >= 3;
      vehicle.mudGroup.visible = s.dirtLevel > 0;
      vehicle.beaconMat.emissive.setHex(Math.floor(elapsed * 5) % 2 === 0 ? 0xef4444 : 0x38bdf8);

      // Wings deploy animation
      const wingTarget = s.isFlying ? 1 : 0.01;
      const nextWing = vehicle.leftWing.scale.x + (wingTarget - vehicle.leftWing.scale.x) * Math.min(1, dt * 8);
      vehicle.leftWing.scale.x = nextWing;
      vehicle.rightWing.scale.x = nextWing;
      vehicle.leftWing.visible = nextWing > 0.05;
      vehicle.rightWing.visible = nextWing > 0.05;

      // Door & wipers & wheels
      const doorTargetZ = s.doorsOpen ? 1.55 : 0.8;
      vehicle.busDoor.position.z += (doorTargetZ - vehicle.busDoor.position.z) * Math.min(1, dt * 8);
      for (const w of vehicle.wheels) {
        w.rotation.x += s.speed * 1.4 * dt;
      }
      const wiperAngle = s.wipersOn ? Math.sin(elapsed * 7) * 0.55 : 0;
      vehicle.wiperLeft.rotation.z = wiperAngle;
      vehicle.wiperRight.rotation.z = wiperAngle;

      // Drawbridge animation
      const bridgeTargetRot = s.bridgeDown ? 0 : 0.95;
      bridgePivot.rotation.z += (bridgeTargetRot - bridgePivot.rotation.z) * Math.min(1, dt * 6);

      // Traffic light & duck
      tlMat.color.setHex(s.trafficLightRed ? 0xef4444 : 0x22c55e);
      tlMat.emissive.setHex(s.trafficLightRed ? 0xef4444 : 0x22c55e);
      const duckZ = s.trafficLightRed ? Math.sin(elapsed * 2) * 2.2 : -2.2;
      duckGroup.position.set(ZONES.crosswalk.x, Math.abs(Math.sin(elapsed * 7)) * (s.trafficLightRed ? 0.14 : 0), ZONES.crosswalk.z + duckZ);

      // Fire & Water Spray & Bubbles
      flameGroup.visible = s.fireActive;
      if (s.fireActive) {
        flameGroup.scale.y = 0.85 + Math.sin(elapsed * 10) * 0.25;
      }
      sprayDrops.forEach((drop, idx) => {
        drop.visible = s.sprayEffectTimer > 0;
        if (s.sprayEffectTimer > 0) {
          drop.position.set(Math.sin(elapsed * 6 + idx) * 1.6, 1.5 + ((elapsed * 4 + idx) % 2.4), Math.cos(elapsed * 6 + idx) * 1.6);
        }
      });
      bubbles.forEach((b, idx) => {
        b.visible = s.washEffectTimer > 0;
        if (s.washEffectTimer > 0) {
          b.position.y = 0.8 + ((elapsed * 2 + idx * 0.4) % 3.2);
        }
      });

      // Sky Rings rotate
      for (const rm of ringMeshes) {
        rm.mesh.rotation.y += dt * 1.4;
        const collected = s.collectedRings.includes(rm.id);
        rm.mesh.scale.setScalar(collected ? 0.35 : 1.0);
      }

      // Easter Egg animations
      if (giraffeNeck) {
        giraffeBounce = Math.max(0, giraffeBounce - dt);
        giraffeNeck.rotation.x = giraffeBounce > 0 ? Math.sin(giraffeBounce * 12) * 0.35 : 0;
      }
      if (parkTree) {
        treeShake = Math.max(0, treeShake - dt);
        parkTree.rotation.z = treeShake > 0 ? Math.sin(treeShake * 18) * 0.2 : 0;
      }

      // Destructible props collision & respawn physics
      for (const pr of propsRuntime) {
        if (pr.respawnTimer > 0) {
          pr.respawnTimer -= dt;
          if (pr.respawnTimer <= 0) {
            pr.x = pr.homeX;
            pr.y = 0.6;
            pr.z = pr.homeZ;
            pr.vx = 0;
            pr.vy = 0;
            pr.vz = 0;
            pr.mesh.rotation.set(0, 0, 0);
          } else {
            pr.vy -= 18 * dt;
            pr.x += pr.vx * dt;
            pr.y = Math.max(0.4, pr.y + pr.vy * dt);
            pr.z += pr.vz * dt;
            if (pr.y <= 0.45) {
              pr.vx *= 0.88;
              pr.vz *= 0.88;
            }
            pr.mesh.rotation.x += pr.vx * 0.3 * dt;
            pr.mesh.rotation.z += pr.vz * 0.3 * dt;
          }
        } else if (s.altitude < 1.5 && s.speed > 1.2 && distance2D(s.x, s.z, pr.x, pr.z) < 2.1) {
          const dx = pr.x - s.x || 0.5;
          const dz = pr.z - s.z || 0.5;
          const len = Math.hypot(dx, dz) || 1;
          pr.vx = (dx / len) * 11;
          pr.vy = 7.5;
          pr.vz = (dz / len) * 11;
          pr.respawnTimer = 7.5;
          onPropHitRef.current();
        }
        pr.mesh.position.set(pr.x, pr.y, pr.z);
      }

      // Weather & Night lighting
      const isNight = s.weather === 'night';
      const isRain = s.weather === 'rainy';
      const skyHex = isNight ? 0x0f172a : isRain ? 0x94a3b8 : 0xdbeafe;
      (scene.background as THREE.Color).setHex(skyHex);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(skyHex);
      hemiLight.intensity = isNight ? 0.5 : isRain ? 0.85 : 1.15;
      sunLight.intensity = isNight ? 0.35 : isRain ? 0.7 : 1.35;
      vehicle.headlightGlow.opacity = s.headlightsOn || isNight ? 0.42 : 0.06;

      rainPoints.visible = isRain;
      if (isRain) {
        const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let y = attr.getY(i) - dt * 18;
          if (y < 0) y = 26;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      // Smooth follow camera (higher & wider when flying!)
      const camHeight = s.isFlying ? 21 : 16.5;
      const camBack = s.isFlying ? 27 : 22;
      targetCamPos.set(s.x * 0.65, camHeight, s.z * 0.65 + camBack);
      camera.position.lerp(targetCamPos, Math.min(1, dt * 3.5));
      camera.lookAt(s.x * 0.85, s.altitude * 0.6 + 1, s.z * 0.85);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      resizeObserver.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full touch-none" />;
}
