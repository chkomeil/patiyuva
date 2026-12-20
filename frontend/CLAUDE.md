# Proje: PatiYuva — Frontend (Faz 1: HTML/CSS → React Dönüşümü)

## 1. Görev ve Kapsam
Bu fazın amacı, projedeki ham HTML/CSS sayfalarını (Google Stitch çıktıları ve elle yapılan düzenlemeler) **tasarımı birebir koruyarak** modüler, temiz ve tip güvenli bir **React + TypeScript** uygulamasına dönüştürmektir.
- **Kapsam İçi:** `frontend/` klasörünün kurulması, sayfaların React bileşenlerine bölünmesi, React Router ile sayfa geçişlerinin bağlanması, UI etkileşimlerinin (modal, filtre, mobil menü, tab geçişleri) çalışır hale getirilmesi ve tüm statik verilerin merkezi bir mock dosyasına ayrılması.
- **Kapsam Dışı (Bu Fazda Yapılmayacak):** Backend API çağrıları (`fetch`/`axios`), JWT token yönetimi ve gerçek auth akışı. Backend bir sonraki fazda eklenecektir; şimdilik tüm veriler `src/data/mock.ts` üzerinden beslenecektir.

## 2. Teknoloji Yığını
- **Build Tool:** Vite
- **Framework:** React + TypeScript (Strict mode)
- **Routing:** `react-router-dom`
- **Stil:** Mevcut HTML/CSS dosyalarındaki stil yapısı (Tailwind CSS kullanılıyorsa Tailwind v3/v4 kurulumu + mevcut özel CSS kuralları birebir korunur)
- **İkonlar:** Mevcut HTML'deki SVG/ikon seti veya `lucide-react`

## 3. Tasarım Sadakati (En Kritik Kural)
- Mevcut HTML/CSS dosyalarındaki **renk paleti, tipografi, font boyutları, boşluklar (padding/margin), kenarlıklar, border-radius, responsive kırılımlar ve animasyonlar 1'e 1 korunacaktır.**
- Kendi tasarım yorumunu katma, ekstra gölge/gradyan ekleme veya bileşen yerleşimlerini değiştirme.
- Görünen tüm arayüz metinleri **Türkçe** kalacaktır.

## 4. Hedef Klasör Yapısı (`frontend/`)

```text
frontend/
├── CLAUDE.md                    # İşlem sonunda buraya taşınacak
├── index.html                   # Google Fonts ve sayfa başlığı korunur
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx                  # React Router tanımları
    ├── styles/                  # Global CSS, fontlar, özel animasyonlar
    ├── types/
    │   └── index.ts             # Animal, Adoption, MedicalRecord, Support, User tipleri
    ├── data/
    │   └── mock.ts              # Tüm örnek hayvan, aşı, destek ve başvuru verileri
    ├── components/
    │   ├── layout/              # Navbar, Footer, MobileMenu, PageContainer
    │   ├── common/              # StatusBadge, Modal, FilterBar, EmptyState
    │   ├── animals/             # AnimalCard, AnimalGrid, PhotoGallery, VaccinationTimeline
    │   ├── adoptions/           # AdoptionModal, AdoptionStatusCard
    │   └── supports/            # SupportCard, UrgentBanner
    └── pages/
        ├── HomePage.tsx
        ├── AnimalDetailPage.tsx
        ├── SupportsPage.tsx
        ├── AuthPage.tsx         # Giriş / Kayıt (varsa)
        └── DashboardPage.tsx    # Personel / Veteriner paneli (varsa)
```

## 5. Veri ve Bileşen Mimarisi (Backend Entegrasyonuna Hazırlık)
Bir sonraki aşamada backend'e zahmetsizce bağlanabilmesi için şu kurallara uy:
1. **Veriyi JSX'ten Ayır:** Kartların içindeki hayvan isimleri, yaşlar, aşı kayıtları veya destek bildirimleri bileşenlerin içine sabit (hardcoded) yazılmayacak. Tamamı `src/data/mock.ts` dosyasından okunacak ve bileşenlere **props** olarak geçilecek.
2. **Backend Uyumlu TypeScript Tipleri:** `src/types/index.ts` içindeki alan adlarını PatiYuva veri modeliyle uyumlu tut:
   - `Animal`: `id`, `name`, `species`, `breed`, `age_months`, `gender`, `weight_kg`, `description`, `status` (`available` | `pending_adoption` | `adopted` | `under_treatment`), `photos`, `vaccinations`
   - `MedicalRecord`: `id`, `animal_id`, `record_type`, `title`, `notes`, `date_administered`, `next_due_date`
   - `SupportNotification`: `id`, `animal_id`, `support_type` (`food` | `medical` | `supplies`), `title`, `description`, `urgency` (`low` | `medium` | `high` | `critical`), `status`, `target_amount`
3. **Çalışan UI Etkileşimleri:** Filtre butonları ("Tümü", "Köpek", "Kedi"), arama kutusu, sahiplendirme başvuru modalı açma/kapama ve mobil hamburger menü `useState` ile mock veri üzerinde gerçekçi şekilde çalışmalıdır.
4. **Tekrar Eden Yapıları Böl:** Navbar, Footer, kartlar ve rozetler tek tek her sayfaya kopyalanmayacak; ortak bileşen olarak kullanılacak.

## 6. Kodlama ve Git Kuralları
- Kod içi değişken, fonksiyon, bileşen isimleri ve yorumlar **İngilizce**; kullanıcı arayüzü metinleri **Türkçe** olmalıdır.
- `any` tipi kullanma; tüm props ve state'ler için açık TypeScript tipleri tanımla.
- **Repo Kurulumu (İlk Adım):** Henüz yerel veya uzak Git reposu yoksa, proje kök dizininde (`patiyuva/`):
  1. `.gitignore` dosyası oluştur; `frontend/node_modules/`, `frontend/dist/`, `.env`, `.DS_Store` gibi yolları ekle. **`CLAUDE.md` ve diğer `.md` dokümantasyon dosyalarını kesinlikle `.gitignore`'a ekleme** (repoda görünür olmalılar).
  2. `git init` yap ve başlangıç dosyalarını `chore: initialize patiyuva repository` mesajıyla `main` branch'ine commit'le.
  3. GitHub CLI (`gh`) ile `patiyuva` adında private repo oluşturup pushla: `gh repo create patiyuva --private --source=. --remote=origin --push`.
- **Branch ve Commit Akışı:**
  - Repo kurulduktan sonra `feat/frontend-react-ui` branch'ine geç; doğrudan `main`'e commit atma.
  - Her dosya değişikliğinde değil, her anlamlı aşama tamamlandığında Conventional Commits formatında commit at (ör. `chore(frontend): initialize vite react typescript app`, `feat(frontend): add types, mock data, and layout components`, `feat(frontend): convert pages and interactive components`, `chore(frontend): verify build and fix typescript issues`).
- **Kapanış ve Dosya Konumlandırma (Son Adım):**
  - Dönüşüm tamamlanıp `npm run build` ve `npm run dev` hatasız çalıştıktan sonra, kök dizindeki `CLAUDE.md` dosyasını `frontend/CLAUDE.md` konumuna taşı (`git mv CLAUDE.md frontend/CLAUDE.md`).
  - Bu değişikliği `docs(frontend): move CLAUDE.md to frontend directory` mesajıyla commit'le ve `feat/frontend-react-ui` branch'ini remote'a pushla.

## 7. Kesin Yasaklar
- Tasarımı kafana göre sadeleştirme veya yeniden stillendirme.
- Henüz gerçek API çağrısı (`fetch`/`axios`) yazma.
- Onay almadan gereksiz ağır UI kütüphaneleri (MUI, AntD vb.) kurma.
- `.md` dosyalarını `.gitignore` içine ekleme.