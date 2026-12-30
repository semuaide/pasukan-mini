import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const fail = [];
const ok = (cond, msg) => { if (!cond) fail.push(msg); };

const robots = fs.readFileSync(path.join(root, "public/robots.txt"), "utf8");
ok(robots.includes("User-agent: *") && robots.includes("Disallow: /"), "robots.txt harus melarang semua perayap");

for (const file of ["index.html", "public/404.html"]) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  ok(html.includes('name="robots" content="noindex, nofollow"'), `${file} belum punya meta noindex, nofollow`);
}

const levels = JSON.parse(fs.readFileSync(path.join(root, "src/data/levels.json"), "utf8"));
ok(levels.levels.length === 5, "Game ini memakai 5 level");
ok(levels.levels.filter((l) => l.playable).length === 5, "Kelima level harus bisa dimainkan");
ok(levels.levels.every((l) => l.boss?.name && l.zones?.length === 4 && l.layout?.gate && l.layout?.obstacles?.length), "Setiap level butuh zona, rintangan, gerbang, dan bos");
ok(new Set(levels.levels.map((l) => l.boss?.name)).size === 5, "Setiap level butuh bos yang berbeda");
ok(new Set(levels.levels.map((l) => l.layout?.room)).size === 5, "Setiap level butuh ruangan yang berbeda");
ok(new Set(levels.levels.map((l) => l.id)).size === 5, "ID level harus unik");

const books = JSON.parse(fs.readFileSync(path.join(root, "src/data/books.json"), "utf8"));
const banned = ["Mindset", "Essentialism", "Principles", "Start with Why"];
for (const b of books) {
  ok(!banned.includes(b.title), `Judul terlarang: ${b.title}`);
  ok(fs.existsSync(path.join(root, "public", b.cover)), `Sampul hilang: ${b.cover}`);
  ok((b.wordCount ?? 0) >= 650, `Ringkasan terlalu pendek: ${b.title}`);
}

const src = fs.readFileSync(path.join(root, "src/core/save.ts"), "utf8") + fs.readFileSync(path.join(root, "src/main.ts"), "utf8");
ok(src.includes("semuaide_pasukan_mini_v1"), "Kunci simpanan portal belum dipakai");
ok(!src.includes("localStorage.clear"), "Jangan memanggil localStorage.clear()");
ok(fs.readFileSync(path.join(root, "src/main.ts"), "utf8").includes("Kembali ke Portal"), "Tombol Kembali ke Portal belum ada");

if (fail.length) {
  console.error(fail.join("\n"));
  process.exit(1);
}
console.log("Pemeriksaan rilis lulus.");
