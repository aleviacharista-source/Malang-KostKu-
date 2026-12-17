# Security Specification — KostKu Firestore (PRD Alignment)

## 1. Data Invariants & Role Matrix
1. **Pengguna (Pelanggan)**:
   - Hanya dapat membaca & mengelola profil, pemesanan (`bookings`), waitlist, dan jadwal survei miliknya sendiri (`request.auth.uid == userId`).
   - Dapat melihat data tempat kost (`kosts`), foto, gambar 360°, serta koordinat Google Map secara publik.
   - Dapat mengirim ulasan (`reviews`) **hanya setelah login Google** (`sign_in_provider == 'google.com'` & `email_verified == true`) dengan `rating` integer `1..5`, `nickname` `1..50` karakter, dan `comment` `3..500` karakter.
   - Hanya pemilik ulasan (`existing().authorUid == request.auth.uid`) atau admin (`isSuperAdmin()`) yang dapat menghapus ulasan.
2. **Publik (Belum Login)**:
   - Dapat membaca daftar ulasan (`reviews`) dan data publik kost (`kosts`). Tidak dapat membaca profil pengguna (`users`) maupun menulis ke koleksi apa pun.
3. **Admin Kost (`/kosts/{kostId}/admins/{adminUid}`)**:
   - Hanya dapat mengedit harga (`harga`), foto (`foto`), gambar 360° (`gambar360`), alamat (`alamat`), Google Map (`googleMap`), dan data filter pada kost tempat dia ditugaskan (`isKostAdmin(kostId)`), tanpa bisa mengubah `ownerId`, `id`, atau `createdAt`.
   - Tidak dapat menambahkan admin kost lain atau menghapus kost.
4. **Admin Utama (`/admins/{adminUid}` & bootstrapped `aleviacharista@gmail.com`)**:
   - Dapat mengelola seluruh data kost, menambahkan/menghapus penugasan admin di `/kosts/{kostId}/admins/{adminUid}`, menghapus ulasan di `/admin`, serta membaca profil & booking untuk keperluan analisis pemilik kost.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/reviews/{reviewId}`
2. Email/Password unverified user attempting to create a review (`sign_in_provider != 'google.com'`)
3. Review with out-of-range rating (`rating: 6` or `rating: 0` or `rating: "5"`)
4. Review spoofing `authorUid` to another user's UID
5. Review injecting shadow field (`{ ..., isFeatured: true }`)
6. Non-owner, non-admin user attempting to delete another user's review (`/reviews/{reviewId}`)
7. Unauthenticated read on `/users/{userId}`
8. Regular user attempting to update `/kosts/{kostId}` price (`harga`)
9. Kost Admin of `kost-A` attempting to update `kost-B`
10. Kost Admin attempting to assign another admin in `/kosts/{kostId}/admins/{uid}`
11. Kost Admin attempting to overwrite `ownerId` or `createdAt` on `/kosts/{kostId}`
12. Regular user attempting to add themselves to `/admins/{uid}` or `/reviews/{reviewId}` with forged `createdAt` (`createdAt != request.time`)
