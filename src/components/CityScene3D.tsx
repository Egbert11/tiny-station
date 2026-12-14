import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BUS_STOPS, ROAD_SPOTS, sampleScenicRoad } from '../game/stations.ts';
import type { BusState } from '../game/transitState.ts';

interface CityScene3DProps {
  state: BusState;
}

const glbCache = new Map<string, Promise<THREE.Group>>();

function loadGlb(loader: GLTFLoader, url: string): Promise<THREE.Group> {
  let cached = glbCache.get(url);
  if (!cached) {
    cached = loader.loadAsync(url).then((gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      return gltf.scene;
    });
    glbCache.set(url, cached);
  }
  return cached.then((orig) => orig.clone(true));
}

function placeGrounded(obj: THREE.Object3D, scale: number): void {
  obj.scale.setScalar(scale);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (Number.isFinite(box.min.y)) {
    obj.position.y -= box.min.y;
  }
}

function buildTownRoad(): THREE.Group {
  const group = new THREE.Group();
  const segments = 220;
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 });

  for (let i = 0; i < segments; i++) {
    const p = sampleScenicRoad(i / segments);

    const tile = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.12, 1.8), roadMat);
    tile.position.set(p.x, 0.04, p.z);
    tile.rotation.y = p.heading;
    tile.receiveShadow = true;
    group.add(tile);

    const curbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 1.8), curbMat);
    curbLeft.position.set(p.x - p.normalX * 3.9, 0.1, p.z - p.normalZ * 3.9);
    curbLeft.rotation.y = p.heading;
    const curbRight = curbLeft.clone();
    curbRight.position.set(p.x + p.normalX * 3.9, 0.1, p.z + p.normalZ * 3.9);
    group.add(curbLeft, curbRight);

    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.95), dashMat);
      dash.position.set(p.x, 0.09, p.z);
      dash.rotation.y = p.heading;
      group.add(dash);
    }
  }
  return group;
}

export function CityScene3D({ state }: CityScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<BusState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    const loader = new GLTFLoader();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.Fog(0xbae6fd, 50, 145);

    const camera = new THREE.PerspectiveCamera(58, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 220);

    // Cab Frame + Real 3D Wipers
    const cabGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.16), frameMat);
    leftPillar.position.set(-1.15, 0, -1.1);
    leftPillar.rotation.z = -0.1;
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.16), frameMat);
    rightPillar.position.set(1.15, 0, -1.1);
    rightPillar.rotation.z = 0.1;
    const topVisor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 0.2), frameMat);
    topVisor.position.set(0, 0.82, -1.1);

    const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const wiperPivotL = new THREE.Group();
    wiperPivotL.position.set(-0.42, -0.58, -1.02);
    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), wiperMat);
    bladeL.position.y = 0.34;
    wiperPivotL.add(bladeL);

    const wiperPivotR = new THREE.Group();
    wiperPivotR.position.set(0.42, -0.58, -1.02);
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), wiperMat);
    bladeR.position.y = 0.34;
    wiperPivotR.add(bladeR);

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
    const beamGeo = new THREE.ConeGeometry(2.6, 16, 16, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, headlightMat);
    beam.position.set(0, -1.2, -9.5);

    cabGroup.add(leftPillar, rightPillar, topVisor, wiperPivotL, wiperPivotR, beam);
    camera.add(cabGroup);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 1.35);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sunLight.position.set(32, 54, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const d = 68;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(96, 98, 2, 64),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95 }),
    );
    ground.position.y = -1;
    ground.receiveShadow = true;
    scene.add(ground);

    scene.add(buildTownRoad());

    // Load Real Kenney GLB Houses, Shops, Trees & Streetlights along the road!
    const buildingUrls = [
      '/models/suburban/building-type-a.glb',
      '/models/suburban/building-type-b.glb',
      '/models/suburban/building-type-e.glb',
      '/models/suburban/building-type-h.glb',
      '/models/commercial/building-a.glb',
      '/models/commercial/building-c.glb',
    ];
    const treeUrls = ['/models/nature/tree_oak.glb', '/models/nature/tree_pineRoundA.glb'];
    const flowerUrls = ['/models/nature/flower_redA.glb', '/models/nature/flower_yellowA.glb'];

    for (let i = 0; i < 32; i++) {
      const p = sampleScenicRoad(i / 32 + 0.015);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = i % 3 === 0 ? 11.2 : 8.2 + (i % 2) * 2.4;
      const ox = p.x + p.normalX * side * dist;
      const oz = p.z + p.normalZ * side * dist;

      if (i % 3 === 0) {
        const url = buildingUrls[i % buildingUrls.length];
        void loadGlb(loader, url).then((model) => {
          if (disposed) return;
          placeGrounded(model, 2.8);
          model.position.x = ox;
          model.position.z = oz;
          model.rotation.y = p.heading + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          scene.add(model);
        });
      } else {
        const url = treeUrls[i % treeUrls.length];
        void loadGlb(loader, url).then((model) => {
          if (disposed) return;
          placeGrounded(model, 3.6);
          model.position.x = ox;
          model.position.z = oz;
          scene.add(model);
        });
      }

      if (i % 4 === 0) {
        void loadGlb(loader, '/models/roads/light-curved.glb').then((lamp) => {
          if (disposed) return;
          placeGrounded(lamp, 2.3);
          lamp.position.x = p.x + p.normalX * side * 4.7;
          lamp.position.z = p.z + p.normalZ * side * 4.7;
          lamp.rotation.y = p.heading + (side > 0 ? Math.PI : 0);
          scene.add(lamp);
        });
        void loadGlb(loader, flowerUrls[i % flowerUrls.length]).then((fl) => {
          if (disposed) return;
          placeGrounded(fl, 2.0);
          fl.position.x = p.x - p.normalX * side * 5.2;
          fl.position.z = p.z - p.normalZ * side * 5.2;
          scene.add(fl);
        });
      }
    }

    // Bus Stops + Real Animated Cube-Pet Animal Passengers!
    const stopAnimalGroups: { stopId: string; group: THREE.Group; homeX: number; homeZ: number }[] = [];
    const stopAnimals: Record<string, { animal: string; car?: string }> = {
      zoo: { animal: '/models/pets/animal-panda.glb', car: '/models/cars/van.glb' },
      hospital: { animal: '/models/pets/animal-bunny.glb', car: '/models/cars/ambulance.glb' },
      park: { animal: '/models/pets/animal-fox.glb', car: '/models/cars/taxi.glb' },
      icecream: { animal: '/models/pets/animal-elephant.glb', car: '/models/cars/delivery.glb' },
    };

    for (const stop of BUS_STOPS) {
      const p = sampleScenicRoad(stop.progress);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.2, 7.0),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }),
      );
      pad.position.set(p.x + p.normalX * 5.8, 0.1, p.z + p.normalZ * 5.8);
      pad.rotation.y = p.heading;
      scene.add(pad);

      const sign = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: stop.color, emissive: stop.color, emissiveIntensity: 0.25 }),
      );
      sign.rotation.z = Math.PI / 2;
      sign.position.set(p.x + p.normalX * 4.8, 3.6, p.z + p.normalZ * 4.8);
      scene.add(sign);

      const cfg = stopAnimals[stop.id];
      const animalContainer = new THREE.Group();
      const homeX = p.x + p.normalX * 5.3;
      const homeZ = p.z + p.normalZ * 5.3;
      animalContainer.position.set(homeX, 0.1, homeZ);
      animalContainer.rotation.y = p.heading - Math.PI / 2;
      scene.add(animalContainer);
      stopAnimalGroups.push({ stopId: stop.id, group: animalContainer, homeX, homeZ });

      void loadGlb(loader, cfg.animal).then((pet) => {
        if (disposed) return;
        placeGrounded(pet, 1.0);
        animalContainer.add(pet);
      });

      if (stop.id === 'zoo') {
        void loadGlb(loader, '/models/pets/animal-giraffe.glb').then((giraffe) => {
          if (disposed) return;
          placeGrounded(giraffe, 1.45);
          giraffe.position.x = p.x + p.normalX * 7.8;
          giraffe.position.z = p.z + p.normalZ * 7.8;
          scene.add(giraffe);
        });
      }

      if (cfg.car) {
        void loadGlb(loader, cfg.car).then((car) => {
          if (disposed) return;
          placeGrounded(car, 1.35);
          car.position.x = p.x + p.normalX * 7.8 - p.tangentX * 4.2;
          car.position.z = p.z + p.normalZ * 7.8 - p.tangentZ * 4.2;
          car.rotation.y = p.heading;
          scene.add(car);
        });
      }
    }

    // Gas Station
    const gasP = sampleScenicRoad(ROAD_SPOTS.gas.progress);
    const gasGroup = new THREE.Group();
    gasGroup.position.set(gasP.x + gasP.normalX * 5.4, 0, gasP.z + gasP.normalZ * 5.4);
    gasGroup.rotation.y = gasP.heading;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.6, 8.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444 }),
    );
    canopy.position.y = 4.6;
    const pump1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    pump1.position.set(0.5, 1.1, -1.6);
    const pump2 = pump1.clone();
    pump2.position.z = 1.6;
    gasGroup.add(canopy, pump1, pump2);
    scene.add(gasGroup);

    // River + Red/White Drawbridge
    const brP = sampleScenicRoad(ROAD_SPOTS.bridge.progress);
    const river = new THREE.Mesh(
      new THREE.BoxGeometry(30, 0.08, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }),
    );
    river.position.set(brP.x, 0.06, brP.z);
    river.rotation.y = brP.heading;
    scene.add(river);

    const bridgePivot = new THREE.Group();
    bridgePivot.position.set(brP.x - brP.tangentX * 3.8, 0.25, brP.z - brP.tangentZ * 3.8);
    bridgePivot.rotation.y = brP.heading;
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.35, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }),
    );
    bridgeDeck.position.set(0, 0, 3.8);
    const bridgeStripe = new THREE.Mesh(
      new THREE.BoxGeometry(7.9, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff }),
    );
    bridgeStripe.position.set(0, 0.16, 3.8);
    bridgePivot.add(bridgeDeck, bridgeStripe);
    scene.add(bridgePivot);

    // Mud Puddle + Construction Cones
    const mudP = sampleScenicRoad(ROAD_SPOTS.mud.progress);
    const mudPatch = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.4, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.25 }),
    );
    mudPatch.position.set(mudP.x, 0.08, mudP.z);
    scene.add(mudPatch);

    void loadGlb(loader, '/models/cars/cone.glb').then((cone) => {
      if (disposed) return;
      placeGrounded(cone, 1.3);
      cone.position.x = mudP.x - mudP.normalX * 3.4;
      cone.position.z = mudP.z - mudP.normalZ * 3.4;
      scene.add(cone);
    });

    // Car Wash Arch with Giant Spinning Brushes
    const washP = sampleScenicRoad(ROAD_SPOTS.wash.progress);
    const washGroup = new THREE.Group();
    washGroup.position.set(washP.x, 0, washP.z);
    washGroup.rotation.y = washP.heading;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.9, 5.5), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    archTop.position.y = 4.9;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.9, 5.2), new THREE.MeshStandardMaterial({ color: 0xec4899 }));
    postL.position.set(-4.2, 2.45, 0);
    const postR = postL.clone();
    postR.position.x = 4.2;
    const brushMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
    const brushL = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.8, 12), brushMat);
    brushL.position.set(-2.3, 2.1, 0);
    const brushR = brushL.clone();
    brushR.position.x = 2.3;
    washGroup.add(archTop, postL, postR, brushL, brushR);
    scene.add(washGroup);

    // Crosswalk + Real 3D Chicks (`animal-chick.glb`)!
    const cwP = sampleScenicRoad(ROAD_SPOTS.crosswalk.progress);
    const cwGroup = new THREE.Group();
    cwGroup.position.set(cwP.x, 0.09, cwP.z);
    cwGroup.rotation.y = cwP.heading;
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 3.6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      stripe.position.x = s * 1.5;
      cwGroup.add(stripe);
    }
    const chick1 = new THREE.Group();
    const chick2 = new THREE.Group();
    cwGroup.add(chick1, chick2);
    scene.add(cwGroup);

    void loadGlb(loader, '/models/pets/animal-chick.glb').then((c) => {
      if (disposed) return;
      placeGrounded(c, 0.65);
      chick1.add(c);
      const c2 = c.clone(true);
      chick2.add(c2);
    });

    // Rain particles
    const rainCount = 260;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 32;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.24, transparent: true, opacity: 0.85 }),
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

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

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;

      const cur = sampleScenicRoad(s.progress);
      const ahead = sampleScenicRoad(s.progress + 0.032);
      const bounce = s.speed > 0.002 && !s.isFlying ? Math.sin(elapsed * 18) * 0.04 : 0;

      camera.position.set(
        cur.x + cur.normalX * s.laneOffset,
        2.55 + s.altitude + bounce,
        cur.z + cur.normalZ * s.laneOffset,
      );
      camera.lookAt(
        ahead.x + ahead.normalX * (s.laneOffset * 0.5 + s.steer * 1.4),
        1.7 + s.altitude * 0.75,
        ahead.z + ahead.normalZ * (s.laneOffset * 0.5 + s.steer * 1.4),
      );
      camera.rotateZ(-s.steer * 0.045);

      const wiperAngle = s.wipersOn ? Math.sin(s.wiperPhase) * 0.75 : -0.9;
      wiperPivotL.rotation.z = wiperAngle;
      wiperPivotR.rotation.z = wiperAngle;

      const targetBridgePitch = s.bridgeDown ? 0 : -1.05;
      bridgePivot.rotation.x += (targetBridgePitch - bridgePivot.rotation.x) * Math.min(1, dt * 5);

      brushL.rotation.y += dt * 4.5;
      brushR.rotation.y -= dt * 4.5;

      // Animate stop waiting animals waving/hopping when bus opens doors at their stop!
      for (const ag of stopAnimalGroups) {
        const isBoarding = s.doorsOpen && s.nearbyStop?.id === ag.stopId;
        ag.group.position.y = isBoarding ? 0.1 + Math.abs(Math.sin(elapsed * 8)) * 0.65 : 0.1;
      }

      // Waddling & jumping Chicks at Crosswalk
      const cJump = s.duckJumpingTimer > 0 ? Math.abs(Math.sin(elapsed * 14)) * 1.5 : 0;
      chick1.position.set(Math.sin(elapsed * 1.2) * 2.2, cJump, -0.7);
      chick1.rotation.y = Math.cos(elapsed * 1.2) > 0 ? Math.PI / 2 : -Math.PI / 2;
      chick2.position.set(Math.sin(elapsed * 1.2 + 0.8) * 2.2, cJump, 0.7);
      chick2.rotation.y = Math.cos(elapsed * 1.2 + 0.8) > 0 ? Math.PI / 2 : -Math.PI / 2;

      const isNight = s.weather === 'night';
      const isRain = s.weather === 'rainy';
      const skyHex = isNight ? 0x0f172a : isRain ? 0x94a3b8 : 0xbae6fd;
      (scene.background as THREE.Color).setHex(skyHex);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.setHex(skyHex);
      hemiLight.intensity = isNight ? 0.45 : isRain ? 0.85 : 1.35;
      sunLight.intensity = isNight ? 0.35 : isRain ? 0.75 : 1.35;
      headlightMat.opacity = s.headlightsOn || isNight ? 0.22 : 0;

      rainPoints.visible = isRain;
      if (isRain) {
        rainPoints.position.set(cur.x, 0, cur.z);
        const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let y = attr.getY(i) - dt * 16;
          if (y < 0) y = 14;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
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
