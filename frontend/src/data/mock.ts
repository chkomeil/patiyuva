/**
 * Central mock data. Every piece of content shown on the site comes from here
 * (via DataContext) so the backend can replace it collection by collection.
 */
import type {
  Animal,
  HappyTail,
  Lifestyle,
  MedicalRecord,
  ProcessStep,
  QuotaHighlight,
  Shelter,
  SiteSettings,
  StaffRequest,
  SupportNotification,
  Testimonial,
  TrackingRecord,
  User,
  VolunteerRole,
  VolunteerShift,
  WeeklyStory,
} from '../types'

/* ------------------------------------------------------------------ */
/* Shelters (İzmir)                                                    */
/* ------------------------------------------------------------------ */
export const shelters: Shelter[] = [
  { id: 'bornova', name: 'Bornova Pati Evi', district: 'Bornova · Erzene', lat: 38.4622, lng: 27.2196, address: 'Erzene Mah., Bornova / İzmir', phone: '' },
  { id: 'karsiyaka', name: 'Karşıyaka Sahil Barınağı', district: 'Karşıyaka · Bostanlı', lat: 38.4565, lng: 27.0985, address: 'Bostanlı Mah., Karşıyaka / İzmir', phone: '' },
  { id: 'konak', name: 'Konak Can Dostlar Yuvası', district: 'Konak · Göztepe', lat: 38.3985, lng: 27.082, address: 'Göztepe Mah., Konak / İzmir', phone: '' },
  { id: 'buca', name: 'Buca Kozağaç Barınağı', district: 'Buca · Kozağaç', lat: 38.3755, lng: 27.183, address: 'Kozağaç Mah., Buca / İzmir', phone: '' },
  { id: 'cigli', name: 'Çiğli Ataşehir Pati Köyü', district: 'Çiğli · Ataşehir', lat: 38.499, lng: 27.058, address: 'Ataşehir Mah., Çiğli / İzmir', phone: '' },
]

/* ------------------------------------------------------------------ */
/* Medical records                                                     */
/* ------------------------------------------------------------------ */
type RecordInput = [MedicalRecord['record_type'], string, string, string, string | null]

function records(animalId: string, entries: RecordInput[]): MedicalRecord[] {
  return entries.map(([record_type, title, notes, date_administered, next_due_date], i) => ({
    id: `${animalId}-mr-${i + 1}`,
    animal_id: animalId,
    record_type,
    title,
    notes,
    date_administered,
    next_due_date,
  }))
}

/** Generic shelter photos reused in every gallery (as on the original detail page) */
const galleryExtras = (name: string) => [
  { url: '/assets/poyraz-yuruyus.png', alt: name, thumb_alt: name },
  { url: '/assets/poyraz-dinlenme.png', alt: name, thumb_alt: name },
]

/* ------------------------------------------------------------------ */
/* Animals                                                             */
/* ------------------------------------------------------------------ */
export const animals: Animal[] = [
  {
    id: 'poyraz',
    name: 'Poyraz',
    species: 'dog',
    breed: 'Golden Kırması',
    age_months: 24,
    gender: 'male',
    weight_kg: 24,
    description: 'Sabah yürüyüşlerinde kuyruğu hiç durmayan, top getirme oyunlarına bayılan sosyal bir delikanlı. Çocuklarla ve diğer köpeklerle iletişimi çok güçlü.',
    status: 'available',
    photos: [
      { url: '/assets/poyraz.png', alt: 'Poyraz, güneşli bir avluda oturan Golden kırması köpek', thumb_alt: 'Poyraz avlu portresi' },
      { url: '/assets/poyraz-yuruyus.png', alt: 'Poyraz, güneşli belediye parkında tasmasıyla yürüyüş yaparken', thumb_alt: 'Poyraz yürüyüşte' },
      { url: '/assets/poyraz-dinlenme.png', alt: 'Poyraz, meşe bankın üzerinde dinlenen yakın plan portre', thumb_alt: 'Poyraz dinlenirken' },
    ],
    vaccinations: records('poyraz', [
      ['vaccination', 'Karma ve Kuduz Aşıları', '', '2026-11-14', '2027-11-14'],
      ['surgery', 'Kısırlaştırma Operasyonu', '', '2026-10-03', null],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009482', '2026-07-12', null],
    ]),
    code: 'PY-204',
    shelter_id: 'bornova',
    location_label: 'Merkez Belediye Barınağı • Bölüm B',
    vaccine_status: 'complete',
    is_neutered: true,
    microchip_id: 'TR-34-009482',
    character: 'Sakin & Sosyal',
    home_fit: 'Çocuk & Kedi Dostu',
    story: [
      'Poyraz, altı ay önce park kenarında bulunduktan sonra belediye veteriner ekibimiz tarafından koruma altına alındı. İlk günden bu yana insanlarla kurduğu sıcak iletişim ve tasma eğitimine hızlı uyumuyla barınak gönüllülerimizin en sevdiği dostlarından biri haline geldi.',
      'Sabah yürüyüşlerini çok seviyor, ancak ev içinde son derece sakin ve sessiz bir karaktere sahip. Düzenli yürüyüş imkanı sunabilen apartman dairelerine veya bahçeli evlere kolaylıkla uyum sağlayabilir.',
    ],
    lifestyles: ['bahce', 'cocuklu', 'aktif'],
    traits: ['Aşıları Tam', 'Kısırlaştırılmış', 'Çocuklarla Uyumlu'],
    card_tags: ['Oyun Arkadaşı', 'Aşıları Tam'],
    health_badges: [
      { icon: 'verified', tone: 'olive', label: 'Aşıları Tam' },
      { icon: 'medical_services', tone: 'olive', label: 'Kısırlaştırılmış' },
    ],
    quote: 'Top getirme oyununda iddialıyım, doğa yürüyüşlerine hazırım.',
    spotlight: {
      quote: 'Sabah yürüyüşlerinde kuyruğum hiç durmaz! Top getirme oyununda iddialıyım, akşamları da ayaklarının dibinde kıvrılırım.',
      trait: 'Enerji Küpü • Çocuklarla Harika',
    },
    is_featured: false,
  },
  {
    id: 'tarcin',
    name: 'Tarçın',
    species: 'cat',
    breed: 'Tekir Kedi',
    breed_short: 'Tekir',
    age_months: 12,
    gender: 'female',
    weight_kg: 3.8,
    description: 'Pencere kenarında güneşlenmeyi ve akşamları diz üstünde mırlamayı seven uysal bir tekir. Apartman hayatına ve kum eğitimine %100 alışkın.',
    status: 'available',
    photos: [
      { url: '/assets/tarcin.png', alt: 'Tarçın, pencere kenarında oturan sarman tekir kedi', thumb_alt: 'Tarçın' },
      ...galleryExtras('Tarçın'),
    ],
    vaccinations: records('tarcin', [
      ['vaccination', 'Karma ve Kuduz Aşıları', '', '2026-11-02', '2027-11-02'],
      ['treatment', 'İç & Dış Parazit Uygulaması', '', '2026-11-20', '2027-02-20'],
      ['surgery', 'Kısırlaştırma Operasyonu', '', '2026-09-18', null],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009509', '2026-08-04', null],
    ]),
    code: 'PY-209',
    shelter_id: 'karsiyaka',
    location_label: 'Karşıyaka Sahil Barınağı • Kedi Evi',
    vaccine_status: 'complete',
    is_neutered: true,
    microchip_id: 'TR-34-009509',
    character: 'Uysal & Sevecen',
    home_fit: 'Apartman & Çocuk Dostu',
    story: [
      'Tarçın, güneşli pencere kenarlarında uyumayı ve kucakta mırlamayı çok seven uysal bir tekir kedi. Barınağımızdaki sosyalleşme sürecinde apartman hayatına ve kum eğitimine tamamen uyum sağladı.',
      'İç ve dış parazit uygulamaları ile temel aşıları eksiksiz tamamlandı. Sakin yapısıyla çocuklu aileler ve ilk kez kedi sahiplenecekler için harika bir yol arkadaşıdır.',
    ],
    lifestyles: ['apartman', 'sakin', 'cocuklu'],
    traits: ['Kum Eğitimli', 'Kısırlaştırılmış', 'Apartman Dostu'],
    card_tags: ['Kucak Meraklısı', 'Kum Eğitimli'],
    health_badges: [
      { icon: 'verified', tone: 'olive', label: 'Aşıları Tam' },
      { icon: 'shield', tone: 'olive', label: 'İç/Dış Parazit' },
    ],
    quote: 'Güneşli cam kenarları ve yumuşak battaniyeler favorim.',
    spotlight: {
      quote: 'Pencere kenarında güneşi takip etmeyi, akşamları da kucağında mırlayarak uyumayı çok severim.',
      trait: 'Kucak Meraklısı • Apartman Dostu',
    },
    is_featured: false,
  },
  {
    id: 'mavis',
    name: 'Maviş',
    species: 'cat',
    breed: 'Ankara Kırması',
    age_months: 36,
    gender: 'female',
    weight_kg: 4.1,
    description: 'Badem gözlü, sessiz ve oldukça zarif bir kedi. Evdeki sakin köşeleri sever; düzenli oyun saatlerinde tüy oyuncakları yakalamaya bayılır.',
    status: 'under_treatment',
    photos: [
      { url: '/assets/mavis.png', alt: 'Maviş, yün örtü üzerinde dinlenen gri tüylü kedi', thumb_alt: 'Maviş' },
      ...galleryExtras('Maviş'),
    ],
    vaccinations: records('mavis', [
      ['vaccination', 'Karma ve Kuduz Aşıları', '', '2026-10-21', '2027-10-21'],
      ['checkup', 'Rutin Bakım Kontrolü', 'Tedavi süreci devam ediyor', '2026-12-10', '2026-12-28'],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009517', '2026-06-29', null],
    ]),
    code: 'PY-214',
    shelter_id: 'konak',
    location_label: 'Konak Can Dostlar Yuvası • Bakım Ünitesi',
    vaccine_status: 'complete',
    is_neutered: false,
    microchip_id: 'TR-34-009517',
    character: 'Sakin & Zarif',
    home_fit: 'Sessiz Ev Dostu',
    story: [
      'Maviş, badem gözlü ve oldukça zarif bir kedi. Veteriner ekibimizin kontrolü altında rutin bakım sürecini tamamlıyor ve evdeki sakin köşelerde kitap akşamlarına eşlik etmeyi bekliyor.',
      'Tüm aşıları tamdır; düzenli oyun saatlerinde tüy oyuncaklarla vakit geçirmekten büyük keyif alır. Ön sahiplenme başvurusu ile tanışma randevusu oluşturabilirsiniz.',
    ],
    lifestyles: ['apartman', 'sakin'],
    traits: ['Aşıları Tam', 'Sessiz Karakter', 'Apartman Dostu'],
    card_tags: ['Sakin Ruh', 'Aşıları Tam'],
    health_badges: [
      { icon: 'healing', tone: 'ochre', label: 'Kontrol Altında' },
      { icon: 'verified', tone: 'olive', label: 'Aşıları Tam' },
    ],
    quote: 'Sessiz kitap akşamlarında yanındaki yerimi şimdiden ayır.',
    spotlight: {
      quote: 'Sessiz ve huzurlu bir ev arkadaşı arıyorsan, kitap okurken yanında kıvrılmaya hazırım.',
      trait: 'Sakin Ruh • Sessiz Karakter',
    },
    is_featured: false,
  },
  {
    id: 'lokum',
    name: 'Lokum',
    species: 'dog',
    breed: 'Anadolu Çoban Kırması',
    breed_short: 'Anadolu Kırması',
    age_months: 8,
    gender: 'male',
    weight_kg: 14,
    description: 'Meraklı bakışlarıyla herkesin kalbini çalan yavru dostumuz. Temel komutları hızla öğreniyor, bahçeli bir evde koşup oynamayı çok ister.',
    status: 'available',
    photos: [
      { url: '/assets/lokum.png', alt: 'Lokum, meraklı bakışlı genç Anadolu Çoban kırması köpek', thumb_alt: 'Lokum' },
      ...galleryExtras('Lokum'),
    ],
    vaccinations: records('lokum', [
      ['vaccination', 'Yavru Karma Aşı Serisi', '', '2026-11-28', '2027-01-09'],
      ['vaccination', 'Kuduz Aşısı', '', '2026-12-05', '2027-12-05'],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009524', '2026-09-30', null],
    ]),
    code: 'PY-218',
    shelter_id: 'buca',
    location_label: 'Buca Kozağaç Barınağı • Yavru Bölümü',
    vaccine_status: 'complete',
    is_neutered: false,
    microchip_id: 'TR-34-009524',
    character: 'Enerjik & Meraklı',
    home_fit: 'Bahçeli Ev & Çocuk Dostu',
    story: [
      'Lokum, meraklı bakışlarıyla herkesin kalbini kazanan enerjik bir yavru. Temel itaat komutlarını hızla öğreniyor ve açık hava oyunlarına bayılıyor.',
      'İlk aşıları tamamlandı ve diğer köpeklerle sosyalleşmesi çok güçlü. Bahçeli bir evde veya aktif doğa yürüyüşleri sunabilecek bir aileyle çok mutlu olacaktır.',
    ],
    lifestyles: ['bahce', 'aktif', 'cocuklu'],
    traits: ['İlk Aşıları Tam', 'Eğitime Açık', 'Enerjik'],
    card_tags: ['Yavru Enerjisi', 'İlk Aşıları Tam'],
    health_badges: [
      { icon: 'verified', tone: 'olive', label: 'Aşıları Tam' },
      { icon: 'favorite', tone: 'olive', label: 'Sosyal' },
    ],
    quote: 'Yeni komutlar öğrenmeye bayılıyorum, bahçede koşmaya hazırım.',
    spotlight: {
      quote: 'Yeni komutlar öğrenmeye çok hevesliyim! Bahçede birlikte koşacağımız günleri iple çekiyorum.',
      trait: 'Yavru Enerjisi • Eğitime Açık',
    },
    is_featured: false,
  },
  {
    id: 'zeytin',
    name: 'Zeytin',
    species: 'cat',
    breed: 'Smokin Kedi',
    breed_short: 'Smokin',
    age_months: 24,
    gender: 'male',
    weight_kg: 4.3,
    description: 'Her kutuyu inceleyen, kapıda sizi karşılayan konuşkan ve neşeli bir smokin. Çocuklu evlerde oyun arkadaşlığı yapmaya bayılır.',
    status: 'available',
    photos: [
      { url: '/assets/zeytin.png', alt: 'Zeytin, meşe bank üzerinde oturan siyah beyaz smokin kedi', thumb_alt: 'Zeytin' },
      ...galleryExtras('Zeytin'),
    ],
    vaccinations: records('zeytin', [
      ['vaccination', 'Karma ve Kuduz Aşıları', '', '2026-11-07', '2027-11-07'],
      ['surgery', 'Kısırlaştırma Operasyonu', '', '2026-10-15', null],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009531', '2026-08-22', null],
    ]),
    code: 'PY-223',
    shelter_id: 'cigli',
    location_label: 'Çiğli Ataşehir Pati Köyü • Kedi Evi',
    vaccine_status: 'complete',
    is_neutered: true,
    microchip_id: 'TR-34-009531',
    character: 'Oyuncu & Meraklı',
    home_fit: 'Çocuk Dostu',
    story: [
      'Zeytin, siyah beyaz tüyleri ve meraklı bakışlarıyla barınağımızın en cana yakın dostlarından biri. Kısırlaştırma ve aşı süreçleri tamamlanmış olup yuvasını bekliyor.',
      'İnsanlarla hızla bağ kurar, sakin bir ev düzenine kısa sürede alışır.',
    ],
    lifestyles: ['apartman', 'cocuklu', 'aktif'],
    traits: ['Aşıları Tam', 'Kısırlaştırılmış', 'Oyuncu'],
    card_tags: ['Meraklı Kaşif', 'Kısırlaştırılmış'],
    health_badges: [
      { icon: 'verified', tone: 'olive', label: 'Aşıları Tam' },
      { icon: 'medical_services', tone: 'olive', label: 'Kısırlaştırılmış' },
    ],
    quote: 'Eve geldiğinde seni kapıda karşılayan ilk kişi ben olacağım.',
    is_featured: false,
  },
  {
    id: 'boncuk',
    name: 'Boncuk',
    species: 'dog',
    breed: 'Teriyer Kırması',
    age_months: 48,
    gender: 'female',
    weight_kg: 9,
    description: 'Diş tedavisi tamamlanmak üzere olan olgun ve çok sadık bir dostumuz. Tasmayla yürüyüş eğitimi kusursuz, kalabalık ortamlarda bile son derece sakin.',
    status: 'under_treatment',
    photos: [
      { url: '/assets/boncuk.png', alt: 'Boncuk, dokuma kilim üzerinde oturan kahverengi teriyer kırması köpek', thumb_alt: 'Boncuk' },
      ...galleryExtras('Boncuk'),
    ],
    vaccinations: records('boncuk', [
      ['treatment', 'Diş Bakım Tedavisi', 'Son kontrol bekleniyor', '2026-12-12', '2026-12-26'],
      ['vaccination', 'Karma ve Kuduz Aşıları', '', '2026-10-30', '2027-10-30'],
      ['surgery', 'Kısırlaştırma Operasyonu', '', '2026-05-14', null],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009538', '2026-05-02', null],
    ]),
    code: 'PY-227',
    shelter_id: 'karsiyaka',
    location_label: 'Karşıyaka Sahil Barınağı • Bakım Ünitesi',
    vaccine_status: 'complete',
    is_neutered: true,
    microchip_id: 'TR-34-009538',
    character: 'Sadık & Uysal',
    home_fit: 'Apartman Dostu',
    story: [
      'Boncuk, diş bakım tedavisi başarıyla devam eden sevecen ve oyuncu bir teriyer kırması. Kısa yürüyüşlerden ve dokuma kilim üzerinde dinlenmekten çok hoşlanıyor.',
      'Kısırlaştırılmış ve aşıları günceldir; apartman yaşamına rahatlıkla uyum sağlayabilecek olgunlukta bir dosttur.',
    ],
    lifestyles: ['apartman', 'sakin', 'bahce'],
    traits: ['Tedavi Son Aşamada', 'Tasma Eğitimli', 'Çok Uysal'],
    card_tags: ['Tasma Eğitimli', 'Kontrol Sürecinde'],
    alert_tag: 'Kontrol Sürecinde',
    health_badges: [
      { icon: 'healing', tone: 'ochre', label: 'Diş Tedavisi' },
      { icon: 'medical_services', tone: 'olive', label: 'Kısırlaştırılmış' },
    ],
    quote: 'Diş bakımım bitmek üzere, sakin yürüyüşlere eşlik etmeye hazırım.',
    is_featured: false,
  },
  {
    id: 'pamuk',
    name: 'Pamuk',
    species: 'dog',
    breed: 'Beyaz Teriyer Kırması',
    age_months: 24,
    gender: 'female',
    weight_kg: 8.5,
    description: 'Sakin mizacı, tam tuvalet eğitimi ve insanlarla kurduğu sıcak bağ sayesinde ilk kez köpek sahiplenecek aileler için ideal bir yol arkadaşı.',
    status: 'available',
    photos: [
      { url: '/assets/pamuk.png', alt: 'Haftanın dostu Pamuk, beyaz teriyer kırması', thumb_alt: 'Pamuk' },
      ...galleryExtras('Pamuk'),
    ],
    vaccinations: records('pamuk', [
      ['vaccination', 'Karma ve Kuduz Aşıları', '', '2026-11-18', '2027-11-18'],
      ['surgery', 'Kısırlaştırma Operasyonu', '', '2026-09-09', null],
      ['microchip', 'Mikroçip & Belediye Kimlik Kaydı', 'TR-34-009401', '2026-06-15', null],
    ]),
    code: 'PY-201',
    shelter_id: 'konak',
    location_label: 'Konak Can Dostlar Yuvası • Bölüm A',
    vaccine_status: 'complete',
    is_neutered: true,
    microchip_id: 'TR-34-009401',
    character: 'Sakin & Sevecen',
    home_fit: 'İlk Kez Sahiplenene Uygun',
    story: [
      'Haftanın öne çıkan dostu Pamuk, sakin mizacı, tam tuvalet eğitimi ve insanlarla kurduğu sıcak bağ sayesinde ilk kez köpek sahiplenecek aileler için ideal bir yol arkadaşı.',
      'Sabahları kapıda kuyruk sallayarak bekler, akşamları ise sessizce yanınızda uyur. Tüm veteriner kontrolleri ve mikroçip kaydı hazırdır.',
    ],
    lifestyles: ['apartman', 'sakin'],
    traits: ['Orta Enerji', 'Apartman Dostu'],
    card_tags: ['Orta Enerji', 'Apartman Dostu'],
    health_badges: [
      { icon: 'verified', tone: 'olive', label: 'Aşıları Tam' },
      { icon: 'medical_services', tone: 'olive', label: 'Kısırlaştırılmış' },
    ],
    quote: 'Sakin akşamları ve kısa yürüyüşleri çok severim.',
    caretaker_note: {
      text: 'Sabahları kapıda kuyruk sallayarak bekler, akşamları ise sessizce yanınızda uyur.',
      author: 'Bakıcı Selin K.',
    },
    is_featured: true,
  },
]

/* ------------------------------------------------------------------ */
/* Acil destek kampanyaları                                            */
/* ------------------------------------------------------------------ */
export const supportNotifications: SupportNotification[] = [
  {
    id: 'mama',
    animal_id: null,
    support_type: 'food',
    title: 'Yavru Köpek Kuru Mama İhtiyacı',
    description: 'Son iki haftada barınağımıza kabul edilen 18 yavru köpeğimizin sağlıklı gelişimi için yüksek proteinli ve sindirimi kolay yavru maması stoğumuz kritik seviyenin altına düştü.',
    urgency: 'critical',
    status: 'published',
    target_amount: 50,
    code: 'KD-01',
    subtitle: 'Merkez Belediye Barınağı Yavru Bakım Ünitesi • 18 Yavru Köpek',
    collected_amount: 36,
    unit: 'Paket',
    unit_size_kg: 15,
    collected_noun: 'Mama',
    unit_price: 850,
    deadline: '2026-12-24',
    image: '/assets/acil-mama.png',
    image_alt: 'Belediye barınağı yavru bakım ünitesinde mama kaplarının yanında oturan iki yavru köpek',
    details: 'Kış aylarında vücut dirençlerini korumak ve aşı takvimlerini güvenle tamamlamak için veteriner hekimlerimizin onayladığı 15 kg’lık 50 paket mamaya ihtiyacımız var. Her paket doğrudan barınak deposuna kabul edilir.',
    item: '1 Paket (15 kg) Yüksek Proteinli Yavru Mama',
    delivery: 'Doğrudan Barınak Depo Teslimatı',
    delivery_time: 'Her Cuma 14:00',
    contribute_text: 'Seçtiğiniz mama paketi bedeli belediye tedarik havuzuna aktarılır ve haftalık teslimatla barınağa ulaştırılır.',
    package_notes: ['2 yavrunun 15 günlük beslenmesi', '4 yavrunun 15 günlük beslenmesi', 'Tüm ünitenin 1 haftalık ihtiyacı'],
    is_featured: true,
  },
  {
    id: 'asi',
    animal_id: null,
    support_type: 'medical',
    title: 'Kış Dönemi Karma Aşı & Parazit Stoğu',
    description: 'Kış aylarında bulaşıcı hastalıklar barınaklarda hızla yayılabiliyor. Tüm dostlarımızın karma aşı ve parazit takvimini zamanında tamamlamamız gerekiyor.',
    urgency: 'high',
    status: 'published',
    target_amount: 40,
    code: 'KD-02',
    subtitle: 'Tüm Barınaklar • Kış Aşı Takvimi',
    collected_amount: 18,
    unit: 'Doz',
    unit_size_kg: null,
    collected_noun: 'Aşı',
    unit_price: 420,
    deadline: '2027-01-15',
    image: '/assets/poyraz-dinlenme.png',
    image_alt: 'Barınakta battaniyesinin üzerinde dinlenen köpek',
    details: 'Her doz; karma aşı ile iç ve dış parazit uygulamasını kapsar ve veteriner hekimlerimiz tarafından kayıt altına alınarak uygulanır.',
    item: '1 Doz Karma Aşı + İç/Dış Parazit Uygulaması',
    delivery: 'Anlaşmalı Veteriner Kliniği Teslimatı',
    delivery_time: 'Hafta İçi',
    contribute_text: 'Seçtiğiniz doz bedeli anlaşmalı veteriner kliniğine aktarılır ve aşı takvimine işlenir.',
    package_notes: ['1 dostumuzun kış koruması', '2 dostumuzun kış koruması', 'Bir koğuşun tüm aşı ihtiyacı'],
    is_featured: false,
  },
  {
    id: 'ortopedi',
    animal_id: null,
    support_type: 'medical',
    title: 'Ortopedik Muayene & Bakım Desteği',
    description: 'Kaza geçirerek barınağımıza gelen dostlarımızın tam iyileşebilmesi için düzenli ortopedik muayene ve fizik tedavi seanslarına ihtiyaç var.',
    urgency: 'medium',
    status: 'published',
    target_amount: 25,
    code: 'KD-03',
    subtitle: 'Konak Can Dostlar Yuvası • Fizik Tedavi Programı',
    collected_amount: 22,
    unit: 'Seans',
    unit_size_kg: null,
    collected_noun: 'Tedavi',
    unit_price: 600,
    deadline: '2027-01-31',
    image: '/assets/zeytin.png',
    image_alt: 'Fizik tedavi programındaki barınak dostlarımız',
    details: 'Hedefe çok yaklaştık: kalan seanslar tamamlandığında dostlarımız yeniden koşup oynayabilecek ve yuvalarına hazır olacak.',
    item: '1 Fizik Tedavi Seansı',
    delivery: 'Anlaşmalı Ortopedi Kliniği',
    delivery_time: 'Randevu ile',
    contribute_text: 'Seçtiğiniz seans bedeli anlaşmalı ortopedi kliniğine aktarılır ve tedavi kaydına işlenir.',
    package_notes: ['Bir dostumuzun haftalık seansı', 'İki haftalık tedavi', 'Bir tedavi programının tamamı'],
    is_featured: false,
  },
]

/* ------------------------------------------------------------------ */
/* Volunteering                                                        */
/* ------------------------------------------------------------------ */
export const volunteerRoles: VolunteerRole[] = [
  { id: 'yuruyus', title: 'Köpek Yürüyüşü', description: 'Park gezisi & oyun', icon: 'directions_walk', summary_label: 'Köpek Yürüyüşü & Sosyalleşme' },
  { id: 'kedi', title: 'Kedi Sosyalleşme', description: 'İlgi, oyun & mama', icon: 'pets', summary_label: 'Kedi Bakımı & Oyun Saati' },
  { id: 'tuy', title: 'Tüy & Yuva Bakımı', description: 'Tarama & düzen', icon: 'brush', summary_label: 'Tüy Bakımı & Temizlik' },
  { id: 'foto', title: 'Fotoğraf & Tanıtım', description: 'Yuva bulma içerikleri', icon: 'photo_camera', summary_label: 'Fotoğraf & Sosyal Medya Tanıtımı' },
]

export const volunteerShifts: VolunteerShift[] = [
  { id: 'cmt-sabah', label: 'Cumartesi Sabah', time: '10:00 – 13:00', quota: 10, filled: 7 },
  { id: 'cmt-oglen', label: 'Cumartesi Öğleden Sonra', time: '14:00 – 17:00', quota: 8, filled: 3 },
  { id: 'pzr-sabah', label: 'Pazar Sabah', time: '10:00 – 13:00', quota: 8, filled: 3 },
  { id: 'pzr-oglen', label: 'Pazar Öğleden Sonra', time: '14:00 – 17:00', quota: 6, filled: 4 },
]

/** Home page "Gönüllü Takvimi" */
export const homeVolunteerSlots: QuotaHighlight[] = [
  { id: 'cmt-yuruyus', icon: 'directions_walk', label: 'Cumartesi Sabah Yürüyüşü (10:00)', remaining_label: '3 Kontenjan', tone: 'primary' },
  { id: 'pzr-bakim', icon: 'brush', label: 'Pazar Tüy Bakımı & Oyun (14:00)', remaining_label: '5 Kontenjan', tone: 'primary' },
]

/** Volunteer page "Bu Hafta Sonu Kontenjanları" */
export const weekendQuotas: QuotaHighlight[] = [
  { id: 'cmt-yuruyus', label: 'Cumartesi Sabah Yürüyüşü', remaining_label: '3 Kişi Kaldı', tone: 'primary' },
  { id: 'pzr-kedi', label: 'Pazar Kedi Oyun & Bakım', remaining_label: '5 Kişi Kaldı', tone: 'primary' },
  { id: 'foto', label: 'Fotoğraf & Tanıtım Ekibi', remaining_label: '2 Kişi Kaldı', tone: 'olive' },
]

export const volunteerPerks: string[] = [
  'İlk gün 30 dakikalık veteriner oryantasyonu',
  'Belediye onaylı resmi PatiYuva gönüllü kartı',
  'Esnek hafta sonu veya hafta içi vardiya seçimi',
]

export const volunteerExperienceOptions = [
  { value: 'experienced', label: 'Daha önce kedi/köpek baktım' },
  { value: 'first-time', label: 'İlk kez gönüllü olacağım' },
  { value: 'professional', label: 'Veterinerlik / Bakım öğrencisiyim' },
]

/* ------------------------------------------------------------------ */
/* Happy tails, stories, testimonials                                  */
/* ------------------------------------------------------------------ */
export const happyTails: HappyTail[] = [
  { id: 'karamel', animal_name: 'Karamel', family: 'Demir Ailesi', photo: '/assets/poyraz-yuruyus.png', adopted_when: '2 hafta önce', quote: 'Barınaktaki ilk buluşmamızda hemen kucağımıza geldi. Şimdi evimizin en neşeli üyesi.' },
  { id: 'badem', animal_name: 'Badem', family: 'Elif K.', photo: '/assets/tarcin.png', adopted_when: '1 ay önce', quote: 'Sahiplendirme süreci o kadar şeffaf ve destekleyiciydi ki ilk kez kedi bakarken hiç zorlanmadım.' },
  { id: 'duman', animal_name: 'Duman', family: 'Mert Y.', photo: '/assets/poyraz-dinlenme.png', adopted_when: '3 hafta önce', quote: 'Her sabah sahil koşularımızda bana eşlik ediyor. İyi ki PatiYuva ile yollarımız kesişti.' },
]

export const homeTestimonial: Testimonial = {
  quote: 'PatiYuva’dan sahiplendiğimiz Karamel evimizin neşesi oldu. Tüm aşı ve danışmanlık süreci harikaydı.',
  author: 'Demir Ailesi',
}

export const weeklyStory: WeeklyStory = {
  animal_id: 'pamuk',
  title: 'Pamuk’un İkinci Baharı',
  summary: '1,5 yaşındaki Terrier kırması Pamuk, barınağımıza geldiğinde biraz çekingen olsa da bugün bakıcılarımızın en neşeli gölgesi. Apartman hayatına tamamen uyumlu, tuvalet eğitimi tam.',
  note: 'Pamuk sessizce yanınıza oturup başını dizinize koymayı çok sever. İlk kez köpek sahiplenecek aileler için harika bir başlangıç dostu.',
  author: 'Veteriner Teknikeri Selin K.',
  badges: [
    { icon: 'verified', label: 'Orta Enerji' },
    { icon: 'apartment', label: 'Apartman Dostu' },
  ],
}

/* ------------------------------------------------------------------ */
/* Site settings & static home content                                 */
/* ------------------------------------------------------------------ */
export const siteSettings: SiteSettings = {
  weekday_hours: '10:00 – 17:00',
  weekend_hours: '10:00 – 16:00',
  visit_note: 'Ziyaretler randevu ile yapılır; lütfen kimliğinizi yanınızda getirin.',
  monthly_adoptions: 14,
}

export const heroStats = {
  waiting: { value: '48+', label: 'Yeni yuvasını bekleyen sağlıklı ve aşılı dostumuz', avatarIds: ['poyraz', 'tarcin'] },
  adoptions: { value: '124', label: 'Mutlu sahiplendirme ve düzenli gönüllü desteği' },
  photos: {
    left: { url: '/assets/hero-lokum.png', alt: 'Barınak dostumuz Lokum' },
    right: { url: '/assets/hero-tarcin.png', alt: 'Barınak dostumuz Tarçın' },
  },
  video: {
    label: 'Barınak dostumuz Poyraz videosu',
    sources: [
      { src: '/assets/kopek-seffaf.mov', type: 'video/quicktime' },
      { src: '/assets/kopek-seffaf.webm', type: 'video/webm' },
    ],
  },
}

export const processSteps: ProcessStep[] = [
  { icon: 'pets', title: '1. Tanış & Seç', description: 'Yaşam tarzına uygun dostumuzu online profillerden veya barınağımızda görerek seç.' },
  { icon: 'forum', title: '2. Ön Görüşme', description: 'Gönüllü ve veteriner ekibimizle ev ortamı ve bakım rutini hakkında kısa bir sohbet yap.' },
  { icon: 'verified_user', title: '3. Sağlık & Çip Onayı', description: 'Tüm aşıları, mikroçip kaydı ve güncel sağlık karnesi şeffaf biçimde tarafına teslim edilir.' },
  { icon: 'home_health', title: '4. Sıcak Yuva & Takip', description: 'İlk 30 gün ücretsiz belediye veterineri danışmanlığıyla uyum sürecini birlikte izliyoruz.' },
]

export const visitBanner = {
  title: 'Hafta Sonu Barınak Ziyaretine Bekleriz',
  text: 'Her gün 10:00 – 17:30 arası açık • Ücretsiz otopark ve veteriner hekim danışmanlığı',
}

export const lifestyleOptions: { value: Lifestyle; icon: string; label: string }[] = [
  { value: 'apartman', icon: 'apartment', label: 'Apartman Dairesi' },
  { value: 'bahce', icon: 'yard', label: 'Bahçeli Ev' },
  { value: 'cocuklu', icon: 'family_restroom', label: 'Çocuklu Aile' },
  { value: 'sakin', icon: 'self_improvement', label: 'Sakin & Evcil' },
  { value: 'aktif', icon: 'hiking', label: 'Doğa Yürüyüşü' },
]

/* ------------------------------------------------------------------ */
/* Başvuru takip (citizen side)                                        */
/* ------------------------------------------------------------------ */
export const trackingDemoPhones = [
  { phone: '0532 480 19 24', label: '0532 480 19 24 (Kayıtlı)', registered: true },
  { phone: '0555 000 00 00', label: '0555 000 00 00 (Kayıt Yok)', registered: false },
]

/** Records keyed by phone number without spaces */
export const trackingRecords: Record<string, TrackingRecord[]> = {
  '05324801924': [
    {
      id: 'SHP-2026-1042',
      category: 'adoption',
      date_label: '14 Aralık 2026',
      status_label: 'Ön Onay Verildi',
      status_icon: 'check_circle',
      status_tone: 'success',
      animal_id: 'poyraz',
      details: 'Apartman dairesi • Bahçeye erişim • İlk görüşme talebi',
      response: {
        author: 'Barınak Ekibi Yanıtı — Vet. Hekim Ahmet Y.',
        time: '15 Aralık • 11:20',
        message: 'Başvurunuz olumlu değerlendirildi. Bu Cumartesi 11:00’de Poyraz ile tanışma ve bahçe yürüyüşü için barınağımıza bekleriz.',
      },
    },
    {
      id: 'GNL-2026-4812',
      category: 'volunteer',
      date_label: '16 Aralık 2026',
      status_label: 'Oryantasyon Bekleniyor',
      status_icon: 'schedule',
      status_tone: 'pending',
      title: 'Köpek Yürüyüşü & Sosyalleşme — Cumartesi Sabah',
      details: 'Seçilen Vardiya: Cumartesi 10:00 – 13:00',
      response: {
        author: 'Gönüllü Koordinatörü — Selin K.',
        time: '16 Aralık • 16:45',
        message: 'Kaydınız alındı. Cumartesi saat 09:45’te danışma masasında 15 dakikalık kısa oryantasyonumuz olacak.',
      },
    },
    {
      id: 'BGS-2026-8831',
      category: 'donation',
      date_label: '08 Aralık 2026',
      status_label: 'Teslim Alındı',
      status_icon: 'task_alt',
      status_tone: 'success',
      icon: 'inventory_2',
      title: 'Yavru Köpek Kuru Mama İhtiyacı — 2 Paket (15 kg)',
      note_animal_ids: [],
      note: 'Barınak deposuna teslim edildi • Yavru bakım ünitesinde kullanılıyor.',
    },
    {
      id: 'BGS-2026-7410',
      category: 'donation',
      date_label: '22 Kasım 2026',
      status_label: 'Uygulandı',
      status_icon: 'task_alt',
      status_tone: 'success',
      icon: 'vaccines',
      title: 'Kış Dönemi Karma Aşı Desteği — 2 Doz',
      note_animal_ids: ['lokum', 'tarcin'],
      note: 'isimli dostlarımızın aşı takviminde kullanıldı.',
    },
  ],
}

/* ------------------------------------------------------------------ */
/* Staff panel                                                         */
/* ------------------------------------------------------------------ */
export const currentUser: User = {
  id: 'u-elif',
  full_name: 'Elif Aydın',
  email: 'elif.aydin@patiyuva.bel.tr',
  role: 'veterinarian',
  title: 'Vet. Dr. Elif Aydın',
}

export const staffRequests: StaffRequest[] = [
  { id: 'TAL-9041', type: 'adoption', applicant: 'Ayşe Yılmaz', phone: '0532 418 22 90', animal_id: 'poyraz', target: 'Poyraz (Golden Kırması)', campaign_id: null, quantity: 0, date_label: '18 Ara 2026', status: 'Beklemede', reply: '', counted: false },
  { id: 'GNL-4812', type: 'volunteer', applicant: 'Zeynep Kaya', phone: '0544 309 14 72', animal_id: null, target: 'Köpek Yürüyüşü • Cumartesi Sabah', campaign_id: null, quantity: 0, date_label: '17 Ara 2026', status: 'Beklemede', reply: '', counted: false },
  { id: 'ZYR-2218', type: 'visit', applicant: 'Murat Demir', phone: '0505 812 63 05', animal_id: 'pamuk', target: 'Pamuk ile Tanışma Ziyareti', campaign_id: null, quantity: 0, date_label: '17 Ara 2026', status: 'Beklemede', reply: '', counted: false },
  { id: 'KTK-3307', type: 'contribution', applicant: 'Can Öztürk', phone: '0542 118 90 33', animal_id: null, target: 'Yavru Köpek Kuru Mama İhtiyacı — 2 Paket', campaign_id: 'mama', quantity: 2, date_label: '16 Ara 2026', status: 'Beklemede', reply: '', counted: false },
  { id: 'KTK-3291', type: 'contribution', applicant: 'Deniz Şahin', phone: '0530 662 17 48', animal_id: null, target: 'Kış Dönemi Karma Aşı & Parazit Stoğu — 2 Doz', campaign_id: 'asi', quantity: 2, date_label: '14 Ara 2026', status: 'Teslim Alındı', reply: 'Katkınız depomuza ulaştı, teşekkür ederiz!', counted: true },
  { id: 'TAL-9024', type: 'adoption', applicant: 'Selin Arslan', phone: '0533 771 45 11', animal_id: 'mavis', target: 'Maviş (Ankara Kırması)', campaign_id: null, quantity: 0, date_label: '15 Ara 2026', status: 'Onaylandı', reply: 'Ön görüşme onaylandı. Kimliğinizle Cumartesi 11:00’de teslim alabilirsiniz.', counted: false },
]

/** Image suggestions offered in the panel editor */
export const panelPhotoSuggestions: string[] = [
  '/assets/poyraz.png', '/assets/poyraz-yuruyus.png', '/assets/poyraz-dinlenme.png', '/assets/tarcin.png',
  '/assets/mavis.png', '/assets/lokum.png', '/assets/zeytin.png', '/assets/boncuk.png', '/assets/pamuk.png',
  '/assets/hero-lokum.png', '/assets/hero-tarcin.png', '/assets/acil-mama.png',
]

export const roleIconOptions: string[] = [
  'directions_walk', 'pets', 'brush', 'photo_camera', 'volunteer_activism', 'local_shipping', 'cleaning_services', 'school',
]
