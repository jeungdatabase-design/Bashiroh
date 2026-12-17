# BASHIROH — AI Kajian Kitab

Aplikasi untuk membantu memahami halaman kitab kuning dari foto.

## Fitur
- Unggah foto halaman kitab.
- OCR/analisis teks Arab asli.
- Versi teks Arab bersyakal (tasykil).
- Terjemahan Indonesia.
- Penjelasan isi dan hikmah penerapan.
- Tanya jawab lanjutan berdasarkan halaman.

## Deploy ke Vercel
Import repository ini ke Vercel. Tambahkan Environment Variable:
- GEMINI_API_KEY: API key Google AI Studio.
- GEMINI_MODEL: opsional; default `gemini-2.5-flash`.

Tidak membutuhkan Supabase. API key hanya digunakan di server Vercel.

## Catatan ilmiah
Harakat untuk teks gundul merupakan hasil ijtihad pembacaan berdasarkan konteks, bukan kepastian otomatis. Hasil OCR, tasykil, kutipan, dan persoalan hukum perlu diperiksa kepada guru/ahli ilmu.
