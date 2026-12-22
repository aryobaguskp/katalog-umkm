# Memasukkan gambar dari Google Sheets

Katalog mendukung gambar JPG/PNG yang disisipkan langsung ke sel. Karena pembacaan CSV Google Sheets tidak menyertakan file gambar, aktifkan Apps Script berikut agar gambar di tab `umkm` dan `produk` ikut terbaca.

## Siapkan kolom gambar

Di baris pertama tab `umkm` dan/atau `produk`, tambahkan kolom `foto` (boleh juga `gambar`). Untuk usaha, isi sel pada kolom tersebut dengan foto usaha; untuk produk, isi foto produk.

Pilih sel foto, lalu gunakan **Sisipkan > Gambar > Sisipkan gambar dalam sel > Upload dari komputer** dan pilih JPG atau PNG. Pastikan gambar berada di dalam sel, bukan di atas sel. Baris produk tetap perlu mengisi `umkm_id` yang sesuai dengan kolom `id` di tab `umkm`.

## Aktifkan Apps Script

1. Buka Google Sheets katalog, lalu pilih **Ekstensi > Apps Script**.
2. Buka file `apps-script.gs` di folder proyek ini, salin seluruh isinya ke editor Apps Script, lalu simpan.
3. Pilih **Deploy > New deployment > Web app**. Atur **Execute as** menjadi akun Anda dan akses menjadi **Anyone** agar situs katalog dapat mengambil data. Selesaikan otorisasi saat diminta.
4. Salin URL web app yang berakhiran `/exec`.
5. Di `foto/script.js`, isi `APPS_SCRIPT_URL` dengan URL tersebut. Biarkan `SHEET_ID` seperti semula, simpan, lalu unggah/perbarui situs.

Setiap kali kode Apps Script diubah, buat deployment versi baru. Web app akan membaca kedua tab dan mengirim foto sebagai data gambar; URL gambar tidak perlu ditempel ke spreadsheet. Data yang dilayani endpoint ini akan dapat dibaca pengunjung situs, jadi jangan simpan informasi privat di kedua tab.
