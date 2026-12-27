import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide,
  Group, Mesh, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene,
  Shape, ShapeGeometry, SRGBColorSpace, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// The SVG also works as a printed cover before hydration and without WebGL.
function printCover(print: HTMLImageElement, stamp: HTMLImageElement) {
  const page = document.createElement("canvas");
  page.width = 1080;
  page.height = 1440;
  const ink = page.getContext("2d")!;
  ink.drawImage(print, 0, 0, page.width, page.height);
  ink.drawImage(stamp, 421, 559, 291, 340);
  // Fine irregularities in the bookcloth. Keep the texture steady across frames.
  const pixels = ink.getImageData(0, 0, page.width, page.height);
  let seed = 37;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = ((seed >>> 24) / 255 - .5) * 28;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  ink.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(page);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function paperEdges(side: boolean) {
  const edge = document.createElement("canvas");
  edge.width = side ? 256 : 1;
  edge.height = side ? 1 : 256;
  const ctx = edge.getContext("2d")!;
  for (let i = 0; i < 256; i++) {
    const c = Math.floor(244 - 18 * (1 + Math.cos(i * 1.8)) - (i % 27 < 2 ? 38 : 0));
    ctx.fillStyle = "rgb(" + c + "," + (c - 16) + "," + (c - 43) + ")";
    ctx.fillRect(side ? i : 0, side ? 0 : i, 1, 1);
  }
  const texture = new CanvasTexture(edge);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export async function mountFolio(root: HTMLElement, signal: AbortSignal) {
  const canvas = root.querySelector<HTMLCanvasElement>(".rd-canvas")!;
  const print = root.querySelector<HTMLImageElement>(".rd-print")!;
  const stamp = root.querySelector<HTMLImageElement>(".rd-stamp")!;
  await Promise.all([print.decode(), stamp.decode()]);
  if (signal.aborted) return;
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-3.45, 3.45, 3.055, -3.055, .1, 50);
  camera.position.z = 12;
  const key = new DirectionalLight(0xfff8ec, 2.1);
  key.position.set(-3, 6, 6);
  const rim = new DirectionalLight(0xffeac9, 1.55);
  rim.position.set(6, -3, 1);
  scene.add(key, rim, new AmbientLight(0xfffdf9, 1.78));

  const book = new Group(), hinge = new Group();
  scene.add(book);
  book.add(hinge);
  hinge.position.set(-1.56, 0, .25);
  const surface = (color: number | string, roughness = .74) => new MeshStandardMaterial({color:new Color(color), roughness});
  const palette = getComputedStyle(root);
  const cloth = surface(palette.getPropertyValue("--color-book").trim(), .64);
  const page = surface(0xfff6df);
  const side = new MeshStandardMaterial({map: paperEdges(true)});
  const foot = new MeshStandardMaterial({map: paperEdges(false)});
  const block = new Mesh(new BoxGeometry(3.01, 4.06, .44), [side, side, foot, foot, page, page]);
  book.add(block);
  const board = new RoundedBoxGeometry(3.12, 4.16, .078, 3, .032);
  const back = new Mesh(board, cloth);
  back.position.z = -.257;
  book.add(back);
  const spine = new Mesh(new RoundedBoxGeometry(.15,4.155,.59,5,.07), cloth);
  spine.position.x = -1.5;
  book.add(spine);
  const lid = new Mesh(board, cloth);
  lid.position.x = 1.56;
  hinge.add(lid);
  const art = new Mesh(new PlaneGeometry(3.084, 4.126), new MeshStandardMaterial({
    map: printCover(print,stamp), roughness: .71,
  }));
  art.position.set(1.56,0,.041);
  hinge.add(art);
  const ribbonCut = new Shape();
  ribbonCut.moveTo(0,0);
  ribbonCut.lineTo(.21,0);
  ribbonCut.bezierCurveTo(.21,-.38,.36,-.44,.33,-.81);
  ribbonCut.lineTo(.215,-.69);
  ribbonCut.lineTo(.12,-.82);
  ribbonCut.bezierCurveTo(.15,-.44,0,-.38,0,0);
  const silk = surface(palette.getPropertyValue("--color-bronze").trim(), .52);
  silk.side = DoubleSide;
  const ribbonGeometry = new ShapeGeometry(ribbonCut, 20);
  const vertices = ribbonGeometry.getAttribute("position");
  for (let i = 0; i < vertices.count; i++)
    vertices.setZ(i, .07 * Math.sin(vertices.getY(i) * 7));
  ribbonGeometry.computeVertexNormals();
  const ribbon = new Mesh(ribbonGeometry, silk);
  ribbon.position.set(.69,-1.94,-.02);
  book.add(ribbon);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const hero = root.closest(".cv-hero") ?? root;
  let aimX = 0, aimY = 0, x = 0, y = 0, unfold = 0, raf = 0;
  let visible = false, previous = 0, elapsed = 0;
  function render(now: number) {
    raf = 0;
    if (!visible || signal.aborted || document.hidden) return;
    const open = root.dataset.open === "true";
    const still = motion.matches;
    const dt = Math.min(.05, (now - previous) / 1000);
    if (dt < .025 && !still && unfold === (open ? 1 : 0)) { schedule(); return; }
    elapsed += dt;
    previous = now;
    unfold = still ? Number(open) : Math.max(0, Math.min(1, unfold + (open ? 1 : -1) * dt * 1.8));
    const amount = unfold * unfold * (3 - 2 * unfold);
    const drift = still ? 0 : Math.sin(elapsed * 1.35);
    x += (aimX - x) * Math.min(1, dt * 7);
    y += (aimY - y) * Math.min(1, dt * 7);
    book.rotation.set(
      (-.36 + (still ? 0 : y * .15) + drift * .026) * (1 - amount),
      (-.48 + (still ? 0 : x * .23) + drift * .043) * (1 - amount),
      (-.225 + drift * .016) * (1 - amount), "ZXY",
    );
    book.position.set(amount * .95, .14 + drift * .065, 0);
    hinge.rotation.y = -2.95 * amount;
    ribbon.rotation.z = -.065 * drift;
    renderer.render(scene, camera);
    if (!root.dataset.gl && !renderer.getContext().isContextLost()) root.dataset.gl = "true";
    if (!still && unfold < 1) schedule();
  }
  function schedule() { if (!raf && !signal.aborted) raf = requestAnimationFrame(render); }
  const size = new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio + .45, 2));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    schedule();
  });
  size.observe(canvas);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  viewport.observe(root);
  const state = new MutationObserver(schedule);
  state.observe(root, { attributes: true, attributeFilter: ["data-open"] });
  hero.addEventListener("pointermove", (event) => {
    if (!(event instanceof PointerEvent) || event.pointerType !== "mouse" || motion.matches) return;
    const rect = hero.getBoundingClientRect();
    aimX = ((event.clientX - rect.left) / rect.width - .5) * 2;
    aimY = ((event.clientY - rect.top) / rect.height - .5) * 2;
  }, { signal });
  hero.addEventListener("pointerleave", () => { aimX = aimY = 0; }, { signal });
  document.addEventListener("visibilitychange", schedule, { signal });
  motion.addEventListener("change", schedule, { signal });
  canvas.addEventListener("webglcontextrestored", schedule, { signal });
  canvas.addEventListener("webglcontextlost", () => { delete root.dataset.gl; }, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(raf);
    viewport.disconnect();
    state.disconnect();
    size.disconnect();
    scene.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      mesh.geometry.dispose();
      for (const m of [mesh.material].flat()) { m.map?.dispose(); m.dispose(); }
    });
    renderer.dispose();
    renderer.forceContextLoss();
  }, { once: true });
}
