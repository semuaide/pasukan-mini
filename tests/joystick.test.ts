import { spawn, type ChildProcess } from "node:child_process";
import { chromium, type Browser, type CDPSession, type Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const port = 4188;
const origin = `http://127.0.0.1:${port}`;

let preview: ChildProcess | null = null;
let browser: Browser | null = null;

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 20000) {
    try {
      const res = await fetch(origin);
      if (res.ok) return;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("preview server did not start");
}

async function touch(cdp: CDPSession, type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel", x: number, y: number, id = 0) {
  const touchPoints = type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y, id }];
  await cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
}

async function joyCenter(page: Page) {
  return page.evaluate(() => {
    const r = document.querySelector(".joy")!.getBoundingClientRect();
    return { cx: r.x + r.width / 2, cy: r.y + r.height / 2 };
  });
}

async function knob(page: Page) {
  return page.evaluate(() => document.querySelector(".joy-knob")?.getAttribute("style") || "");
}

describe("joystick touch", () => {
  beforeAll(async () => {
    preview = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", String(port)], {
      cwd: new URL("..", import.meta.url).pathname,
      stdio: "ignore",
    });
    await waitForServer();
    browser = await chromium.launch({
      executablePath: "/usr/bin/google-chrome",
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    });
  }, 30000);

  afterAll(async () => {
    await browser?.close();
    preview?.kill("SIGTERM");
  });

  it("releases the knob on lift, cancel, and a new touch, and keeps Gabung usable while dragging", async () => {
    const context = await browser!.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Main Level 1" }).click();
    await page.waitForSelector(".joy");
    const cdp = await context.newCDPSession(page);
    const box = await joyCenter(page);

    await touch(cdp, "touchStart", box.cx, box.cy);
    await touch(cdp, "touchMove", box.cx, box.cy + 44);
    await page.waitForTimeout(80);
    expect(await knob(page)).toContain("44px");
    await touch(cdp, "touchEnd", box.cx, box.cy + 44);
    await page.waitForTimeout(80);
    expect(await knob(page)).toContain("translate(0px, 0px)");

    await touch(cdp, "touchStart", box.cx, box.cy);
    await touch(cdp, "touchMove", box.cx + 30, box.cy);
    await touch(cdp, "touchCancel", box.cx + 30, box.cy);
    await page.waitForTimeout(80);
    expect(await knob(page)).toContain("translate(0px, 0px)");

    await touch(cdp, "touchStart", box.cx, box.cy);
    await touch(cdp, "touchMove", box.cx, box.cy + 40);
    await page.evaluate(() => {
      const ui = document.getElementById("ui")!;
      const hud = ui.querySelector(".hud");
      hud?.replaceWith(hud.cloneNode(true));
    });
    await touch(cdp, "touchEnd", box.cx, box.cy + 40);
    await page.waitForTimeout(80);
    expect(await knob(page)).toContain("translate(0px, 0px)");

    await page.getByRole("button", { name: "Jeda" }).click();
    await page.getByRole("button", { name: "Ke Menu" }).click();
    await page.getByRole("button", { name: "Main Level 1" }).click();
    await page.waitForSelector(".gabung.ready");
    const box2 = await joyCenter(page);
    box.cx = box2.cx; box.cy = box2.cy;
    await touch(cdp, "touchStart", box.cx, box.cy);
    await touch(cdp, "touchMove", box.cx, box.cy + 36);
    const gabung = await page.evaluate(() => {
      const r = document.querySelector(".gabung")!.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.cx, y: box.cy + 36, id: 0 }, { x: gabung.x, y: gabung.y, id: 1 }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [{ x: gabung.x, y: gabung.y, id: 1 }],
    });
    let squad = "";
    for (let i = 0; i < 48; i++) {
      squad = await page.evaluate(() => document.querySelector(".squad")?.textContent || "");
      if (/Skor\s+([4-9]\d|\d{3,})\b/.test(squad)) break;
      await page.waitForTimeout(250);
    }
    expect(Number(squad.match(/Skor\s+(\d+)/)?.[1] ?? 0)).toBeGreaterThanOrEqual(40);
    expect(squad).toMatch(/Prajurit\s+[1-5]\b/);
    await touch(cdp, "touchEnd", box.cx, box.cy + 36);
    await page.waitForTimeout(80);
    expect(await knob(page)).toContain("translate(0px, 0px)");

    await touch(cdp, "touchStart", box.cx, box.cy);
    await touch(cdp, "touchMove", box.cx - 28, box.cy);
    await page.waitForTimeout(60);
    expect(await knob(page)).toContain("-28px");
    await touch(cdp, "touchEnd", box.cx - 28, box.cy);
    await context.close();
  }, 90000);
});
