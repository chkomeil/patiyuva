# Proje: PatiYuva — Backend API (Faz 2: FastAPI)

> Bu dosya Codex (ve diğer kod ajanları) için yazılmıştır. Buradaki kurallar **birebir** uygulanır.
> Kaynak gerçeklik: `frontend/src/types/index.ts`, `frontend/src/data/mock.ts`, `frontend/src/lib/format.ts`,
> `frontend/src/context/DataContext.tsx` ve `frontend/src/pages/*`. Bu dosya ile frontend kodu çelişirse
> **frontend kodundaki alan adları ve değerler geçerlidir**; çelişkiyi commit mesajında not et.

---

## 0. Hızlı Bakış (Codex için yapılacaklar listesi)

1. `main`'den `feat/backend-api` branch'i aç. `main`'e doğrudan commit atma.
2. `.gitignore`'a `backend/.env`, `backend/.venv/`, `backend/uploads/`, `backend/.pytest_cache/`, `__pycache__/`, `*.pyc` ekle. `.md` dosyalarını **asla** ekleme.
3. `backend/` altında FastAPI projesini Bölüm 8'deki klasör yapısıyla kur.
4. Bölüm 2'deki modelleri, Alembic migration'larını, Bölüm 3'teki tüm endpoint'leri ve Bölüm 4'teki iş kurallarını yaz.
5. `backend/seed.py` ile `mock.ts` verisini tek komutla veritabanına bas (Bölüm 5).
6. Railway dosyalarını ve `.env.example`'ı ekle (Bölüm 6).
7. `pytest` tamamen yeşil olana kadar düzelt (Bölüm 9).
8. `git mv AGENTS.md backend/AGENTS.md`, commit at, `feat/backend-api`'yi pushla (Bölüm 11).

**Bu fazda `frontend/` klasöründeki hiçbir dosyaya dokunma** (Bölüm 10).

---

## 1. Proje Özeti ve Teknoloji Yığını

PatiYuva, İzmir'deki belediye hayvan barınakları için bir sahiplendirme ve destek platformudur. Frontend
(Vite + React + TS) şu an tüm veriyi `frontend/src/data/mock.ts`'ten okuyor. Bu fazın amacı, frontend'in
tiplerine **alan adı alan adı uyan** bir REST API yazmaktır. Böylece Faz 3'te `mock.ts` yerine API
bağlanırken frontend'de veri dönüştürme kodu gerekmez.

| Katman | Seçim |
|---|---|
| Dil / çalışma ortamı | Python 3.12 |
| Web framework | FastAPI + Uvicorn (`uvicorn[standard]`) |
| Veritabanı | PostgreSQL 15+ |
| ORM / migration | SQLAlchemy 2.x (2.0 stili `Mapped[...]`, `mapped_column`) + Alembic |
| Sürücü | `psycopg[binary]` (psycopg 3). URL şeması: `postgresql+psycopg://` |
| Şema / doğrulama | Pydantic v2 + `pydantic-settings` |
| Kimlik doğrulama | JWT (`PyJWT`), `OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token")`, şifre hash: `pwdlib[argon2]` |
| Roller | `citizen`, `staff`, `vet`, `admin` |
| Dosya yükleme | `python-multipart`; yerel disk (`UPLOAD_DIR`), `/uploads` altından `StaticFiles` ile sunum |
| Test | `pytest`, `httpx` (FastAPI `TestClient`) |
| Bağımlılık dosyası | `backend/requirements.txt` (sabit sürümlü, `==`) |

Genel kurallar:
- Kod, değişken, fonksiyon ve yorumlar **İngilizce**; kullanıcıya dönen hata mesajları (`detail`) **Türkçe**.
- Tüm endpoint'ler `/api/v1` önekiyle. Sağlık kontrolü ayrıca kökte: `GET /health`.
- JSON alan adları **snake_case** ve frontend tipleriyle birebir aynı. camelCase alias kullanma.
- Saat dilimi: veritabanında UTC (`timestamptz`); kullanıcıya dönen Türkçe tarih etiketleri `Europe/Istanbul`'a göre üretilir.

---

## 2. Veri Modelleri (Frontend Analizinden Çıkarılmış Şema)

### 2.1 Genel serileştirme kuralları (kritik)

1. **ID'ler string'dir.** Frontend `'poyraz'`, `'mama'`, `'TAL-9041'` gibi okunabilir string ID'ler kullanır. Tüm ana tabloların PK'si `String`.
   Yeni kayıtlarda ID, frontend'deki `slugify` ile aynı mantıkla üretilir: Türkçe karakter dönüşümü (`ı→i, ğ→g, ü→u, ş→s, ö→o, ç→c`), küçük harf, `[^a-z0-9]+` → `-`, başta/sonda `-` kırp, boşsa `kayit`, sonuna `-` + 4 karakter base36 rastgele ek.
   Örnek: `"Fındık"` → `findik-x3k9`. İstek gövdesinde `id` verilirse ve benzersizse o kullanılır.
2. **Opsiyonel (`?:`) alanlar** — `Animal.breed_short`, `Animal.alert_tag`, `Animal.spotlight`, `Animal.caretaker_note`, `AnimalPhoto.thumb_alt`: değer `None` ise yanıtta **anahtar hiç yer almaz** (TS tipi `string | undefined`, `null` değil). Bunu ilgili Pydantic modellerinde `@model_serializer(mode="wrap")` ile yalnızca bu anahtarlar için uygula.
   **Global `response_model_exclude_none` kullanma.**
3. **Nullable (`| null`) alanlar** her zaman yanıtta bulunur ve `null` döner. Bunlar: `MedicalRecord.next_due_date`, `SupportNotification.animal_id`, `SupportNotification.unit_size_kg`, `StaffRequest.animal_id`, `StaffRequest.campaign_id`, `Adoption.response`, `VolunteerApplication.response`.
4. `Animal.shelter_id` TS'de `string`'dir (nullable değil). DB'de nullable FK (`ON DELETE SET NULL`); yanıtta `null` ise **`""`** döner. Panel "Barınak atanmadı" metnini `''` ile gösterir.
5. **Tarihler:** `date_administered`, `next_due_date`, `deadline` → `"YYYY-MM-DD"` string (`date` tipi). `date_label` gibi alanlar sunucuda üretilen Türkçe metinlerdir (Bölüm 4.6).
6. **Liste endpoint'leri düz JSON dizisi döner** (frontend `Animal[]` bekliyor). Sayfalama `limit`/`offset` ile opsiyoneldir; toplam kayıt sayısı `X-Total-Count` header'ında döner. CORS'ta bu header `expose_headers` olarak açılmalı.
7. **Sıralama:** Frontend mock sırasını korur. Sıralı koleksiyonlarda `position: int` kolonu bulunur ve `position ASC` ile döner. Yanıtta `position` alanı yer almaz.
   - Panelde yeni eklenen hayvan, kampanya ve mutlu son listenin **başına** gelir: `position = min(position) - 1`.
   - Yeni eklenen barınak, gönüllü rolü ve vardiya listenin **sonuna** gelir: `position = max(position) + 1`.
   - Tıbbi kayıtlar ve fotoğraflar ekleme sırasını korur.
8. JSON listeleri (`story`, `traits` vb.) Postgres'te `JSONB` tutulur. Testlerin SQLite'ta da çalışabilmesi için tip `sa.JSON().with_variant(JSONB(), "postgresql")` olarak tanımlanır.

### 2.2 Enum'lar (frontend ile birebir)

| Enum | Değerler | Kaynak |
|---|---|---|
| `Species` | `dog`, `cat` | `types/index.ts` |
| `Gender` | `female`, `male` | 〃 |
| `AnimalStatus` | `available`, `pending_adoption`, `adopted`, `under_treatment` | 〃 |
| `VaccineStatus` | `complete`, `in_progress`, `none` | 〃 |
| `Lifestyle` | `apartman`, `bahce`, `cocuklu`, `sakin`, `aktif` | 〃 |
| `AgeGroup` (yalnız filtre) | `young` (≤12 ay), `adult` (13–47 ay), `senior` (≥48 ay) | `lib/format.ts` → `ageGroup()` |
| `MedicalRecordType` | `vaccination`, `surgery`, `microchip`, `checkup`, `treatment` | `types/index.ts` |
| `HealthBadge.tone` | `olive`, `ochre` | 〃 |
| `SupportType` | `food`, `medical`, `supplies` | 〃 |
| `Urgency` | `low`, `medium`, `high`, `critical` | 〃 |
| `SupportStatus` | `published`, `draft`, `completed` | 〃 |
| `RequestType` | `adoption`, `volunteer`, `visit`, `contribution` | 〃 |
| `TrackingCategory` | `adoption`, `volunteer`, `donation`, `visit` | 〃 |
| `UserRole` (backend) | `citizen`, `staff`, `vet`, `admin` | Bu doküman (frontend'deki `veterinarian` → Bölüm 10.3) |
| `Housing` (sahiplenme formu) | `apartment`, `garden`, `detached` | `components/adoptions/AdoptionForm.tsx` |
| `OtherPets` | `no`, `yes` | 〃 |
| `VolunteerExperience` | `experienced`, `first-time`, `professional` | `mock.ts` → `volunteerExperienceOptions` |

**Talep durumları (`StaffRequest.status`) Türkçe metindir** ve türe göre izin verilen kümeden biri olmalıdır. Kaynak: `components/dashboard/panelMappings.ts` → `REQUEST_STATUS_BY_TYPE`.

| type | izin verilen `status` değerleri |
|---|---|
| `adoption` | `Beklemede`, `Onaylandı`, `Randevu Verildi`, `Reddedildi` |
| `volunteer` | `Beklemede`, `Onaylandı`, `Reddedildi` |
| `visit` | `Beklemede`, `Randevu Verildi`, `Reddedildi` |
| `contribution` | `Beklemede`, `Teslim Alındı`, `İptal Edildi` |

### 2.3 Tablolar

Kolon adları = JSON alan adları. "API'de yok" yazanlar yanıtta dönmez.

**`users`**
| kolon | tip | not |
|---|---|---|
| `id` | str PK | seed'de `u-elif` gibi; yenilerde `u-` + uuid4 hex[:12] |
| `full_name` | str | |
| `email` | str unique, küçük harfe normalize | giriş kimliği |
| `staff_no` | str unique, null | personel sicil no; girişte e-posta yerine kullanılabilir |
| `phone` | str null | vatandaş |
| `role` | enum `UserRole` | |
| `title` | str | ör. `Vet. Dr. Elif Aydın` (panel başlığında gösterilir) |
| `password_hash` | str | API'de yok |
| `is_active` | bool, default true | |
| `created_at` | timestamptz | |

`User` yanıtı: `{ id, full_name, email, role, title }`. Bu, frontend'deki `User` tipidir; yanıta ek olarak `staff_no` ve `phone` da dönebilir.

**`shelters`** → TS `Shelter`
| `id` str PK | `name` str | `district` str (ör. `Bornova · Erzene`) | `address` str | `phone` str default `''` | `lat` float | `lng` float | `position` int |

**`animals`** → TS `Animal`
| kolon | tip | not |
|---|---|---|
| `id` | str PK | slug |
| `name` | str | |
| `species` | enum | |
| `breed` | str | |
| `breed_short` | str null | yanıtta None ise anahtar yok |
| `age_months` | int ≥ 0 | |
| `gender` | enum | |
| `weight_kg` | float ≥ 0 | |
| `description` | text | |
| `status` | enum `AnimalStatus` | |
| `code` | str unique | ör. `PY-204` |
| `shelter_id` | FK shelters null, `ON DELETE SET NULL` | yanıtta null → `""` |
| `location_label` | str default `''` | |
| `vaccine_status` | enum | |
| `is_neutered` | bool | |
| `microchip_id` | str default `''` | |
| `character` | str default `''` | |
| `home_fit` | str default `''` | |
| `story` | JSON `list[str]` | |
| `lifestyles` | JSON `list[Lifestyle]` | |
| `traits` | JSON `list[str]` | |
| `card_tags` | JSON `list[str]` | |
| `alert_tag` | str null | varsa `card_tags` içinde olmalı |
| `health_badges` | JSON `list[{icon, tone, label}]` | |
| `quote` | str default `''` | |
| `spotlight` | JSON `{quote, trait}` null | |
| `caretaker_note` | JSON `{text, author}` null | |
| `is_featured` | bool | aynı anda **en fazla bir** hayvan `true` (Postgres'te partial unique index: `WHERE is_featured`) |
| `search_text` | text | API'de yok; arama için (Bölüm 4.2) |
| `position` | int | |
| `created_at`, `updated_at` | timestamptz | API'de yok |

Yanıt ek olarak şunları içerir:
- `photos: AnimalPhoto[]` (`animal_photos` tablosundan, `position` sırasıyla)
- `vaccinations: MedicalRecord[]` (`medical_records` tablosundan, `position` sırasıyla). Alan adı frontend'de `vaccinations`'tır, tüm tıbbi kayıt türlerini içerir.

**`animal_photos`** → TS `AnimalPhoto`
| `id` int PK (API'de yok) | `animal_id` FK cascade | `url` str | `alt` str | `thumb_alt` str null | `position` int |

`url` değeri iki türlü olabilir:
- `/assets/...`: frontend'in kendi statik dosyası. Olduğu gibi saklanır.
- `/uploads/...`: backend'e yüklenmiş dosya (Bölüm 4.9).

**`medical_records`** → TS `MedicalRecord`
| `id` str PK (seed: `poyraz-mr-1`; yeni: `{animal_id}-mr-{n}`) | `animal_id` FK cascade | `record_type` enum | `title` str | `notes` str default `''` | `date_administered` date | `next_due_date` date null | `position` int (API'de yok) |

**`support_notifications`** → TS `SupportNotification`
| kolon | tip | not |
|---|---|---|
| `id` | str PK | slug (`mama`, `asi`, `ortopedi`) |
| `animal_id` | FK animals null, SET NULL | |
| `support_type` | enum | |
| `title` | str | |
| `description` | text | |
| `urgency` | enum | |
| `status` | enum `SupportStatus` | |
| `target_amount` | int ≥ 1 | |
| `code` | str unique | `KD-01`; yenilerde `KD-` + 2 haneli sıradaki numara |
| `subtitle` | str default `''` | |
| `collected_amount` | int ≥ 0 | |
| `unit` | str | `Paket`, `Doz`, `Seans`… |
| `unit_size_kg` | float null | |
| `collected_noun` | str default `''` | |
| `unit_price` | int ≥ 0 | ₺, tam sayı |
| `deadline` | date null | yanıtta `"YYYY-MM-DD"` veya `""` (TS `string`) |
| `image` | str | |
| `image_alt` | str default `''` | |
| `details` | text default `''` | |
| `item` | str default `''` | |
| `delivery` | str default `''` | |
| `delivery_time` | str default `''` | |
| `contribute_text` | text default `''` | |
| `package_notes` | JSON `list[str]` **tam 3 eleman** | TS: `[string, string, string]` |
| `is_featured` | bool | en fazla bir kampanya `true` |
| `position` | int | |

**`volunteer_roles`** → TS `VolunteerRole`: `id`, `title`, `description`, `icon` (Material Symbols adı), `summary_label`, `position`.

**`volunteer_shifts`** → TS `VolunteerShift`: `id`, `label`, `time` (ör. `10:00 – 13:00`), `quota` int ≥ 1, `filled` int (0 ≤ filled ≤ quota), `position`.

**`happy_tails`** → TS `HappyTail`: `id`, `animal_name`, `family`, `photo`, `adopted_when` (serbest metin, ör. `2 hafta önce`), `quote` default `''`, `position`.

**`weekly_story`** (tekil satır, `id=1`) → TS `WeeklyStory`: `animal_id` (FK null; yanıtta null → `""`), `title`, `summary`, `note`, `author`, `badges` JSON `list[{icon, label}]`.

**`site_settings`** (tekil satır, `id=1`) → TS `SiteSettings`: `weekday_hours`, `weekend_hours`, `visit_note`, `monthly_adoptions` int ≥ 0.

**`requests`** — tüm başvurular tek tabloda. TS `StaffRequest` (panel) ve `TrackingRecord` (vatandaş takibi) bu tablodan üretilir.
| kolon | tip | not |
|---|---|---|
| `id` | str PK | `TAL-9042`, `GNL-…`, `ZYR-…`, `KTK-…` (Bölüm 4.5) |
| `type` | enum `RequestType` | |
| `applicant` | str | ad soyad; anonim bağışta `İsimsiz Destekçi` |
| `phone` | str default `''` | kullanıcının girdiği hali |
| `phone_normalized` | str index | API'de yok (Bölüm 4.7) |
| `email` | str null | |
| `animal_id` | FK animals null, SET NULL | |
| `campaign_id` | FK support_notifications null, SET NULL | |
| `role_id` / `shift_id` | FK null, SET NULL | gönüllü başvurusu |
| `quantity` | int default 0 | bağış adedi |
| `amount` | int default 0 | ₺ = quantity × unit_price (sunucu hesaplar) |
| `target` | str | panelde gösterilen hedef metni (Bölüm 4.5) |
| `status` | str | Bölüm 2.2 tablosundaki küme |
| `reply` | text default `''` | personel yanıtı |
| `reply_author` | str null | yanıtlayan personelin `title`'ı |
| `replied_at` | timestamptz null | |
| `counted` | bool default false | bağış kampanya ilerlemesine eklendi mi |
| `details` | JSON dict default `{}` | formun geri kalanı: `housing`, `other_pets`, `reason`, `experience`, `note`, `anonymous`, `preferred_date`… |
| `user_id` | FK users null | giriş yapmış vatandaş başvurduysa |
| `public_status_label`, `public_status_icon`, `public_status_tone`, `public_title`, `public_details`, `public_note` | str null | takip ekranı metinleri için opsiyonel elle girilmiş değerler (seed'deki demo kayıtlar bunları kullanır) |
| `note_animal_ids` | JSON `list[str]` default `[]` | bağış takip kartındaki hayvan bağlantıları |
| `created_at` | timestamptz | |

`StaffRequest` yanıtı tam olarak şu alanları içerir:

```json
{ "id", "type", "applicant", "phone", "animal_id", "target", "campaign_id",
  "quantity", "date_label", "status", "reply", "counted" }
```

Bunlara ek olarak `email`, `amount`, `details`, `created_at` dönebilir; frontend ek alanları görmezden gelir.
`phone` boşsa yanıtta `email` döner, çünkü frontend bağışta telefon yerine e-postayı gösteriyor (`SupportsPage.tsx`).

### 2.4 Pydantic şemaları

Her kaynak için `XxxRead`, `XxxCreate`, `XxxUpdate` şemaları yazılır. `XxxUpdate` modelinde tüm alanlar opsiyoneldir ve PATCH ile yalnızca gönderilen alanlar güncellenir.

- `AnimalRead` şunları içerir: TS `Animal` alanlarının tamamı, `photos` ve `vaccinations`.
- `AnimalCreate` şunları içerir: `name`, `species`, `breed`, `age_months`, `gender` ve `status` zorunlu; diğerleri opsiyonel ve `photos: [{url, alt, thumb_alt?}]` alır.
  - Panel yaşı `"8 Aylık"`, `"2 Yaş"`, `"1,5 Yaş"` metni olarak tutuyor. API ise **`age_months: int`** alır; dönüşüm frontend'de `parseAgeMonths` ile yapılır.
- `AnimalCreate` kısayolları (panel editörünün yaptığını sunucuda tekrarla, `DashboardPage.tsx` → `formToAnimal`):
  - `location_label` boşsa → barınak adı.
  - `story` boşsa → `[description]`.
  - `card_tags` boşsa → `traits[:2]`.
  - `health_badges` boşsa:
    - `vaccine_status == complete` ise `{icon: "verified", tone: "olive", label: "Aşıları Tam"}`,
    - `is_neutered` ise `{icon: "medical_services", tone: "olive", label: "Kısırlaştırılmış"}`.
- `extra="forbid"` tüm `Create`/`Update` şemalarında açık olsun.

---

## 3. API Endpoint Sözleşmesi (`/api/v1`)

Yetki kısaltmaları:
- **Herkes**: giriş gerekmez.
- **Vatandaş**: `citizen` veya üstü.
- **Personel**: `staff`, `vet` veya `admin` (`STAFF_ROLES`).
- **Vet**: `vet` veya `admin`.
- **Admin**: yalnız `admin`.

Yetkisiz çağrı `401`, yetersiz rol `403` döner.

### 3.1 Sistem ve kimlik doğrulama
| Metot | Path | Yetki | İstek | Yanıt |
|---|---|---|---|---|
| GET | `/health` ve `/api/v1/health` | Herkes | — | `{"status": "ok"}`; DB'ye `SELECT 1` dener, başarısızsa 503 |
| POST | `/auth/token` | Herkes | `application/x-www-form-urlencoded`: `username` (e-posta **veya** `staff_no`), `password` | `{access_token, token_type: "bearer", user: User}`; hatalıysa 401 `E-posta/sicil no veya şifre hatalı.` |
| POST | `/auth/register` | Herkes | `{full_name, email, phone?, password (≥8)}` | `201 User`; rol her zaman `citizen` |
| GET | `/auth/me` | Vatandaş | — | `User` |
| GET | `/users` | Admin | `?role=` | `User[]` |
| POST | `/users` | Admin | `{full_name, email, staff_no?, phone?, role, title, password}` | `201 User` |
| PATCH | `/users/{id}` | Admin | kısmi (`password` dahil) | `User` |
| DELETE | `/users/{id}` | Admin | — | `204`; admin kendini silemez (409) |

JWT payload: `{sub: user.id, role, exp}`; algoritma HS256; süre `ACCESS_TOKEN_EXPIRE_MINUTES` (varsayılan 480). Pasif kullanıcı 401 alır.

### 3.2 Hayvanlar ve tıbbi kayıtlar
| Metot | Path | Yetki | Query / İstek | Yanıt |
|---|---|---|---|---|
| GET | `/animals` | Herkes | `species=dog\|cat`, `status=` (virgüllü çoklu `AnimalStatus`), `age_group=young\|adult\|senior`, `lifestyle=` (`Lifestyle`), `shelter_id=`, `q=` (arama), `featured=true\|false`, `include_adopted=false` (varsayılan; `status` verildiyse yok sayılır), `limit` (≤200), `offset` | `Animal[]` + `X-Total-Count` |
| GET | `/animals/featured` | Herkes | — | `Animal` ("Bu Ayın Hayvanı"); yoksa 404 |
| GET | `/animals/{id}` | Herkes | — | `Animal`; büyük/küçük harf duyarsız eşleşir (frontend `id.toLowerCase()` yapıyor); yoksa 404 `Hayvan bulunamadı.` |
| POST | `/animals` | Personel | `AnimalCreate` | `201 Animal` (listenin başına eklenir) |
| PATCH | `/animals/{id}` | Personel | `AnimalUpdate` | `Animal` |
| DELETE | `/animals/{id}` | Personel | — | `204`; silinen öne çıkan ise kalan ilk hayvan öne çıkar (Bölüm 4.3) |
| POST | `/animals/{id}/feature` | Personel | — | `Animal`; diğer tüm hayvanlarda `is_featured=false` |
| POST | `/animals/{id}/photos` | Personel | `multipart/form-data`: `file`, `alt`, `thumb_alt?`, `position?` **veya** JSON `{url, alt, thumb_alt?}` | `201 AnimalPhoto` |
| PATCH | `/animals/{id}/photos/{photo_id}` | Personel | `{alt?, thumb_alt?, position?}` | `AnimalPhoto` |
| DELETE | `/animals/{id}/photos/{photo_id}` | Personel | — | `204` (dosya `/uploads` altındaysa diskten de silinir) |
| GET | `/animals/{id}/medical-records` | Herkes | — | `MedicalRecord[]` |
| POST | `/animals/{id}/medical-records` | Vet | `{record_type, title, notes?, date_administered, next_due_date?}` | `201 MedicalRecord` |
| PATCH | `/medical-records/{id}` | Vet | kısmi | `MedicalRecord` |
| DELETE | `/medical-records/{id}` | Vet | — | `204` |

Frontend filtre karşılıkları:
- Ana sayfa "Durum: Tedavide" → `status=under_treatment`; "Sahiplenilebilir" → `status=available`.
- Dostlarımız sayfası "yaşam tarzı" → `lifestyle=`.
- Panel "Barınak" filtresi → `shelter_id=`.
- Public listeler öne çıkan hayvanı göstermez; frontend bunun için `featured=false` kullanır (`listedAnimals` seçicisi).

### 3.3 Acil destek kampanyaları ve bağışlar
| Metot | Path | Yetki | Query / İstek | Yanıt |
|---|---|---|---|---|
| GET | `/supports` | Herkes | `status=published\|draft\|completed\|all` (varsayılan `published`; `published` dışı değerler **Personel** ister, yoksa 403), `urgency=`, `support_type=`, `featured=` | `SupportNotification[]` |
| GET | `/supports/featured` | Herkes | — | yayındaki öne çıkan kampanya; yoksa ilk yayındaki; hiç yoksa 404 |
| GET | `/supports/{id}` | Herkes (yayında değilse Personel) | — | `SupportNotification` |
| POST | `/supports` | Personel | `SupportCreate` | `201` (listenin başına) |
| PATCH | `/supports/{id}` | Personel | kısmi; `collected_amount` `0..target_amount` aralığına kırpılır | `SupportNotification` |
| DELETE | `/supports/{id}` | Personel | — | `204` |
| POST | `/supports/{id}/feature` | Personel | — | diğerlerinde `is_featured=false` |
| POST | `/supports/{id}/adjust` | Personel | `{delta: int}` | panel ± butonları; sonuç `0..target_amount` aralığına kırpılır |
| POST | `/supports/{id}/contributions` | Herkes | `{quantity ≥1, donor_name, donor_email, anonymous: bool, donor_phone?}` | `201 {id, status, date_label, amount, target}`; yalnız `published` kampanyaya (aksi 409). `contribution` türünde talep oluşturur. |

### 3.4 Barınaklar
| Metot | Path | Yetki | İstek | Yanıt |
|---|---|---|---|---|
| GET | `/shelters` | Herkes | — | `Shelter[]` |
| GET | `/shelters/nearest` | Herkes | `lat`, `lng`, `limit=1` | `[{shelter: Shelter, distance_km: float}]` (haversine, frontend `lib/geo.ts` ile aynı formül) |
| GET | `/shelters/export` | Personel | — | panelin "JSON İndir" çıktısı: `[{id, name, district, lat, lng, address}]`, `Content-Disposition: attachment; filename=barinaklar.json` |
| GET | `/shelters/{id}` | Herkes | — | `Shelter` |
| POST | `/shelters` | Personel | `{name, district, address, phone?, lat, lng}` | `201`; `35 < lat < 43` ve `25 < lng < 45` değilse 422 `Konum Türkiye sınırları içinde değil.` |
| PATCH | `/shelters/{id}` | Personel | kısmi (aynı doğrulama) | `Shelter` |
| DELETE | `/shelters/{id}` | Personel | — | `204`; bağlı hayvanların `shelter_id`'si NULL olur |

Adresten koordinat bulma (geocoding) **frontend'de yerel listeyle** yapılıyor; backend dış servise istek **atmaz**.

### 3.5 Gönüllülük
| Metot | Path | Yetki | İstek | Yanıt |
|---|---|---|---|---|
| GET | `/volunteer/roles` | Herkes | — | `VolunteerRole[]` |
| POST / PATCH / DELETE | `/volunteer/roles[/{id}]` | Personel | `{title, description, icon, summary_label?}` (boşsa `summary_label = title`) | `VolunteerRole` / `204` |
| GET | `/volunteer/shifts` | Herkes | — | `VolunteerShift[]` |
| POST / PATCH / DELETE | `/volunteer/shifts[/{id}]` | Personel | `{label, time, quota, filled?}`; `filled` `0..quota` aralığına kırpılır | `VolunteerShift` / `204` |
| POST | `/volunteer/shifts/{id}/adjust` | Personel | `{delta: int}` | panel ± butonları, `0..quota` aralığına kırpılır |
| POST | `/volunteer/applications` | Herkes | `{role_id, shift_id, full_name, phone, email, experience, note?, consent: true}` | `201 {id, status, date_label, target}`; `consent` false ise 422 |

### 3.6 Sahiplenme ve ziyaret başvuruları, takip
| Metot | Path | Yetki | İstek | Yanıt |
|---|---|---|---|---|
| POST | `/adoption-applications` | Herkes | `{animal_id, name, phone, email, housing, other_pets, reason?, consent: true}` (alanlar `AdoptionFormValues` ile aynı) | `201 {id, status, date_label, target}`; hayvan `adopted` ise 409 `Bu dostumuz yuvasına kavuştu.` |
| POST | `/visit-requests` | Herkes | `{animal_id?, full_name, phone, email?, preferred_date?, note?}` | `201 {id, status, date_label, target}` |
| GET | `/tracking` | Herkes | `phone` (zorunlu), `category=adoption\|volunteer\|donation\|visit` | `TrackingRecord[]` (Bölüm 4.8); kayıt yoksa `[]` |
| GET | `/me/requests` | Vatandaş | — | giriş yapmış vatandaşın `user_id` **veya** telefonu eşleşen `TrackingRecord[]` kayıtları |

Giriş yapmış bir vatandaş public POST endpoint'lerini çağırırsa talep `user_id` ile ilişkilendirilir. Giriş **zorunlu değildir**.

### 3.7 Personel paneli: talepler, içerik, istatistik
| Metot | Path | Yetki | İstek | Yanıt |
|---|---|---|---|---|
| GET | `/requests` | Personel | `type=`, `status=`, `limit`, `offset` | `StaffRequest[]` (en yeni önce: `created_at DESC`) + `X-Total-Count` |
| GET | `/requests/{id}` | Personel | — | `StaffRequest` |
| PATCH | `/requests/{id}/resolve` | Personel | `{status, reply}`; `reply` boş olamaz | `StaffRequest`; `status` türün kümesinde değilse 422. Kurallar: Bölüm 4.4 |
| GET | `/happy-tails` | Herkes | — | `HappyTail[]` |
| POST / PATCH / DELETE | `/happy-tails[/{id}]` | Personel | `{animal_name, family, adopted_when?, photo, quote?}` | `HappyTail` / `204` (yeniler başa) |
| GET | `/site/settings` | Herkes | — | `SiteSettings` |
| PUT | `/site/settings` | Personel | `SiteSettings` (metinler `strip()`) | `SiteSettings` |
| GET | `/site/weekly-story` | Herkes | — | `WeeklyStory` |
| PUT | `/site/weekly-story` | Personel | `WeeklyStory` (kısmi gönderim de kabul edilir) | `WeeklyStory` |
| POST | `/uploads` | Personel | `multipart/form-data`: `file` | `201 {url}` (Bölüm 4.9) |
| GET | `/stats/public` | Herkes | — | `{waiting_count, adoption_count, monthly_adoptions}`: `waiting_count` = sahiplenilmemiş hayvan sayısı, `adoption_count` = `adopted` sayısı + kabul edilmiş sahiplenme talepleri |
| GET | `/stats/dashboard` | Personel | — | `{pending_requests, active_animals, featured_animal_name, featured_campaign_percent, featured_campaign_title}`: panelin 4 KPI kartı |

---

## 4. İş Kuralları (frontend davranışının sunucudaki karşılığı)

### 4.1 Hayvan listesi
- `include_adopted=false` iken `status != adopted`.
- `age_group` filtresi `age_months` üzerinden hesaplanır (Bölüm 2.2), saklanmaz.
- `lifestyle` filtresi: JSON dizisinde eleman arama. Postgres'te `lifestyles @> '["bahce"]'`; SQLite testlerinde Python tarafında filtrele veya `json_each` kullan.

### 4.2 Türkçe arama (`q`)
- Arama alanları (`frontend/src/lib/format.ts` → `searchText`): `name`, `breed`, tür etiketi (`Köpek`/`Kedi`), `card_tags`, `traits`. `code` da eklenir (panel "kayıt no" ile arıyor).
- Postgres `lower()` Türkçe `I/İ` dönüşümünü yanlış yapar. Bu yüzden her kayıtta `search_text` kolonu Python'da üretilir:
  - `tr_lower()`: önce `I→ı`, `İ→i`, sonra `.lower()`.
  - Sorgu da aynı fonksiyondan geçirilir ve `search_text LIKE %q%` ile aranır.
- `search_text` her create/update'te yeniden hesaplanır.

### 4.3 "Ayın Hayvanı" ve ana kampanya
- `POST /animals/{id}/feature` aynı transaction'da diğer tüm hayvanları `false` yapar. Kampanyalar için de aynısı geçerli.
- `PATCH` ile `is_featured: true` gönderilirse aynı kural uygulanır.
- Öne çıkan hayvan silinirse `position` sırasındaki ilk kalan hayvan öne çıkar (`DashboardPage.tsx` → `onDelete`).

### 4.4 Talep sonuçlandırma (`PATCH /requests/{id}/resolve`)
1. `status` değeri `REQUEST_STATUS_BY_TYPE[type]` içinde olmalı.
2. `reply`, `reply_author = current_user.title` ve `replied_at = now()` yazılır.
3. **Bağış sayımı:** `type == contribution` ve `campaign_id` varsa:
   - `now_counted = (status == "Teslim Alındı")`.
   - `now_counted != counted` ise kampanyanın `collected_amount` değeri `quantity` kadar artar (`now_counted=true`) veya azalır (`false`). Alt sınır 0'dır.
   - Ardından `counted = now_counted` yapılır. Böylece aynı bağış iki kez sayılmaz.
   - Bu adım tek transaction'da yapılır ve kampanya satırı `SELECT … FOR UPDATE` ile kilitlenir (SQLite'ta kilit atlanır).

### 4.5 Talep ID'si ve `target` metni
- ID öneki: `adoption → TAL`, `volunteer → GNL`, `visit → ZYR`, `contribution → KTK`.
- Numara Postgres sequence'ından gelir: `request_number_seq`, `START 9100`. Biçim `{PREFIX}-{n}`, ör. `TAL-9100`. SQLite testlerinde `max+1` yeterli.
- `target` sunucuda frontend'deki ile aynı biçimde üretilir:
  - adoption: `"{animal.name} ({animal.breed})"` → `Poyraz (Golden Kırması)`
  - volunteer: `"{role.title} • {shift.label}"` → `Köpek Yürüyüşü • Cumartesi Sabah`
  - visit: `"{animal.name} ile Tanışma Ziyareti"`, hayvan yoksa `"Barınak Ziyareti"`
  - contribution: `"{support.title} — {quantity} {unit}"`, `unit_size_kg` varsa sonuna ` ({quantity*unit_size_kg} kg)` eklenir (`format.ts` → `quantityLabel`).
  - `unit_size_kg` sayısı `float` olarak saklanır ama metne yazılırken küsuratı yoksa tam sayı yazılır: 15.0 → `15`. Aynı kural `30 kg` gibi `quantity*unit_size_kg` sonucu için de geçerli. Python'un varsayılan `str()` dönüşümü `15.0` yazacağı için `int` dönüşümü kullan.
- Bağışta `applicant`: `anonymous` true ise `İsimsiz Destekçi`, değilse `donor_name`.
- Bağışta `amount = quantity × unit_price` sunucuda hesaplanır; istemciden gelen tutar kullanılmaz.
- Yeni talebin durumu her zaman `Beklemede`, `counted=false`.
- Gönüllü başvurusu vardiyanın `filled` değerini **otomatik artırmaz**; panel elle yönetir.

### 4.6 Türkçe tarih etiketleri (`app/utils/turkish.py`)
- `StaffRequest.date_label`: `created_at` (İstanbul saati) → `"18 Ara 2026"`: iki haneli gün + kısa ay + yıl.
  Kısa aylar: `Oca, Şub, Mar, Nis, May, Haz, Tem, Ağu, Eyl, Eki, Kas, Ara`.
- `TrackingRecord.date_label`: `"14 Aralık 2026"`: gün başında sıfır yok + uzun ay + yıl.
  Uzun aylar: `Ocak, Şubat, Mart, Nisan, Mayıs, Haziran, Temmuz, Ağustos, Eylül, Ekim, Kasım, Aralık`.
- `StaffResponse.time`: `replied_at` → `"15 Aralık • 11:20"`.
- Bu fonksiyonlar `locale` modülüne **bağlı olmadan** (Railway konteynerinde `tr_TR` yok) sabit ay listeleriyle yazılır ve birim testleri olur.

### 4.7 Telefon normalizasyonu
`normalize_phone()` sırasıyla şunları yapar:
1. Rakam olmayan karakterleri at.
2. `90` ile başlayıp 12 hane ise baştaki `90`'ı `0` ile değiştir.
3. `5` ile başlayıp 10 hane ise başa `0` ekle.

Örnek: `"0532 480 19 24"`, `"+90 532 480 19 24"` ve `"5324801924"` hepsi `"05324801924"` olur. Sonuç `phone_normalized` kolonuna yazılır ve `/tracking` bu kolonla eşleşir.

### 4.8 Takip kaydı üretimi (`requests` → TS `TrackingRecord`)
Ortak alanlar:
- `id`.
- `category`: `contribution → donation`, diğer türler aynı adı alır.
- `date_label`: uzun Türkçe tarih.
- `status_label`: `public_status_label` varsa o, yoksa `status`.
- `status_icon` / `status_tone`: `public_*` varsa onlar, yoksa şu tablo:

| status | icon | tone |
|---|---|---|
| Beklemede | `schedule` | `pending` |
| Onaylandı | `check_circle` | `success` |
| Randevu Verildi | `event_available` | `success` |
| Teslim Alındı | `task_alt` | `success` |
| Reddedildi / İptal Edildi | `cancel` | `pending` |

Tür bazında ek alanlar:
- **adoption** (`Adoption`):
  - `animal_id` (null ise `""`).
  - `details` = `public_details` veya `"{konut etiketi} • {evcil etiketi}"`.
    - Konut etiketleri: `apartment → Apartman dairesi`, `garden → Bahçeli ev`, `detached → Müstakil ev`.
    - Evcil etiketleri: `no → Başka evcil hayvan yok`, `yes → Evde başka evcil hayvan var`.
  - `response` = reply boşsa `null`; değilse `{author: reply_author, time, message: reply}`.
- **volunteer** (`VolunteerApplication`):
  - `title` = `public_title` veya `"{role.summary_label} — {shift.label}"`.
  - `details` = `public_details` veya `"Seçilen Vardiya: {shift.label} ({shift.time})"`.
  - `response` adoption'daki gibi.
- **donation** (`Donation`):
  - `icon` = `food → inventory_2`, `medical → vaccines`, `supplies → inventory_2`.
  - `title` = `public_title` veya `target`.
  - `note_animal_ids`.
  - `note` = `public_note` veya `reply` veya `""`.
- **visit**: frontend'de takip sekmesi (`Ziyaret Randevuları`) var ama `TrackingRecord` union'ında visit şekli yok. Şu şekli dön: `{…ortak alanlar, category: "visit", animal_id, title: target, details: public_details veya "", response}`. Frontend tipi Faz 3'te eklenecek.
- Sıralama: `created_at DESC`.

**Gizlilik:** `/tracking` yalnız yukarıdaki alanları döner. E-posta, telefon ve `details` içeriği **dönmez**.
IP başına dakikada 20 istek sınırı uygula (bellek içi basit sayaç yeterli; aşılırsa 429 `Çok fazla deneme, lütfen biraz sonra tekrar deneyin.`).

### 4.9 Dosya yükleme
- İzin verilen türler: `image/jpeg`, `image/png`, `image/webp`. Uzantı içerikten belirlenir. Boyut sınırı `MAX_UPLOAD_MB` (varsayılan 5). Aşılırsa 413, tür hatalıysa 415.
- Dosya adı `uuid4().hex + uzantı`, `UPLOAD_DIR` altına yazılır. Kullanıcı dosya adı **kullanılmaz** (path traversal'a karşı).
- Yanıttaki `url`:
  - `PUBLIC_BASE_URL` tanımlıysa `"{PUBLIC_BASE_URL}/uploads/{ad}"` (mutlak),
  - tanımlı değilse `"/uploads/{ad}"`.
- `app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")`. Klasör uygulama açılışında `os.makedirs(..., exist_ok=True)` ile oluşturulur.

### 4.10 Hata biçimi
FastAPI standardı `{"detail": "..."}` kullanılır; mesajlar Türkçedir. 422 doğrulama hatalarında FastAPI'nin varsayılan liste biçimi korunur.

---

## 5. Seed Verisi (`backend/seed.py`)

- Komut: `cd backend && python seed.py`. **İdempotent**: kayıtlar `id`'ye göre upsert edilir; iki kez çalıştırmak tekrar kayıt üretmez.
- `python seed.py --reset` önce seed tablolarını boşaltır. `ENVIRONMENT=production` iken `--reset` reddedilir.
- Veri `backend/seed_data.py` içine **`frontend/src/data/mock.ts`'ten birebir aktarılır**: aynı ID'ler, metinler, sayılar, sıra. Python literal olarak yaz; TS dosyasını çalışma anında parse etme.
- Aktarılacaklar:

| mock.ts export'u | Hedef tablo | Not |
|---|---|---|
| `shelters` (5) | `shelters` | |
| `animals` (7) | `animals`, `animal_photos`, `medical_records` | `records()` ile üretilen ID'ler: `poyraz-mr-1` … `galleryExtras` fotoğrafları da eklenir. `pamuk.is_featured = true` |
| `supportNotifications` (3) | `support_notifications` | `mama` öne çıkan |
| `volunteerRoles` (4), `volunteerShifts` (4) | `volunteer_roles`, `volunteer_shifts` | |
| `happyTails` (3) | `happy_tails` | |
| `weeklyStory` | `weekly_story` | |
| `siteSettings` | `site_settings` | |
| `staffRequests` (6) | `requests` | `date_label` → `created_at`: `"18 Ara 2026"` → `2026-12-18 12:00 Europe/Istanbul`. `KTK-3291` `counted=true`. Yanıtı olanlarda `reply_author = "Vet. Dr. Elif Aydın"` |
| `trackingRecords['05324801924']` (4) | `requests` | Telefonu `0532 480 19 24`, başvuran `Örnek Vatandaş`. Ayrıntılar aşağıda. |
| `currentUser` | `users` | `u-elif`, rol `vet` |

`trackingRecords` kayıtlarının dönüşümü (takip ekranı mock ile birebir aynı görünmeli):

| id | type | ilişki | status | public_* / diğer alanlar |
|---|---|---|---|---|
| `SHP-2026-1042` | adoption | `animal_id=poyraz` | `Onaylandı` | label `Ön Onay Verildi`, icon `check_circle`, tone `success`, details `Apartman dairesi • Bahçeye erişim • İlk görüşme talebi`, reply = mock mesajı, `reply_author = "Barınak Ekibi Yanıtı — Vet. Hekim Ahmet Y."`, `replied_at = 2026-12-15 11:20`, `created_at = 2026-12-14` |
| `GNL-2026-4812` | volunteer | `role=yuruyus`, `shift=cmt-sabah` | `Onaylandı` | label `Oryantasyon Bekleniyor`, icon `schedule`, tone `pending`, title `Köpek Yürüyüşü & Sosyalleşme — Cumartesi Sabah`, details `Seçilen Vardiya: Cumartesi 10:00 – 13:00`, reply + `reply_author = "Gönüllü Koordinatörü — Selin K."`, `replied_at = 2026-12-16 16:45`, `created_at = 2026-12-16` |
| `BGS-2026-8831` | contribution | `campaign_id=mama`, `quantity=2` | `Teslim Alındı` | `counted=true`, icon tablodan (`inventory_2`), title `Yavru Köpek Kuru Mama İhtiyacı — 2 Paket (15 kg)`, note mock'taki metin, `note_animal_ids=[]`, `created_at = 2026-12-08` |
| `BGS-2026-7410` | contribution | `campaign_id=asi`, `quantity=2` | `Teslim Alındı` | `counted=true`, label `Uygulandı`, title `Kış Dönemi Karma Aşı Desteği — 2 Doz`, `note_animal_ids=["lokum","tarcin"]`, note `isimli dostlarımızın aşı takviminde kullanıldı.`, `created_at = 2026-11-22` |

`counted=true` seed edilen bağışlar zaten mock'taki `collected_amount` değerine dahildir. Seed `collected_amount` değerini **değiştirmez**.

Test kullanıcıları:

| id | rol | full_name | email | staff_no | title | phone |
|---|---|---|---|---|---|---|
| `u-admin` | admin | Sistem Yöneticisi | `admin@patiyuva.bel.tr` | `PY-0001` | Sistem Yöneticisi | — |
| `u-elif` | vet | Elif Aydın | `elif.aydin@patiyuva.bel.tr` | `PY-1042` | Vet. Dr. Elif Aydın | — |
| `u-selin` | staff | Selin Kaya | `selin.kaya@patiyuva.bel.tr` | `PY-2210` | Barınak Personeli Selin Kaya | — |
| `u-vatandas` | citizen | Örnek Vatandaş | `vatandas@ornek.com` | — | Örnek Vatandaş | `0532 480 19 24` |

Şifreler:
- Hepsinin şifresi `SEED_USER_PASSWORD` env değişkeninden okunur.
- Tanımlı değilse ve `ENVIRONMENT != production` ise `PatiYuva2026!` kullanılır.
- `production` ortamında tanımlı değilse seed hata verip durur.
- Seed çıktısında şifre **yazdırılmaz**.

`requests` sequence'ı seed sonunda mevcut en büyük `TAL/GNL/ZYR/KTK-n` numarasının üstüne ayarlanır (`setval`).

---

## 6. Railway Deploy Uyumluluğu (Kritik)

### 6.1 Ortam değişkenleri (`backend/app/core/config.py`, `pydantic-settings`)
| Değişken | Zorunlu | Varsayılan | Açıklama |
|---|---|---|---|
| `DATABASE_URL` | evet | — | Railway `postgresql://…` verir. Config, `postgres://` ve `postgresql://` ile başlayan değerleri `postgresql+psycopg://` biçimine çevirir |
| `SECRET_KEY` | evet | — | JWT imzası. `production`'da 32 karakterden kısaysa uygulama açılmaz |
| `UPLOAD_DIR` | hayır | `./uploads` | Railway'de Volume yolu: `/data/uploads` |
| `CORS_ORIGINS` | hayır | `http://localhost:5173` | Virgülle ayrılmış liste, ör. `https://patiyuva.up.railway.app,http://localhost:5173` |
| `ENVIRONMENT` | hayır | `development` | `development` / `test` / `production` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | hayır | `480` | |
| `MAX_UPLOAD_MB` | hayır | `5` | |
| `PUBLIC_BASE_URL` | hayır | boş | Yükleme URL'lerini mutlak yapmak için, ör. `https://patiyuva-api.up.railway.app` |
| `SEED_USER_PASSWORD` | prod'da seed için evet | — | Bölüm 5 |
| `PORT` | Railway verir | `8000` | Uvicorn portu |

Hiçbir gizli değer koda veya repoya yazılmaz. `backend/.env` git'e girmez; `backend/.env.example` girer:

```dotenv
# backend/.env.example — copy to backend/.env for local development
ENVIRONMENT=development
DATABASE_URL=postgresql+psycopg://patiyuva:patiyuva@localhost:5432/patiyuva
SECRET_KEY=change-me-to-a-long-random-string-at-least-32-chars
UPLOAD_DIR=./uploads
CORS_ORIGINS=http://localhost:5173
ACCESS_TOKEN_EXPIRE_MINUTES=480
MAX_UPLOAD_MB=5
PUBLIC_BASE_URL=
SEED_USER_PASSWORD=
```

### 6.2 Başlatma komutu
Railway'de servis **Root Directory = `backend`**. `backend/railway.json`:

```json
{
  "$schema": "https://railway.com/railway.schema.json",
  "deploy": {
    "startCommand": "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'",
    "healthcheckPath": "/health",
    "healthcheckTimeout": 60,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 5
  }
}
```

- Aynı komut `backend/Procfile` içine de yazılır: `web: alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`.
- Python sürümünü sabitlemek için `backend/.python-version` dosyasına `3.12` yazılır.
- Seed deploy sırasında **otomatik çalışmaz**. İlk kurulumda elle çalıştırılır: Railway shell'inde `python seed.py`.

### 6.3 Kalıcı `/uploads` (Railway Volume)
- Backend servisine bir Volume eklenir, mount path `/data`. `UPLOAD_DIR=/data/uploads` tanımlanır.
- Uygulama açılışta klasörü oluşturur. Volume yoksa yüklenen dosyalar her deploy'da silinir; bu durum dokümante edilir ve `ENVIRONMENT=production` iken `UPLOAD_DIR` `/data` altında değilse açılışta **uyarı logu** basılır.

### 6.4 Alembic
- `alembic/env.py`, `DATABASE_URL`'i config'den okur; `alembic.ini`'ye URL yazılmaz.
- İlk migration `alembic revision --autogenerate -m "initial schema"` ile oluşturulur ve **elle gözden geçirilir**:
  - enum tipleri,
  - partial unique index'ler,
  - `request_number_seq` sequence'ı.
- Model değişikliği = yeni migration. Mevcut migration dosyası düzenlenmez.

---

## 7. CORS ve Güvenlik

- `CORSMiddleware`: `allow_origins=CORS_ORIGINS`, `allow_methods=["*"]`, `allow_headers=["Authorization", "Content-Type"]`, `expose_headers=["X-Total-Count", "Content-Disposition"]`, `allow_credentials=False` (token header ile taşınır, cookie yok).
- Şifreler yalnız hash'lenmiş saklanır; hiçbir yanıtta veya logda şifre ya da token görünmez.
- Public POST endpoint'lerinde metin alanlarına makul uzunluk sınırları konur (ör. isim ≤ 120, not/gerekçe ≤ 2000).
- SQL her zaman ORM/parametreli. Ham string birleştirme yok.

---

## 8. Klasör Yapısı (`backend/`)

```text
backend/
├── AGENTS.md                  # en sonda kökten buraya taşınır
├── .env.example
├── .python-version
├── Procfile
├── railway.json
├── requirements.txt
├── alembic.ini
├── alembic/
│   ├── env.py
│   └── versions/
├── seed.py                    # CLI: python seed.py [--reset]
├── seed_data.py               # mock.ts verisinin Python karşılığı
├── app/
│   ├── main.py                # FastAPI app, router'lar, CORS, /uploads mount, /health
│   ├── core/
│   │   ├── config.py          # Settings (pydantic-settings)
│   │   └── security.py        # hash, JWT, get_current_user, require_roles(...)
│   ├── db.py                  # engine, SessionLocal, Base, get_db
│   ├── models/                # SQLAlchemy modelleri (tablo başına dosya)
│   ├── schemas/               # Pydantic v2 şemaları
│   ├── routers/               # auth, users, animals, medical, supports, shelters,
│   │                          # volunteer, applications, tracking, requests,
│   │                          # content (tails/site), uploads, stats
│   ├── services/              # requests (id/target/resolve), tracking, featured, search
│   └── utils/
│       ├── turkish.py         # tr_lower, slugify, tarih etiketleri
│       └── phone.py           # normalize_phone
└── tests/
    ├── conftest.py
    └── test_*.py
```

---

## 9. Testler (`pytest`)

- `cd backend && pytest` hiçbir dış servise ihtiyaç duymadan geçmeli. Varsayılan test DB'si: SQLite (dosya ya da `StaticPool` ile in-memory).
  - Test DB'si `Base.metadata.create_all` ile kurulur.
  - `TEST_DATABASE_URL` tanımlıysa testler Postgres'te koşar ve şema Alembic ile kurulur.
- `conftest.py` şunları sağlar:
  - her test için temiz DB,
  - `seed_data`'dan yüklenmiş veri,
  - `UPLOAD_DIR` olarak `tmp_path`,
  - her rol için token üreten yardımcılar.
- En az şu senaryolar test edilmeli:
  1. **Sözleşme:** `GET /animals/poyraz` yanıtının anahtar kümesi TS `Animal` alanlarıyla birebir aynı. `breed_short` yoksa anahtar yok, `tarcin`'de `"Tekir"`. `vaccinations[0].next_due_date` `"2027-11-14"`, cerrahi kayıtta `null`.
  2. Filtreler:
     - `species=cat` → `tarcin, mavis, zeytin`.
     - `age_group=young` → `tarcin` (12 ay) ve `lokum` (8 ay).
     - `status=under_treatment` → `mavis, boncuk`.
     - `lifestyle=bahce`.
     - `q=tekir` ve `q=KEDİ` (Türkçe büyük harf).
     - `featured=false` pamuk'u dışlar.
     - `X-Total-Count` doğru.
  3. `GET /animals/featured` → `pamuk`. `POST /animals/tarcin/feature` sonrası tek öne çıkan `tarcin`. Öne çıkan silinince ilk hayvan öne çıkar.
  4. Yetki:
     - anonim `POST /animals` → 401,
     - `citizen` → 403,
     - `staff` → 201,
     - `staff` tıbbi kayıt ekleyemez (403), `vet` ekler.
  5. `POST /auth/token` hem e-posta hem `staff_no` ile çalışır, yanlış şifre 401 döner.
  6. Sahiplenme başvurusu `TAL-…` ID'si, `Beklemede` durumu ve doğru `target` üretir. `adopted` bir hayvana başvuru 409 döner.
  7. Bağış: `quantity=2` → `amount = 1700` (mama).
     - `Teslim Alındı` ile sonuçlandırınca `collected_amount` 36 → 38.
     - Tekrar `Teslim Alındı` göndermek değiştirmez.
     - `İptal Edildi` 36'ya geri alır.
  8. Geçersiz durum (`adoption` için `Teslim Alındı`) 422 döner.
  9. `/tracking?phone=+90 532 480 19 24` mock'taki 4 kaydı aynı `id`, `status_label`, `date_label` (`14 Aralık 2026`) ve `response.time` (`15 Aralık • 11:20`) ile döner. `phone=0555 000 00 00` boş dizi döner.
  10. Kampanya `adjust` ve vardiya `adjust` sınırlara kırpılır. Barınak koordinat doğrulaması çalışır.
  11. Upload:
      - png kabul edilir ve `/uploads/...` URL'si döner; dosya GET ile okunabilir.
      - `.txt` dosyası 415 döner.
      - limit üstü dosya 413 döner.
  12. `seed.py` iki kez çalıştırılınca kayıt sayıları değişmez.
  13. `utils/turkish.py` (tarih etiketleri, `tr_lower`, `slugify("Fındık")` öneki `findik-`) ve `normalize_phone` birim testleri.

---

## 10. Frontend Entegrasyonu ve Sınırlar

### 10.1 Faz 2 (bu görev): sadece backend
- **`frontend/` altında hiçbir dosya değiştirilmez**. Tasarım, CSS, Tailwind ayarları, bileşenler ve `mock.ts` olduğu gibi kalır.
- Kök dizindeki orijinal HTML dosyalarına (`index.html`, `dostlarimiz.html` …) ve `assets/` klasörüne dokunulmaz.
- İş, `pytest` tamamen geçtiğinde ve `uvicorn app.main:app` yerel Postgres ile açılıp `python seed.py` sonrası `GET /api/v1/animals` 7 hayvan döndürdüğünde bitmiş sayılır.

### 10.2 Faz 3 (ayrı görev, ayrı branch, ör. `feat/frontend-api-integration`): frontend'i API'ye bağlama
Bu bölüm o adımın planıdır; Faz 2'de **uygulanmaz**.

1. **Ortam değişkeni:** `frontend/.env` → `VITE_API_URL=http://localhost:8000` (Railway'de frontend servisinin değişkeni). `frontend/.env.example` eklenir.
2. **İstemci:** `frontend/src/api/client.ts`:
   - `fetch` sarmalayıcısı: `${import.meta.env.VITE_API_URL}/api/v1${path}`, JSON, `Authorization: Bearer <token>`.
   - `X-Total-Count` header'ını okur. Hataları `detail` mesajıyla fırlatır.
   - Ayrıca `assetUrl(url)` yardımcısı: `/uploads/` ile başlayan URL'lerin önüne `VITE_API_URL` eklenir. `/assets/` URL'leri frontend'in kendi dosyalarıdır, değişmez.
3. **Veri yükleme:** `DataContext.tsx`'teki `initialData()` mock yerine açılışta paralel istekler atar. Yüklenene kadar mock verisi gösterilebilir. Eşleme:

| `PatiData` anahtarı | Endpoint |
|---|---|
| `animals` | `GET /animals?include_adopted=true` |
| `supports` | public: `GET /supports`; panelde: `GET /supports?status=all` |
| `shelters` | `GET /shelters` |
| `roles` / `shifts` | `GET /volunteer/roles`, `GET /volunteer/shifts` |
| `tails` | `GET /happy-tails` |
| `story` | `GET /site/weekly-story` |
| `settings` | `GET /site/settings` |
| `requests` | `GET /requests` (yalnız panel, token ile) |
| `currentUser` (mock) | `GET /auth/me` |
| `trackingRecords` (mock) | `GET /tracking?phone=` |

4. **Yazma işlemleri:** `update(key, fn)` ile yapılan yerel değişiklikler, ilgili API çağrısı başarılı olduktan sonra sunucu yanıtıyla state'e yazılır. `createRequest()` yerel ID üretmeyi bırakır ve başvuruyu şu endpoint'lere gönderir:
   - `POST /adoption-applications`
   - `POST /volunteer/applications`
   - `POST /supports/{id}/contributions`

   Başarı ekranında dönen `id` gösterilir (gönüllü sayfasındaki `Başvuru No`).
5. **Kimlik doğrulama:**
   - `AuthPage` formu `POST /auth/token` çağırır (form-encoded) ve token'ı bellekte + `localStorage`'da tutar.
   - `/barinak-paneli` rotası token yoksa veya rol `citizen` ise `/personel-giris`'e yönlendirir.
   - "Çıkış" token'ı siler.
   - `StaffLoginModal` aynı akışı kullanır.
6. **Tip uyumu:**
   - `types/index.ts` içinde `UserRole` → `'citizen' | 'staff' | 'vet' | 'admin'` yapılır; şu an `veterinarian` yazıyor ve backend `vet` döner.
   - `TrackingRecord` union'ına visit şekli eklenir (Bölüm 4.8).
7. **Sadece UI metni olarak frontend'de kalanlar** (backend'e taşınmaz): `heroStats` metinleri, `processSteps`, `visitBanner`, `lifestyleOptions`, `volunteerPerks`, `volunteerExperienceOptions`, `homeVolunteerSlots`, `weekendQuotas`, `homeTestimonial`, `panelPhotoSuggestions`, `roleIconOptions`.
   - `trackingDemoPhones` demo amaçlıdır; seed'deki vatandaş numarasıyla çalışmaya devam eder.
   - Sayısal istatistikler istenirse `GET /stats/public`'ten alınabilir.
8. **Tasarım kuralı Faz 3'te de geçerli:** Yalnızca veri katmanı değişir; JSX yapısı, sınıflar ve CSS değişmez. Panel editörüne dosya yükleme butonu gibi **yeni bir UI öğesi** gerekiyorsa önce kullanıcı onayı alınır.

---

## 11. Git ve Dokümantasyon Kuralları

1. Başlamadan: `git checkout main && git pull && git checkout -b feat/backend-api`. **`main`'e doğrudan commit yok.**
2. `.gitignore`'a eklenecekler:
   ```gitignore
   # Backend
   backend/.env
   backend/.venv/
   backend/uploads/
   backend/.pytest_cache/
   __pycache__/
   *.pyc
   ```
   `AGENTS.md`, `CLAUDE.md` ve diğer `.md` dosyaları **asla** `.gitignore`'a eklenmez. Mevcut `!.env.example` kuralı `backend/.env.example`'ın da repoya girmesini sağlar; bunu bozma.
3. Her dosya değişikliğinde değil, **anlamlı kilometre taşlarında** Conventional Commits ile commit at. Önerilen sıra:
   - `chore(backend): scaffold fastapi project and settings`
   - `feat(backend): add database models and initial migration`
   - `feat(backend): add jwt auth and role-based access`
   - `feat(backend): add public animal, support and content endpoints`
   - `feat(backend): add applications, tracking and staff panel endpoints`
   - `feat(backend): add local photo uploads`
   - `feat(backend): add seed script from frontend mock data`
   - `test(backend): add api and contract tests`
   - `chore(backend): add railway deployment config`
4. Kapanış:
   1. `pytest` yeşil.
   2. `git mv AGENTS.md backend/AGENTS.md`.
   3. Commit: `docs(backend): move AGENTS.md to backend directory`.
   4. `git push -u origin feat/backend-api`.

   `main`'e merge **yapılmaz**; kullanıcı karar verir.

---

## 12. Kesin Yasaklar

- `frontend/` altındaki herhangi bir dosyayı değiştirmek (Faz 2'de).
- Frontend tiplerinden farklı alan adı, camelCase alias veya farklı enum değeri kullanmak.
- Gizli değerleri (şifre, `SECRET_KEY`, DB URL) koda, seed çıktısına veya repoya yazmak.
- Dış geocoding, harita veya e-posta servislerine istek atmak.
- Mevcut bir Alembic migration dosyasını sonradan düzenlemek.
- `.md` dosyalarını `.gitignore`'a eklemek.
- `main` branch'ine doğrudan commit atmak veya merge etmek.
