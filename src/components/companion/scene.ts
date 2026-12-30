import {
  AmbientLight,
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import type { CompanionMood } from '@/lib/companion';

/**
 * Personnage 3D entièrement construit en code : aucun modèle à télécharger,
 * donc aucun appel réseau et un fonctionnement hors ligne complet.
 * Les bras pendent vers -y ; x négatif les lève vers l'avant, z les écarte.
 */

interface Arm {
  shoulder: Group;
  elbow: Group;
  hand: Group;
}

interface Pose {
  leftX: number;
  leftZ: number;
  leftElbow: number;
  rightX: number;
  rightZ: number;
  rightElbow: number;
  headX: number;
  headY: number;
  headZ: number;
  torsoZ: number;
  torsoX: number;
  y: number;
  spread: number;
}

const REST: Pose = {
  leftX: 0,
  leftZ: 0.14,
  leftElbow: -0.18,
  rightX: 0,
  rightZ: 0.14,
  rightElbow: -0.18,
  headX: 0,
  headY: 0,
  headZ: 0,
  torsoZ: 0,
  torsoX: 0,
  y: 0,
  spread: 0,
};

const { sin, max, abs } = Math;

/** Position visée à l'instant `t` (secondes) pour chaque attitude. */
function poseFor(mood: CompanionMood, t: number): Pose {
  const sway = sin(t * 1.4);
  switch (mood) {
    case 'focus':
      return {
        ...REST,
        leftX: -0.75 + sin(t * 9) * 0.04,
        rightX: -0.75 + sin(t * 9 + 2) * 0.04,
        leftZ: 0.02,
        rightZ: 0.02,
        leftElbow: -0.85 + sin(t * 11) * 0.07,
        rightElbow: -0.85 + sin(t * 10 + 1) * 0.07,
        headX: 0.16,
        headY: sin(t * 0.6) * 0.12,
      };
    case 'break': {
      // Quatre secondes de salut, puis un grand étirement.
      if (t % 9 < 4) return { ...REST, rightZ: 2.45, rightElbow: 0, rightX: sin(t * 7) * 0.12, torsoZ: sin(t * 7) * 0.03, headZ: 0.1 };
      return { ...REST, leftZ: 2.75, rightZ: 2.75, leftElbow: -0.1, rightElbow: -0.1, torsoZ: sway * 0.2, headX: -0.12, y: 0.05 };
    }
    case 'water': {
      const sip = max(0, sin(t * 1.3));
      return { ...REST, rightX: -0.7 - sip * 0.55, rightZ: 0.02 - sip * 0.22, rightElbow: -1.05 - sip * 0.85, headX: -sip * 0.2, leftZ: 0.3 };
    }
    case 'movement': {
      const jump = abs(sin(t * 3.2));
      return { ...REST, leftZ: 0.2 + jump * 2.4, rightZ: 0.2 + jump * 2.4, y: jump * 0.16, spread: jump * 0.32 };
    }
    case 'lunch': {
      const bite = max(0, sin(t * 2));
      return { ...REST, leftX: -0.75, leftElbow: -0.95, leftZ: -0.1, rightX: -0.7 - bite * 0.45, rightElbow: -1 - bite * 0.85, rightZ: -bite * 0.2, headX: 0.08 };
    }
    case 'goodbye':
      return { ...REST, rightZ: 2.4 + sin(t * 6) * 0.22, leftZ: 0.2, headZ: 0.12, torsoZ: sway * 0.04 };
    default:
      return { ...REST, headY: sin(t * 0.7) * 0.25, headZ: sway * 0.04, torsoZ: sway * 0.02 };
  }
}

export class CompanionScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 50);
  private readonly root = new Group();
  private readonly torso = new Group();
  private readonly head = new Group();
  private readonly legs: [Group, Group];
  private readonly left: Arm;
  private readonly right: Arm;
  private readonly eyes: Mesh[] = [];
  private readonly mouth: Mesh;
  private readonly props: Partial<Record<CompanionMood, Group[]>>;
  private readonly geometries: BufferGeometry[] = [];
  private readonly materials: Material[] = [];
  private readonly view: Window;

  private pose: Pose = { ...REST };
  private mood: CompanionMood = 'idle';
  private frame = 0;
  private last = 0;
  private time = 0;
  private moodTime = 0;
  private talkUntil = 0;
  private entrance = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly animated: boolean,
  ) {
    // Dans la fenêtre flottante, c'est son propre rafraîchissement qui doit piloter l'animation.
    this.view = canvas.ownerDocument.defaultView ?? window;
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(this.view.devicePixelRatio || 1, 2));

    const skin = this.material('#F3C7AE');
    const hair = this.material('#4A2C46', 0.75);
    const sweater = this.material('#A793D2', 0.9);
    const trousers = this.material('#5F3A59', 0.9);
    const shoes = this.material('#FDFAF7');
    const dark = this.material('#2A1526', 0.35);
    const cheek = this.material('#EFA3A0');
    const blush = this.material('#DA8F98', 0.6);

    // Tête
    const add = (parent: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) => {
      this.geometries.push(geometry);
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    add(this.head, new SphereGeometry(0.5, 32, 24), skin, 0, 0.45, 0);
    const cap = add(this.head, new SphereGeometry(0.545, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, 0, 0.47, -0.04);
    cap.rotation.x = -0.5;
    add(this.head, new SphereGeometry(0.22, 20, 16), hair, 0, 1.03, -0.2);
    const tie = add(this.head, new TorusGeometry(0.14, 0.04, 8, 20), blush, 0, 0.92, -0.16);
    tie.rotation.x = 1.2;
    for (const side of [-1, 1]) {
      this.eyes.push(add(this.head, new SphereGeometry(0.058, 14, 12), dark, side * 0.18, 0.45, 0.455));
      const blushMark = add(this.head, new SphereGeometry(0.075, 12, 10), cheek, side * 0.3, 0.31, 0.385);
      blushMark.scale.z = 0.3;
      add(this.head, new SphereGeometry(0.09, 12, 10), skin, side * 0.5, 0.42, 0);
    }
    this.mouth = add(this.head, new TorusGeometry(0.095, 0.02, 8, 20, Math.PI), dark, 0, 0.3, 0.475);
    this.mouth.rotation.z = Math.PI;
    this.head.position.y = 1.02;

    // Buste et jambes
    add(this.torso, new CylinderGeometry(0.1, 0.12, 0.2, 16), skin, 0, 1, 0);
    const chest = add(this.torso, new CapsuleGeometry(0.34, 0.42, 8, 24), sweater, 0, 0.48, 0);
    chest.scale.z = 0.78;
    this.torso.add(this.head);
    this.legs = [-1, 1].map((side) => {
      const leg = new Group();
      add(leg, new CapsuleGeometry(0.135, 0.62, 6, 14), trousers, 0, -0.38, 0);
      const shoe = add(leg, new SphereGeometry(0.17, 18, 12), shoes, 0, -0.82, 0.07);
      shoe.scale.set(0.9, 0.6, 1.35);
      leg.position.set(side * 0.17, 0.12, 0);
      this.root.add(leg);
      return leg;
    }) as [Group, Group];

    const buildArm = (side: -1 | 1): Arm => {
      const shoulder = new Group();
      const elbow = new Group();
      const hand = new Group();
      add(shoulder, new CapsuleGeometry(0.105, 0.3, 6, 14), sweater, 0, -0.18, 0);
      add(elbow, new CapsuleGeometry(0.095, 0.26, 6, 14), sweater, 0, -0.16, 0);
      add(hand, new SphereGeometry(0.115, 16, 12), skin);
      hand.position.y = -0.4;
      elbow.position.y = -0.38;
      elbow.add(hand);
      shoulder.add(elbow);
      shoulder.position.set(side * 0.38, 0.76, 0);
      this.torso.add(shoulder);
      return { shoulder, elbow, hand };
    };
    this.left = buildArm(-1);
    this.right = buildArm(1);
    this.root.add(this.torso);

    // Accessoires, visibles selon l'attitude
    const glass = new Group();
    add(glass, new CylinderGeometry(0.12, 0.095, 0.3, 20, 1, true), this.material('#CFE3F5', 0.1, 0.55));
    add(glass, new CylinderGeometry(0.105, 0.09, 0.2, 20), this.material('#7FB4E0', 0.2, 0.85), 0, -0.04, 0);
    glass.position.set(0, -0.08, 0.12);
    glass.rotation.x = 1.75;
    this.right.hand.add(glass);

    const bowl = new Group();
    const dish = add(bowl, new SphereGeometry(0.24, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), this.material('#F2B98F'));
    dish.scale.y = 0.8;
    add(bowl, new CylinderGeometry(0.225, 0.225, 0.03, 24), this.material('#8FB79B'));
    add(bowl, new SphereGeometry(0.07, 12, 10), this.material('#C87680'), 0.08, 0.03, 0.05);
    bowl.position.set(0, -0.12, 0.2);
    bowl.rotation.x = 1.7;
    this.left.hand.add(bowl);

    const spoon = new Group();
    const handle = add(spoon, new CylinderGeometry(0.014, 0.014, 0.32, 8), this.material('#E8D9CC', 0.3));
    handle.rotation.x = Math.PI / 2;
    spoon.position.set(0, -0.08, 0.1);
    this.right.hand.add(spoon);

    const desk = new Group();
    add(desk, new BoxGeometry(2.1, 0.07, 0.75), this.material('#E8D9CC'), 0, 0.2, 0.85);
    add(desk, new BoxGeometry(0.75, 0.03, 0.42), this.material('#C4B5E4', 0.4), 0, 0.25, 0.85);
    const lid = add(desk, new BoxGeometry(0.75, 0.46, 0.03), this.material('#C4B5E4', 0.4), 0, 0.42, 1.12);
    lid.rotation.x = 0.28;
    add(desk, new CylinderGeometry(0.08, 0.07, 0.17, 16), blush, 0.72, 0.32, 0.85);
    this.root.add(desk);

    this.props = { water: [glass], lunch: [bowl, spoon], focus: [desk] };

    // Ombre douce au sol
    const shadowMaterial = new MeshBasicMaterial({ color: '#382035', transparent: true, opacity: 0.13 });
    this.materials.push(shadowMaterial);
    const ground = new Group();
    const shadow = add(ground, new CircleGeometry(0.62, 32), shadowMaterial, 0, -0.8, 0);
    shadow.rotation.x = -Math.PI / 2;

    const key = new DirectionalLight('#FFF3E6', 2.2);
    key.position.set(2.5, 4, 5);
    const rim = new DirectionalLight('#C4B5E4', 1.4);
    rim.position.set(-3, 2, -2);
    this.scene.add(new AmbientLight('#ffffff', 0.7), new HemisphereLight('#FFF7F0', '#C4B5E4', 1.1), key, rim, ground, this.root);

    this.camera.position.set(0, 1.05, 7.1);
    this.camera.lookAt(0, 0.72, 0);
    this.resize();
    this.setMood('idle');
  }

  private material(color: string, roughness = 0.8, opacity = 1): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ color: new Color(color), roughness, transparent: opacity < 1, opacity });
    this.materials.push(material);
    return material;
  }

  setMood(mood: CompanionMood): void {
    this.mood = mood;
    this.moodTime = 0;
    for (const [key, groups] of Object.entries(this.props)) groups.forEach((group) => (group.visible = key === mood));
    if (!this.animated) this.renderStill();
  }

  /** Anime la bouche pendant la durée d'une réplique. */
  talk(seconds: number): void {
    this.talkUntil = this.time + seconds;
  }

  start(): void {
    if (!this.animated) {
      this.renderStill();
      return;
    }
    this.last = this.view.performance.now();
    const loop = (stamp: number) => {
      this.frame = this.view.requestAnimationFrame(loop);
      // 30 images par seconde suffisent et ménagent la batterie.
      if (stamp - this.last < 30) return;
      const delta = Math.min(0.1, Math.max(0, (stamp - this.last) / 1000));
      this.last = stamp;
      this.step(delta);
    };
    this.frame = this.view.requestAnimationFrame(loop);
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    const width = clientWidth || 200;
    const height = clientHeight || 200;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (!this.animated) this.renderStill();
  }

  dispose(): void {
    this.view.cancelAnimationFrame(this.frame);
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
    this.renderer.dispose();
    // Les navigateurs limitent le nombre de contextes WebGL : on libère celui-ci tout de suite.
    this.renderer.forceContextLoss();
  }

  private renderStill(): void {
    this.entrance = 1;
    this.pose = poseFor(this.mood, 1.2);
    this.apply();
  }

  private step(delta: number): void {
    this.time += delta;
    this.moodTime += delta;
    this.entrance = Math.min(1, this.entrance + delta / 0.9);

    const target = poseFor(this.mood, this.moodTime);
    for (const key of Object.keys(target) as Array<keyof Pose>) {
      this.pose[key] = MathUtils.damp(this.pose[key], target[key], 12, delta);
    }
    this.apply();
  }

  private apply(): void {
    const p = this.pose;
    this.left.shoulder.rotation.set(p.leftX, 0, -p.leftZ);
    this.right.shoulder.rotation.set(p.rightX, 0, p.rightZ);
    this.left.elbow.rotation.x = p.leftElbow;
    this.right.elbow.rotation.x = p.rightElbow;
    this.head.rotation.set(p.headX, p.headY, p.headZ);
    this.torso.rotation.set(p.torsoX, 0, p.torsoZ);
    this.torso.scale.y = 1 + sin(this.time * 2) * 0.008;
    this.legs[0].rotation.z = -p.spread;
    this.legs[1].rotation.z = p.spread;

    // Entrée : le personnage surgit du bas en pivotant, avec un léger rebond.
    const e = this.entrance - 1;
    const eased = 1 + 2.2 * e * e * e + 1.2 * e * e;
    this.root.position.y = p.y - (1 - eased) * 2.6;
    this.root.rotation.y = (1 - eased) * 2.4 + (this.mood === 'focus' ? -0.5 : 0);

    const blink = this.time % 3.7 < 0.12 ? 0.1 : 1;
    this.eyes.forEach((eye) => (eye.scale.y = blink));
    const talking = this.time < this.talkUntil;
    this.mouth.scale.y = talking ? 0.6 + abs(sin(this.time * 13)) * 1.3 : 1;

    this.renderer.render(this.scene, this.camera);
  }
}
