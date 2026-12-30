import * as THREE from 'three';

export const WATER_LEVEL = 0.0;

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 < edge0) {
    const t = Math.max(0, Math.min(1, (edge0 - x) / (edge0 - edge1)));
    return t * t * (3 - 2 * t);
  }
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, z * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

/** 蜿蜒通往海湾悬崖的 3D 土径中心线 */
export function getRoadCenterX(z: number): number {
  return Math.sin(z * 0.09 + 0.25) * 1.9;
}

/**
 * 确定性 3D 开放大陆高度场（经典 Zelda 悬崖俯瞰全景构图）：
 * 前景为高耸开阔草坪悬崖 (y ≈ 11..13)，前方 (-Z) 骤然豁然开朗展开辽阔海湾、
 * 左右翡翠岬角（风车村落 & 灯塔/春樱/茶亭）、全跨石拱桥火车与远方锯齿雪山！
 */
export function getTerrainHeight(x: number, z: number): number {
  // 1. 辽阔海湾谷底基线
  let h = -3.6;

  // 2. 前景高崖观察台（z > -16，居高临下俯瞰整片海湾，绝不遮挡视线！）
  if (z > -28) {
    const cliffDrop = smoothstep(-25, -8, z);
    const gentleRoll = (fbm2D(x * 0.05 + 2.1, z * 0.05 + 1.3, 3) - 0.5) * 1.4;
    // 两侧低洼，确保视野 180° 敞开不挡海湾
    const centerRidge = 9.4 + Math.max(0, z + 4) * 0.05 + gentleRoll * 0.45;
    const edgeSlope = -smoothstep(18, 48, Math.abs(x)) * 2.4;
    const foreY = -3.4 + (centerRidge + edgeSlope + 3.4) * cliffDrop;
    h = Math.max(h, foreY);
  }

  // 3. 左侧翡翠风车半岛（收拢进主构图视野：x ≈ -19, z ≈ -48）
  const leftDist = Math.hypot((x + 19) / 14, (z + 48) / 13);
  if (leftDist < 1.05) {
    h = Math.max(h, -1.5 + Math.pow(1 - Math.min(1, leftDist * leftDist), 0.72) * 6.4);
  }

  // 4. 右侧灯塔与春樱/茶亭岬角（收拢进主构图视野：x ≈ +19, z ≈ -48）
  const rightDist = Math.hypot((x - 19) / 15, (z + 48) / 13);
  if (rightDist < 1.05) {
    h = Math.max(h, -1.5 + Math.pow(1 - Math.min(1, rightDist * rightDist), 0.72) * 6.2);
  }

  // 5. 远方阿尔卑斯锯齿雪山群（适度高度，留出辽阔天空与雪冠层次！）
  const mtnBlend = smoothstep(-115, -155, z);
  if (mtnBlend > 0.001) {
    const n = fbm2D(x * 0.019 + 7.2, z * 0.019 + 4.4, 5);
    const ridged = Math.pow(1 - Math.abs(n * 2 - 1), 1.65);
    const sideLift = 0.72 + 0.45 * smoothstep(28, 125, Math.abs(x));
    const backRise = smoothstep(-135, -225, z) * 11;
    h = Math.max(h, -1.2 + mtnBlend * (ridged * 37 * sideLift + backRise));
  }

  // 6. 前景泥土小径平滑微凹
  if (z > -16 && z < 28) {
    const rd = Math.abs(x - getRoadCenterX(z));
    if (rd < 2.2) {
      h -= (1 - smoothstep(0.9, 2.2, rd)) * 0.14;
    }
  }

  return h;
}

/** 高饱和电影级地形着色器（确保草地呈生机盎然的翡翠绿/秋金，而非灰白发闷） */
export function createTerrainMesh(): {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
} {
  const geometry = new THREE.PlaneGeometry(460, 310, 200, 150);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -92);

  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const roadMask = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);
    if (z > -14 && z < 28 && y > 4.0) {
      const rd = Math.abs(x - getRoadCenterX(z));
      roadMask[i] = 1 - smoothstep(0.85, 2.15, rd);
    }
  }
  geometry.setAttribute('aRoad', new THREE.BufferAttribute(roadMask, 1));
  geometry.computeVertexNormals();

  const uniforms: Record<string, THREE.IUniform> = {
    uSunDir: { value: new THREE.Vector3(0.35, 0.36, -0.86).normalize() },
    uSunColor: { value: new THREE.Color('#FFF5DC') },
    uGrassLit: { value: new THREE.Color('#6BB34A') },
    uGrassShade: { value: new THREE.Color('#275A32') },
    uRoadColor: { value: new THREE.Color('#D5BA8A') },
    uSandColor: { value: new THREE.Color('#D9CAA4') },
    uRockColor: { value: new THREE.Color('#64768C') },
    uSnowColor: { value: new THREE.Color('#F5F9FC') },
    uFogColor: { value: new THREE.Color('#CFE4E8') },
    uFogDensity: { value: 0.0042 },
    uAmbient: { value: new THREE.Color('#9ABED8') },
    uAmbientStrength: { value: 0.72 },
    uSunStrength: { value: 0.92 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aRoad;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vRoad;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vRoad = aRoad;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uGrassLit;
      uniform vec3 uGrassShade;
      uniform vec3 uRoadColor;
      uniform vec3 uSandColor;
      uniform vec3 uRockColor;
      uniform vec3 uSnowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uAmbient;
      uniform float uAmbientStrength;
      uniform float uSunStrength;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vRoad;
      varying float vFogDepth;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 N = normalize(vNormal);
        float y = vWorldPos.y;
        float z = vWorldPos.z;
        float slope = 1.0 - clamp(N.y, 0.0, 1.0);

        float patchN = noise(vWorldPos.xz * 0.085);
        float fineN = noise(vWorldPos.xz * 0.45);

        vec3 albedo = mix(uGrassShade, uGrassLit, 0.35 + patchN * 0.55 + (fineN - 0.5) * 0.14);

        // 悬崖岩石陡坡
        if (z > -110.0) {
          float sandMask = 1.0 - smoothstep(0.2, 2.2, y);
          albedo = mix(albedo, uSandColor, sandMask * 0.9);
          float cliffRock = smoothstep(0.28, 0.58, slope);
          albedo = mix(albedo, uRockColor * 0.85, cliffRock * 0.72);
          albedo = mix(albedo, uRoadColor * (0.9 + fineN * 0.18), vRoad * 0.92);
        } else {
          // 远方雪山岩面与皑皑雪冠（更清透立体，向阳面明朗雪白）
          albedo = mix(uRockColor * 0.94, uRockColor * 1.24, patchN);
          float grassFoot = 1.0 - smoothstep(2.0, 10.0, y);
          albedo = mix(albedo, uGrassShade, grassFoot * 0.6);
          float snowMask = smoothstep(13.0, 22.0, y + (patchN - 0.5) * 5.0) * (1.0 - smoothstep(0.55, 0.88, slope));
          albedo = mix(albedo, uSnowColor, clamp(snowMask, 0.0, 1.0));
        }

        // 柔和前侧补光（避免远山背光成为死黑灰墙）
        vec3 keyDir = normalize(vec3(uSunDir.x * 0.9 + 0.35, max(0.35, uSunDir.y + 0.25), 0.55));
        float ndl = max(dot(N, keyDir), 0.0);
        float wrapped = smoothstep(-0.2, 0.9, ndl);
        float rim = pow(1.0 - max(N.y, 0.0), 2.2) * 0.18;
        vec3 lit = albedo * (uAmbient * uAmbientStrength + uSunColor * wrapped * uSunStrength + uAmbient * rim);

        // 远景大气指数雾（山脚轻雾托出远景层次）
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        float baseMist = (z < -105.0) ? (1.0 - smoothstep(2.0, 18.0, y)) * 0.42 : 0.0;
        vec3 col = mix(lit, uFogColor, clamp(max(fogF, baseMist), 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, uniforms };
}

/** 自定义 GLSL 大气天穹 */
export function createSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
} {
  const uniforms: Record<string, THREE.IUniform> = {
    uTopColor: { value: new THREE.Color('#1B56A8') },
    uMidColor: { value: new THREE.Color('#6BB2E2') },
    uHorizonColor: { value: new THREE.Color('#DAEBF0') },
    uSunDir: { value: new THREE.Vector3(0.35, 0.36, -0.86).normalize() },
    uSunColor: { value: new THREE.Color('#FFF6DC') },
    uMoonDir: { value: new THREE.Vector3(0.36, 0.32, -0.87).normalize() },
    uStarAlpha: { value: 0.0 },
    uRainy: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uMoonDir;
      uniform float uStarAlpha;
      uniform float uRainy;
      uniform float uTime;
      varying vec3 vDir;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
        sky = mix(sky, uTopColor, smoothstep(0.28, 0.88, h));

        float sunCos = max(dot(d, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunCos, 9.0) * 0.36 + pow(sunCos, 58.0) * 0.52;
        float sunDisc = smoothstep(0.9986, 0.9994, sunCos);
        float sunVis = (1.0 - uRainy) * (1.0 - smoothstep(0.3, 0.78, uStarAlpha));
        sky += uSunColor * (sunHalo + sunDisc * 1.45) * sunVis;

        if (uStarAlpha > 0.02 && d.y > 0.06) {
          vec3 p3 = d * 155.0;
          vec3 grid = floor(p3);
          vec3 cell = fract(p3) - 0.5;
          float rnd = hash31(grid);
          if (rnd > 0.986) {
            float jitterX = hash31(grid + 17.3) - 0.5;
            float jitterY = hash31(grid + 31.7) - 0.5;
            float jitterZ = hash31(grid + 47.1) - 0.5;
            float dist = length(cell - vec3(jitterX, jitterY, jitterZ) * 0.45);
            float pinStar = smoothstep(0.26, 0.04, dist);
            float tw = 0.55 + 0.45 * sin(uTime * (2.0 + rnd * 4.0) + rnd * 50.0);
            sky += vec3(1.0, 0.96, 0.86) * pinStar * tw * smoothstep(0.06, 0.22, d.y) * uStarAlpha * (1.0 - uRainy) * 1.45;
          }
        }

        if (uStarAlpha > 0.15 && d.y > 0.08 && uRainy < 0.5) {
          vec3 mDir = normalize(uMoonDir);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), mDir));
          vec3 up = cross(mDir, right);
          float dx = dot(d - mDir, right);
          float dy = dot(d - mDir, up);
          float r1 = length(vec2(dx, dy));
          float r2 = length(vec2(dx - 0.015, dy - 0.011));
          float crescent = smoothstep(0.032, 0.029, r1) * smoothstep(0.026, 0.03, r2);
          float moonGlow = exp(-r1 * 18.0) * 0.28;
          sky += vec3(1.0, 0.96, 0.84) * (crescent * 1.2 + moonGlow) * uStarAlpha * (1.0 - uRainy);
        }

        sky = mix(sky, uHorizonColor, pow(1.0 - h, 5.0) * 0.3);
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 32), material);
  return { mesh, uniforms };
}

/** 菲涅尔镜面波光水面 */
export function createWaterMesh(): {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
} {
  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uWaterDeep: { value: new THREE.Color('#145282') },
    uWaterSky: { value: new THREE.Color('#9ED0E8') },
    uSunDir: { value: new THREE.Vector3(0.35, 0.36, -0.86).normalize() },
    uSunColor: { value: new THREE.Color('#FFF4D2') },
    uFogColor: { value: new THREE.Color('#CFE4E8') },
    uFogDensity: { value: 0.0042 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.16 + uTime * 1.1) * 0.09 + cos(wp.z * 0.22 - uTime * 0.85) * 0.07;
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterSky;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      void main() {
        vec3 p = vWorldPos;
        float nx = cos(p.x * 0.32 + uTime * 1.4) * 0.065 + cos(p.x * 0.72 - p.z * 0.45 + uTime * 1.9) * 0.035;
        float nz = sin(p.z * 0.38 - uTime * 1.2) * 0.065 + sin(p.z * 0.85 + p.x * 0.35 + uTime * 1.6) * 0.035;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - p);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 col = mix(uWaterDeep, uWaterSky, clamp(0.16 + fresnel * 0.84, 0.0, 1.0));

        float specBroad = pow(max(dot(N, H), 0.0), 26.0) * 0.42;
        float specTight = pow(max(dot(N, H), 0.0), 140.0) * 1.5;
        col += uSunColor * (specBroad + specTight);

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.96);
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(460, 260, 96, 64);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(0, WATER_LEVEL, -95);
  return { mesh, uniforms };
}

/** 柔和纤细的 GPU 风吹草浪（4,600 株精巧小草，不再粗大扎眼） */
export function createGrassField(): {
  mesh: THREE.InstancedMesh;
  uniforms: Record<string, THREE.IUniform>;
} {
  const bladeGeo = new THREE.PlaneGeometry(0.055, 0.34, 1, 3);
  bladeGeo.translate(0, 0.17, 0);
  const bp = bladeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i);
    const t = y / 0.34;
    bp.setX(i, bp.getX(i) * (1 - t * 0.92));
    bp.setZ(i, t * t * 0.06);
  }
  bladeGeo.computeVertexNormals();

  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
    uGrassBase: { value: new THREE.Color('#214E2C') },
    uGrassTip: { value: new THREE.Color('#80C456') },
    uFogColor: { value: new THREE.Color('#CFE4E8') },
    uFogDensity: { value: 0.0042 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWind;
      varying float vHeight;
      varying float vFogDepth;
      void main() {
        vHeight = clamp(position.y / 0.34, 0.0, 1.0);
        vec4 instWorld = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 2.1 + instWorld.x * 0.35 + instWorld.z * 0.25) * 0.14 * uWind;
        float gust = sin(uTime * 0.8 + instWorld.x * 0.1 - instWorld.z * 0.12) * 0.08 * uWind;
        vec3 p = position;
        p.x += (sway + gust) * vHeight * vHeight;
        vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uGrassBase;
      uniform vec3 uGrassTip;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying float vHeight;
      varying float vFogDepth;
      void main() {
        vec3 col = mix(uGrassBase, uGrassTip, pow(vHeight, 0.72));
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const maxCount = 6000;
  const mesh = new THREE.InstancedMesh(bladeGeo, material, maxCount);
  const dummy = new THREE.Object3D();
  let placed = 0;

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < maxCount * 2.5 && placed < maxCount; i++) {
    const x = (rand() - 0.5) * 72;
    const z = -22 + rand() * 44;
    const y = getTerrainHeight(x, z);
    if (y < 4.5) continue;
    if (Math.abs(x - getRoadCenterX(z)) < 1.9) continue;

    const s = 0.7 + rand() * 0.85;
    dummy.position.set(x, y - 0.03, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.set(s, s * (0.85 + rand() * 0.5), s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;

  return { mesh, uniforms };
}

/** 离屏柔边圆形粒子贴图（彻底告别方形颗粒） */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** 离屏柔和体积云 Billboard 贴图（新海诚电影云质感，告别硬球云团） */
export function createFluffyCloudTexture(seed = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  let s = seed * 9973;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 65; i++) {
    const f = rand();
    const cx = 80 + f * 352;
    const arch = Math.sin(f * Math.PI);
    const cy = 180 - arch * 82 + (rand() - 0.5) * 34;
    const r = (28 + arch * 48) * (0.65 + rand() * 0.55);
    const shade = 215 + Math.floor(arch * 40 - (cy - 110) * 0.25);
    const g = ctx.createRadialGradient(cx, cy - r * 0.12, r * 0.08, cx, cy, r);
    g.addColorStop(0, `rgba(${Math.min(255, shade + 12)},${Math.min(255, shade + 10)},${Math.min(255, shade + 8)},0.58)`);
    g.addColorStop(0.55, `rgba(${shade - 10},${shade - 6},${shade + 4},0.34)`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** 柔边消散的灯塔体积光锥 GLSL 材质（彻底消除硬切圆边） */
export function createSoftBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#FFE49C') },
      uOpacity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float lengthFade = pow(smoothstep(0.0, 1.0, vUv.y), 1.9);
        float edgeFade = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.35);
        float a = uOpacity * lengthFade * edgeFade;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
}
