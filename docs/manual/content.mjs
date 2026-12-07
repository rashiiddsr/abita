/**
 * Content of the ABiTA user manual, written once for both languages: L(indonesian, english).
 * build.mjs renders it to PDF; screenshots come from shots/ (capture.mjs), diagrams from diagrams.mjs.
 */
import { approvalFlow, architecture, checkinFlow } from "./diagrams.mjs";

export default function content(lang) {
  const L = (id, en) => (lang === "id" ? id : en);
  const year = 2026;

  const labels = {
    chapter: L("Bab", "Chapter"),
    appendix: L("Lampiran", "Appendix"),
    figure: L("Gambar", "Figure"),
    contents: L("Daftar Isi", "Contents"),
    control: L("Pengendalian Dokumen", "Document Control"),
    history: L("Riwayat revisi", "Revision history"),
    historyHead: L(["Versi", "Tanggal", "Perubahan", "Oleh"], ["Version", "Date", "Changes", "By"]),
    audience: L("Pembaca dokumen", "Intended readers"),
    audienceHead: L(["Pembaca", "Bab yang relevan"], ["Reader", "Relevant chapters"]),
    noticeTitle: L("Kerahasiaan", "Confidentiality"),
    page: L("Halaman", "Page"),
  };

  const meta = {
    docTitle: L("Panduan Pengguna ABiTA", "ABiTA User Manual"),
    kicker: L("Panduan Pengguna & Teknis", "User & Technical Manual"),
    title: "ABiTA",
    subtitle: L(
      "Awal Bros Integrated Time & Attendance — sistem absensi berbasis verifikasi wajah, penjadwalan shift, persetujuan pengajuan, dan dokumen SDM RS Awal Bros Botania.",
      "Awal Bros Integrated Time & Attendance — face-verified attendance, shift scheduling, request approvals and HR documents for RS Awal Bros Botania.",
    ),
    chips: L(["Karyawan", "Kepala Unit", "Admin SDM", "Pemeliharaan", "API"], ["Staff", "Unit Head", "HR Admin", "Maintenance", "API"]),
    version: L("Versi 1.0 · Desember 2026", "Version 1.0 · December 2026"),
    year,
    classification: L("Dokumen internal", "Internal document"),
    watermark: L("DOKUMEN INTERNAL", "INTERNAL DOCUMENT"),
    control: [
      [L("Judul dokumen", "Document title"), L("Panduan Pengguna & Teknis ABiTA", "ABiTA User & Technical Manual")],
      [L("Sistem", "System"), "ABiTA — Awal Bros Integrated Time & Attendance v1.0.0"],
      [L("Pemilik", "Owner"), L("Bagian SDM, RS Awal Bros Botania", "Human Resources, RS Awal Bros Botania")],
      [L("Pengembang", "Developer"), 'BTC-M Dev · <a href="https://btc-m.rashiiddsr.my.id">btc-m.rashiiddsr.my.id</a>'],
      [L("Klasifikasi", "Classification"), L("Internal — hanya untuk karyawan dan mitra RS Awal Bros Botania", "Internal — for RS Awal Bros Botania staff and partners only")],
      [L("Bahasa", "Language"), L("Bahasa Indonesia (tersedia juga dalam bahasa Inggris)", "English (also available in Bahasa Indonesia)")],
      [L("Tanggal terbit", "Issue date"), L("7 Desember 2026", "7 December 2026")],
    ],
    history: [["1.0", L("7 Des 2026", "7 Dec 2026"), L("Terbitan pertama: panduan semua peran, pemeliharaan, dan referensi API.", "First issue: guides for every role, maintenance and API reference."), "BTC-M Dev"]],
    audience: [
      [L("Karyawan (magang, outsourcing, tetap)", "Staff (interns, outsourced, permanent)"), L("Bab 1–4, 10", "Chapters 1–4, 10")],
      [L("Kepala Unit", "Unit Heads"), L("Bab 1–3, 5, 10", "Chapters 1–3, 5, 10")],
      [L("Admin SDM", "HR Admins"), L("Bab 1–3, 5, 6, 9, 10", "Chapters 1–3, 5, 6, 9, 10")],
      [L("Tim TI / pengelola server", "IT team / server administrators"), L("Bab 2, 7, 8, 9, 10", "Chapters 2, 7, 8, 9, 10")],
    ],
    notice: L(
      "Dokumen ini memuat informasi internal sistem. Jangan menyebarkan dokumen, tangkapan layar, atau data karyawan di dalamnya ke pihak di luar RS Awal Bros Botania. Seluruh nama dan data pada gambar adalah data contoh.",
      "This document contains internal system information. Do not share it, its screenshots, or any staff data in it outside RS Awal Bros Botania. All names and data shown in the figures are sample data.",
    ),
    backText: L(
      "Butuh bantuan? Hubungi Admin SDM melalui menu Helpdesk di aplikasi (WhatsApp atau email). Untuk masalah teknis server, hubungi tim TI atau pengembang.",
      "Need help? Contact the HR Admin through the Helpdesk menu in the app (WhatsApp or email). For server issues, contact the IT team or the developer.",
    ),
    legal: L(
      "Hak cipta dilindungi. Dokumen ini dan perangkat lunak ABiTA hanya untuk penggunaan internal RS Awal Bros Botania. Dilarang memperbanyak atau mendistribusikan tanpa izin tertulis.",
      "All rights reserved. This document and the ABiTA software are for internal use by RS Awal Bros Botania only. Reproduction or distribution without written permission is prohibited.",
    ),
  };

  const chapters = (h) => [
    // ================================================================ 1
    {
      id: "intro",
      title: L("Pendahuluan", "Introduction"),
      intro: L("Mengenal ABiTA, tujuan dokumen ini, dan cara membacanya.", "What ABiTA is, what this document covers, and how to read it."),
      sections: [
        {
          id: "intro-about",
          title: L("Tentang ABiTA", "About ABiTA"),
          html: `<p class="lead">${L(
            "<b>ABiTA (Awal Bros Integrated Time &amp; Attendance)</b> menggantikan absensi manual dengan aplikasi ponsel yang memastikan <b>siapa</b> yang absen (verifikasi wajah dengan deteksi gerak), <b>di mana</b> (batas lokasi GPS), dan <b>kapan</b> (jendela waktu sesuai jadwal shift). Semua keputusan diambil oleh server; ponsel hanya memandu kamera.",
            "<b>ABiTA (Awal Bros Integrated Time &amp; Attendance)</b> replaces manual attendance with a phone app that verifies <b>who</b> checks in (face recognition with liveness), <b>where</b> (GPS geofence) and <b>when</b> (check-in windows based on the shift schedule). Every decision is made by the server; the phone only guides the camera.",
          )}</p>
          <p>${L(
            "Selain absensi, ABiTA mengelola jadwal shift bulanan, pengajuan izin, sakit, dan tukar shift beserta persetujuannya, dokumen SDM (file perusahaan dan file pribadi karyawan), notifikasi, serta laporan untuk Kepala Unit dan Admin SDM.",
            "Besides attendance, ABiTA manages monthly shift schedules, leave, sick leave and shift-swap requests with their approvals, HR documents (company files and personal staff files), notifications, and reports for Unit Heads and the HR Admin.",
          )}</p>
          ${h.cards([
            [L("Aplikasi Karyawan", "Staff app"), L("Aplikasi web yang dapat dipasang di ponsel (PWA) di alamat <code>/staff</code>. Untuk absen, melihat jadwal, mengajukan izin, membaca dokumen dan notifikasi.", "An installable web app (PWA) at <code>/staff</code>. For checking in, viewing schedules, submitting requests, and reading documents and notifications.")],
            [L("Dasbor", "Dashboard"), L("Aplikasi web di alamat <code>/admin</code> untuk Admin SDM dan Kepala Unit: pemantauan, persetujuan, jadwal, karyawan, laporan, dan pengaturan.", "A web app at <code>/admin</code> for HR Admins and Unit Heads: monitoring, approvals, schedules, staff, reports and settings.")],
            [L("API", "API"), L("Server REST di <code>/api/v1</code> yang dipakai kedua aplikasi. Dokumentasi interaktif tersedia di <code>/api/docs</code>.", "The REST server at <code>/api/v1</code> used by both apps. Interactive docs at <code>/api/docs</code>.")],
            [L("Layanan latar", "Background services"), L("Verifikasi wajah di server, notifikasi realtime dan Web Push, email, serta tugas terjadwal (pengingat check out, pengingat dokumen).", "Server-side face verification, real-time and Web Push notifications, email, and scheduled jobs (check-out and document reminders).")],
          ])}`,
        },
        {
          id: "intro-scope",
          title: L("Tujuan dan ruang lingkup", "Purpose and scope"),
          html: `<p>${L(
            "Dokumen ini adalah panduan resmi penggunaan dan pemeliharaan ABiTA versi 1.0. Isinya mencakup:",
            "This document is the official guide to using and maintaining ABiTA version 1.0. It covers:",
          )}</p>${h.list(
            L(
              ["cara masuk, keamanan akun, dan pemasangan aplikasi;", "panduan langkah demi langkah untuk setiap peran: Karyawan, Kepala Unit, dan Admin SDM;", "pemasangan, konfigurasi, pembaruan, pencadangan, dan pemantauan server;", "referensi API untuk integrasi dan pemecahan masalah;", "kebijakan keamanan data, pertanyaan umum, dan solusi masalah yang sering terjadi."],
              ["signing in, account security, and installing the app;", "step-by-step guides for every role: Staff, Unit Head and HR Admin;", "installing, configuring, updating, backing up and monitoring the server;", "an API reference for integration and troubleshooting;", "data security policies, frequently asked questions and fixes for common problems."],
            ),
          )}`,
        },
        {
          id: "intro-conventions",
          title: L("Konvensi penulisan", "Conventions"),
          html: `${h.table(
            L(["Penulisan", "Arti"], ["Notation", "Meaning"]),
            [
              [h.ui(L("Pengaturan › Lokasi presensi", "Pengaturan › Lokasi presensi")), L("Nama menu, tombol, atau bagian layar persis seperti tertulis di aplikasi. Tanda › menunjukkan urutan menu.", "A menu, button or screen label exactly as shown in the app (the app's language is Indonesian). › separates menu levels.")],
              ["<code>/admin/staff</code>", L("Alamat halaman, nama file, perintah, atau nilai konfigurasi.", "A page address, file name, command or configuration value.")],
              [h.kbd("Ctrl") + " + " + h.kbd("K"), L("Tombol pada papan ketik.", "Keyboard keys.")],
              [L("Kotak biru <b>Info</b>", "Blue <b>Info</b> box"), L("Penjelasan tambahan.", "Additional explanation.")],
              [L("Kotak hijau <b>Tips</b>", "Green <b>Tip</b> box"), L("Cara kerja yang disarankan.", "Recommended practice.")],
              [L("Kotak jingga <b>Perhatian</b>", "Orange <b>Caution</b> box"), L("Hal yang dapat menimbulkan kesalahan bila diabaikan.", "Something that can cause errors if ignored.")],
              [L("Kotak merah <b>Penting</b>", "Red <b>Important</b> box"), L("Hal yang berkaitan dengan keamanan atau data.", "Security- or data-related warnings.")],
            ],
          )}${h.note(
            "info",
            "Info",
            L(
              "Antarmuka ABiTA berbahasa Indonesia. Pada versi bahasa Inggris dokumen ini, label menu tetap ditulis dalam bahasa Indonesia agar sama dengan layar, disertai terjemahannya.",
              "The ABiTA interface is in Indonesian. In this English edition, menu labels are kept in Indonesian so they match the screen, followed by a translation where helpful.",
            ),
          )}`,
        },
        {
          id: "intro-terms",
          title: L("Istilah penting", "Key terms"),
          html: h.table(L(["Istilah", "Penjelasan"], ["Term", "Explanation"]), [
            [L("Admin SDM", "Admin SDM (HR Admin)"), L("Pengelola sistem di bagian SDM. Melihat semua unit, mengelola karyawan, unit, akun admin, dokumen, dan pengaturan.", "The system manager in Human Resources. Sees every unit; manages staff, units, admin accounts, documents and settings.")],
            [L("Kepala Unit", "Kepala Unit (Unit Head)"), L("Pimpinan satu atau beberapa unit. Menyusun jadwal, memutuskan pengajuan, dan mengoreksi absensi unitnya.", "Leads one or more units. Builds schedules, decides requests and corrects attendance for their units.")],
            [L("Karyawan", "Karyawan (Staff)"), L("Peserta magang, tenaga outsourcing, atau karyawan tetap yang absen melalui aplikasi.", "Interns, outsourced or permanent staff who check in through the app.")],
            [L("Shift", "Shift"), L("Jam kerja bernama (mis. Pagi 07.00–15.00) yang ditugaskan per tanggal.", "A named working period (e.g. Pagi 07:00–15:00) assigned per date.")],
            [L("Jendela absen", "Check-in window"), L("Rentang waktu check in/check out diizinkan, dihitung dari jam shift.", "The time range in which check-in/check-out is allowed, relative to the shift hours.")],
            [L("Geofence", "Geofence"), L("Radius di sekitar lokasi rumah sakit tempat absen diterima.", "The radius around the hospital within which attendance is accepted.")],
            [L("Template wajah", "Face template"), L("Data numerik wajah hasil registrasi (bukan foto) untuk mencocokkan saat absen.", "A numeric face signature (not a photo) created at enrolment and used for matching.")],
            [L("Pola jadwal", "Schedule pattern"), L("Urutan shift berulang (mis. Pagi, Pagi, Siang, Libur) untuk mengisi jadwal otomatis.", "A repeating sequence of shifts (e.g. Pagi, Pagi, Siang, off) used to fill schedules.")],
            ["SKD", L("Surat keterangan dokter, wajib dilampirkan untuk pengajuan sakit.", "Surat Keterangan Dokter — a doctor's note, required for sick leave.")],
            ["PWA", L("Progressive Web App: aplikasi web yang dapat dipasang di layar utama ponsel.", "Progressive Web App: a web app that can be installed on the phone's home screen.")],
          ]),
        },
      ],
    },

    // ================================================================ 2
    {
      id: "overview",
      title: L("Gambaran Sistem", "System Overview"),
      intro: L("Komponen, arsitektur, peran, dan alur kerja utama.", "Components, architecture, roles and the main workflows."),
      sections: [
        {
          id: "overview-arch",
          title: L("Arsitektur", "Architecture"),
          html: `<p>${L(
            "ABiTA terdiri dari dua aplikasi web dan satu API. Aplikasi berkomunikasi dengan API melalui HTTPS; sesi login disimpan dalam cookie httpOnly sehingga tidak dapat dibaca skrip. Foto absensi, lampiran SKD, dan dokumen disimpan di server dan hanya dapat diunduh melalui endpoint yang memeriksa hak akses.",
            "ABiTA consists of two web apps and one API. The apps talk to the API over HTTPS; the sign-in session lives in an httpOnly cookie that scripts cannot read. Attendance photos, sick notes and documents are stored on the server and can only be downloaded through permission-checked endpoints.",
          )}</p>${h.diagram(architecture(lang), L("Arsitektur ABiTA.", "ABiTA architecture."))}
          ${h.table(L(["Lapisan", "Teknologi"], ["Layer", "Technology"]), [
            ["Frontend", "React 19, Vite, TanStack Router & Query, Tailwind CSS, MediaPipe (panduan kamera / camera guidance)"],
            ["Backend", "Node.js 22, NestJS, Drizzle ORM, Zod, mysql2"],
            [L("Pengenalan wajah", "Face recognition"), "ONNX Runtime, YuNet (deteksi / detection), SFace (pengenalan / recognition), sharp"],
            [L("Basis data", "Database"), "MySQL 8 / MariaDB 10.4+"],
            [L("Notifikasi", "Notifications"), "Server-Sent Events, Web Push (VAPID), SMTP (Nodemailer)"],
            [L("Laporan", "Reports"), "ExcelJS, PDFKit, archiver (ZIP)"],
          ])}`,
        },
        {
          id: "overview-roles",
          title: L("Peran dan hak akses", "Roles and permissions"),
          html: `<p>${L(
            "Setiap akun memiliki tepat satu peran. Akun karyawan hanya dapat masuk di aplikasi karyawan (<code>/staff</code>); akun Admin SDM dan Kepala Unit hanya dapat masuk di dasbor (<code>/admin</code>). Semua aturan diperiksa oleh API, bukan hanya disembunyikan di tampilan.",
            "Every account has exactly one role. Staff accounts can only sign in to the staff app (<code>/staff</code>); HR Admin and Unit Head accounts can only sign in to the dashboard (<code>/admin</code>). Every rule is enforced by the API, not only hidden in the interface.",
          )}</p>${h.table(
            L(["Kemampuan", "Karyawan", "Kepala Unit", "Admin SDM"], ["Capability", "Staff", "Unit Head", "HR Admin"]),
            [
              [L("Absen, jadwal sendiri, pengajuan", "Check in/out, own schedule, requests"), "✔", "", ""],
              [L("Memantau absensi dan laporan", "Monitor attendance and reports"), "", L("Unit sendiri", "Own units"), L("Semua unit", "All units")],
              [L("Memutuskan izin, sakit, tukar shift", "Decide leave, sick leave, shift swaps"), "", "✔", L("Unit tanpa kepala / eskalasi", "Units without a head / escalations")],
              [L("Menyusun dan menerbitkan jadwal", "Build and publish schedules"), "", "✔", L("Lihat", "View")],
              [L("Koreksi absensi", "Correct attendance"), "", "✔", ""],
              [L("Kelola karyawan", "Manage staff"), "", L("Unit sendiri", "Own units"), L("Semua unit", "All units")],
              [L("Dokumen", "Documents"), L("Baca", "Read"), L("Baca (unit sendiri)", "Read (own units)"), L("Kelola penuh", "Full control")],
              [L("Unit, akun admin, pengaturan sistem", "Units, admin accounts, system settings"), "", "", "✔"],
            ],
            "center",
          )}`,
        },
        {
          id: "overview-checkin",
          title: L("Alur absensi wajah", "Face check-in flow"),
          html: `<p>${L(
            "Saat karyawan menekan tombol absen, aplikasi membuka sesi sekali pakai berisi tantangan gerak kepala acak. Kamera memandu jarak, pencahayaan, dan gerakan; tiga foto dikirim ke server. Server memeriksa kualitas foto, memastikan hanya ada satu wajah, memeriksa gerak kepala, membandingkan ketiga foto satu sama lain (≥ 0,45) dan dengan template wajah (≥ 0,50), lalu menerapkan aturan jendela waktu, lokasi palsu, dan radius lokasi.",
            "When staff tap the check-in button, the app opens a single-use session with a random head-turn challenge. The camera guides distance, lighting and movement; three frames are sent to the server. The server checks image quality, makes sure there is only one face, checks the head turn, compares the three frames with each other (≥ 0.45) and with the enrolled template (≥ 0.50), then applies the time-window, mock-location and geofence rules.",
          )}</p>${h.diagram(checkinFlow(lang), L("Tahapan absensi wajah.", "Face check-in steps."))}${h.table(
            L(["Aturan", "Nilai bawaan", "Diatur di"], ["Rule", "Default", "Configured in"]),
            [
              [L("Check in dibuka sebelum jam mulai", "Check-in opens before start"), L("120 menit", "120 minutes"), h.ui("Pengaturan › Jam shift")],
              [L("Check in ditutup setelah jam mulai", "Check-in closes after start"), L("60 menit", "60 minutes"), h.ui("Pengaturan › Jam shift")],
              [L("Check out dibuka sebelum jam selesai", "Check-out opens before end"), L("60 menit", "60 minutes"), h.ui("Pengaturan › Jam shift")],
              [L("Check out ditutup setelah jam selesai", "Check-out closes after end"), L("120 menit", "120 minutes"), h.ui("Pengaturan › Jam shift")],
              [L("Radius lokasi", "Location radius"), "100 m", h.ui("Pengaturan › Lokasi presensi")],
              [L("Lokasi palsu (mock) ditolak", "Mock location rejected"), L("Ya", "Yes"), "<code>REJECT_MOCK_LOCATION</code>"],
              [L("Ambang kecocokan wajah", "Face match threshold"), "0,50", "<code>MATCH_THRESHOLD</code>"],
            ],
          )}`,
        },
        {
          id: "overview-approval",
          title: L("Alur persetujuan", "Approval flow"),
          html: `<p>${L(
            "Pengajuan izin, sakit, dan tukar shift diputuskan oleh Kepala Unit dari unit karyawan. Bila unit tidak memiliki Kepala Unit, atau pengajuan belum diputuskan lebih dari 48 jam, Admin SDM dapat memutuskannya. Penolakan wajib disertai alasan. Setiap keputusan tercatat di log audit dan diberitahukan ke karyawan.",
            "Leave, sick-leave and shift-swap requests are decided by the Unit Head of the staff member's unit. If the unit has no head, or a request is still undecided after 48 hours, the HR Admin can decide it. Rejections require a reason. Every decision is written to the audit log and sent to the staff member as a notification.",
          )}</p>${h.diagram(approvalFlow(lang), L("Alur persetujuan pengajuan.", "Request approval flow."))}`,
        },
        {
          id: "overview-req",
          title: L("Persyaratan perangkat", "Device requirements"),
          html: h.table(L(["Perangkat", "Persyaratan"], ["Device", "Requirement"]), [
            [L("Ponsel karyawan", "Staff phone"), L("Android 9+ (Chrome) atau iPhone iOS 16.4+ (Safari), kamera depan, GPS aktif, koneksi internet. Izinkan akses kamera, lokasi, dan notifikasi.", "Android 9+ (Chrome) or iPhone iOS 16.4+ (Safari), front camera, GPS on, internet connection. Allow camera, location and notification access.")],
            [L("Komputer dasbor", "Dashboard computer"), L("Chrome, Edge, Brave, Firefox, atau Safari versi terbaru; layar minimal 1280 piksel untuk tampilan terbaik. Dasbor juga dapat dibuka di ponsel.", "Latest Chrome, Edge, Brave, Firefox or Safari; a screen of at least 1280 px is recommended. The dashboard also works on phones.")],
            [L("Jaringan", "Network"), L("HTTPS wajib di ponsel (kamera, lokasi, pemasangan aplikasi, dan push hanya berjalan di HTTPS).", "HTTPS is required on phones (camera, location, installation and push only work over HTTPS).")],
          ]),
        },
      ],
    },

    // ================================================================ 3
    {
      id: "start",
      title: L("Memulai", "Getting Started"),
      intro: L("Masuk, keamanan akun, dan memasang aplikasi.", "Signing in, account security and installing the app."),
      sections: [
        {
          id: "start-urls",
          title: L("Alamat aplikasi", "Application addresses"),
          html: `${h.table(L(["Aplikasi", "Alamat", "Pengguna"], ["Application", "Address", "Users"]), [
            [L("Aplikasi karyawan", "Staff app"), "<code>https://&lt;domain&gt;/staff</code>", L("Karyawan", "Staff")],
            [L("Dasbor", "Dashboard"), "<code>https://&lt;domain&gt;/admin</code>", L("Admin SDM, Kepala Unit", "HR Admin, Unit Heads")],
            ["API", "<code>https://&lt;domain-api&gt;/api/v1</code>", L("Aplikasi & integrasi", "Apps & integrations")],
          ])}${h.note("tip", L("Tips", "Tip"), L("Minta alamat resmi dari Admin SDM. Simpan sebagai bookmark atau pasang aplikasi karyawan ke layar utama (lihat 3.6).", "Ask the HR Admin for the official address. Bookmark it, or install the staff app on your home screen (see 3.6)."))}`,
        },
        {
          id: "start-admin-login",
          title: L("Masuk ke dasbor", "Signing in to the dashboard"),
          html: `${h.fig("admin-login", L("Halaman masuk dasbor dengan tombol Masuk dengan Google.", "Dashboard sign-in page with the Sign in with Google button."))}${h.steps(
            L(
              ["Buka <code>/admin</code> di peramban.", "Isi <b>Email</b> dan <b>Kata sandi</b> akun Anda.", "Biarkan " + h.ui("Ingat saya") + " tercentang di komputer pribadi; hapus centangnya di komputer bersama agar sesi berakhir saat peramban ditutup.", "Klik " + h.ui("Masuk") + ". Anda diarahkan ke Dashboard."],
              ["Open <code>/admin</code> in a browser.", "Enter your account <b>Email</b> and <b>Kata sandi</b> (password).", "Keep " + h.ui("Ingat saya") + " (remember me) ticked on a personal computer; untick it on a shared computer so the session ends when the browser closes.", "Click " + h.ui("Masuk") + " (sign in). You are taken to the Dashboard."],
            ),
          )}<h3>${L("Masuk dengan Google", "Sign in with Google")}</h3><p>${L(
            "Bila tombol " + h.ui("Login dengan Google") + " tampil, Anda dapat masuk dengan akun Google yang <b>alamat emailnya sama</b> dengan email akun ABiTA Anda. Pilih akun Google pada jendela yang muncul; tidak perlu mengetik kata sandi ABiTA. Akun Google dengan email lain akan ditolak.",
            "When the " + h.ui("Login dengan Google") + " button is shown, you can sign in with a Google account whose <b>email address matches</b> your ABiTA account email. Pick the account in the Google window; no ABiTA password is needed. Google accounts with any other email are rejected.",
          )}</p>${h.note("warn", L("Perhatian", "Caution"), L("Percobaan masuk dibatasi 10 kali gagal per 15 menit per akun. Bila terkunci, tunggu 15 menit atau gunakan " + h.ui("Lupa kata sandi?") + ".", "Sign-in is limited to 10 failed attempts per 15 minutes per account. If locked, wait 15 minutes or use " + h.ui("Lupa kata sandi?") + " (forgot password)."))}`,
        },
        {
          id: "start-staff-login",
          title: L("Masuk ke aplikasi karyawan", "Signing in to the staff app"),
          html: `${h.phones([[
            "staff-login",
            L("Halaman masuk aplikasi karyawan.", "Staff app sign-in page."),
          ]])}${h.steps(
            L(
              ["Buka <code>/staff</code> di ponsel (atau ikon ABiTA di layar utama).", "Isi <b>Email atau NIK</b> dan <b>Kata sandi</b>.", "Centang " + h.ui("Ingat saya") + " agar tidak perlu masuk setiap shift (sesi berlaku 30 hari).", "Ketuk " + h.ui("Masuk") + ", atau gunakan " + h.ui("Login dengan Google") + " bila email Google Anda sama dengan email akun."],
              ["Open <code>/staff</code> on your phone (or the ABiTA icon on your home screen).", "Enter your <b>Email atau NIK</b> (email or employee ID) and <b>Kata sandi</b> (password).", "Tick " + h.ui("Ingat saya") + " (remember me) so you don't have to sign in every shift (the session lasts 30 days).", "Tap " + h.ui("Masuk") + ", or use " + h.ui("Login dengan Google") + " if your Google email matches your account email."],
            ),
          )}`,
        },
        {
          id: "start-forgot",
          title: L("Lupa kata sandi", "Forgotten password"),
          html: `${h.fig("admin-forgot", L("Permintaan kata sandi baru di dasbor.", "Requesting a new password in the dashboard."))}${h.steps(
            L(
              ["Pada halaman masuk, pilih " + h.ui("Lupa kata sandi?") + ".", "Masukkan email akun lalu kirim. Kata sandi sementara dikirim ke email tersebut.", "Masuk dengan kata sandi sementara; Anda langsung diminta membuat kata sandi baru.", "Kata sandi lama tetap berlaku sampai kata sandi sementara dipakai."],
              ["On the sign-in page choose " + h.ui("Lupa kata sandi?") + ".", "Enter the account email and send. A temporary password is emailed to that address.", "Sign in with the temporary password; you are asked to create a new password right away.", "Your old password keeps working until the temporary password is used."],
            ),
          )}${h.note("info", "Info", L("Permintaan dibatasi: jeda 2 menit dan maksimal 3 kali per 24 jam per akun. Bila email tidak diterima, periksa folder Spam atau hubungi Admin SDM.", "Requests are limited to one every 2 minutes and 3 per 24 hours per account. If no email arrives, check the Spam folder or contact the HR Admin."))}`,
        },
        {
          id: "start-password",
          title: L("Kata sandi pertama dan penggantian kata sandi", "First password and changing passwords"),
          html: `<p>${L(
            "Akun baru dan akun yang kata sandinya direset oleh Admin SDM wajib mengganti kata sandi saat pertama masuk. Kata sandi minimal 8 karakter. Setelah kata sandi diganti, sesi di perangkat lain otomatis berakhir.",
            "New accounts, and accounts whose password was reset by the HR Admin, must change the password at first sign-in. Passwords need at least 8 characters. After a change, sessions on other devices end automatically.",
          )}</p>${h.note(
            "info",
            L("Akun baru yang masuk dengan Google", "New accounts signing in with Google"),
            L(
              "Pengguna baru yang masuk lewat " + h.ui("Login dengan Google") + " tetap diarahkan ke halaman " + h.ui("Buat kata sandi baru") + " sebelum dapat memakai aplikasi. Karena Google sudah membuktikan kepemilikan email, kolom kata sandi saat ini tidak ditampilkan; cukup isi kata sandi baru dua kali. Kolom tidak terisi otomatis.",
              "New users who sign in with " + h.ui("Login dengan Google") + " are still taken to " + h.ui("Buat kata sandi baru") + " (create a new password) before they can use the app. Because Google has already proved they own the email, the current-password field is not shown; they only enter the new password twice. Nothing is prefilled.",
            ),
          )}${h.list(
            L(
              ["Karyawan: " + h.ui("Profil › Pengaturan akun › Kata sandi") + ".", "Dasbor: " + h.ui("Profil") + " di sidebar atau menu akun di kanan atas."],
              ["Staff: " + h.ui("Profil › Pengaturan akun › Kata sandi") + " (Profile › Account settings › Password).", "Dashboard: " + h.ui("Profil") + " in the sidebar or the account menu at the top right."],
            ),
          )}${h.note("danger", L("Penting", "Important"), L("Jangan pernah memberikan kata sandi kepada siapa pun, termasuk Admin SDM. Admin tidak pernah meminta kata sandi Anda.", "Never share your password with anyone, including the HR Admin. Admins never ask for your password."))}`,
        },
        {
          id: "start-install",
          title: L("Memasang aplikasi di ponsel", "Installing the app on a phone"),
          html: `${h.table(L(["Ponsel", "Langkah"], ["Phone", "Steps"]), [
            ["Android (Chrome)", L("Buka <code>/staff</code> › menu ⋮ › <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.", "Open <code>/staff</code> › ⋮ menu › <b>Install app</b> or <b>Add to Home screen</b>.")],
            ["iPhone (Safari)", L("Buka <code>/staff</code> › tombol Bagikan › <b>Tambahkan ke Layar Utama</b>. Notifikasi push di iPhone hanya berjalan dari aplikasi yang dipasang.", "Open <code>/staff</code> › Share › <b>Add to Home Screen</b>. On iPhone, push notifications only work from the installed app.")],
          ])}${h.note("tip", L("Tips", "Tip"), L("Setelah dipasang, aktifkan " + h.ui("Profil › Notifikasi push") + " agar menerima pengingat check out dan keputusan pengajuan walau aplikasi tertutup.", "After installing, turn on " + h.ui("Profil › Notifikasi push") + " to receive check-out reminders and request decisions even when the app is closed."))}`,
        },
      ],
    },

    // ================================================================ 4
    {
      id: "staff",
      title: L("Panduan Karyawan", "Staff Guide"),
      intro: L("Absen, jadwal, pengajuan, dokumen, dan akun di aplikasi karyawan.", "Attendance, schedules, requests, documents and your account in the staff app."),
      sections: [
        {
          id: "staff-home",
          title: L("Beranda", "Home"),
          html: `${h.phones([
            ["staff-home", L("Beranda: shift hari ini dan tombol absen.", "Home: today's shift and the check-in button.")],
            ["staff-apps", L("Semua menu.", "All menus.")],
          ])}<p>${L(
            "Beranda menampilkan sapaan, shift hari ini beserta jam masuk dan pulang, status absensi (tepat waktu atau terlambat), lokasi Anda terhadap rumah sakit, dan menu cepat. Bagian bawah menampilkan ringkasan bulan berjalan: tepat waktu, terlambat, izin/sakit, dan alpa.",
            "Home shows a greeting, today's shift with check-in and check-out times, your attendance status (on time or late), your location relative to the hospital, and shortcuts. Below is the current month's summary: on time, late, leave/sick leave and absent.",
          )}</p>${h.table(L(["Bar navigasi bawah", "Fungsi"], ["Bottom bar", "Purpose"]), [
            [h.ui("Beranda"), L("Halaman utama.", "Main page.")],
            [h.ui("Shift"), L("Kalender jadwal dan riwayat absensi.", "Schedule calendar and attendance history.")],
            [L("Tombol scan (tengah)", "Scan button (centre)"), L("Mulai check in / check out.", "Start check-in / check-out.")],
            [h.ui("Pengajuan"), L("Izin, sakit, dan tukar shift.", "Leave, sick leave and shift swaps.")],
            [h.ui("Profil"), L("Akun, notifikasi, tema, bantuan, keluar.", "Account, notifications, theme, help, sign out.")],
          ])}`,
        },
        {
          id: "staff-enroll",
          title: L("Registrasi wajah", "Face enrolment"),
          html: `<p>${L(
            "Sebelum absen pertama kali, wajah Anda harus didaftarkan. Aplikasi akan mengarahkan ke halaman registrasi secara otomatis.",
            "Before your first check-in, your face must be enrolled. The app takes you to the enrolment page automatically.",
          )}</p>${h.steps(
            L(
              ["Cari tempat terang, lepaskan masker dan kacamata gelap.", "Pegang ponsel sejajar wajah, sekitar satu lengan.", "Ikuti petunjuk di layar: lihat lurus, lalu tolehkan kepala sesuai arahan.", "Tunggu hingga muncul pesan berhasil. Template wajah tersimpan di server."],
              ["Find a well-lit place; remove masks and dark glasses.", "Hold the phone level with your face, about an arm's length away.", "Follow the on-screen guidance: look straight, then turn your head as instructed.", "Wait for the success message. Your face template is stored on the server."],
            ),
          )}${h.note("info", "Info", L("Bila wajah Anda banyak berubah (mis. kacamata baru, potongan rambut), gunakan " + h.ui("Pengaturan akun › Data wajah presensi") + " untuk memindai ulang. Admin SDM juga dapat mereset data wajah.", "If your appearance changes a lot (new glasses, haircut), use " + h.ui("Pengaturan akun › Data wajah presensi") + " to re-scan. The HR Admin can also reset face data."))}`,
        },
        {
          id: "staff-checkin",
          title: L("Check in dan check out", "Checking in and out"),
          html: `${h.phones([
            ["staff-attendance", L("Langkah 1: lokasi diperiksa.", "Step 1: location check.")],
            ["staff-face", L("Langkah 2: verifikasi wajah (gambar kamera diburamkan pada contoh).", "Step 2: face verification (camera image blurred in this example).")],
          ])}${h.steps(
            L(
              ["Ketuk tombol scan di tengah bar bawah. Tombol hanya aktif di dalam jendela absen shift Anda.", "Periksa peta: titik Anda harus berada di dalam lingkaran lokasi rumah sakit. Ketuk ikon perbarui lokasi bila perlu.", "Ikuti petunjuk kamera (jarak, cahaya, tolehan kepala). Jangan menutup aplikasi selama proses.", "Hasil tampil dalam beberapa detik: berhasil (dengan jam dan status) atau alasan penolakan."],
              ["Tap the scan button in the middle of the bottom bar. It is only active within your shift's check-in window.", "Check the map: your dot must be inside the hospital circle. Tap the refresh-location icon if needed.", "Follow the camera guidance (distance, light, head turn). Do not close the app during the process.", "The result appears within seconds: success (with time and status) or the rejection reason."],
            ),
          )}${h.table(L(["Pesan penolakan", "Penyebab dan solusi"], ["Rejection", "Cause and fix"]), [
            [L("Di luar jendela absen", "Outside the check-in window"), L("Belum waktunya / sudah lewat. Lihat jam pada beranda; hubungi Kepala Unit untuk koreksi.", "Too early or too late. See the times on Home; ask your Unit Head for a correction.")],
            [L("Di luar radius lokasi", "Outside the location radius"), L("Mendekat ke gedung, aktifkan GPS akurasi tinggi, perbarui lokasi.", "Move closer to the building, enable high-accuracy GPS, refresh the location.")],
            [L("Lokasi palsu terdeteksi", "Mock location detected"), L("Matikan aplikasi pengubah lokasi / opsi pengembang.", "Turn off location-spoofing apps / developer options.")],
            [L("Wajah tidak cocok / kualitas rendah", "Face mismatch / poor quality"), L("Cari tempat terang, bersihkan kamera, hanya satu wajah di layar, ulangi.", "Find better light, clean the camera, keep one face in view, retry.")],
          ])}${h.note("tip", L("Tips", "Tip"), L("Jangan lupa check out. Aplikasi mengirim pengingat check out bila Anda belum check out mendekati akhir shift.", "Don't forget to check out. The app sends a reminder if you haven't checked out near the end of your shift."))}`,
        },
        {
          id: "staff-shift",
          title: L("Jadwal shift dan riwayat", "Shift schedule and history"),
          html: `${h.phones([["staff-shift", L("Kalender shift bulanan.", "Monthly shift calendar.")]])}<p>${L(
            "Menu " + h.ui("Shift") + " menampilkan kalender bulanan dengan warna per jenis shift, hari libur, dan status absensi tiap tanggal. Geser bulan dengan tombol panah. Ketuk tanggal untuk melihat detail jam masuk, pulang, dan keterlambatan. Rekap bulanan dapat diekspor ke PDF atau Excel.",
            "The " + h.ui("Shift") + " menu shows a monthly calendar coloured by shift type, with holidays and each day's attendance status. Change month with the arrows. Tap a date for check-in/out times and lateness. The monthly summary can be exported to PDF or Excel.",
          )}</p>${h.note("info", "Info", L("Jadwal bulan berikutnya tampil setelah diterbitkan Kepala Unit (batas terbit setiap tanggal 25).", "Next month's schedule appears once your Unit Head publishes it (the deadline is the 25th of each month)."))}`,
        },
        {
          id: "staff-requests",
          title: L("Pengajuan izin dan sakit", "Leave and sick-leave requests"),
          html: `${h.phones([["staff-requests", L("Daftar pengajuan dan statusnya.", "Requests and their status.")]])}${h.steps(
            L(
              ["Buka " + h.ui("Pengajuan") + " lalu ketuk tombol tambah.", "Pilih " + h.ui("Izin") + " atau " + h.ui("Sakit") + ".", "Isi tanggal mulai dan selesai serta alasan yang jelas.", "Untuk sakit, lampirkan foto/PDF SKD (maksimal 8 MB).", "Kirim. Kepala Unit menerima notifikasi; Anda diberi tahu saat diputuskan."],
              ["Open " + h.ui("Pengajuan") + " (requests) and tap the add button.", "Choose " + h.ui("Izin") + " (leave) or " + h.ui("Sakit") + " (sick leave).", "Fill in the start and end dates and a clear reason.", "For sick leave, attach a photo/PDF of the doctor's note (max 8 MB).", "Submit. Your Unit Head is notified; you are notified when it is decided."],
            ),
          )}<p>${L(
            "Pengajuan yang masih menunggu dapat dibatalkan dari detailnya. Gunakan " + h.ui("Filter") + " untuk menyaring jenis dan status. Tanggal yang sudah ada absensinya tidak dapat diajukan izin.",
            "Pending requests can be cancelled from their details. Use " + h.ui("Filter") + " to filter by type and status. Dates that already have attendance cannot be requested as leave.",
          )}</p>`,
        },
        {
          id: "staff-swap",
          title: L("Tukar shift", "Shift swaps"),
          html: `<p>${L(
            "Tukar shift dilakukan dengan rekan satu unit. Pada tanggal yang sama, Anda dan rekan bertukar jenis shift; pada tanggal berbeda, rekan menggantikan shift Anda dan Anda menggantikan shift rekan di tanggal tujuan.",
            "Shift swaps are made with a colleague in the same unit. On the same date you exchange shift types; on different dates your colleague covers your shift and you cover theirs on the target date.",
          )}</p>${h.steps(
            L(
              ["Buka " + h.ui("Pengajuan") + " › tambah › " + h.ui("Tukar shift") + ".", "Pilih tanggal shift Anda dan rekan pengganti (daftar hanya berisi rekan yang memenuhi syarat).", "Isi alasan lalu kirim. Rekan diberi tahu, dan Kepala Unit memutuskan.", "Setelah disetujui, jadwal kedua karyawan berubah otomatis."],
              ["Open " + h.ui("Pengajuan") + " › add › " + h.ui("Tukar shift") + " (shift swap).", "Choose your shift date and the colleague (only eligible colleagues are listed).", "Give a reason and submit. The colleague is informed and the Unit Head decides.", "Once approved, both schedules change automatically."],
            ),
          )}`,
        },
        {
          id: "staff-notif-docs",
          title: L("Notifikasi dan dokumen", "Notifications and documents"),
          html: `${h.phones([
            ["staff-notifications", L("Kotak notifikasi.", "Notification inbox.")],
            ["staff-documents", L("Dokumen perusahaan dan pribadi.", "Company and personal documents.")],
          ])}<p>${L(
            "Notifikasi berisi keputusan pengajuan, perubahan jadwal, pengingat check out, dan dokumen baru, dikelompokkan per tanggal. Menu " + h.ui("Dokumen") + " berisi folder perusahaan yang ditujukan untuk unit atau jenis kepegawaian Anda (mis. SOP, formulir, materi orientasi) serta file pribadi Anda per kategori (identitas, kontrak, STR/SIP, dll.). Dokumen dapat dibuka langsung atau diunduh.",
            "Notifications cover request decisions, schedule changes, check-out reminders and new documents, grouped by date. The " + h.ui("Dokumen") + " menu holds company folders targeted to your unit or employment type (e.g. SOPs, forms, orientation material) and your personal files by category (ID, contract, licences, etc.). Documents open in place or can be downloaded.",
          )}</p>`,
        },
        {
          id: "staff-profile",
          title: L("Profil dan akun", "Profile and account"),
          html: `${h.phones([
            ["staff-profile", L("Profil: notifikasi, tema, bantuan, versi, keluar, dan footer hak cipta.", "Profile: notifications, theme, help, version, sign out and copyright footer.")],
            ["staff-account", L("Pengaturan akun.", "Account settings.")],
          ])}${h.table(L(["Menu", "Fungsi"], ["Menu", "Purpose"]), [
            [h.ui("Foto profil"), L("Ambil foto atau pilih dari galeri; dapat dihapus.", "Take or choose a photo; can be removed.")],
            [h.ui("Pengaturan akun"), L("Lihat NIK, nama, unit; ubah email dan nomor HP (WhatsApp); ganti kata sandi; pindai ulang wajah.", "View employee ID, name, unit; change email and phone (WhatsApp); change password; re-scan face.")],
            [h.ui("Dokumen"), L("Folder perusahaan dan file pribadi.", "Company folders and personal files.")],
            [h.ui("Notifikasi push"), L("Aktifkan atau matikan notifikasi push di perangkat ini.", "Turn push notifications on or off for this device.")],
            [h.ui("Tema"), L("Sistem, terang, atau gelap.", "System, light or dark.")],
            [h.ui("Helpdesk"), L("Hubungi Admin SDM melalui WhatsApp atau email.", "Contact the HR Admin via WhatsApp or email.")],
            [h.ui("Versi aplikasi"), L("Nomor versi aplikasi yang terpasang.", "The installed app version.")],
            [h.ui("Keluar"), L("Mengakhiri sesi dan menghentikan notifikasi akun ini di perangkat.", "Ends the session and stops this account's notifications on the device.")],
          ])}`,
        },
      ],
    },

    // ================================================================ 5
    {
      id: "head",
      title: L("Panduan Kepala Unit", "Unit Head Guide"),
      intro: L("Memantau unit, memutuskan pengajuan, menyusun jadwal, dan mengoreksi absensi.", "Monitoring units, deciding requests, building schedules and correcting attendance."),
      sections: [
        {
          id: "head-dashboard",
          title: L("Dashboard unit", "Unit dashboard"),
          html: `${h.fig("head-dashboard", L("Dashboard Kepala Unit: data hanya untuk unit yang dipimpin.", "Unit Head dashboard: data limited to the units they lead."))}<p>${L(
            "Dashboard menampilkan jumlah karyawan hadir, terlambat, belum hadir, izin, dan sakit hari ini, status per unit, daftar " + h.ui("Perlu perhatian") + " (pengajuan menunggu, karyawan belum check in), serta status jadwal bulan depan. Kepala Unit yang memimpin beberapa unit dapat memilih unit di sidebar; pilihan " + h.ui("Semua unit") + " berarti semua unit yang dipimpinnya.",
            "The dashboard shows today's present, late, not-yet-present, leave and sick counts, status per unit, the " + h.ui("Perlu perhatian") + " (needs attention) list — pending requests, staff not checked in — and next month's schedule status. Unit Heads leading several units can pick a unit in the sidebar; " + h.ui("Semua unit") + " means all units they lead.",
          )}</p>`,
        },
        {
          id: "head-attendance",
          title: L("Memantau dan mengoreksi absensi", "Monitoring and correcting attendance"),
          html: `${h.fig("admin-attendance", L("Menu Absensi: harian atau rentang tanggal dengan filter status.", "Attendance menu: daily or date range with status filters."))}<p>${L(
            "Menu " + h.ui("Absensi") + " menampilkan absensi harian atau rentang tanggal: jam masuk dan pulang, keterlambatan, jarak dari lokasi, dan skor kecocokan wajah. Klik baris untuk melihat foto verifikasi dan riwayat percobaan.",
            "The " + h.ui("Absensi") + " (attendance) menu shows daily or date-range attendance: check-in/out times, lateness, distance from the site and face-match score. Click a row to see the verification photo and attempt history.",
          )}</p><h3>${L("Koreksi absensi", "Correcting attendance")}</h3>${h.steps(
            L(
              ["Buka detail absensi karyawan pada tanggal yang dimaksud.", "Pilih koreksi, isi jam masuk/pulang yang benar.", "Tuliskan alasan koreksi (wajib), lalu simpan."],
              ["Open the staff member's attendance for that date.", "Choose correction and enter the correct check-in/out times.", "Enter the reason (required) and save."],
            ),
          )}${h.note("warn", L("Perhatian", "Caution"), L("Koreksi hanya untuk tanggal dalam 62 hari terakhir, hanya oleh Kepala Unit, dan setiap koreksi tercatat di log audit beserta nama pengoreksi.", "Corrections are limited to the last 62 days, can only be made by Unit Heads, and every correction is audited with the corrector's name."))}`,
        },
        {
          id: "head-requests",
          title: L("Memutuskan pengajuan", "Deciding requests"),
          html: `${h.fig("head-requests", L("Daftar pengajuan menunggu keputusan.", "Requests waiting for a decision."))}${h.steps(
            L(
              ["Buka " + h.ui("Pengajuan") + ". Badge merah di sidebar menunjukkan jumlah yang menunggu.", "Klik pengajuan untuk melihat detail, lampiran SKD, dan dampaknya ke jadwal.", "Pilih " + h.ui("Setujui") + " atau " + h.ui("Tolak") + " (alasan wajib untuk penolakan).", "Untuk banyak pengajuan sekaligus, centang beberapa baris lalu gunakan aksi massal."],
              ["Open " + h.ui("Pengajuan") + ". The red badge in the sidebar shows how many are waiting.", "Click a request for its details, sick note and effect on the schedule.", "Choose " + h.ui("Setujui") + " (approve) or " + h.ui("Tolak") + " (reject; a reason is required).", "For many requests at once, tick several rows and use the bulk action."],
            ),
          )}${h.fig("admin-request-detail", L("Detail pengajuan.", "Request details."))}`,
        },
        {
          id: "head-schedule",
          title: L("Menyusun dan menerbitkan jadwal", "Building and publishing schedules"),
          html: `${h.fig("head-schedule", L("Menu Jadwal / Shift.", "Schedule / Shift menu."))}<p>${L(
            "Jadwal disusun per bulan. Gunakan pola berulang agar cepat: pilih karyawan, pola (mis. Pagi–Pagi–Siang–Siang–Malam–Libur–Libur), tanggal mulai, dan batas tanggal. Sel jadwal juga dapat diubah satu per satu. Tanggal yang sudah memiliki absensi, izin yang disetujui, atau tukar shift dilindungi agar tidak tertimpa.",
            "Schedules are built per month. Repeating patterns make it fast: choose staff, a pattern (e.g. Pagi–Pagi–Siang–Siang–Malam–off–off), a start date and an end date. Cells can also be edited one by one. Dates that already have attendance, approved leave or swaps are protected from being overwritten.",
          )}</p>${h.steps(
            L(
              ["Pilih bulan dan unit.", "Gunakan " + h.ui("Atur jadwal") + " untuk mengisi dengan pola, atau klik sel untuk mengubah satu tanggal.", "Periksa ringkasan jumlah shift per karyawan.", "Klik " + h.ui("Terbitkan") + " sebelum tanggal 25. Karyawan diberi tahu dan jadwal tampil di aplikasi mereka."],
              ["Choose the month and unit.", "Use " + h.ui("Atur jadwal") + " (assign schedule) to fill with a pattern, or click a cell to change one date.", "Review the shift count per staff member.", "Click " + h.ui("Terbitkan") + " (publish) before the 25th. Staff are notified and the schedule appears in their app."],
            ),
          )}${h.note("info", "Info", L("Jadwal juga dapat diekspor ke Excel, diedit, lalu diimpor kembali. Dashboard Admin SDM menampilkan unit yang belum menerbitkan jadwal.", "Schedules can also be exported to Excel, edited and imported again. The HR Admin dashboard lists units that haven't published yet."))}`,
        },
        {
          id: "head-notif",
          title: L("Pengaturan notifikasi", "Notification settings"),
          html: `${h.fig("head-settings-notif", L("Kepala Unit memilih jenis notifikasi yang ingin diterima.", "Unit Heads choose which notifications to receive."))}<p>${L(
            "Di " + h.ui("Pengaturan › Notifikasi") + ", Kepala Unit memilih notifikasi yang diterima: pengajuan baru, tukar shift, pengingat jadwal, dan absensi. Menu " + h.ui("Karyawan") + " dan " + h.ui("Laporan") + " untuk Kepala Unit bekerja seperti pada Bab 6, terbatas pada unit yang dipimpin.",
            "In " + h.ui("Pengaturan › Notifikasi") + " (Settings › Notifications), Unit Heads choose what they receive: new requests, shift swaps, schedule reminders and attendance. The " + h.ui("Karyawan") + " (staff) and " + h.ui("Laporan") + " (reports) menus work as described in Chapter 6, limited to the units they lead.",
          )}</p>`,
        },
      ],
    },

    // ================================================================ 6
    {
      id: "hr",
      title: L("Panduan Admin SDM", "HR Admin Guide"),
      intro: L("Seluruh fitur dasbor: karyawan, unit, admin, laporan, dokumen, dan pengaturan.", "Every dashboard feature: staff, units, admins, reports, documents and settings."),
      sections: [
        {
          id: "hr-layout",
          title: L("Tata letak dasbor", "Dashboard layout"),
          html: `${h.fig("admin-dashboard", L("Dashboard Admin SDM.", "HR Admin dashboard."))}${h.table(L(["Bagian", "Fungsi"], ["Area", "Purpose"]), [
            [L("Sidebar kiri", "Left sidebar"), L("Pilihan unit, menu utama, dan menu administrasi. Tombol ☰ mengecilkan/melebarkan sidebar.", "Unit filter, main menu and administration menu. The ☰ button collapses/expands it.")],
            [L("Pencarian", "Search"), L("Cari karyawan, NIK, pengajuan, atau halaman. Pintasan " + h.kbd("Ctrl") + " + " + h.kbd("K") + ".", "Find staff, IDs, requests or pages. Shortcut " + h.kbd("Ctrl") + " + " + h.kbd("K") + ".")],
            [L("Ikon buku (Petunjuk)", "Book icon (Help)"), L("Membuka panduan ini (PDF) di tab baru, dalam bahasa Indonesia atau Inggris.", "Opens this manual (PDF) in a new tab, in Indonesian or English.")],
            [L("Ikon lonceng", "Bell icon"), L("Notifikasi terbaru; tandai semua dibaca.", "Latest notifications; mark all as read.")],
            [L("Menu akun", "Account menu"), L("Profil, tema (sistem/terang/gelap), keluar.", "Profile, theme (system/light/dark), sign out.")],
            [L("Footer", "Footer"), L("Hak cipta © RS Awal Bros Botania dan tautan pengembang BTC-M Dev di akhir setiap halaman.", "© RS Awal Bros Botania and the BTC-M Dev developer link at the end of every page.")],
          ])}${h.fig("admin-help-menu", L("Menu Petunjuk: pilih bahasa panduan.", "Help menu: choose the manual language."))}
          <div class="cards">${[
            ["admin-notifications", L("Notifikasi", "Notifications")],
            ["admin-account-menu", L("Menu akun", "Account menu")],
          ]
            .map(([n, t]) => `<div class="card"><div class="card-t">${t}</div>${h.fig(n, t)}</div>`)
            .join("")}</div>
          ${h.phones([
            ["admin-mobile", L("Dasbor di ponsel.", "Dashboard on a phone.")],
            ["admin-mobile-menu", L("Menu sebagai laci.", "Menu as a drawer.")],
          ])}`,
        },
        {
          id: "hr-staff",
          title: L("Kelola karyawan", "Managing staff"),
          html: `${h.fig("admin-staff", L("Daftar karyawan dengan filter unit, jenis kepegawaian, dan status.", "Staff list filtered by unit, employment type and status."))}<h3>${L("Menambah karyawan", "Adding staff")}</h3>${h.steps(
            L(
              ["Buka " + h.ui("Karyawan") + " › " + h.ui("Tambah") + ".", "Isi NIK (angka), nama, email, nomor HP, unit, jenis kepegawaian (magang/outsourcing/tetap), institusi atau vendor, dan tanggal mulai.", "Simpan. Kata sandi awal dibuat otomatis dan dikirim ke email karyawan (bila SMTP aktif) atau ditampilkan sekali untuk Anda sampaikan.", "Karyawan wajib mengganti kata sandi dan mendaftarkan wajah saat pertama masuk."],
              ["Open " + h.ui("Karyawan") + " › " + h.ui("Tambah") + " (add).", "Enter the employee ID (digits), name, email, phone, unit, employment type (intern/outsourced/permanent), institution or vendor and start date.", "Save. An initial password is generated and emailed (when SMTP is set up) or shown once for you to pass on.", "The staff member must change the password and enrol their face at first sign-in."],
            ),
          )}<h3>${L("Impor dan ekspor Excel", "Excel import and export")}</h3><p>${L(
            "Unduh templat, isi satu karyawan per baris, lalu impor. Setiap baris divalidasi; baris yang salah ditampilkan beserta alasannya tanpa membatalkan baris lain. Daftar karyawan juga dapat diekspor ke Excel.",
            "Download the template, fill one staff member per row and import it. Every row is validated; invalid rows are listed with the reason without cancelling the others. The staff list can also be exported to Excel.",
          )}</p><h3>${L("Detail dan aksi karyawan", "Staff details and actions")}</h3>${h.fig("admin-staff-detail", L("Detail karyawan: profil, rekap absensi, jadwal, pengajuan, dan file.", "Staff details: profile, attendance summary, schedule, requests and files."))}${h.table(L(["Aksi", "Keterangan"], ["Action", "Details"]), [
            [L("Ubah data", "Edit"), L("Nama, kontak, unit, jenis kepegawaian, periode.", "Name, contact, unit, employment type, period.")],
            [L("Reset kata sandi", "Reset password"), L("Satu atau banyak karyawan sekaligus; sesi lama berakhir.", "Single or bulk; old sessions end.")],
            [L("Reset wajah", "Reset face"), L("Menghapus template; karyawan mendaftar ulang saat absen berikutnya.", "Deletes the template; the staff member re-enrols at the next check-in.")],
            [L("Nonaktifkan", "Deactivate"), L("Akun tidak dapat masuk; data dan riwayat tetap tersimpan. Dapat diaktifkan kembali.", "The account cannot sign in; data and history are kept. Can be reactivated.")],
          ])}`,
        },
        {
          id: "hr-requests",
          title: L("Pengajuan", "Requests"),
          html: `${h.fig("admin-requests", L("Semua pengajuan izin, sakit, dan tukar shift.", "All leave, sick-leave and shift-swap requests."))}<p>${L(
            "Admin SDM melihat pengajuan semua unit. Pengajuan dari unit tanpa Kepala Unit, atau yang tertunda lebih dari 48 jam (dapat diubah), dapat diputuskan oleh Admin SDM. Gunakan filter jenis, status, unit, dan tanggal.",
            "The HR Admin sees requests from every unit. Requests from units without a head, or waiting longer than 48 hours (configurable), can be decided by the HR Admin. Filter by type, status, unit and date.",
          )}</p>`,
        },
        {
          id: "hr-schedule",
          title: L("Jadwal, jenis shift, dan pola", "Schedules, shift types and patterns"),
          html: `${h.fig("admin-schedule", L("Ringkasan jadwal semua unit.", "Schedule overview for all units."))}${h.fig("admin-settings-shift", L("Pengaturan › Jam shift: jenis shift dan jendela absen.", "Settings › Shift hours: shift types and check-in windows."))}<p>${L(
            "Di " + h.ui("Pengaturan › Jam shift") + ", Admin SDM mengelola jenis shift (nama, jam mulai, jam selesai, warna) dan jendela absen. Shift yang jam selesainya lebih awal dari jam mulai dianggap melewati tengah malam. Di " + h.ui("Pengaturan › Pola jadwal") + ", Admin SDM membuat pola global yang dapat dipakai semua unit; Kepala Unit dapat membuat pola khusus unitnya.",
            "In " + h.ui("Pengaturan › Jam shift") + " (shift hours) the HR Admin manages shift types (name, start, end, colour) and check-in windows. A shift whose end is earlier than its start runs past midnight. In " + h.ui("Pengaturan › Pola jadwal") + " (schedule patterns) the HR Admin creates global patterns for every unit; Unit Heads can add patterns for their own unit.",
          )}</p>${h.fig("admin-settings-pattern", L("Pola jadwal.", "Schedule patterns."))}`,
        },
        {
          id: "hr-reports",
          title: L("Laporan dan ekspor", "Reports and exports"),
          html: `${h.fig("admin-reports", L("Menu Laporan.", "Reports menu."))}<p>${L(
            "Laporan tersedia untuk absensi, pengajuan, jadwal, dan karyawan, per minggu atau per bulan, per unit atau semua unit. Unduh sebagai Excel atau PDF. Riwayat ekspor menyimpan file yang pernah dibuat sehingga dapat diunduh ulang.",
            "Reports cover attendance, requests, schedules and staff, weekly or monthly, per unit or for all units. Download as Excel or PDF. Export history keeps generated files so they can be downloaded again.",
          )}</p>`,
        },
        {
          id: "hr-documents",
          title: L("Dokumen", "Documents"),
          html: `${h.fig("admin-documents", L("Dokumen: folder perusahaan dan file karyawan.", "Documents: company folders and staff files."))}${h.table(L(["Fitur", "Keterangan"], ["Feature", "Details"]), [
            [L("Folder perusahaan", "Company folders"), L("Penerima diatur per unit dan jenis kepegawaian (kosong = semua karyawan). Tanggal tayang opsional; notifikasi dikirim saat folder tayang.", "Recipients by unit and employment type (empty = everyone). Optional publish date; staff are notified when it goes live.")],
            [L("Pengingat", "Reminders"), L("Pengingat sekali pada tanggal tertentu dengan pesan khusus.", "A one-off reminder on a given date with a custom message.")],
            [L("File karyawan", "Staff files"), L("File pribadi per karyawan dikelompokkan per kategori (Identitas, Kontrak, STR/SIP, dll.). Kategori dikelola Admin SDM.", "Personal files per staff member grouped by category (ID, contract, licences, etc.). Categories are managed by the HR Admin.")],
            [L("Format", "Formats"), L("PDF, JPG, PNG, WEBP, DOCX, XLSX, PPTX; maksimal 10 MB per file, 10 file per unggahan. Isi file diperiksa, bukan hanya namanya.", "PDF, JPG, PNG, WEBP, DOCX, XLSX, PPTX; max 10 MB per file, 10 files per upload. File content is checked, not just the name.")],
            [L("Rekap & ekspor", "Summary & export"), L("Rekap kelengkapan file per karyawan (Excel) dan ekspor ZIP.", "File-completeness summary per staff member (Excel) and ZIP export.")],
          ])}${h.fig("admin-document-folder", L("Isi folder perusahaan.", "Inside a company folder."))}`,
        },
        {
          id: "hr-units-admins",
          title: L("Kelola unit dan admin", "Managing units and admins"),
          html: `${h.fig("admin-units", L("Kelola Unit.", "Manage Units."))}<p>${L(
            "Satu unit dapat memiliki beberapa Kepala Unit, dan satu Kepala Unit dapat memimpin beberapa unit. Unit yang masih memiliki karyawan tidak dapat dihapus. Di " + h.ui("Kelola Admin") + ", Admin SDM membuat akun Admin SDM dan Kepala Unit, menetapkan unit yang dipimpin, mereset kata sandi, dan menonaktifkan akun.",
            "A unit can have several Unit Heads, and a Unit Head can lead several units. Units that still have staff cannot be deleted. In " + h.ui("Kelola Admin") + " (manage admins), the HR Admin creates HR Admin and Unit Head accounts, assigns the units they lead, resets passwords and deactivates accounts.",
          )}</p>${h.fig("admin-admins", L("Kelola Admin.", "Manage Admins."))}`,
        },
        {
          id: "hr-settings",
          title: L("Pengaturan sistem", "System settings"),
          html: `${h.fig("admin-settings-location", L("Pengaturan › Lokasi presensi: titik dan radius pada peta.", "Settings › Attendance location: point and radius on the map."))}${h.table(L(["Bagian", "Isi"], ["Section", "Contents"]), [
            [h.ui("Lokasi presensi"), L("Nama, alamat, titik koordinat (klik peta atau " + h.ui("Pakai lokasi saya") + "), dan radius absen.", "Name, address, coordinates (click the map or " + h.ui("Pakai lokasi saya") + ") and the check-in radius.")],
            [h.ui("Jam shift"), L("Jenis shift dan jendela check in/out.", "Shift types and check-in/out windows.")],
            [h.ui("Pola jadwal"), L("Pola berulang global.", "Global repeating patterns.")],
            [h.ui("Hari libur"), L("Libur nasional, cuti bersama, dan libur rumah sakit per tahun.", "National holidays, collective leave and hospital holidays per year.")],
            [h.ui("Kontak bantuan"), L("Nomor WhatsApp dan email bantuan yang tampil di aplikasi.", "Helpdesk WhatsApp number and email shown in the apps.")],
            [h.ui("Email (SMTP)"), L("Server email untuk kata sandi, kredensial, dan notifikasi; tombol uji kirim.", "Mail server for passwords, credentials and notifications; send-test button.")],
            [L("Aturan", "Rules"), L("Batas terbit jadwal (tanggal), jam eskalasi pengajuan, dan keputusan unit tanpa kepala.", "Schedule publish deadline (day of month), request escalation hours and decisions for units without a head.")],
          ])}${h.fig("admin-settings-holiday", L("Hari libur.", "Holidays."))}${h.fig("admin-settings-smtp", L("Pengaturan email (SMTP).", "Email (SMTP) settings."))}${h.note("danger", L("Penting", "Important"), L("Perubahan lokasi dan jendela absen langsung berlaku untuk semua karyawan. Ubah di luar jam pergantian shift dan informasikan ke Kepala Unit.", "Changes to the location and check-in windows apply to every staff member immediately. Change them outside shift handovers and inform the Unit Heads."))}`,
        },
      ],
    },

    // ================================================================ 7
    {
      id: "ops",
      title: L("Pemeliharaan Sistem", "System Maintenance"),
      intro: L("Pemasangan, konfigurasi, pembaruan, pencadangan, dan pemantauan untuk tim TI.", "Installation, configuration, updates, backups and monitoring for the IT team."),
      sections: [
        {
          id: "ops-layout",
          title: L("Susunan hosting", "Hosting layout"),
          html: `<p>${L(
            "Backend dan frontend berdiri sendiri. Frontend adalah file statis; peramban memanggil backend langsung di alamat <code>API_URL</code> yang ditanam saat build.",
            "The backend and frontend are independent. The frontend is static files; the browser calls the backend directly at the <code>API_URL</code> baked in at build time.",
          )}</p>${h.table(L(["Susunan", "Frontend", "Backend", "Catatan"], ["Layout", "Frontend", "Backend", "Notes"]), [
            [L("Subdomain terpisah (disarankan)", "Separate subdomains (recommended)"), "abita.domain.com", "abita-api.domain.com", "<code>COOKIE_SAMESITE=lax</code>"],
            [L("Satu domain", "Single domain"), "domain.com/staff, /admin", "domain.com/api", "<code>COOKIE_SAMESITE=lax</code>"],
            [L("Domain berbeda", "Different domains"), "abita.com", "api-lain.net", L("<code>COOKIE_SAMESITE=none</code>; Safari/iPhone sering memblokir", "<code>COOKIE_SAMESITE=none</code>; Safari/iPhone often blocks it")],
          ])}${h.note("danger", L("Penting: domain induk yang sama", "Important: the same parent domain"), L(
            "Frontend dan API harus berada di bawah <b>domain induk yang sama</b>. Akhiran seperti <code>.my.id</code>, <code>.co.id</code>, dan <code>.web.id</code> adalah <i>public suffix</i>: <code>abita.a.my.id</code> dan <code>abita-api.b.my.id</code> dianggap <b>dua situs berbeda</b>. Akibatnya cookie sesi ditolak peramban dan pengguna langsung keluar lagi setelah masuk (\"Tidak bisa memuat akun\").",
            "The frontend and API must share the <b>same parent domain</b>. Suffixes such as <code>.my.id</code>, <code>.co.id</code> and <code>.web.id</code> are <i>public suffixes</i>: <code>abita.a.my.id</code> and <code>abita-api.b.my.id</code> count as <b>two different sites</b>. The browser then rejects the session cookie and users are signed out right after signing in (\"Tidak bisa memuat akun\").",
          ))}`,
        },
        {
          id: "ops-install",
          title: L("Pemasangan di cPanel", "Installing on cPanel"),
          html: `<p>${L("Syarat: Setup Node.js App (CloudLinux) dengan Node.js 20 atau 22, SSL aktif, RAM ≥ 1 GB, Linux 64-bit glibc ≥ 2.28.", "Requirements: Setup Node.js App (CloudLinux) with Node.js 20 or 22, SSL, RAM ≥ 1 GB, 64-bit Linux with glibc ≥ 2.28.")}</p><h3>Backend</h3>${h.steps(
            L(
              ["Di komputer pengembang: <code>cd backend</code> lalu <code>npm run build:cpanel</code>. Hasil: <code>deploy/cpanel/abita-api.zip</code> dan <code>database.sql</code>.", "cPanel › MySQL Database Wizard: buat database dan user (ALL PRIVILEGES), lalu impor <code>database.sql</code> lewat phpMyAdmin.", "Buat subdomain API, unggah dan ekstrak zip ke folder <code>abita-api</code> di luar <code>public_html</code>.", "Salin <code>.env.example</code> menjadi <code>.env</code>, isi <code>DATABASE_URL</code> dan <code>PUBLIC_APP_URL</code>.", "Setup Node.js App › Create: Node 22, Production, root <code>abita-api</code>, startup <code>app.js</code> › Run NPM Install › Restart.", "Periksa <code>https://abita-api.domain.com/api/v1/health</code> → <code>\"status\":\"ok\"</code>."],
              ["On a developer machine: <code>cd backend</code>, then <code>npm run build:cpanel</code>. Output: <code>deploy/cpanel/abita-api.zip</code> and <code>database.sql</code>.", "cPanel › MySQL Database Wizard: create a database and user (ALL PRIVILEGES), then import <code>database.sql</code> in phpMyAdmin.", "Create the API subdomain; upload and extract the zip into an <code>abita-api</code> folder outside <code>public_html</code>.", "Copy <code>.env.example</code> to <code>.env</code> and set <code>DATABASE_URL</code> and <code>PUBLIC_APP_URL</code>.", "Setup Node.js App › Create: Node 22, Production, root <code>abita-api</code>, startup <code>app.js</code> › Run NPM Install › Restart.", "Check <code>https://abita-api.domain.com/api/v1/health</code> → <code>\"status\":\"ok\"</code>."],
            ),
          )}<h3>Frontend</h3>${h.steps(
            L(
              ["Isi <code>API_URL=https://abita-api.domain.com</code> di <code>frontend/.env.production</code>.", "<code>cd frontend</code> lalu <code>npm run build:cpanel</code>.", "Unggah <code>public_html.zip</code> ke <code>public_html</code> subdomain frontend dan ekstrak (timpa)."],
              ["Set <code>API_URL=https://abita-api.domain.com</code> in <code>frontend/.env.production</code>.", "<code>cd frontend</code>, then <code>npm run build:cpanel</code>.", "Upload <code>public_html.zip</code> to the frontend subdomain's <code>public_html</code> and extract (overwrite)."],
            ),
          )}<h3>${L("Cron agar API tidak tidur", "Cron to keep the API awake")}</h3>${h.code("*/5 * * * *  curl -fsS https://abita-api.domain.com/api/v1/health > /dev/null")}`,
        },
        {
          id: "ops-env",
          title: L("Konfigurasi (.env backend)", "Configuration (backend .env)"),
          html: h.table(
            L(["Variabel", "Bawaan", "Fungsi"], ["Variable", "Default", "Purpose"]),
            [
              ["DATABASE_URL", "mysql://root:@127.0.0.1:3306/abita", L("Koneksi MySQL. Karakter khusus pada kata sandi ditulis dengan kode URL (@ → %40).", "MySQL connection. Encode special characters in the password (@ → %40).")],
              ["JWT_SECRET", "—", L("Kunci penandatangan sesi; string acak panjang (wajib diganti di production).", "Session signing key; a long random string (must be changed in production).")],
              ["JWT_TTL_HOURS", "12", L("Masa berlaku sesi dasbor (jam).", "Dashboard session lifetime (hours).")],
              ["SESSION_REMEMBER_DAYS", "30", L("Sesi aplikasi karyawan dengan Ingat saya (hari).", "Staff app session with Remember me (days).")],
              ["PUBLIC_APP_URL", "http://localhost:3000", L("Alamat frontend: tautan email dan origin CORS utama.", "Frontend address: email links and main CORS origin.")],
              ["CORS_ORIGINS", "—", L("Origin frontend tambahan, dipisahkan koma.", "Extra frontend origins, comma-separated.")],
              ["COOKIE_SAMESITE", "lax", L("lax = domain induk sama; none = domain berbeda (HTTPS).", "lax = same parent domain; none = different domains (HTTPS).")],
              ["GOOGLE_CLIENT_ID", "—", L("Client ID OAuth untuk Masuk dengan Google; kosong = tombol disembunyikan.", "OAuth client ID for Sign in with Google; empty = button hidden.")],
              ["API_PORT", "3001", L("Port API.", "API port.")],
              ["TZ_NAME / ORG_NAME", "Asia/Jakarta / RS Awal Bros Botania", L("Zona waktu dan nama organisasi.", "Time zone and organisation name.")],
              ["MATCH_THRESHOLD", "0.50", L("Ambang kecocokan wajah.", "Face match threshold.")],
              ["CONSISTENCY_THRESHOLD", "0.45", L("Ambang konsistensi antarfoto.", "Frame consistency threshold.")],
              ["MIN_FACE_WIDTH / BRIGHTNESS", "0.15 / 40–235", L("Gerbang kualitas foto.", "Photo quality gates.")],
              ["REJECT_MOCK_LOCATION", "true", L("Tolak lokasi palsu.", "Reject mock locations.")],
              ["MAX_ATTACHMENT_MB / MAX_DOCUMENT_MB", "8 / 10", L("Batas ukuran lampiran dan dokumen.", "Attachment and document size limits.")],
              ["API_RATE_PER_MIN / _IP", "300 / 1200", L("Batas permintaan per akun / per IP per menit.", "Request limits per account / per IP per minute.")],
              ["DB_POOL_SIZE", "10", L("Koneksi MySQL per proses.", "MySQL connections per process.")],
              ["API_DOCS", "false", L("Aktifkan Swagger di production.", "Enable Swagger in production.")],
              ["LOG_LEVEL / LOG_REQUESTS / LOG_FORMAT", "info / errors / text", L("Pengaturan log.", "Logging settings.")],
            ],
            "mono",
          ),
        },
        {
          id: "ops-google",
          title: L("Mengaktifkan Masuk dengan Google", "Enabling Sign in with Google"),
          html: `${h.steps(
            L(
              ["Buka Google Cloud Console › APIs &amp; Services › OAuth consent screen; isi nama aplikasi (ABiTA), email dukungan, dan domain.", "Credentials › Create credentials › OAuth client ID › jenis <b>Web application</b>.", "Pada <b>Authorized JavaScript origins</b> tambahkan alamat frontend, mis. <code>https://abita.domain.com</code> (dan <code>http://localhost:3000</code> untuk pengembangan).", "Salin Client ID ke <code>GOOGLE_CLIENT_ID</code> di <code>.env</code> backend, lalu Restart aplikasi Node.", "Buka halaman masuk; tombol " + h.ui("Login dengan Google") + " tampil otomatis tanpa build ulang frontend."],
              ["Open Google Cloud Console › APIs &amp; Services › OAuth consent screen; enter the app name (ABiTA), support email and domain.", "Credentials › Create credentials › OAuth client ID › type <b>Web application</b>.", "Under <b>Authorized JavaScript origins</b> add the frontend address, e.g. <code>https://abita.domain.com</code> (and <code>http://localhost:3000</code> for development).", "Copy the Client ID into <code>GOOGLE_CLIENT_ID</code> in the backend <code>.env</code>, then restart the Node app.", "Open the sign-in page; the " + h.ui("Login dengan Google") + " button appears without rebuilding the frontend."],
            ),
          )}${h.note("info", L("Cara kerja", "How it works"), L(
            "Google mengirim token identitas ke peramban; API memverifikasi tanda tangan token dengan sertifikat publik Google, memeriksa audiens (Client ID), penerbit, masa berlaku, dan bahwa email sudah diverifikasi Google, lalu memasukkan akun ABiTA dengan email yang sama. Tidak ada akun baru yang dibuat otomatis.",
            "Google gives the browser an identity token; the API verifies its signature against Google's public certificates, checks the audience (Client ID), issuer, expiry and that Google verified the email, then signs in the ABiTA account with the same email. No account is created automatically.",
          ))}`,
        },
        {
          id: "ops-update",
          title: L("Pembaruan versi", "Updating"),
          html: h.steps(
            L(
              ["Backend: <code>npm run build:cpanel -- --no-db</code>, unggah <code>abita-api.zip</code> ke folder yang sama, Extract (timpa), Run NPM Install bila dependensi berubah, lalu Restart. Tabel baru dibuat otomatis saat API menyala.", "Frontend: build ulang dan ekstrak <code>public_html.zip</code> (timpa).", "Periksa <code>/api/v1/health</code>, lalu coba masuk di dasbor dan aplikasi karyawan."],
              ["Backend: <code>npm run build:cpanel -- --no-db</code>, upload <code>abita-api.zip</code> to the same folder, Extract (overwrite), Run NPM Install if dependencies changed, then Restart. New tables are created automatically when the API starts.", "Frontend: rebuild and extract <code>public_html.zip</code> (overwrite).", "Check <code>/api/v1/health</code>, then sign in to the dashboard and the staff app."],
            ),
          ) + h.note("tip", L("Tips", "Tip"), L("File <code>.env</code> dan folder <code>storage/</code> tidak pernah tertimpa oleh paket pembaruan.", "The update package never overwrites <code>.env</code> or the <code>storage/</code> folder.")),
        },
        {
          id: "ops-backup",
          title: L("Pencadangan dan pemulihan", "Backup and restore"),
          html: `${h.table(L(["Data", "Lokasi", "Frekuensi disarankan"], ["Data", "Location", "Recommended frequency"]), [
            [L("Basis data", "Database"), L("MySQL (phpMyAdmin › Export, atau cPanel › Backup)", "MySQL (phpMyAdmin › Export, or cPanel › Backup)"), L("Harian", "Daily")],
            [L("File unggahan", "Uploaded files"), L("<code>abita-api/storage/</code> (foto absen, SKD, dokumen, avatar)", "<code>abita-api/storage/</code> (attendance photos, sick notes, documents, avatars)"), L("Harian / mingguan", "Daily / weekly")],
            [L("Konfigurasi", "Configuration"), "<code>abita-api/.env</code>", L("Setiap kali diubah", "Whenever changed")],
          ])}<p>${L(
            "Pemulihan: impor dump basis data ke database kosong, salin kembali folder <code>storage/</code> dan <code>.env</code>, lalu Restart aplikasi Node.",
            "Restore: import the database dump into an empty database, copy back <code>storage/</code> and <code>.env</code>, then restart the Node app.",
          )}</p>${h.note("danger", L("Penting", "Important"), L("Cadangan berisi data pribadi dan data biometrik. Simpan terenkripsi, batasi aksesnya, dan jangan pernah menyimpannya di repositori kode.", "Backups contain personal and biometric data. Store them encrypted, restrict access and never put them in the code repository."))}`,
        },
        {
          id: "ops-monitor",
          title: L("Pemantauan dan log", "Monitoring and logs"),
          html: `${h.table(L(["Sumber", "Isi"], ["Source", "Contents"]), [
            ["<code>GET /api/v1/health</code>", L("Status basis data dan model wajah, versi, uptime. Pantau dengan cron atau layanan uptime.", "Database and face-model status, version, uptime. Watch it with cron or an uptime service.")],
            ["<code>abita-api/stderr.log</code>", L("Galat aplikasi Node di cPanel.", "Node app errors on cPanel.")],
            [L("Log permintaan", "Request log"), L("<code>LOG_REQUESTS=errors</code> mencatat 4xx/5xx dan permintaan lambat; <code>all</code> mencatat semua.", "<code>LOG_REQUESTS=errors</code> logs 4xx/5xx and slow requests; <code>all</code> logs everything.")],
            [L("Log audit", "Audit log"), L("Tabel <code>audit_logs</code>: persetujuan, koreksi, perubahan akun dan pengaturan.", "Table <code>audit_logs</code>: approvals, corrections, account and settings changes.")],
          ])}${h.code(`2026-12-07 07:31:12.552  WARN  [http] POST /api/v1/auth/web-login 401 Unauthorized 4ms ip=10.0.0.12
{"status":"ok","version":"1.0.0","uptime_s":2017342,"checks":{"database":"ok","face_models":"ok"}}`)}`,
        },
        {
          id: "ops-dev",
          title: L("Pengembangan, data contoh, dan pengujian", "Development, sample data and tests"),
          html: h.table(L(["Perintah", "Fungsi"], ["Command", "Purpose"]), [
            ["<code>backend: npm run dev</code>", L("Pemeriksaan lingkungan, MySQL XAMPP, lalu API mode pengembangan di :3001.", "Environment checks, XAMPP MySQL, then the API in watch mode on :3001.")],
            ["<code>frontend: npm run dev</code>", L("Server pengembangan /staff dan /admin di :3000.", "Development server for /staff and /admin on :3000.")],
            ["<code>npm run db:seed:demo</code>", L("Data contoh dan akun uji.", "Sample data and test accounts.")],
            ["<code>npm run db:seed:showcase</code>", L("Data peraga lengkap (±40 karyawan, sebulan absensi) untuk demo dan tangkapan layar; hanya untuk database berakhiran <code>_showcase</code>/<code>_demo</code>.", "Full showcase data (~40 staff, a month of attendance) for demos and screenshots; only for databases ending in <code>_showcase</code>/<code>_demo</code>.")],
            ["<code>npm test</code>", L("38 tes integrasi pada database terpisah <code>abita_test</code>.", "38 integration tests on a separate <code>abita_test</code> database.")],
            ["<code>node docs/manual/capture.mjs</code> · <code>build.mjs</code>", L("Mengambil ulang tangkapan layar dan membangun PDF panduan ini.", "Retake the screenshots and rebuild this manual's PDFs.")],
          ]),
        },
        {
          id: "ops-checklist",
          title: L("Daftar periksa rutin", "Routine checklist"),
          html: h.table(L(["Kapan", "Tugas"], ["When", "Task"]), [
            [L("Harian", "Daily"), L("Pastikan health OK; periksa cadangan berhasil.", "Confirm health is OK; confirm backups succeeded.")],
            [L("Mingguan", "Weekly"), L("Periksa <code>stderr.log</code>; tinjau akun tidak aktif.", "Review <code>stderr.log</code>; review inactive accounts.")],
            [L("Bulanan", "Monthly"), L("Pastikan semua unit menerbitkan jadwal sebelum tanggal 25; perbarui hari libur; uji pemulihan cadangan.", "Make sure every unit publishes before the 25th; update holidays; test a backup restore.")],
            [L("Setiap pergantian tahun", "Each new year"), L("Isi hari libur tahun baru; tinjau akun magang yang periodenya berakhir.", "Enter the new year's holidays; review interns whose period has ended.")],
          ]),
        },
      ],
    },

    // ================================================================ 8
    {
      id: "api",
      title: L("Referensi API", "API Reference"),
      intro: L("Untuk integrasi dan pemecahan masalah teknis.", "For integration and technical troubleshooting."),
      sections: [
        {
          id: "api-basics",
          title: L("Dasar", "Basics"),
          html: `${h.table(L(["Aspek", "Ketentuan"], ["Aspect", "Rule"]), [
            [L("Alamat dasar", "Base URL"), "<code>https://&lt;api&gt;/api/v1</code>"],
            [L("Format", "Format"), L("JSON (UTF-8); unggahan file memakai multipart/form-data.", "JSON (UTF-8); file uploads use multipart/form-data.")],
            [L("Autentikasi", "Authentication"), L("Cookie httpOnly <code>abita_session</code> dari endpoint login. Kirim permintaan dengan <code>credentials: \"include\"</code>.", "httpOnly cookie <code>abita_session</code> from the login endpoints. Send requests with <code>credentials: \"include\"</code>.")],
            ["CORS / CSRF", L("Hanya origin terdaftar (<code>PUBLIC_APP_URL</code>, <code>CORS_ORIGINS</code>). Permintaan yang mengubah data dari origin lain ditolak 403.", "Only registered origins (<code>PUBLIC_APP_URL</code>, <code>CORS_ORIGINS</code>). Data-changing requests from other origins get 403.")],
            [L("Waktu", "Time"), L("Tanggal <code>YYYY-MM-DD</code> (WIB); waktu ISO-8601 UTC.", "Dates <code>YYYY-MM-DD</code> (WIB); timestamps ISO-8601 UTC.")],
            [L("Dokumentasi interaktif", "Interactive docs"), L("Swagger di <code>/api/docs</code> (aktif di pengembangan; di production bila <code>API_DOCS=true</code>).", "Swagger at <code>/api/docs</code> (on in development; in production when <code>API_DOCS=true</code>).")],
          ])}${h.code(`curl -i -c cookie.txt -H "Content-Type: application/json" \\
  -d '{"employee_code":"sdm@example.com","password":"••••••••","remember":true}' \\
  https://abita-api.domain.com/api/v1/auth/web-login
curl -b cookie.txt https://abita-api.domain.com/api/v1/me`)}`,
        },
        {
          id: "api-errors",
          title: L("Kode status dan format galat", "Status codes and errors"),
          html: `${h.code(`{ "detail": "Email atau kata sandi salah." }
{ "detail": [ { "loc": ["body", "password"], "msg": "Required", "type": "invalid_type" } ] }`)}${h.table(L(["Kode", "Arti"], ["Code", "Meaning"]), [
            ["200 / 201 / 204", L("Berhasil.", "Success.")],
            ["401", L("Belum masuk, sesi kedaluwarsa, atau kata sandi telah diganti.", "Not signed in, session expired, or the password was changed.")],
            ["403", L("Peran/unit tidak berhak, akun nonaktif, origin tidak diizinkan, atau wajib ganti kata sandi.", "Role/unit not allowed, inactive account, origin not allowed, or password change required.")],
            ["404", L("Data tidak ditemukan.", "Not found.")],
            ["409 / 422", L("Konflik data atau validasi gagal (lihat <code>detail</code>).", "Data conflict or validation failed (see <code>detail</code>).")],
            ["429", L("Batas laju terlampaui; lihat header <code>Retry-After</code>.", "Rate limit exceeded; see the <code>Retry-After</code> header.")],
            ["500 / 503", L("Galat server / layanan luar (mis. Google) tidak tersedia.", "Server error / external service (e.g. Google) unavailable.")],
          ])}`,
        },
        {
          id: "api-endpoints",
          title: L("Daftar endpoint", "Endpoint list"),
          html: (() => {
            const R = (m, p, who, id, en) => [`<b>${m}</b>`, `<code>${p}</code>`, who, L(id, en)];
            const A = L("Publik", "Public"), S = L("Karyawan", "Staff"), M = L("Dasbor", "Dashboard"), H = "Admin SDM", U = L("Kepala Unit", "Unit Head"), X = L("Semua", "Any");
            const head = L(["Metode", "Path", "Akses", "Fungsi"], ["Method", "Path", "Access", "Purpose"]);
            const group = (title, rows) => `<h3>${title}</h3>${h.table(head, rows, "mono")}`;
            return [
              group(L("Autentikasi & sistem", "Authentication & system"), [
                R("GET", "/health", A, "Status basis data & model wajah", "Database & face-model status"),
                R("GET", "/config", A, "Nama organisasi, kontak bantuan, Google Client ID", "Organisation name, helpdesk, Google client ID"),
                R("POST", "/auth/web-login", A, "Masuk dasbor (email + kata sandi)", "Dashboard sign-in (email + password)"),
                R("POST", "/auth/app-login", A, "Masuk aplikasi karyawan (email/NIK)", "Staff app sign-in (email/ID)"),
                R("POST", "/auth/google-login", A, "Masuk dasbor dengan Google", "Dashboard sign-in with Google"),
                R("POST", "/auth/app-google-login", A, "Masuk aplikasi karyawan dengan Google", "Staff app sign-in with Google"),
                R("POST", "/auth/forgot · /auth/app-forgot", A, "Minta kata sandi sementara", "Request a temporary password"),
                R("POST", "/auth/logout", X, "Keluar", "Sign out"),
                R("GET", "/me", X, "Akun, status hari ini, jumlah notifikasi", "Account, today's status, notification counts"),
                R("GET", "/events", X, "Aliran realtime (SSE)", "Real-time stream (SSE)"),
              ]),
              group(L("Absensi wajah", "Face attendance"), [
                R("POST", "/sessions", S, "Buka sesi (enroll / in / out) + tantangan", "Open a session (enroll / in / out) + challenge"),
                R("POST", "/sessions/:id/submit", S, "Kirim 3 foto + lokasi", "Submit 3 frames + location"),
                R("GET", "/attendance/me", S, "Riwayat absensi sendiri", "Own attendance history"),
              ]),
              group(L("Akun sendiri", "Own account"), [
                R("PUT", "/me/profile", X, "Ubah email / nomor HP / nama", "Update email / phone / name"),
                R("POST · DELETE", "/me/avatar", X, "Unggah / hapus foto profil", "Upload / remove profile photo"),
                R("POST", "/me/password", X, "Ganti kata sandi", "Change password"),
                R("GET", "/me/shifts · /me/summary · /me/recap", S, "Jadwal, ringkasan, rekap (+ /export)", "Schedule, summary, recap (+ /export)"),
                R("GET · POST", "/me/leaves", S, "Daftar / ajukan izin & sakit", "List / submit leave & sick leave"),
                R("POST", "/me/leaves/:id/cancel", S, "Batalkan pengajuan", "Cancel a request"),
                R("GET · POST", "/me/swaps · /me/swap-candidates", S, "Tukar shift & calon rekan", "Shift swaps & eligible colleagues"),
                R("GET · POST", "/me/notifications …", X, "Notifikasi, tandai dibaca", "Notifications, mark read"),
                R("GET · POST", "/me/push …", S, "Langganan Web Push", "Web Push subscription"),
                R("GET", "/me/folders · /me/files · /files/:id", S, "Dokumen yang dapat dibaca", "Readable documents"),
              ]),
              group(L("Dasbor: pemantauan & karyawan", "Dashboard: monitoring & staff"), [
                R("GET", "/admin/dashboard", M, "Ringkasan dashboard", "Dashboard summary"),
                R("GET", "/admin/daily · /daily/:id · /daily/history", M, "Absensi harian & detail", "Daily attendance & details"),
                R("POST", "/admin/attendance/correct", U, "Koreksi absensi", "Correct attendance"),
                R("GET", "/admin/attendance/summary · /days", M, "Rekap rentang tanggal", "Date-range summary"),
                R("GET", "/admin/staff · /staff/:id", M, "Daftar & detail karyawan", "Staff list & details"),
                R("GET · POST · PUT", "/admin/users · /users/:id", M, "Buat & ubah akun", "Create & edit accounts"),
                R("POST", "/admin/users/:id/reset-password · /reset-face", M, "Reset kata sandi / wajah", "Reset password / face"),
                R("POST", "/admin/users/bulk-status · /bulk-reset-password", M, "Aksi massal", "Bulk actions"),
                R("GET · POST", "/admin/staff/export · /template · /import", M, "Ekspor, templat, impor Excel", "Excel export, template, import"),
              ]),
              group(L("Dasbor: pengajuan, jadwal, laporan", "Dashboard: requests, schedules, reports"), [
                R("GET", "/admin/leaves · /swaps (+ /:id)", M, "Daftar & detail pengajuan", "Request list & details"),
                R("POST", "/admin/leaves/:id/review · /swaps/:id/review", M, "Setujui / tolak", "Approve / reject"),
                R("POST", "/admin/requests/review", M, "Keputusan massal", "Bulk decision"),
                R("GET · PUT", "/admin/shifts · /schedule", M, "Jadwal per bulan", "Monthly schedule"),
                R("POST", "/admin/schedule/assign · /publish · /import", U, "Isi pola, terbitkan, impor", "Fill pattern, publish, import"),
                R("GET · POST · PUT · DELETE", "/admin/patterns · /shift-types · /holidays", M, "Pola, jenis shift, hari libur", "Patterns, shift types, holidays"),
                R("GET · POST", "/admin/reports · /reports/export · /exports", M, "Laporan & riwayat ekspor", "Reports & export history"),
              ]),
              group(L("Dasbor: organisasi, dokumen, pengaturan", "Dashboard: organisation, documents, settings"), [
                R("GET · POST · PUT · DELETE", "/admin/units", H, "Kelola unit", "Manage units"),
                R("GET · PUT", "/admin/office · /settings · /smtp", H, "Lokasi, aturan, SMTP (+ /smtp/test)", "Location, rules, SMTP (+ /smtp/test)"),
                R("GET · POST · PUT · DELETE", "/admin/folders (+ /:id/files)", H, "Folder & file perusahaan", "Company folders & files"),
                R("GET · POST", "/admin/staff/:id/files · /admin/files", M, "File karyawan", "Staff files"),
                R("GET", "/admin/files/report · /export", H, "Rekap Excel & ZIP", "Excel summary & ZIP"),
                R("GET · POST · PUT · DELETE", "/admin/file-categories", H, "Kategori file", "File categories"),
              ]),
            ].join("");
          })(),
        },
        {
          id: "api-limits",
          title: L("Batas laju", "Rate limits"),
          html: h.table(L(["Batas", "Nilai"], ["Limit", "Value"]), [
            [L("Permintaan per akun", "Requests per account"), L("300 / menit", "300 / minute")],
            [L("Permintaan tanpa sesi per IP", "Requests without a session per IP"), L("1.200 / menit", "1,200 / minute")],
            [L("Gagal masuk", "Failed sign-ins"), L("10 per akun, 300 per IP / 15 menit", "10 per account, 300 per IP / 15 minutes")],
            [L("Kirim foto absen", "Face submissions"), L("10 / menit", "10 / minute")],
            [L("Lupa kata sandi", "Forgot password"), L("60 per IP / 15 menit; 3 per akun / 24 jam", "60 per IP / 15 min; 3 per account / 24 h")],
          ]),
        },
      ],
    },

    // ================================================================ 9
    {
      id: "security",
      title: L("Keamanan dan Privasi Data", "Security and Data Privacy"),
      intro: L("Perlindungan yang diterapkan dan tanggung jawab pengguna.", "Built-in protections and user responsibilities."),
      sections: [
        {
          id: "sec-controls",
          title: L("Perlindungan sistem", "System protections"),
          html: h.list(
            L(
              ["Cookie sesi httpOnly dan Secure; sesi di perangkat lain berakhir saat kata sandi diganti.", "Pemeriksaan origin (CSRF) dan daftar izin CORS.", "Peran dan cakupan unit diperiksa di setiap endpoint API.", "Batas percobaan masuk per akun dan per IP; respons seragam yang tidak membocorkan keberadaan akun.", "Kata sandi di-hash dengan bcrypt; kata sandi sementara tidak membatalkan kata sandi lama sampai dipakai.", "File unggahan divalidasi berdasarkan isi dan hanya disajikan melalui endpoint yang memeriksa izin.", "Verifikasi wajah dan lokasi diputuskan di server; template wajah disimpan sebagai angka, bukan foto.", "Header keamanan: CSP, HSTS, nosniff, Permissions-Policy.", "Log audit untuk persetujuan, koreksi, dan perubahan administratif."],
              ["httpOnly, Secure session cookies; sessions on other devices end when the password changes.", "Origin checks (CSRF) and a CORS allow-list.", "Role and unit scope checked on every API endpoint.", "Sign-in rate limits per account and per IP; uniform responses that don't reveal which accounts exist.", "Passwords hashed with bcrypt; a temporary password doesn't invalidate the old one until it is used.", "Uploads validated by content and served only through permission-checked endpoints.", "Face and location checks decided on the server; face templates stored as numbers, not photos.", "Security headers: CSP, HSTS, nosniff, Permissions-Policy.", "Audit log for approvals, corrections and administrative changes."],
            ),
          ),
        },
        {
          id: "sec-users",
          title: L("Tanggung jawab pengguna", "User responsibilities"),
          html: `${h.list(
            L(
              ["Jangan meminjamkan akun atau ponsel untuk absen orang lain; setiap absen terekam beserta foto verifikasinya.", "Keluar dari dasbor di komputer bersama.", "Gunakan kata sandi unik minimal 8 karakter.", "Jangan mengunduh data karyawan ke perangkat pribadi tanpa keperluan.", "Laporkan akun mencurigakan atau kehilangan perangkat ke Admin SDM."],
              ["Never lend your account or phone for someone else's attendance; every check-in is recorded with its verification photo.", "Sign out of the dashboard on shared computers.", "Use a unique password of at least 8 characters.", "Don't download staff data to personal devices without need.", "Report suspicious accounts or lost devices to the HR Admin."],
            ),
          )}${h.note("danger", L("Penting", "Important"), L("Jangan pernah menyimpan file <code>.env</code>, folder <code>storage/</code>, atau dump basis data di repositori kode atau layanan berbagi publik: isinya rahasia dan data pribadi (template wajah, foto, surat dokter).", "Never put <code>.env</code> files, the <code>storage/</code> folder or database dumps in the code repository or public file-sharing: they contain secrets and personal data (face templates, photos, medical notes)."))}`,
        },
      ],
    },

    // ================================================================ 10
    {
      id: "faq",
      title: L("Pemecahan Masalah dan FAQ", "Troubleshooting and FAQ"),
      intro: L("Masalah yang sering terjadi dan cara mengatasinya.", "Common problems and how to fix them."),
      sections: [
        {
          id: "faq-users",
          title: L("Untuk pengguna", "For users"),
          html: h.table(L(["Masalah", "Solusi"], ["Problem", "Fix"]), [
            [L("Tombol absen tidak aktif", "Check-in button disabled"), L("Belum masuk jendela absen, tidak ada shift hari ini, atau sedang izin. Lihat jam di beranda.", "Outside the window, no shift today, or on leave. See the times on Home.")],
            [L("Kamera tidak terbuka", "Camera won't open"), L("Izinkan akses kamera di pengaturan peramban/ponsel; tutup aplikasi lain yang memakai kamera; pastikan alamat HTTPS.", "Allow camera access in browser/phone settings; close other apps using the camera; make sure the address is HTTPS.")],
            [L("Lokasi tidak akurat", "Inaccurate location"), L("Aktifkan GPS akurasi tinggi, keluar dari ruangan tertutup sejenak, ketuk perbarui lokasi.", "Turn on high-accuracy GPS, step out of enclosed rooms briefly, tap refresh location.")],
            [L("Wajah terus ditolak", "Face keeps being rejected"), L("Perbaiki cahaya; lepas masker; bila tetap gagal minta Admin SDM mereset data wajah lalu daftar ulang.", "Improve lighting; remove masks; if it still fails, ask the HR Admin to reset your face data and enrol again.")],
            [L("Tidak menerima notifikasi", "No notifications"), L("Aktifkan " + h.ui("Profil › Notifikasi push") + "; di iPhone pasang aplikasi ke layar utama dulu; izinkan notifikasi di pengaturan ponsel.", "Turn on " + h.ui("Profil › Notifikasi push") + "; on iPhone install the app first; allow notifications in phone settings.")],
            [L("Lupa mengganti kata sandi pertama", "Didn't change first password"), L("Aplikasi akan terus mengarahkan ke halaman buat kata sandi baru sampai diganti.", "The app keeps redirecting to the new-password page until it is changed.")],
            [L("Masuk dengan Google ditolak", "Google sign-in rejected"), L("Email akun Google harus sama persis dengan email akun ABiTA dan peran harus sesuai aplikasi (karyawan di /staff, admin di /admin).", "The Google email must match the ABiTA account email exactly, and the role must match the app (staff at /staff, admins at /admin).")],
          ]),
        },
        {
          id: "faq-tech",
          title: L("Untuk tim TI", "For the IT team"),
          html: h.table(L(["Gejala", "Penyebab umum dan solusi"], ["Symptom", "Usual cause and fix"]), [
            [L("Setelah masuk muncul \"Tidak bisa memuat akun\" lalu kembali ke halaman masuk", "After sign-in, \"Tidak bisa memuat akun\" then back to sign-in"), L("Cookie sesi ditolak peramban: frontend dan API di domain induk berbeda (perhatikan <code>.my.id</code> dsb.). Pindahkan API ke subdomain dari domain frontend, perbarui <code>PUBLIC_APP_URL</code> dan <code>API_URL</code>, build ulang frontend. Sementara: <code>COOKIE_SAMESITE=none</code> (tidak berlaku di Safari).", "The browser rejects the session cookie: frontend and API are on different parent domains (watch out for <code>.my.id</code> etc.). Move the API to a subdomain of the frontend's domain, update <code>PUBLIC_APP_URL</code> and <code>API_URL</code>, rebuild the frontend. Stopgap: <code>COOKIE_SAMESITE=none</code> (not on Safari).")],
            [L("Frontend memanggil alamat API yang salah", "Frontend calls the wrong API address"), L("<code>API_URL</code> ditanam saat build: ubah lalu build ulang dan unggah kembali.", "<code>API_URL</code> is baked in at build time: change it, rebuild and upload again.")],
            [L("403 \"Origin tidak diizinkan\"", "403 \"Origin tidak diizinkan\""), L("Tambahkan alamat frontend ke <code>PUBLIC_APP_URL</code> / <code>CORS_ORIGINS</code>, lalu Restart.", "Add the frontend address to <code>PUBLIC_APP_URL</code> / <code>CORS_ORIGINS</code>, then restart.")],
            [L("Health <code>face_models</code> gagal", "Health <code>face_models</code> fails"), L("File model ONNX tidak ada di <code>abita-api/models</code> atau server tidak mendukung onnxruntime (glibc &lt; 2.28).", "ONNX model files missing in <code>abita-api/models</code>, or the server can't run onnxruntime (glibc &lt; 2.28).")],
            [L("Pengingat dan email tidak terkirim", "Reminders and emails not sent"), L("Aplikasi Node tidur: pasang cron health tiap 5 menit; periksa pengaturan SMTP dengan tombol uji.", "The Node app is asleep: add the 5-minute health cron; check SMTP with the test button.")],
            [L("Tombol Google tidak muncul", "Google button missing"), L("<code>GOOGLE_CLIENT_ID</code> kosong atau API belum di-Restart; jaringan memblokir <code>accounts.google.com</code>.", "<code>GOOGLE_CLIENT_ID</code> is empty or the API wasn't restarted; the network blocks <code>accounts.google.com</code>.")],
            [L("Google: \"origin_mismatch\"", "Google: \"origin_mismatch\""), L("Alamat frontend belum ada di Authorized JavaScript origins pada Google Cloud Console.", "The frontend address is missing from Authorized JavaScript origins in Google Cloud Console.")],
          ]),
        },
      ],
    },

    // ================================================================ appendices
    {
      id: "app-status",
      appendix: true,
      title: L("Status Absensi", "Attendance Statuses"),
      sections: [
        {
          id: "app-status-list",
          title: L("Daftar status", "Status list"),
          html: h.table(L(["Status", "Arti"], ["Status", "Meaning"]), [
            [L("Hadir", "Hadir (present)"), L("Check in di dalam jendela, tepat waktu.", "Checked in within the window, on time.")],
            [L("Terlambat", "Terlambat (late)"), L("Check in setelah jam mulai shift; menit keterlambatan dicatat.", "Checked in after the shift start; minutes late are recorded.")],
            [L("Belum hadir", "Belum hadir (not yet)"), L("Shift sudah dimulai tetapi belum check in.", "The shift has started but no check-in yet.")],
            [L("Alpa", "Alpa (absent)"), L("Tidak check in sampai jendela ditutup, tanpa izin.", "No check-in before the window closed, without leave.")],
            [L("Izin / Sakit", "Izin / Sakit (leave / sick)"), L("Ada pengajuan yang disetujui untuk tanggal tersebut.", "An approved request exists for the date.")],
            [L("Libur", "Libur (off)"), L("Tidak ada shift atau hari libur.", "No shift, or a holiday.")],
            [L("Tanpa pulang", "Tanpa pulang (no check-out)"), L("Check in tercatat tetapi tidak check out.", "Checked in but never checked out.")],
          ]),
        },
      ],
    },
    {
      id: "app-support",
      appendix: true,
      title: L("Dukungan dan Kontak", "Support and Contacts"),
      sections: [
        {
          id: "app-support-who",
          title: L("Siapa yang dihubungi", "Who to contact"),
          html: h.table(L(["Kebutuhan", "Hubungi"], ["Need", "Contact"]), [
            [L("Lupa kata sandi, akun terkunci, data wajah", "Forgotten password, locked account, face data"), L("Admin SDM (menu Helpdesk di aplikasi)", "HR Admin (Helpdesk menu in the app)")],
            [L("Jadwal, koreksi absensi, pengajuan", "Schedule, attendance corrections, requests"), L("Kepala Unit", "Unit Head")],
            [L("Server, domain, cadangan, integrasi", "Server, domain, backups, integration"), L("Tim TI rumah sakit", "Hospital IT team")],
            [L("Pengembangan dan perbaikan aplikasi", "Application development and fixes"), 'BTC-M Dev · <a href="https://btc-m.rashiiddsr.my.id">btc-m.rashiiddsr.my.id</a>'],
          ]),
        },
      ],
    },
  ];

  return { lang, labels, meta, chapters };
}
