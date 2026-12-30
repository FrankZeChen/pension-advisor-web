import * as THREE from 'three';
import { createTraveler3D, type Traveler3DHandle } from './createTraveler3D';
import {
  WATER_LEVEL,
  createFluffyCloudTexture,
  createGrassField,
  createSkyDome,
  createSoftBeamMaterial,
  createSoftParticleTexture,
  createTerrainMesh,
  createWaterMesh,
  getRoadCenterX,
  getTerrainHeight,
} from './terrainAndShaders';

export type WorldStage = 'intro' | 'overlook' | 'voyage' | 'reveal';

export interface WorldEngineState {
  stage: WorldStage;
  introProgress: number;
  simAge: number;
  targetLifeAge: number;
  lifeT: number;
  paused: boolean;
  isGuardian: boolean;
  isRainy: boolean;
}

interface Palette3D {
  t: number;
  skyTop: THREE.Color;
  skyMid: THREE.Color;
  skyHorizon: THREE.Color;
  sunColor: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  fog: THREE.Color;
  waterDeep: THREE.Color;
  waterSky: THREE.Color;
  grassBase: THREE.Color;
  grassTip: THREE.Color;
  cloudColor: THREE.Color;
  cloudEmissive: THREE.Color;
  sunIntensity: number;
  hemiIntensity: number;
  starAlpha: number;
  windowGlow: number;
}

const PALETTES: Palette3D[] = [
  {
    t: 0.0, // 破晓春原
    skyTop: new THREE.Color('#4B7EB8'),
    skyMid: new THREE.Color('#B5C8DC'),
    skyHorizon: new THREE.Color('#F8D8C2'),
    sunColor: new THREE.Color('#FFE8C8'),
    hemiSky: new THREE.Color('#D4E2F0'),
    hemiGround: new THREE.Color('#4C6848'),
    fog: new THREE.Color('#EED8CC'),
    waterDeep: new THREE.Color('#346080'),
    waterSky: new THREE.Color('#E4CECA'),
    grassBase: new THREE.Color('#274D2E'),
    grassTip: new THREE.Color('#9EC66E'),
    cloudColor: new THREE.Color('#FAF0E8'),
    cloudEmissive: new THREE.Color('#4A3430'),
    sunIntensity: 2.2,
    hemiIntensity: 1.05,
    starAlpha: 0.0,
    windowGlow: 0.1,
  },
  {
    t: 0.28, // 晴空盛夏
    skyTop: new THREE.Color('#1450A4'),
    skyMid: new THREE.Color('#5DA8DE'),
    skyHorizon: new THREE.Color('#D4E8EC'),
    sunColor: new THREE.Color('#FFF8E4'),
    hemiSky: new THREE.Color('#BBDDF6'),
    hemiGround: new THREE.Color('#3E623C'),
    fog: new THREE.Color('#CFE4E8'),
    waterDeep: new THREE.Color('#144C7A'),
    waterSky: new THREE.Color('#9BCBE0'),
    grassBase: new THREE.Color('#1E4424'),
    grassTip: new THREE.Color('#80BC56'),
    cloudColor: new THREE.Color('#FFFFFF'),
    cloudEmissive: new THREE.Color('#2A3644'),
    sunIntensity: 2.8,
    hemiIntensity: 1.15,
    starAlpha: 0.0,
    windowGlow: 0.0,
  },
  {
    t: 0.55, // 鎏金盛年
    skyTop: new THREE.Color('#2B5694'),
    skyMid: new THREE.Color('#8AA4B6'),
    skyHorizon: new THREE.Color('#F2CA8C'),
    sunColor: new THREE.Color('#FFDDA0'),
    hemiSky: new THREE.Color('#DFD2BC'),
    hemiGround: new THREE.Color('#585432'),
    fog: new THREE.Color('#E8CCA0'),
    waterDeep: new THREE.Color('#26486A'),
    waterSky: new THREE.Color('#E6C494'),
    grassBase: new THREE.Color('#38401F'),
    grassTip: new THREE.Color('#C8A84C'),
    cloudColor: new THREE.Color('#F8ECDC'),
    cloudEmissive: new THREE.Color('#4A3620'),
    sunIntensity: 2.5,
    hemiIntensity: 0.95,
    starAlpha: 0.0,
    windowGlow: 0.35,
  },
  {
    t: 0.76, // 山海晚晴
    skyTop: new THREE.Color('#1D2B5C'),
    skyMid: new THREE.Color('#BA6A56'),
    skyHorizon: new THREE.Color('#FCB86A'),
    sunColor: new THREE.Color('#FFC67C'),
    hemiSky: new THREE.Color('#D6987E'),
    hemiGround: new THREE.Color('#3A3424'),
    fog: new THREE.Color('#D8966C'),
    waterDeep: new THREE.Color('#24305A'),
    waterSky: new THREE.Color('#EEAA72'),
    grassBase: new THREE.Color('#222E1E'),
    grassTip: new THREE.Color('#B88444'),
    cloudColor: new THREE.Color('#F0A682'),
    cloudEmissive: new THREE.Color('#522424'),
    sunIntensity: 2.1,
    hemiIntensity: 0.72,
    starAlpha: 0.32,
    windowGlow: 0.95,
  },
  {
    t: 0.94, // 星夜安澜
    skyTop: new THREE.Color('#0A1432'),
    skyMid: new THREE.Color('#1F3364'),
    skyHorizon: new THREE.Color('#566692'),
    sunColor: new THREE.Color('#D2E2FF'),
    hemiSky: new THREE.Color('#6F87BA'),
    hemiGround: new THREE.Color('#1B2A26'),
    fog: new THREE.Color('#2A3960'),
    waterDeep: new THREE.Color('#0E1B3B'),
    waterSky: new THREE.Color('#475B8A'),
    grassBase: new THREE.Color('#152924'),
    grassTip: new THREE.Color('#447066'),
    cloudColor: new THREE.Color('#4C608C'),
    cloudEmissive: new THREE.Color('#121C36'),
    sunIntensity: 1.05,
    hemiIntensity: 0.72,
    starAlpha: 1.0,
    windowGlow: 1.0,
  },
];

const STORM_PALETTE: Palette3D = {
  t: 1,
  skyTop: new THREE.Color('#1E2630'),
  skyMid: new THREE.Color('#3D4C5A'),
  skyHorizon: new THREE.Color('#6F7E8A'),
  sunColor: new THREE.Color('#9EB0BE'),
  hemiSky: new THREE.Color('#7C8C98'),
  hemiGround: new THREE.Color('#222C28'),
  fog: new THREE.Color('#62727E'),
  waterDeep: new THREE.Color('#1E2A36'),
  waterSky: new THREE.Color('#5E6E7A'),
  grassBase: new THREE.Color('#16261E'),
  grassTip: new THREE.Color('#425E4A'),
  cloudColor: new THREE.Color('#5C6A76'),
  cloudEmissive: new THREE.Color('#161D24'),
  sunIntensity: 0.6,
  hemiIntensity: 0.6,
  starAlpha: 0.0,
  windowGlow: 0.65,
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function windowFade(t: number, i0: number, i1: number, o0: number, o1: number): number {
  if (t <= i0 || t >= o1) return 0;
  if (t < i1) return clamp01((t - i0) / Math.max(0.001, i1 - i0));
  if (t > o0) return clamp01((o1 - t) / Math.max(0.001, o1 - o0));
  return 1;
}

export class World3DEngine {
  private container: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.5, 620);
  private fog = new THREE.FogExp2('#CFE4E8', 0.0046);

  private sunLight = new THREE.DirectionalLight('#FFF8E4', 2.6);
  private hemiLight = new THREE.HemisphereLight('#BBDDF6', '#3E623C', 1.1);

  private skyUniforms: Record<string, THREE.IUniform> = {};
  private terrainUniforms: Record<string, THREE.IUniform> = {};
  private waterUniforms: Record<string, THREE.IUniform> = {};
  private grassUniforms: Record<string, THREE.IUniform> = {};

  private traveler: Traveler3DHandle;
  private cloudSprites: { sprite: THREE.Sprite; speed: number }[] = [];
  private cloudMats: THREE.SpriteMaterial[] = [];

  private windmillBlades: THREE.Group | null = null;
  private windowMats: THREE.MeshStandardMaterial[] = [];
  private smokePuffs: { mesh: THREE.Mesh; u: number; ox: number; oy: number; oz: number }[] = [];

  private viaductGroup = new THREE.Group();
  private trainGroup = new THREE.Group();
  private trainWinMat = new THREE.MeshStandardMaterial({
    color: '#FFE08A',
    emissive: '#FFBA4A',
    emissiveIntensity: 0,
  });
  private trainSteam: { mesh: THREE.Mesh; age: number }[] = [];
  private trainProgress = 0.56;
  private trainSpawnTimer = 0;

  private lighthouseBeam: THREE.Mesh | null = null;
  private lighthouseBeamMat: THREE.ShaderMaterial | null = null;
  private lighthouseLight: THREE.PointLight | null = null;
  private lighthousePivot: THREE.Group | null = null;
  private sailboats: { group: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  private waterLanterns: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = [];

  private cherryGroup = new THREE.Group();
  private pavilionGroup = new THREE.Group();
  private pavilionLight: THREE.PointLight | null = null;

  private particlePoints: THREE.Points | null = null;
  private particleMat: THREE.PointsMaterial | null = null;
  private particleData: { vx: number; vy: number; vz: number; phase: number }[] = [];

  private pointer = { x: 0, y: 0 };
  private smoothPointer = { x: 0, y: 0 };
  private currentPal = new THREE.Color();
  private curCamPos = new THREE.Vector3(0, 12, 22);
  private curLookAt = new THREE.Vector3(0, 6, -40);
  private state: WorldEngineState = {
    stage: 'intro',
    introProgress: 0,
    simAge: 35,
    targetLifeAge: 90,
    lifeT: 0.38,
    paused: false,
    isGuardian: false,
    isRainy: false,
  };

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  constructor() {
    this.traveler = createTraveler3D();
  }

  public mount(container: HTMLElement): boolean {
    try {
      this.container = container;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(this.renderer.domElement);

      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();

      this.buildScene();
      window.addEventListener('resize', this.handleResize);

      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
      return true;
    } catch {
      return false;
    }
  }

  private buildScene(): void {
    this.scene.fog = this.fog;

    // 灯光系统
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight.position.set(45, 55, -80);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const d = 46;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // 1. 大气天穹
    const sky = createSkyDome();
    this.skyUniforms = sky.uniforms;
    this.scene.add(sky.mesh);

    // 2. 3D 地形与海湾镜面水体
    const terrain = createTerrainMesh();
    this.terrainUniforms = terrain.uniforms;
    this.scene.add(terrain.mesh);

    const water = createWaterMesh();
    this.waterUniforms = water.uniforms;
    this.scene.add(water.mesh);

    // 3. GPU 驱动 4,200 株 3D 风吹草叶
    const grass = createGrassField();
    this.grassUniforms = grass.uniforms;
    this.scene.add(grass.mesh);

    // 4. 无披风现代 3D 主角
    const startZ = 8;
    const startX = getRoadCenterX(startZ);
    this.traveler.group.position.set(startX, getTerrainHeight(startX, startZ), startZ);
    this.scene.add(this.traveler.group);

    // 5. 3D 体积云群
    this.buildClouds();

    // 6. 3D 树木群（InstancedMesh 贴合高度场）
    this.buildForest();

    // 7. 3D 左岬角风车村舍 + 炊烟
    this.buildWindmillHamlet();

    // 8. 3D 全跨石拱桥 + 蒸汽小火车
    this.buildViaductAndTrain();

    // 9. 3D 右岬角灯塔 + 双帆船 + 水灯
    this.buildCoastAndBoats();

    // 10. 3D 春日樱花林 + 星夜湖畔暖灯茶亭
    this.buildSeasonalLandmarks();

    // 11. 3D 景深氛围粒子（花瓣 / 金叶 / 萤火虫 / 雨幕）
    this.buildParticles();
  }

  private buildClouds(): void {
    const texA = createFluffyCloudTexture(1);
    const texB = createFluffyCloudTexture(2);
    const matA = new THREE.SpriteMaterial({
      map: texA,
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const matB = new THREE.SpriteMaterial({
      map: texB,
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.cloudMats = [matA, matB];

    const specs = [
      { x: -65, y: 40, z: -175, w: 96, h: 46, speed: 0.9, m: matA },
      { x: -10, y: 46, z: -195, w: 118, h: 56, speed: 0.65, m: matB },
      { x: 48, y: 39, z: -180, w: 108, h: 50, speed: 0.8, m: matA },
      { x: 105, y: 44, z: -200, w: 102, h: 48, speed: 0.72, m: matB },
      { x: -115, y: 36, z: -155, w: 88, h: 42, speed: 1.05, m: matB },
      { x: 18, y: 35, z: -160, w: 88, h: 40, speed: 0.95, m: matA },
    ];
    for (const sp of specs) {
      const sprite = new THREE.Sprite(sp.m);
      sprite.position.set(sp.x, sp.y, sp.z);
      sprite.scale.set(sp.w, sp.h, 1);
      this.scene.add(sprite);
      this.cloudSprites.push({ sprite, speed: sp.speed });
    }
  }

  private buildForest(): void {
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 1.3, 6);
    const tier1Geo = new THREE.ConeGeometry(1.35, 1.85, 8);
    const tier2Geo = new THREE.ConeGeometry(1.05, 1.7, 8);
    const tier3Geo = new THREE.ConeGeometry(0.72, 1.55, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4E3929', roughness: 0.92 });
    const leafDark = new THREE.MeshStandardMaterial({ color: '#244A31', roughness: 0.88 });
    const leafMid = new THREE.MeshStandardMaterial({ color: '#2F5E3D', roughness: 0.85 });
    const leafTop = new THREE.MeshStandardMaterial({ color: '#43784C', roughness: 0.82 });

    const maxTrees = 120;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
    const tier1 = new THREE.InstancedMesh(tier1Geo, leafDark, maxTrees);
    const tier2 = new THREE.InstancedMesh(tier2Geo, leafMid, maxTrees);
    const tier3 = new THREE.InstancedMesh(tier3Geo, leafTop, maxTrees);
    trunks.castShadow = true;
    tier1.castShadow = true;
    tier2.castShadow = true;
    tier3.castShadow = true;

    const dummy = new THREE.Object3D();
    let count = 0;
    let seed = 8821;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 480 && count < maxTrees; i++) {
      const x = (rand() - 0.5) * 120;
      const z = -62 + rand() * 82;
      const y = getTerrainHeight(x, z);
      if (y < 2.2 || y > 13.5) continue;
      // 避开前景中央观景视线与风车/灯塔正中
      if (z > -22 && z < 26 && Math.abs(x - getRoadCenterX(z)) < 7.0) continue;
      if (Math.hypot(x + 19, z + 48) < 9.5) continue;
      if (Math.hypot(x - 19, z + 48) < 8.5) continue;

      const s = 0.7 + rand() * 0.82;
      const rot = rand() * Math.PI * 2;
      dummy.rotation.set(0, rot, 0);
      dummy.scale.setScalar(s);

      dummy.position.set(x, y + 0.55 * s, z);
      dummy.updateMatrix();
      trunks.setMatrixAt(count, dummy.matrix);

      dummy.position.set(x, y + 1.8 * s, z);
      dummy.updateMatrix();
      tier1.setMatrixAt(count, dummy.matrix);

      dummy.position.set(x, y + 2.75 * s, z);
      dummy.updateMatrix();
      tier2.setMatrixAt(count, dummy.matrix);

      dummy.position.set(x, y + 3.6 * s, z);
      dummy.updateMatrix();
      tier3.setMatrixAt(count, dummy.matrix);
      count++;
    }
    trunks.count = count;
    tier1.count = count;
    tier2.count = count;
    tier3.count = count;
    trunks.instanceMatrix.needsUpdate = true;
    tier1.instanceMatrix.needsUpdate = true;
    tier2.instanceMatrix.needsUpdate = true;
    tier3.instanceMatrix.needsUpdate = true;
    this.scene.add(trunks, tier1, tier2, tier3);
  }

  private buildWindmillHamlet(): void {
    const wx = -19;
    const wz = -48;
    const wy = getTerrainHeight(wx, wz);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#EAE2D2', roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#A94F39', roughness: 0.82 });
    const roofAlt = new THREE.MeshStandardMaterial({ color: '#B87A3C', roughness: 0.84 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#4E3828', roughness: 0.88 });
    const sailMat = new THREE.MeshStandardMaterial({
      color: '#FAF3E6',
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const winMat = new THREE.MeshStandardMaterial({
      color: '#FFD980',
      emissive: '#FFB84A',
      emissiveIntensity: 0,
    });
    this.windowMats.push(winMat);

    // 塔身
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.0, 7.6, 12), wallMat);
    tower.position.set(wx, wy + 3.4, wz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    this.scene.add(tower);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.38, 1.8, 12), roofMat);
    cap.position.set(wx, wy + 8.0, wz);
    this.scene.add(cap);

    // 旋转风车翼
    const blades = new THREE.Group();
    blades.position.set(wx, wy + 6.8, wz + 1.25);
    for (let k = 0; k < 4; k++) {
      const arm = new THREE.Group();
      arm.rotation.z = (k * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.8, 0.14), woodMat);
      spar.position.y = 2.4;
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.6), sailMat);
      cloth.position.set(0.58, 2.75, 0.04);
      arm.add(spar, cloth);
      blades.add(arm);
    }
    this.windmillBlades = blades;
    this.scene.add(blades);

    // 3 座错落农舍（全部数学贴合地形高度）
    const cottages = [
      { ox: -5.2, oz: 1.8, w: 3.4, h: 2.3, d: 2.8, mat: roofMat },
      { ox: 4.5, oz: 2.6, w: 2.9, h: 2.0, d: 2.4, mat: roofAlt },
      { ox: -2.8, oz: 5.4, w: 2.6, h: 1.9, d: 2.2, mat: roofMat },
    ];
    for (const c of cottages) {
      const cx = wx + c.ox;
      const cz = wz + c.oz;
      const cy = getTerrainHeight(cx, cz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), wallMat);
      body.position.set(cx, cy + c.h * 0.45, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      this.scene.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(c.w * 0.78, 1.8, 4), c.mat);
      roof.position.set(cx, cy + c.h * 0.9 + 0.85, cz);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      this.scene.add(roof);

      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), winMat);
      win.position.set(cx, cy + c.h * 0.45, cz + c.d * 0.51);
      this.scene.add(win);
    }

    // 炊烟轻雾球
    const smokeGeo = new THREE.SphereGeometry(0.35, 8, 8);
    const smokeMat = new THREE.MeshBasicMaterial({ color: '#F7EFE6', transparent: true, opacity: 0.42 });
    const sx = wx - 4.4;
    const sz = wz + 1.8;
    const sy = getTerrainHeight(sx, sz) + 4.1;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat.clone());
      this.scene.add(m);
      this.smokePuffs.push({ mesh: m, u: i / 6, ox: sx, oy: sy, oz: sz });
    }
  }

  private buildViaductAndTrain(): void {
    const bridgeZ = -66;
    const deckY = 6.2;
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#CFC4B0', roughness: 0.92 });

    // 横跨整片海湾（x ∈ [-112, +112]），绝无断头桥
    const deck = new THREE.Mesh(new THREE.BoxGeometry(224, 1.1, 3.0), stoneMat);
    deck.position.set(0, deckY, bridgeZ);
    deck.receiveShadow = true;
    this.viaductGroup.add(deck);

    for (let x = -104; x <= 104; x += 13) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.3, 12.0, 2.9), stoneMat);
      pier.position.set(x, deckY - 6.2, bridgeZ);
      this.viaductGroup.add(pier);

      // 石墩入水基座
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 3.6), stoneMat);
      plinth.position.set(x, WATER_LEVEL + 0.1, bridgeZ);
      this.viaductGroup.add(plinth);

      // 拱圈严格贴合桥面底部（绝不凸出桥面）
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(5.15, 0.72, 6, 16, Math.PI),
        stoneMat
      );
      arch.position.set(x + 6.5, deckY - 5.95, bridgeZ);
      this.viaductGroup.add(arch);
    }
    this.scene.add(this.viaductGroup);

    // 5 节红白涂装 3D 蒸汽列车（适度放大提升远景辨识度）
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#2B2522', roughness: 0.65 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#BE3F2E', roughness: 0.62 });
    const creamMat = new THREE.MeshStandardMaterial({ color: '#F5EDE0', roughness: 0.7 });

    for (let c = 0; c < 5; c++) {
      const car = new THREE.Group();
      car.position.x = -c * 5.8;
      if (c === 0) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.1, 1.75), darkMetal);
        body.position.y = 1.25;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.72, 1.8), redMat);
        stripe.position.y = 0.72;
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.55, 10), darkMetal);
        stack.position.set(1.35, 2.75, 0);
        car.add(body, stripe, stack);
      } else {
        const upper = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.9, 1.7), creamMat);
        upper.position.y = 1.25;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.75, 1.74), redMat);
        lower.position.y = 0.68;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.28, 1.86), darkMetal);
        roof.position.y = 2.28;
        const winStrip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.56, 1.78), this.trainWinMat);
        winStrip.position.y = 1.38;
        car.add(upper, lower, roof, winStrip);
      }
      this.trainGroup.add(car);
    }
    this.trainGroup.position.set(0, deckY + 0.55, bridgeZ);
    this.scene.add(this.trainGroup);

    const puffGeo = new THREE.SphereGeometry(0.55, 8, 8);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(
        puffGeo,
        new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0 })
      );
      this.scene.add(m);
      this.trainSteam.push({ mesh: m, age: 99 });
    }
  }

  private buildCoastAndBoats(): void {
    const lx = 20;
    const lz = -48;
    const ly = getTerrainHeight(lx, lz);

    const whiteMat = new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.8 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#BE4E3A', roughness: 0.78 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 7.2, 14), whiteMat);
    base.position.set(lx, ly + 3.4, lz);
    base.castShadow = true;
    this.scene.add(base);

    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.46, 1.5, 14), redMat);
    band1.position.set(lx, ly + 2.2, lz);
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 1.3, 14), redMat);
    band2.position.set(lx, ly + 5.1, lz);
    this.scene.add(band1, band2);

    const topLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 1.0, 10),
      new THREE.MeshStandardMaterial({
        color: '#FFF4C8',
        emissive: '#FFD068',
        emissiveIntensity: 1.6,
      })
    );
    topLamp.position.set(lx, ly + 7.2, lz);
    this.scene.add(topLamp);

    const dome = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 12), redMat);
    dome.position.set(lx, ly + 8.2, lz);
    this.scene.add(dome);

    // 旋转体积光锥（GLSL 柔边消散，彻底消除硬切圆边）
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly + 7.2, lz);
    const coneGeo = new THREE.ConeGeometry(5.8, 42, 24, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, -21);
    const beamMat = createSoftBeamMaterial();
    this.lighthouseBeamMat = beamMat;
    const beam = new THREE.Mesh(coneGeo, beamMat);
    pivot.add(beam);
    this.lighthouseBeam = beam;
    this.lighthousePivot = pivot;
    this.lighthouseLight = new THREE.PointLight('#FFDC88', 0, 26, 2);
    this.lighthouseLight.position.set(lx, ly + 7.4, lz);
    this.scene.add(pivot, this.lighthouseLight);

    // 双帆船
    const makeBoat = (bx: number, bz: number, sc: number, sailCol: string, phase: number) => {
      const grp = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.65, 1.1),
        new THREE.MeshStandardMaterial({ color: '#4E3726', roughness: 0.85 })
      );
      hull.position.y = 0.25;
      const sail = new THREE.Mesh(
        new THREE.ConeGeometry(1.55, 4.1, 3),
        new THREE.MeshStandardMaterial({ color: sailCol, roughness: 0.7 })
      );
      sail.scale.set(0.28, 1, 1.05);
      sail.position.set(0, 2.45, 0);
      grp.add(hull, sail);
      grp.position.set(bx, WATER_LEVEL, bz);
      grp.scale.setScalar(sc);
      this.scene.add(grp);
      this.sailboats.push({ group: grp, baseX: bx, baseZ: bz, phase });
    };
    makeBoat(5.8, -44, 1.05, '#FAF3E4', 0);
    makeBoat(-8.6, -54, 0.88, '#D87258', 2.2);

    // 海湾温暖漂浮水灯
    const lanGeo = new THREE.SphereGeometry(0.28, 8, 8);
    const lanMat = new THREE.MeshBasicMaterial({ color: '#FFE090', transparent: true, opacity: 0 });
    for (let i = 0; i < 12; i++) {
      const x = -22 + (i / 11) * 48 + Math.sin(i * 3.1) * 3;
      const z = -34 - (i % 3) * 8;
      const m = new THREE.Mesh(lanGeo, lanMat.clone());
      m.position.set(x, WATER_LEVEL + 0.25, z);
      this.scene.add(m);
      this.waterLanterns.push({ mesh: m, baseX: x, baseZ: z, phase: i * 0.8 });
    }
  }

  private buildSeasonalLandmarks(): void {
    // 1. 春日樱花林（右侧岬角，多簇柔和花云）
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#533B2A', roughness: 0.9 });
    const blossomMat = new THREE.MeshStandardMaterial({ color: '#F6BAC8', roughness: 0.82 });
    const blossomLight = new THREE.MeshStandardMaterial({ color: '#FDE0E6', roughness: 0.84 });
    [
      { x: 14.5, z: -43, s: 1.15 },
      { x: 17.5, z: -47, s: 0.98 },
      { x: 12.2, z: -46, s: 0.88 },
    ].forEach((t) => {
      const y = getTerrainHeight(t.x, t.z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 7), trunkMat);
      trunk.position.set(t.x, y + 0.95 * t.s, t.z);
      trunk.scale.setScalar(t.s);
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), blossomMat);
      c1.position.set(t.x - 0.55 * t.s, y + 2.35 * t.s, t.z);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), blossomLight);
      c2.position.set(t.x + 0.45 * t.s, y + 2.55 * t.s, t.z + 0.2 * t.s);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), blossomMat);
      c3.position.set(t.x, y + 3.05 * t.s, t.z - 0.2 * t.s);
      c1.scale.set(1.15, 0.78, 1.0);
      c2.scale.set(1.1, 0.82, 1.0);
      c3.scale.set(1.18, 0.72, 1.0);
      this.cherryGroup.add(trunk, c1, c2, c3);
    });
    this.scene.add(this.cherryGroup);

    // 2. 星夜湖畔暖灯茶亭
    const px = 14.5;
    const pz = -43;
    const py = getTerrainHeight(px, pz);
    const darkWood = new THREE.MeshStandardMaterial({ color: '#3E2E22', roughness: 0.88 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 3.6), darkWood);
    deck.position.set(px, py + 0.15, pz);
    this.pavilionGroup.add(deck);
    [
      [-1.7, -1.4],
      [1.7, -1.4],
      [-1.7, 1.4],
      [1.7, 1.4],
    ].forEach(([ox, oz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), darkWood);
      col.position.set(px + ox, py + 1.5, pz + oz);
      this.pavilionGroup.add(col);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.45, 4), darkWood);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(px, py + 3.4, pz);
    this.pavilionGroup.add(roof);

    const hangLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#FFF0B2' })
    );
    hangLamp.position.set(px, py + 2.35, pz);
    this.pavilionLight = new THREE.PointLight('#FFCC66', 0, 18, 2);
    this.pavilionLight.position.set(px, py + 2.2, pz);
    this.pavilionGroup.add(hangLamp, this.pavilionLight);
    this.scene.add(this.pavilionGroup);
  }

  private buildParticles(): void {
    const count = 320;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 58;
      positions[i * 3 + 1] = 3 + Math.random() * 20;
      positions[i * 3 + 2] = -42 + Math.random() * 34;
      this.particleData.push({
        vx: (Math.random() - 0.3) * 1.4,
        vy: -0.6 - Math.random() * 0.9,
        vz: (Math.random() - 0.5) * 0.6,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: createSoftParticleTexture(),
      color: '#FFE0E8',
      size: 0.72,
      transparent: true,
      opacity: 0.85,
      alphaTest: 0.01,
      depthWrite: false,
    });
    this.particleMat = mat;
    this.particlePoints = new THREE.Points(geo, mat);
    this.scene.add(this.particlePoints);
  }

  public setState(next: WorldEngineState): void {
    this.state = next;
  }

  public setPointer(nx: number, ny: number): void {
    this.pointer.x = nx;
    this.pointer.y = ny;
  }

  private handleResize = (): void => {
    if (!this.container || !this.renderer) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private samplePalette(lifeT: number, rainy: boolean, out: Palette3D): void {
    const p = clamp01(lifeT);
    let a = PALETTES[0];
    let b = PALETTES[0];
    let k = 0;
    for (let i = 0; i < PALETTES.length - 1; i++) {
      if (p >= PALETTES[i].t && p <= PALETTES[i + 1].t) {
        a = PALETTES[i];
        b = PALETTES[i + 1];
        k = (p - a.t) / Math.max(0.001, b.t - a.t);
        break;
      }
      if (p > PALETTES[PALETTES.length - 1].t) {
        a = b = PALETTES[PALETTES.length - 1];
        k = 0;
      }
    }
    const copyBlend = (dst: THREE.Color, ca: THREE.Color, cb: THREE.Color, t: number) => {
      dst.copy(ca).lerp(cb, t);
      if (rainy) {
        // 混合暴风雨阴云色调
      }
    };
    copyBlend(out.skyTop, a.skyTop, b.skyTop, k);
    copyBlend(out.skyMid, a.skyMid, b.skyMid, k);
    copyBlend(out.skyHorizon, a.skyHorizon, b.skyHorizon, k);
    copyBlend(out.sunColor, a.sunColor, b.sunColor, k);
    copyBlend(out.hemiSky, a.hemiSky, b.hemiSky, k);
    copyBlend(out.hemiGround, a.hemiGround, b.hemiGround, k);
    copyBlend(out.fog, a.fog, b.fog, k);
    copyBlend(out.waterDeep, a.waterDeep, b.waterDeep, k);
    copyBlend(out.waterSky, a.waterSky, b.waterSky, k);
    copyBlend(out.grassBase, a.grassBase, b.grassBase, k);
    copyBlend(out.grassTip, a.grassTip, b.grassTip, k);
    copyBlend(out.cloudColor, a.cloudColor, b.cloudColor, k);
    copyBlend(out.cloudEmissive, a.cloudEmissive, b.cloudEmissive, k);
    out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, k);
    out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, k);
    out.starAlpha = THREE.MathUtils.lerp(a.starAlpha, b.starAlpha, k);
    out.windowGlow = THREE.MathUtils.lerp(a.windowGlow, b.windowGlow, k);

    if (rainy) {
      const r = 0.85;
      out.skyTop.lerp(STORM_PALETTE.skyTop, r);
      out.skyMid.lerp(STORM_PALETTE.skyMid, r);
      out.skyHorizon.lerp(STORM_PALETTE.skyHorizon, r);
      out.sunColor.lerp(STORM_PALETTE.sunColor, r);
      out.hemiSky.lerp(STORM_PALETTE.hemiSky, r);
      out.hemiGround.lerp(STORM_PALETTE.hemiGround, r);
      out.fog.lerp(STORM_PALETTE.fog, r);
      out.waterDeep.lerp(STORM_PALETTE.waterDeep, r);
      out.waterSky.lerp(STORM_PALETTE.waterSky, r);
      out.grassBase.lerp(STORM_PALETTE.grassBase, r);
      out.grassTip.lerp(STORM_PALETTE.grassTip, r);
      out.cloudColor.lerp(STORM_PALETTE.cloudColor, r);
      out.cloudEmissive.lerp(STORM_PALETTE.cloudEmissive, r);
      out.sunIntensity = THREE.MathUtils.lerp(out.sunIntensity, STORM_PALETTE.sunIntensity, r);
      out.hemiIntensity = THREE.MathUtils.lerp(out.hemiIntensity, STORM_PALETTE.hemiIntensity, r);
      out.starAlpha = 0;
      out.windowGlow = Math.max(out.windowGlow, 0.55);
    }
  }

  private workPal: Palette3D = {
    t: 0,
    skyTop: new THREE.Color(),
    skyMid: new THREE.Color(),
    skyHorizon: new THREE.Color(),
    sunColor: new THREE.Color(),
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    fog: new THREE.Color(),
    waterDeep: new THREE.Color(),
    waterSky: new THREE.Color(),
    grassBase: new THREE.Color(),
    grassTip: new THREE.Color(),
    cloudColor: new THREE.Color(),
    cloudEmissive: new THREE.Color(),
    sunIntensity: 2.5,
    hemiIntensity: 1,
    starAlpha: 0,
    windowGlow: 0,
  };

  private loop = (now: number): void => {
    if (this.disposed || !this.renderer) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    const s = this.state;
    this.smoothPointer.x = THREE.MathUtils.lerp(this.smoothPointer.x, this.pointer.x, 0.05);
    this.smoothPointer.y = THREE.MathUtils.lerp(this.smoothPointer.y, this.pointer.y, 0.05);

    // 1. 连续生命周期灯光与材质色阶插值
    this.samplePalette(s.lifeT, s.isRainy, this.workPal);
    const p = this.workPal;

    const sunArc = clamp01(s.lifeT / 0.84);
    const sunX = THREE.MathUtils.lerp(-95, 95, sunArc);
    const sunY = 10 + Math.sin(sunArc * Math.PI) * 72;
    const sunZ = -110;
    const sunDir = new THREE.Vector3(sunX, sunY, sunZ).normalize();

    this.sunLight.position.set(sunX, sunY, sunZ);
    this.sunLight.color.copy(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.hemiLight.color.copy(p.hemiSky);
    this.hemiLight.groundColor.copy(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.fog.color.copy(p.fog);
    this.fog.density = s.isRainy ? 0.0082 : s.lifeT > 0.72 ? 0.0054 : 0.0044;

    this.skyUniforms.uTopColor.value.copy(p.skyTop);
    this.skyUniforms.uMidColor.value.copy(p.skyMid);
    this.skyUniforms.uHorizonColor.value.copy(p.skyHorizon);
    this.skyUniforms.uSunDir.value.copy(sunDir);
    this.skyUniforms.uSunColor.value.copy(p.sunColor);
    this.skyUniforms.uStarAlpha.value = p.starAlpha;
    this.skyUniforms.uRainy.value = s.isRainy ? 1.0 : 0.0;
    this.skyUniforms.uTime.value = this.elapsed;

    this.waterUniforms.uTime.value = this.elapsed;
    this.waterUniforms.uWaterDeep.value.copy(p.waterDeep);
    this.waterUniforms.uWaterSky.value.copy(p.waterSky);
    this.waterUniforms.uSunDir.value.copy(sunDir);
    this.waterUniforms.uSunColor.value.copy(p.sunColor);
    this.waterUniforms.uFogColor.value.copy(p.fog);
    this.waterUniforms.uFogDensity.value = this.fog.density;

    this.grassUniforms.uTime.value = this.elapsed;
    this.grassUniforms.uWind.value = s.isRainy ? 1.9 : 1.0;
    this.grassUniforms.uGrassBase.value.copy(p.grassBase);
    this.grassUniforms.uGrassTip.value.copy(p.grassTip);
    this.grassUniforms.uFogColor.value.copy(p.fog);
    this.grassUniforms.uFogDensity.value = this.fog.density;

    if (this.terrainUniforms.uSunDir) {
      this.terrainUniforms.uSunDir.value.copy(sunDir);
      this.terrainUniforms.uSunColor.value.copy(p.sunColor);
      this.terrainUniforms.uGrassLit.value.copy(p.grassTip);
      this.terrainUniforms.uGrassShade.value.copy(p.grassBase);
      this.terrainUniforms.uAmbient.value.copy(p.hemiSky);
      this.terrainUniforms.uFogColor.value.copy(p.fog);
      this.terrainUniforms.uFogDensity.value = this.fog.density;
    }

    for (const cm of this.cloudMats) {
      cm.color.copy(p.cloudColor);
    }

    // 2. 主角沿高崖俯瞰小径真实前行（绝不挡住海湾与石桥全景）
    const tz =
      s.stage === 'voyage'
        ? THREE.MathUtils.lerp(4, -9.5, s.lifeT)
        : s.stage === 'reveal'
          ? -9.5
          : -2;
    const tx = getRoadCenterX(tz);
    const ty = getTerrainHeight(tx, tz);
    this.traveler.group.position.set(tx, ty, tz);
    const txAhead = getRoadCenterX(tz - 1.2);
    this.traveler.group.rotation.y = Math.atan2(-(txAhead - tx), 1.2);

    this.traveler.update({
      time: this.elapsed,
      walking: s.stage === 'voyage' && !s.paused && s.simAge < s.targetLifeAge,
      age: s.simAge,
      lifeT: s.lifeT,
      isGuardian: s.isGuardian,
      isRainy: s.isRainy,
      isDark: s.lifeT > 0.7 || s.isRainy,
    });

    // 3. 电影级 3D 悬崖全景摇臂运镜（塞尔达式居高俯瞰海湾、石桥、风车、灯塔、雪山！）
    const targetCam = new THREE.Vector3();
    const targetLook = new THREE.Vector3();

    if (s.stage === 'intro') {
      const k = 1 - Math.pow(1 - clamp01(s.introProgress), 3);
      targetCam.set(
        tx + THREE.MathUtils.lerp(-14, 0.2, k),
        ty + THREE.MathUtils.lerp(20, 3.45, k),
        tz + THREE.MathUtils.lerp(18, 8.8, k)
      );
      targetLook.set(tx, ty + THREE.MathUtils.lerp(3.5, -2.9, k), tz - 44);
      this.curCamPos.copy(targetCam);
      this.curLookAt.copy(targetLook);
    } else if (s.stage === 'overlook') {
      targetCam.set(
        tx + this.smoothPointer.x * 1.2,
        ty + 3.45 - this.smoothPointer.y * 0.3,
        tz + 8.8
      );
      targetLook.set(tx - this.smoothPointer.x * 0.6, ty - 2.9, tz - 44);
      this.curCamPos.lerp(targetCam, 0.06);
      this.curLookAt.lerp(targetLook, 0.06);
    } else if (s.stage === 'voyage') {
      const sway = Math.sin(this.elapsed * 0.35) * 0.4;
      targetCam.set(
        tx + sway + this.smoothPointer.x * 1.0,
        ty + 3.25 - this.smoothPointer.y * 0.28,
        tz + 8.6
      );
      targetLook.set(tx, ty - 2.4, tz - 44);
      this.curCamPos.lerp(targetCam, 0.05);
      this.curLookAt.lerp(targetLook, 0.05);
    } else {
      // Reveal：将两位主角完整（头到靴）清晰框在画面中上部，彻底避开底部数据面板！
      targetCam.set(
        tx + 0.65 + this.smoothPointer.x * 0.85,
        ty + 3.35,
        tz + 9.2
      );
      targetLook.set(tx + 0.15, ty - 3.05, tz - 40);
      this.curCamPos.lerp(targetCam, 0.045);
      this.curLookAt.lerp(targetLook, 0.045);
    }

    this.camera.position.copy(this.curCamPos);
    this.camera.lookAt(this.curLookAt);

    // 4. 云群缓缓流动
    for (const c of this.cloudSprites) {
      c.sprite.position.x += c.speed * (s.isRainy ? 2.6 : 1) * dt * 2.2;
      if (c.sprite.position.x > 180) c.sprite.position.x = -180;
    }

    // 5. 风车与炊烟 + 黄昏暖窗
    if (this.windmillBlades) {
      this.windmillBlades.rotation.z -= dt * (s.isRainy ? 1.1 : 0.55);
    }
    for (const wm of this.windowMats) {
      wm.emissiveIntensity = p.windowGlow * 1.75;
    }
    for (const pf of this.smokePuffs) {
      pf.u = (pf.u + dt * 0.22) % 1;
      pf.mesh.position.set(
        pf.ox + Math.sin(this.elapsed + pf.u * 5) * 0.6 + pf.u * 1.4,
        pf.oy + pf.u * 4.8,
        pf.oz
      );
      pf.mesh.scale.setScalar(0.55 + pf.u * 1.75);
      const sm = pf.mesh.material as THREE.MeshBasicMaterial;
      sm.opacity = s.isRainy ? 0 : (1 - pf.u) * 0.36;
    }

    // 6. 石拱桥常驻海湾 + 3D 蒸汽海上列车（日间汽笛、星夜暖窗宛如千与千寻）
    const trainVis = s.isRainy ? 0.45 : 1.0;
    this.viaductGroup.visible = true;
    this.trainGroup.visible = true;
    if (this.trainGroup.visible) {
      if (!s.paused) {
        this.trainProgress = (this.trainProgress + dt * 0.026) % 1.25;
      }
      const lx = (this.trainProgress - 0.12) * 160 - 80;
      this.trainGroup.position.x = lx;
      this.trainWinMat.emissiveIntensity = p.windowGlow > 0.15 || s.lifeT > 0.44 ? 2.1 : 0.15;

      this.trainSpawnTimer += dt;
      if (this.trainSpawnTimer > 0.22) {
        this.trainSpawnTimer = 0;
        const slot = this.trainSteam.find((st) => st.age > 3.2);
        if (slot) {
          slot.age = 0;
          slot.mesh.position.set(lx + 1.25, 9.2, -66);
        }
      }
      for (const st of this.trainSteam) {
        st.age += dt;
        const mat = st.mesh.material as THREE.MeshBasicMaterial;
        if (st.age > 3.2) {
          mat.opacity = 0;
        } else {
          st.mesh.position.x -= dt * 1.2;
          st.mesh.position.y += dt * 1.45;
          st.mesh.scale.setScalar(0.5 + st.age * 0.85);
          mat.opacity = (1 - st.age / 3.2) * 0.48 * trainVis;
        }
      }
    }

    // 7. 海岸灯塔光束 + 双帆船 + 水灯
    if (this.lighthousePivot && this.lighthouseBeamMat && this.lighthouseLight) {
      this.lighthousePivot.rotation.y = Math.sin(this.elapsed * 0.42) * 0.85 + 0.5;
      this.lighthouseBeamMat.uniforms.uOpacity.value = p.windowGlow * 0.34;
      this.lighthouseLight.intensity = p.windowGlow * 4.5;
    }
    for (const boat of this.sailboats) {
      boat.group.position.x = boat.baseX + Math.sin(this.elapsed * 0.18 + boat.phase) * 2.5;
      boat.group.position.y = WATER_LEVEL + Math.sin(this.elapsed * 1.3 + boat.phase) * 0.12;
      boat.group.rotation.z = Math.sin(this.elapsed * 1.1 + boat.phase) * 0.04;
    }
    for (const wl of this.waterLanterns) {
      const m = wl.mesh.material as THREE.MeshBasicMaterial;
      m.opacity = s.isRainy ? 0 : p.starAlpha * 0.9;
      wl.mesh.position.x = wl.baseX + Math.sin(this.elapsed * 0.4 + wl.phase) * 0.9;
    }

    // 8. 季节地标：春樱林（0–34%）& 湖畔暖灯茶亭（68–100%）
    this.cherryGroup.visible = s.lifeT < 0.34;
    const pavVis = windowFade(s.lifeT, 0.66, 0.75, 1.2, 1.3);
    this.pavilionGroup.visible = pavVis > 0.02 && !s.isRainy;
    if (this.pavilionLight) {
      this.pavilionLight.intensity = this.pavilionGroup.visible ? pavVis * 5.2 : 0;
    }

    // 9. 3D 景深粒子（春花瓣 / 盛夏浮尘 / 金秋落叶 / 星夜萤火虫 / 斜雨）
    if (this.particlePoints && this.particleMat) {
      const posAttr = this.particlePoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const isNight = p.starAlpha > 0.35 && !s.isRainy;
      if (s.isRainy) {
        this.particleMat.color.set('#C8D8E6');
        this.particleMat.size = 0.45;
        this.particleMat.opacity = 0.52;
      } else if (isNight) {
        this.particleMat.color.set('#FFE682');
        this.particleMat.size = 0.62;
        this.particleMat.opacity = 0.85;
      } else if (s.lifeT < 0.22) {
        this.particleMat.color.set('#FFD0DA');
        this.particleMat.size = 0.68;
        this.particleMat.opacity = 0.85;
      } else if (s.lifeT < 0.48) {
        this.particleMat.color.set('#FFFCEE');
        this.particleMat.size = 0.48;
        this.particleMat.opacity = 0.62;
      } else {
        this.particleMat.color.set('#E6A648');
        this.particleMat.size = 0.72;
        this.particleMat.opacity = 0.85;
      }

      for (let i = 0; i < this.particleData.length; i++) {
        const d = this.particleData[i];
        const i3 = i * 3;
        if (s.isRainy) {
          arr[i3] -= dt * 4.5;
          arr[i3 + 1] -= dt * 20;
        } else if (isNight) {
          arr[i3] += Math.sin(this.elapsed * 0.9 + d.phase) * dt * 0.5;
          arr[i3 + 1] += Math.cos(this.elapsed * 1.1 + d.phase) * dt * 0.35;
        } else {
          arr[i3] += d.vx * dt;
          arr[i3 + 1] += d.vy * dt;
          arr[i3 + 2] += d.vz * dt;
        }
        if (arr[i3 + 1] < 2.5) arr[i3 + 1] = 24;
        if (arr[i3] > 32) arr[i3] = -32;
        if (arr[i3] < -32) arr[i3] = 32;
      }
      posAttr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
    this.currentPal.set('#000000');
  }
}
