import type { SaveData } from "./save";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface AdaptResult {
  dir: "up" | "down" | "same";
  title: string;
  sub: string;
  level: number;
}

export function adaptLevel(s: SaveData) {
  return 1 + Math.round(clamp(s.adaptive.skill, 0, 1) * 9);
}

/** Pengali tantangan: lebih longgar setelah kalah beruntun, tetap menantang jika mahir. */
export function challengeMul(s: SaveData) {
  const streakHelp = s.adaptive.lossStreak >= 2 ? 0.82 : s.adaptive.lossStreak >= 1 ? 0.92 : 1;
  return (0.86 + clamp(s.adaptive.skill, 0, 1) * 0.28) * streakHelp;
}

export function helpActive(s: SaveData) {
  return s.adaptive.lossStreak >= 2;
}

export function recordRun(s: SaveData, win: boolean, perf: number, progress: number): AdaptResult {
  const a = s.adaptive;
  a.runs++;
  if (win) { a.wins++; a.winStreak++; a.lossStreak = 0; }
  else { a.lossStreak++; a.winStreak = 0; }
  const before = a.skill;
  let dir: AdaptResult["dir"] = "same";
  let title = "";
  let sub = "";
  if (win) {
    const step = perf >= 0.6 || a.winStreak >= 2 ? 0.07 : 0.03;
    a.skill = clamp(a.skill + step, 0, 1);
    dir = a.skill > before + 0.001 ? "up" : "same";
    title = dir === "up" ? "Tantangan naik sedikit" : "Kemenangan tercatat";
    sub = "Pasukanmu makin kompak. Level berikutnya akan terasa sedikit lebih seru.";
  } else {
    const struggle = a.lossStreak >= 2 || progress < 0.35 || perf < 0.28;
    a.skill = clamp(a.skill - (struggle ? 0.08 : 0.03), 0, 1);
    dir = a.skill < before - 0.001 ? "down" : "same";
    title = struggle ? "Bantuan ringan aktif" : "Hampir berhasil";
    sub = struggle
      ? "Kalah beruntun? Tidak apa-apa. Percobaan berikutnya memberi nyawa ekstra dan musuh sedikit lebih lunak."
      : "Sedikit lagi. Coba kumpulkan prajurit dan rebut wilayah satu per satu.";
  }
  return { dir, title, sub, level: adaptLevel(s) };
}
