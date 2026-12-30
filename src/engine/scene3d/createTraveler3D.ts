import * as THREE from 'three';

export interface Traveler3DHandle {
  group: THREE.Group;
  update: (params: {
    time: number;
    walking: boolean;
    age: number;
    lifeT: number;
    isGuardian: boolean;
    isRainy: boolean;
    isDark: boolean;
  }) => void;
}

interface HumanRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  caneGroup?: THREE.Group;
  lanternMat?: THREE.MeshStandardMaterial;
  lanternLight?: THREE.PointLight;
}

/**
 * 雕刻级自然流线型 3D 无性别现代人物（LatheGeometry 曲线塑形，彻底告别方块积木感，零披风/零斗篷！）：
 * 柔润溜肩针织圆领毛衣 + 修身锥形深炭灰长裤 + 圆头徒步鞋 + 贴背圆角帆布双肩包。
 */
function buildSculptedHuman(options: {
  sweaterColor: string;
  pantsColor: string;
  packColor?: string;
  withCane?: boolean;
}): HumanRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: '#E0C2A8', roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#2B2522', roughness: 0.84 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: options.sweaterColor, roughness: 0.78 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: '#CFC6B6', roughness: 0.86 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: options.pantsColor, roughness: 0.84 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#3E3128', roughness: 0.72 });

  // 1. LatheGeometry 自然流线躯干（腰微收、肩圆润自然衔接手臂）
  const torsoProfile = [
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.175, 0.06),
    new THREE.Vector2(0.168, 0.19),
    new THREE.Vector2(0.195, 0.38),
    new THREE.Vector2(0.215, 0.49),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.088, 0.6),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
  torsoGeo.scale(1.06, 1.0, 0.66);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 0.87;
  torso.castShadow = true;
  root.add(torso);

  // 罗纹下摆与领口
  const ribGeo = new THREE.TorusGeometry(0.086, 0.02, 10, 20);
  ribGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(ribGeo, cuffMat);
  collar.position.y = 1.465;
  root.add(collar);

  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.166, 0.045, 20), cuffMat);
  hem.scale.set(1.06, 1, 0.66);
  hem.position.y = 0.885;
  root.add(hem);

  // 2. 颈部与柔和中性短发头部
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 14), skinMat);
  neck.position.y = 1.5;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 24, 18), skinMat);
  head.scale.set(0.92, 1.04, 0.98);
  head.position.y = 1.655;
  head.castShadow = true;
  root.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.117, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat
  );
  hair.scale.set(0.95, 1.04, 1.02);
  hair.position.set(0, 1.67, 0.012);
  hair.rotation.x = 0.28;
  hair.castShadow = true;
  root.add(hair);

  // 3. 柔和圆角贴背帆布双肩包（用 Capsule/Sphere 过渡，零方块感）
  if (options.packColor) {
    const packMat = new THREE.MeshStandardMaterial({ color: options.packColor, roughness: 0.84 });
    const strapMat = new THREE.MeshStandardMaterial({ color: '#3E2F23', roughness: 0.8 });
    const packGeo = new THREE.CapsuleGeometry(0.115, 0.22, 8, 16);
    packGeo.scale(1.18, 1.0, 0.58);
    const pack = new THREE.Mesh(packGeo, packMat);
    pack.position.set(0, 1.21, 0.165);
    pack.castShadow = true;
    root.add(pack);

    const buckle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.015, 10),
      new THREE.MeshStandardMaterial({ color: '#D4AC60', roughness: 0.3, metalness: 0.72 })
    );
    buckle.rotation.x = Math.PI / 2;
    buckle.position.set(0, 1.28, 0.236);
    root.add(buckle);

    [-0.105, 0.105].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 16, Math.PI * 1.1), strapMat);
      strap.rotation.y = Math.PI / 2;
      strap.rotation.z = -0.35;
      strap.position.set(sx, 1.29, 0.04);
      root.add(strap);
    });
  }

  // 4. 自然圆润肩臂（内收贴合躯干，无机器人缝隙）
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.215, 1.385, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.44, 8, 12), torsoMat);
    sleeve.position.set(side * 0.015, -0.24, 0);
    sleeve.rotation.z = side * 0.06;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), skinMat);
    hand.position.set(side * 0.032, -0.5, 0);
    arm.add(hand);
    root.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // 5. 修长自然双腿与圆头靴
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.088, 0.89, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 14), pantsMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.34, 8, 14), pantsMat);
    lower.position.y = -0.56;
    lower.castShadow = true;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.1, 8, 12), bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(1.02, 1, 0.85);
    boot.position.set(0, -0.82, -0.045);
    boot.castShadow = true;
    leg.add(upper, lower, boot);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  let caneGroup: THREE.Group | undefined;
  let lanternMat: THREE.MeshStandardMaterial | undefined;
  let lanternLight: THREE.PointLight | undefined;

  if (options.withCane) {
    caneGroup = new THREE.Group();
    caneGroup.position.set(0.05, -0.5, -0.04);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#61452E', roughness: 0.78 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.04, 8), woodMat);
    shaft.position.set(0.02, -0.21, -0.02);
    caneGroup.add(shaft);

    lanternMat = new THREE.MeshStandardMaterial({
      color: '#FFF4C4',
      emissive: '#FFBE52',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), lanternMat);
    lantern.scale.set(0.9, 1.25, 0.9);
    lantern.position.set(0.02, 0.08, -0.12);
    caneGroup.add(lantern);

    lanternLight = new THREE.PointLight('#FFC966', 0, 10, 2);
    lanternLight.position.set(0.02, 0.08, -0.14);
    caneGroup.add(lanternLight);

    caneGroup.visible = false;
    rightArm.add(caneGroup);
  }

  return { root, leftArm, rightArm, leftLeg, rightLeg, caneGroup, lanternMat, lanternLight };
}

export function createTraveler3D(): Traveler3DHandle {
  const group = new THREE.Group();

  const main = buildSculptedHuman({
    sweaterColor: '#E5DDD0', // 极简燕麦暖白针织毛衣（无披风！）
    pantsColor: '#2B323C',
    packColor: '#6E523C',
    withCane: true,
  });
  group.add(main.root);

  const companion = buildSculptedHuman({
    sweaterColor: '#7D9B84', // 鼠尾草绿极简卫衣（无披风！）
    pantsColor: '#2F3640',
  });
  companion.root.position.set(0.68, 0, 0.14);
  companion.root.scale.setScalar(0.93);
  companion.root.visible = false;
  group.add(companion.root);

  const update = ({
    time,
    walking,
    age,
    isGuardian,
    isRainy,
    isDark,
  }: {
    time: number;
    walking: boolean;
    age: number;
    lifeT: number;
    isGuardian: boolean;
    isRainy: boolean;
    isDark: boolean;
  }) => {
    const s = age < 18 ? 0.72 + (Math.max(0, age) / 18) * 0.28 : 1.0;
    main.root.scale.setScalar(s);

    if (walking) {
      const freq = 4.6;
      const sw = Math.sin(time * freq);
      main.leftLeg.rotation.x = sw * 0.34;
      main.rightLeg.rotation.x = -sw * 0.34;
      main.leftArm.rotation.x = -sw * 0.26;
      main.rightArm.rotation.x = age >= 65 ? -0.14 + sw * 0.08 : sw * 0.26;
      main.root.position.y = Math.abs(Math.sin(time * freq)) * 0.04;

      companion.leftLeg.rotation.x = -sw * 0.3;
      companion.rightLeg.rotation.x = sw * 0.3;
      companion.leftArm.rotation.x = sw * 0.22;
      companion.rightArm.rotation.x = -sw * 0.22;
      companion.root.position.y = Math.abs(Math.cos(time * freq)) * 0.035;
    } else {
      const br = Math.sin(time * 1.5);
      main.leftLeg.rotation.x = 0;
      main.rightLeg.rotation.x = 0;
      main.leftArm.rotation.x = br * 0.025;
      main.rightArm.rotation.x = age >= 65 ? -0.16 : -br * 0.025;
      main.root.position.y = br * 0.01;

      companion.leftLeg.rotation.x = 0;
      companion.rightLeg.rotation.x = 0;
      companion.leftArm.rotation.x = -br * 0.02;
      companion.rightArm.rotation.x = br * 0.02;
      companion.root.position.y = 0;
    }

    const showCane = age >= 65;
    if (main.caneGroup && main.lanternLight && main.lanternMat) {
      main.caneGroup.visible = showCane;
      main.lanternLight.intensity = showCane ? (isDark ? 3.5 : isRainy ? 2.0 : 0.45) : 0;
      main.lanternMat.emissiveIntensity = isDark ? 2.4 : 1.0;
    }

    companion.root.visible = isGuardian;
  };

  return { group, update };
}
