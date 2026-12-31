import * as THREE from "three";
import { World } from "../game/world";
import { Fx, Particles } from "../game/fx";

export class Engine {
  renderer: THREE.WebGLRenderer;
  world: World;
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  fx: Fx;
  parts: Particles;
  follow = new THREE.Vector3(0, 0, 4.2);
  look = new THREE.Vector3(0, 0.4, 2.2);
  shake = 0;
  quality: "low" | "medium" | "high" = "high";
  hidden = false;
  raf = 0;
  last = performance.now();
  onFrame?: (dt: number) => void;

  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.world = new World(this.renderer);
    this.fx = new Fx(this.world.scene);
    this.parts = new Particles(this.world.scene);
    this.resize();
    this.loop();
  }

  setQuality(q: "auto" | "low" | "medium" | "high") {
    const next = q === "auto" ? (window.devicePixelRatio > 1.5 ? "medium" : "high") : q;
    this.quality = next;
    const pr = next === "low" ? 1 : next === "medium" ? 1.35 : Math.min(window.devicePixelRatio, 1.75);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = next !== "low";
    this.resize();
  }

  resize = () => {
    const w = Math.max(1, this.canvas.clientWidth || window.visualViewport?.width || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.visualViewport?.height || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.7 ? 52 : 46;
    this.camera.updateProjectionMatrix();
  };

  placeCam(dt: number, tx: number, tz: number) {
    this.follow.x += (tx - this.follow.x) * Math.min(1, dt * 3.2);
    this.follow.z += (tz - this.follow.z) * Math.min(1, dt * 3.2);
    const portrait = this.camera.aspect < 1;
    const dist = portrait ? 13.1 : 11.8;
    const side = portrait ? 2.35 : 1.9;
    const height = portrait ? 10.0 : 9.1;
    const sx = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const sz = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.camera.position.set(this.follow.x + side + sx * 0.35, height, this.follow.z + dist + sz * 0.35);
    this.look.set(this.follow.x - 0.15, 0.9, this.follow.z - 1.55);
    this.camera.lookAt(this.look);
  }

  loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.world.update(dt);
    this.fx.update(dt);
    this.parts.update(dt);
    this.onFrame?.(dt);
    if (!this.hidden) this.renderer.render(this.world.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }
}
