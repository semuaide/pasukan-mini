import { chromium } from "playwright-core";
import fs from "fs";

const out = "/tmp/shots";
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto("http://127.0.0.1:5173/?uji=1", { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/menu.png` });
await page.evaluate(() => window.__pasukan.start());
await page.waitForTimeout(180);
await page.screenshot({ path: `${out}/explore.png` });

await page.evaluate(() => window.__pasukan.tick(150));
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/battle.png` });

const mid = await page.evaluate(() => {
  for (let i = 0; i < 90; i++) {
    window.__pasukan.tick(20);
    const s = window.__pasukan.sim;
    if (s.boss?.alive && s.boss.hp < s.boss.max * 0.92) return { boss: true, hp: s.boss.hp, zones: s.captured, t: s.time };
    if (s.status !== "run") return { boss: !!s.boss, status: s.status, zones: s.captured, t: s.time };
  }
  const s = window.__pasukan.sim;
  return { boss: !!s.boss, status: s.status, zones: s.captured, t: s.time, hp: s.boss?.hp };
});
await page.waitForFunction(() => document.querySelector(".hud")?.innerText?.includes("Robot Kaleng"), null, { timeout: 15000 });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/boss.png` });
const bossHud = await page.evaluate(() => document.querySelector(".hud")?.innerText?.slice(0, 180));

const end = await page.evaluate(() => {
  for (let i = 0; i < 140; i++) {
    if (window.__pasukan.sim.status !== "run") break;
    window.__pasukan.tick(20);
  }
  return { status: window.__pasukan.sim.status, zones: window.__pasukan.sim.captured, hp: window.__pasukan.sim.hero.hp, t: window.__pasukan.sim.time };
});
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}/end.png` });

await page.evaluate(() => {
  window.__pasukan.start();
  window.__pasukan.lose();
});
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/lose.png` });
const loseText = await page.evaluate(() => document.getElementById("ui")?.innerText?.slice(0, 280));

await page.click('[data-a="books"]');
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/books.png` });

console.log(JSON.stringify({ mid, bossHud, end, loseText, errors }, null, 2));
await browser.close();
