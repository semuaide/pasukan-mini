# Pasukan Mini

Game arkade 3D potret untuk portal Semuaide GitHub. Pemain memimpin Komandan Emas dan pasukan tentara mainan, merebut empat wilayah di setiap ruangan, lalu menghadapi bos.

Lima ruangan dapat dimainkan: Kamar Tidur, Ruang Tamu, Dapur, Ruang Belajar, dan Ruang Bermain. Setiap ruangan punya lantai, dinding, dan perabot sendiri. Level terbuka berurutan dan progres tersimpan di perangkat.

## Menjalankan

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

Build memakai `base: "./"` agar bisa dibuka dari subfolder. Hasil ada di `dist/`.

## Kontrol

- Geser atau joystick untuk memimpin Komandan Emas.
- Prajurit mengikuti dan menyerang sendiri.
- **Gabung** menyatukan tiga prajurit sejenis menjadi satu yang lebih besar.
- **Jurus** adalah serangan khusus komandan dengan jeda.
- Keyboard: WASD atau panah, `G` untuk Gabung, `J` atau Spasi untuk Jurus.

Tambahkan `?uji=1` untuk kait uji otomatis. Kelima level dapat diselesaikan oleh autopilot.

## Portal

- Simpanan memakai kunci `semuaide_pasukan_mini_v1`. Jangan memanggil `localStorage.clear()`.
- Menang memberi buku lengkap. Kalah memberi satu kartu sinopsis yang bisa dibaca sebelum bermain lagi.
- Tombol **Kembali ke Portal** mengarah ke https://semuaide.github.io/
- Halaman memakai `robots.txt` dan meta `noindex, nofollow`.
