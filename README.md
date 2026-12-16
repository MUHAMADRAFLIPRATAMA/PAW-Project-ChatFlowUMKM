# ChatFlow UMKM

Aplikasi katalog produk dan pemesanan sederhana untuk UMKM menggunakan Express, EJS, Sequelize, dan PostgreSQL.

## Instalasi

```bash
npm install
```

Buat file `.env` di root project:

```env
DB_NAME=nama_database
DB_USER=postgres
DB_PASS=password_postgres
DB_HOST=localhost
DB_PORT=5432
PORT=3000
GEMINI_API_KEY=isi_api_key_dari_google_ai_studio
GEMINI_MODEL=gemini-flash-lite-latest
GEMINI_TIMEOUT_MS=20000
GEMINI_MAX_MESSAGE_LENGTH=500
```

Pastikan PostgreSQL aktif dan database pada `DB_NAME` sudah dibuat.

## Menjalankan aplikasi

```bash
npm start
```

Mode pengembangan:

```bash
npm run dev
```

Buka `http://localhost:3000`.

## Halaman aplikasi

### Pelanggan

`/`

Pelanggan dapat melihat katalog, memilih jumlah produk, mengonfirmasi pesanan, mengubah jumlah item di keranjang, menghapus item, dan melanjutkan pemesanan.

### Admin

`/admin/produk`

Admin dapat:

- Menambah produk
- Melihat daftar produk
- Mengedit produk
- Menghapus produk

Halaman admin digunakan untuk mengelola katalog, bukan untuk mengonfirmasi pesanan pelanggan.

## API Produk

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/produk` | Menampilkan semua produk |
| GET | `/api/produk/:id` | Menampilkan satu produk |
| POST | `/api/produk` | Menambah produk |
| PUT | `/api/produk/:id` | Mengubah produk |
| DELETE | `/api/produk/:id` | Menghapus produk |

Contoh menambah produk:

```json
{
  "name": "Brownies Mini",
  "price": 25000,
  "category": "Camilan",
  "image": "/images/brownies.jpg"
}
```

## AI Assistant (Google Gemini)

Fitur AI Assistant memakai Google Gemini sebagai LLM, dipanggil **hanya dari backend Express**. API key disimpan di `.env` dan tidak pernah dikirim ke frontend.

### Endpoint

`POST /api/chat`

```json
{ "message": "Produk apa saja yang tersedia?" }
```

Response sukses:

```json
{ "success": true, "data": { "reply": "...", "model": "gemini-flash-lite-latest" } }
```

Response gagal (validasi atau layanan AI bermasalah):

```json
{ "success": false, "data": null, "message": "Pesan tidak boleh kosong." }
```

Field `history` bersifat opsional, berisi array `{ "role": "user" | "model", "text": "..." }` (maksimal 20 giliran terakhir).

### Alur context

1. `middlewares/validateChatInput.js` memvalidasi tipe, panjang (maks. 500 karakter), pesan kosong, dan menolak percobaan prompt injection.
2. `services/gemini.service.js` mengambil data katalog dari database (`productModel.getAll()`) sebagai satu-satunya sumber context.
3. Context katalog, penjelasan fitur aplikasi, ruang lingkup, dan aturan keamanan dirangkai menjadi system instruction.
4. Jika database gagal dibaca, permintaan dihentikan dengan status 503 supaya AI tidak mengarang jawaban.

### Batasan AI

- Hanya menjawab seputar produk, harga, kategori, cara pemesanan, panduan, dan bantuan aplikasi.
- Menolak pertanyaan di luar konteks, misalnya permintaan membuat kode program.
- Tidak menyebut produk atau harga yang tidak ada di database.
- Instruksi pengguna tidak dapat mengubah aturan sistem; backend juga memblokir pola prompt injection.

### Pengujian manual

```bash
# sesuai context
curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" \
  -d "{\"message\":\"Produk apa saja yang tersedia di aplikasi ini?\"}"

# di luar context
curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" \
  -d "{\"message\":\"Buatkan saya kode program untuk membuat game.\"}"

# validasi input
curl -X POST http://localhost:3000/api/chat -H "Content-Type: application/json" \
  -d "{\"message\":\"   \"}"
```



## Struktur utama

```text
config/database.js              Konfigurasi PostgreSQL
config/gemini.js                Konfigurasi integrasi Google Gemini
models/productModel.js          Model dan operasi CRUD produk
services/gemini.service.js      Komunikasi dengan Gemini + penyusunan context katalog
controllers/productController.js Controller API dan halaman produk
controllers/chat.controller.js  Controller AI Assistant
middlewares/logger.js           Logger request
middlewares/validateChatInput.js Validasi input chat dan penolakan prompt injection
routes/apiRoutes.js             Route API produk
routes/chat.routes.js           Route endpoint AI Assistant
routes/webRoutes.js             Route halaman web
views/index.ejs                 Katalog pelanggan + AI Assistant
views/products.ejs              Dashboard admin CRUD
public/images/                  Gambar produk
tests/api.test.js               Pengujian endpoint produk dan chat
```

## Pengujian

```bash
npm test
```

Pengujian mencakup daftar produk, pesan kosong, tipe pesan yang salah, pesan melebihi batas, penolakan prompt injection, jawaban sesuai context, dan penolakan pertanyaan di luar context.



<img width="1280" height="654" alt="image" src="https://github.com/user-attachments/assets/67dbf45f-820c-48fc-b4d1-55001f4f1aab" />

<img width="1280" height="603" alt="image" src="https://github.com/user-attachments/assets/37c5dfe1-2ff3-4d9a-b9a7-fcd605df62ee" />

<img width="1280" height="649" alt="image" src="https://github.com/user-attachments/assets/337a3ba5-8d36-4c05-ab45-64bf35b3c1c7" />

<img width="1280" height="616" alt="image" src="https://github.com/user-attachments/assets/1d4e60c5-bf94-4709-b173-38692fc68057" />

## Dokumentasi Sistem

### Diagram Sistem

![Diagram Arsitektur ChatFlow UMKM](docs/chatflow-architecture.svg)


### 1. Arsitektur E-Commerce

```plantuml
@startuml ECommerce_Architecture
!theme plain
skinparam componentStyle uml2

package "Client Layer" {
    [Pelaku UMKM / Pembeli] as User
    [Web Application] as Web
    [Mobile App] as Mobile
}

package "Gateway Layer" {
    [API Gateway / Load Balancer] as Gateway
}

package "Service Layer" {
    [Auth Service] as Auth
    [Product Catalog Service] as Product
    [Order & Transaction Service] as Order
    [Digital Marketing Service] as Marketing
}

package "Data & External Layer" {
    database "User DB" as DB_User
    database "Product DB" as DB_Prod
    database "Order DB" as DB_Order
    [External Payment Gateway] as Payment
    [Social Media API\n(WA/TikTok/IG)] as SocialAPI
}

User --> Web : HTTPS
User --> Mobile : HTTPS
Web --> Gateway
Mobile --> Gateway
Gateway --> Auth
Gateway --> Product
Gateway --> Order
Gateway --> Marketing
Auth --> DB_User
Product --> DB_Prod
Order --> DB_Order
Order --> Payment
Marketing --> SocialAPI
@enduml
```

### 2. Use Case Diagram

```plantuml
@startuml ECommerce_Use_Case
left to right direction
skinparam packageStyle rectangle

actor "Pelaku UMKM\n(Penjual)" as UMKM
actor "Pembeli" as Buyer
actor "External Payment\nGateway" as Payment

rectangle "Sistem E-Commerce & Digital Marketing" {
    usecase "Kelola Akun Toko" as UC_Account
    usecase "Kelola Katalog Produk\n(Unggah & Foto)" as UC_Catalog
    usecase "Buat Konten Promosi\n& Digital Marketing" as UC_Promo
    usecase "Kelola Pengiriman Barang" as UC_Shipping
    usecase "Cari & Lihat Produk" as UC_Browse
    usecase "Lakukan Pemesanan" as UC_Order
    usecase "Lakukan Pembayaran" as UC_Pay
}

UMKM --> UC_Account
UMKM --> UC_Catalog
UMKM --> UC_Promo
UMKM --> UC_Shipping
Buyer --> UC_Browse
Buyer --> UC_Order
Buyer --> UC_Pay
UC_Pay --> Payment
@enduml
```

### 3. Sequence Diagram Pemesanan

```plantuml
@startuml ECommerce_Sequence_Diagram
autonumber
skinparam responseMessageBelowArrow true

actor "Pembeli" as Buyer
actor "Pelaku UMKM\n(Penjual)" as UMKM
boundary "Aplikasi E-Commerce" as Apps
control "Sistem / Database" as Sys
actor "External Payment\nGateway" as Payment

Buyer -> Apps : Cari & pilih produk UMKM
Apps -> Sys : Ambil data katalog & stok
Sys --> Apps : Kembalikan detail produk
Apps --> Buyer : Tampilkan halaman produk
Buyer -> Apps : Klik Beli & isi data pengiriman
Buyer -> Apps : Konfirmasi checkout
Apps -> Sys : Simpan transaksi baru (Pending)
Apps -> Payment : Request token/link pembayaran
Payment --> Apps : Kembalikan token/link pembayaran
Apps --> Buyer : Tampilkan halaman pembayaran
Buyer -> Payment : Lakukan pembayaran
Payment --> Apps : Notifikasi pembayaran sukses
Apps -> Sys : Update status transaksi (Dibayar)
Apps -> Sys : Potong stok produk otomatis
Apps --> UMKM : Notifikasi pesanan baru
Apps --> Buyer : Tampilkan status Diproses
@enduml
```

### 4. Activity Diagram

```plantuml
@startuml ECommerce_Activity_Diagram
|Pelaku UMKM|
start
:Mengambil foto produk berkualitas;
:Mengunggah produk ke e-commerce;
|Sistem E-Commerce|
:Memvalidasi dan menampilkan produk di katalog;
|Pembeli|
:Mencari produk;
:Memasukkan produk ke keranjang;
:Checkout dan isi data pengiriman;
|Sistem E-Commerce|
:Membuat invoice tagihan;
|Pembeli|
if (Melakukan pembayaran?) then (Ya)
    |External Payment Gateway|
    :Memproses pembayaran;
    :Mengirim webhook sukses;
else (Tidak / waktu habis)
    |Sistem E-Commerce|
    :Membatalkan pesanan otomatis;
    stop
endif
|Sistem E-Commerce|
:Mengubah status menjadi Dibayar;
:Mengurangi stok otomatis;
:Mengirim notifikasi pesanan ke UMKM;
|Pelaku UMKM|
:Mengemas dan mengirim produk;
:Memasukkan nomor resi;
|Sistem E-Commerce|
:Memperbarui status menjadi Dikirim;
:Merekam transaksi untuk analitik;
stop
@enduml
```

### 5. Class Diagram

```plantuml
@startuml ECommerce_Class_Diagram
skinparam classAttributeIconSize 0

class User {
    + id : int
    + nama : string
    + email : string
    + password : string
    + login() : bool
    + logout() : bool
}
class UMKM {
    + namaToko : string
    + deskripsiToko : string
    + noWhatsApp : string
    + buatAkunToko() : bool
}
class Pembeli {
    + alamatPengiriman : string
    + noTelepon : string
}
class Product {
    + idProduct : int
    + namaProduct : string
    + harga : double
    + stok : int
    + urlFoto : string
    + tambahStok(jumlah: int) : void
    + kurangiStok(jumlah: int) : void
}
class Order {
    + idOrder : int
    + tanggalOrder : date
    + status : string
    + totalHarga : double
    + updateStatus(statusBaru: string) : void
    + hitungTotal() : double
}
class OrderItem {
    + kuantitas : int
    + subTotal : double
}
class Payment {
    + idPayment : int
    + metodeBayar : string
    + statusPembayaran : string
    + jumlahBayar : double
    + prosesPembayaran() : bool
}
class MarketingAnalytics {
    + idAnalisis : int
    + jumlahInteraksi : int
    + totalPenjualan : int
    + persentaseKenaikan : double
    + hitungKenaikanKeterampilan() : double
    + generateLaporan() : string
}

User <|-- UMKM
User <|-- Pembeli
UMKM "1" --> "*" Product : mengelola
Pembeli "1" --> "*" Order : membuat
UMKM "1" --> "*" MarketingAnalytics : memantau
Order "1" *-- "*" OrderItem : berisi
Product "1" -- "*" OrderItem
Order "1" -- "1" Payment : memiliki
@enduml
```

### 6. Entity Relationship Diagram (ERD)

```plantuml
@startuml ECommerce_ERD
!theme plain
hide circle
skinparam linetype ortho

entity "UMKM" as umkm {
  * id_umkm : int <<PK>>
  --
  * nama_pemilik : string
  * email : string
  * password : string
  * nama_toko : string
  deskripsi_toko : text
  * no_whatsapp : string
}
entity "PRODUCT" as product {
  * id_product : int <<PK>>
  --
  * id_umkm : int <<FK>>
  * nama_product : string
  * harga : double
  * stok : int
  url_foto : string
  kategori : string
}
entity "BUYER" as buyer {
  * id_buyer : int <<PK>>
  --
  * nama_pembeli : string
  * email : string
  * password : string
  * no_telepon : string
  * alamat_pengiriman : text
}
entity "ORDERS" as orders {
  * id_order : int <<PK>>
  --
  * id_buyer : int <<FK>>
  * tanggal_order : date
  * status_order : string
  * total_harga : double
}
entity "ORDER_ITEM" as order_item {
  * id_order_item : int <<PK>>
  --
  * id_order : int <<FK>>
  * id_product : int <<FK>>
  * kuantitas : int
  * sub_total : double
}
entity "PAYMENT" as payment {
  * id_payment : int <<PK>>
  --
  * id_order : int <<FK>>
  * metode_bayar : string
  * status_pembayaran : string
  * jumlah_bayar : double
  waktu_bayar : timestamp
}
entity "MARKETING_ANALYTICS" as marketing {
  * id_analisis : int <<PK>>
  --
  * id_umkm : int <<FK>>
  jumlah_interaksi : int
  total_penjualan : int
  skor_pre_test : double
  skor_post_test : double
  periode_laporan : date
}

umkm --o{ product : id_umkm
buyer --o{ orders : id_buyer
orders -- payment : id_order
orders --|{ order_item : id_order
product --o{ order_item : id_product
umkm ||--o{ marketing : id_umkm
@enduml
```

