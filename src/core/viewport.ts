export type VisibleBox = {
  width: number;
  height: number;
  offsetTop: number;
  offsetLeft: number;
};

const appEl = () => document.getElementById("app");

export function readVisibleViewport(): VisibleBox {
  const vv = window.visualViewport;
  if (vv && vv.width > 1 && vv.height > 1) {
    return {
      width: Math.round(vv.width),
      height: Math.round(vv.height),
      offsetTop: Math.round(vv.offsetTop),
      offsetLeft: Math.round(vv.offsetLeft),
    };
  }
  return {
    width: Math.round(window.innerWidth),
    height: Math.round(window.innerHeight),
    offsetTop: 0,
    offsetLeft: 0,
  };
}

function readEnvInset(edge: "top" | "bottom"): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;padding-${edge}:env(safe-area-inset-${edge}, 0px);`;
  document.body.appendChild(probe);
  const value = parseFloat(getComputedStyle(probe).getPropertyValue(`padding-${edge}`)) || 0;
  probe.remove();
  return value;
}

function applySafeAreaVars(box: VisibleBox) {
  const root = document.documentElement;
  let top = readEnvInset("top");
  let bottom = readEnvInset("bottom");
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const screenH = window.screen?.height ?? box.height;
  const edgeToEdge = coarse && Math.abs(box.height - screenH) <= 2;
  // Android Chrome often reports 0 safe-area even when the page draws under the status and nav bars.
  if (edgeToEdge && top < 1) top = 28;
  if (edgeToEdge && bottom < 1) bottom = 48;
  root.style.setProperty("--sat", `${Math.round(top)}px`);
  root.style.setProperty("--sab", `${Math.round(bottom)}px`);
}

export function applyAppViewport(): VisibleBox {
  const box = readVisibleViewport();
  const app = appEl();
  if (app) {
    app.style.top = `${box.offsetTop}px`;
    app.style.left = `${box.offsetLeft}px`;
    app.style.width = `${box.width}px`;
    app.style.height = `${box.height}px`;
    app.style.right = "auto";
    app.style.bottom = "auto";
  }
  applySafeAreaVars(box);
  return box;
}

export function bindVisibleViewport(onChange: () => void) {
  let last = "";
  const sync = () => {
    const box = readVisibleViewport();
    const key = `${box.width}x${box.height}@${box.offsetLeft},${box.offsetTop}`;
    if (key === last) return;
    last = key;
    applyAppViewport();
    onChange();
  };
  sync();
  window.addEventListener("resize", sync);
  window.addEventListener("orientationchange", sync);
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync as EventListener);
  window.visualViewport?.addEventListener("resize", sync);
  window.visualViewport?.addEventListener("scroll", sync);
}
