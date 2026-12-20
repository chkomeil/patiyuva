import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimalNameLink } from '../components/animals/AnimalNameLink'
import { PanelEmptyState } from '../components/common/EmptyState'
import { Icon } from '../components/common/Icon'
import { ProgressBar } from '../components/common/ProgressBar'
import { StatusBadge } from '../components/common/StatusBadge'
import { TogglePill } from '../components/common/TogglePill'
import { BTN_GHOST, BTN_PRIMARY, EditorModal, bool, list, num, str, type EditorConfig, type EditorField, type FormValues } from '../components/dashboard/EditorModal'
import { BADGE, PanelBadge } from '../components/dashboard/PanelBadge'
import { PanelToast } from '../components/dashboard/PanelToast'
import {
  ANIMAL_STATUS_BY_LABEL,
  ANIMAL_STATUS_LABEL,
  GENDER_OPTIONS,
  REQUEST_STATUS_BY_TYPE,
  REQUEST_TYPE_LABEL,
  SUPPORT_STATUS_BY_LABEL,
  SUPPORT_STATUS_LABEL,
  URGENCY_BY_LABEL,
  URGENCY_LABEL,
  VACCINE_BY_LABEL,
  VACCINE_LABEL,
  urgencyLabel,
} from '../components/dashboard/panelMappings'
import { DashboardHeader } from '../components/layout/Navbar'
import { PageContainer } from '../components/layout/PageContainer'
import { usePatiData } from '../context/DataContext'
import { currentUser, lifestyleOptions, panelPhotoSuggestions, roleIconOptions } from '../data/mock'
import { ageLabel, campaignPercent, cx, genderLabel, longDate, money, parseAgeMonths, parseWeight, slugify, speciesLabel } from '../lib/format'
import type { Animal, AnimalStatus, HappyTail, RequestType, Shelter, SiteSettings, StaffRequest, SupportNotification, VolunteerRole, VolunteerShift } from '../types'

type TabKey = 'requests' | 'animals' | 'campaigns' | 'shelters' | 'volunteer' | 'tails' | 'settings'

const TABS: { key: TabKey; icon: string; label: string }[] = [
  { key: 'requests', icon: 'inbox', label: 'Talepler & Katkılar' },
  { key: 'animals', icon: 'pets', label: 'Hayvanlar' },
  { key: 'campaigns', icon: 'campaign', label: 'Acil Destek Kampanyaları' },
  { key: 'shelters', icon: 'location_on', label: 'Barınaklar' },
  { key: 'volunteer', icon: 'diversity_1', label: 'Gönüllülük' },
  { key: 'tails', icon: 'favorite', label: 'Mutlu Sonlar' },
  { key: 'settings', icon: 'settings', label: 'Site Ayarları' },
]

const REQUEST_FILTERS: { value: RequestType | 'all'; label: string }[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'adoption', label: 'Sahiplenme' },
  { value: 'volunteer', label: 'Gönüllülük' },
  { value: 'visit', label: 'Ziyaret' },
  { value: 'contribution', label: 'Katkı / Bağış' },
]

const CARD = 'bg-ivory border border-border-crisp rounded-xl'
const FILTER_SELECT = 'rounded-full bg-ivory border border-border-crisp pl-md pr-xl py-sm font-label text-label-md text-charcoal focus:border-charcoal focus:ring-0'
const SETTINGS_INPUT = 'rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-md text-charcoal focus:border-charcoal focus:ring-0'
const ADD_BTN = 'inline-flex items-center justify-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-md py-sm font-label text-label-md transition-colors duration-state-change'

const confirmDelete = (what: string) => window.confirm(`“${what}” silinsin mi? Bu işlem geri alınamaz.`)
const byId = <T extends { id: string }>(items: T[], id: string | null | undefined) => (id ? items.find((x) => x.id === id) : undefined)

/** Small helper so the "+ Ekle" buttons stay identical */
function AddButton({ icon = 'add', label, onClick, className }: { icon?: string; label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={cx(ADD_BTN, className)}>
      <Icon name={icon} className="text-[17px]" />
      <span>{label}</span>
    </button>
  )
}

function SectionIntro({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
      <div className="flex flex-col gap-xs">
        <h2 className="font-title text-title-lg text-charcoal">{title}</h2>
        <p className="font-body text-body-sm text-light-on-surface-muted">{text}</p>
      </div>
      {children}
    </div>
  )
}

export function DashboardPage() {
  const { data, update } = usePatiData()
  const [tab, setTab] = useState<TabKey>('requests')
  const [editor, setEditor] = useState<EditorConfig | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const toastTimer = useRef(0)

  const [reqFilter, setReqFilter] = useState<RequestType | 'all'>('all')
  const [animalQuery, setAnimalQuery] = useState('')
  const [animalStatus, setAnimalStatus] = useState<AnimalStatus | 'all'>('all')
  const [animalShelter, setAnimalShelter] = useState('all')
  const [campaignStatus, setCampaignStatus] = useState<SupportNotification['status'] | 'all'>('all')

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600)
  }, [])
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const shelterName = (id: string) => byId(data.shelters, id)?.name ?? 'Barınak atanmadı'

  /* ================================================================ */
  /* 1) Requests & contributions                                       */
  /* ================================================================ */
  const resolveRequest = (r: StaffRequest) => {
    const options = REQUEST_STATUS_BY_TYPE[r.type]
    setEditor({
      eyebrow: `${REQUEST_TYPE_LABEL[r.type]} • ${r.applicant} (${r.phone})`,
      title: 'Talebi Sonuçlandır',
      submitLabel: 'Kaydet ve Sonuçlandır',
      values: { status: r.status === 'Beklemede' ? options[1] : r.status, reply: r.reply },
      fields: [
        {
          name: 'status',
          label: 'Karar Durumu',
          type: 'select',
          options,
          full: true,
          help: r.type === 'contribution' ? '“Teslim Alındı” seçilince miktar ilgili kampanyanın toplanan değerine eklenir.' : '',
        },
        {
          name: 'reply',
          label: 'Vatandaşa İletilecek Personel Yanıtı',
          type: 'textarea',
          required: true,
          full: true,
          placeholder: 'Örn. Başvurunuz onaylanmıştır. Cumartesi 11:00’de barınağımıza kimliğinizle gelebilirsiniz.',
        },
      ],
      onSubmit: (v) => {
        const status = str(v.status)
        // A received contribution is added to the campaign progress (only once)
        const nowCounted = status === 'Teslim Alındı'
        const countChanged = r.type === 'contribution' && !!r.campaign_id && nowCounted !== r.counted
        if (countChanged) {
          update('supports', (prev) =>
            prev.map((c) => (c.id === r.campaign_id ? { ...c, collected_amount: Math.max(0, c.collected_amount + (nowCounted ? r.quantity : -r.quantity)) } : c)),
          )
        }
        update('requests', (prev) =>
          prev.map((x) => (x.id === r.id ? { ...x, status, reply: str(v.reply), counted: countChanged ? nowCounted : x.counted } : x)),
        )
        toast('Talep güncellendi; yanıt Başvuru Takip ekranında görünecek.')
      },
    })
  }

  // Turns the animal name inside a request target into a link (e.g. "Poyraz (Golden Kırması)")
  const requestTarget = (r: StaffRequest): ReactNode => {
    const a = byId(data.animals, r.animal_id)
    const i = a ? r.target.indexOf(a.name) : -1
    if (!a || i === -1) return r.target
    return (
      <>
        {r.target.slice(0, i)}
        <AnimalNameLink id={a.id} name={a.name} newTab />
        {r.target.slice(i + a.name.length)}
      </>
    )
  }

  /* ================================================================ */
  /* 2) Animals & animal of the month                                  */
  /* ================================================================ */
  const animalFields = (): EditorField[] => [
    { name: 'name', label: 'İsim', required: true, placeholder: 'Örn. Fındık' },
    { name: 'code', label: 'Kayıt No', placeholder: 'Örn. PY-230' },
    { name: 'species', label: 'Tür', type: 'select', options: [{ value: 'dog', label: 'Köpek' }, { value: 'cat', label: 'Kedi' }] },
    { name: 'breed', label: 'Irk / Görünüm', required: true, placeholder: 'Örn. Tekir Kedi' },
    { name: 'gender', label: 'Cinsiyet', type: 'select', options: GENDER_OPTIONS },
    { name: 'age', label: 'Yaş', required: true, placeholder: 'Örn. 1 Yaş, 8 Aylık', help: 'Yaş grubu filtresi bu değerden otomatik hesaplanır.' },
    { name: 'weight', label: 'Kilo', placeholder: 'Örn. 4.2 kg' },
    { name: 'status', label: 'Durum', type: 'select', options: Object.values(ANIMAL_STATUS_LABEL) },
    { name: 'shelter_id', label: 'Barınak', type: 'select', options: data.shelters.map((s) => ({ value: s.id, label: s.name })) },
    { name: 'photo', label: 'Fotoğraf', type: 'photo', required: true, full: true },
    { name: 'lifestyles', label: 'Uygun Yaşam Tarzları (Dostlarımız eşleştirme)', type: 'checkboxes', options: lifestyleOptions, full: true },
    { name: 'traits', label: 'Öne Çıkan Özellikler', type: 'tags', placeholder: 'Aşıları Tam, Kısırlaştırılmış, Çocuklarla Uyumlu', full: true },
    { name: 'quote', label: '“Biriyle Tanış” cümlesi (hayvanın ağzından)', placeholder: 'Örn. Pencere kenarında güneşlenmeyi severim.', full: true },
    { name: 'description', label: 'Hikayesi', type: 'textarea', required: true, full: true },
    { name: 'vaccine', label: 'Aşı Durumu', type: 'select', options: Object.values(VACCINE_LABEL) },
    { name: 'neutered', label: 'Kısırlaştırma', type: 'select', options: ['Yapıldı', 'Yapılmadı'] },
    { name: 'microchip_id', label: 'Mikroçip / Kimlik No', placeholder: 'Örn. TR-35-009482', full: true },
  ]

  const animalToForm = (a: Animal): FormValues => ({
    name: a.name,
    code: a.code,
    species: a.species,
    breed: a.breed,
    gender: a.gender,
    age: ageLabel(a.age_months),
    weight: a.weight_kg ? `${a.weight_kg} kg` : '',
    status: ANIMAL_STATUS_LABEL[a.status],
    shelter_id: a.shelter_id,
    photo: a.photos[0]?.url ?? '',
    lifestyles: a.lifestyles,
    traits: a.traits,
    quote: a.quote,
    description: a.description,
    vaccine: VACCINE_LABEL[a.vaccine_status],
    neutered: a.is_neutered ? 'Yapıldı' : 'Yapılmadı',
    microchip_id: a.microchip_id,
  })

  /** Applies editor values to an animal (new animals get sensible defaults) */
  const formToAnimal = (v: FormValues, base: Animal | null): Animal => {
    const photoUrl = str(v.photo)
    const vaccine = VACCINE_BY_LABEL[str(v.vaccine)] ?? 'complete'
    const neutered = str(v.neutered) === 'Yapıldı'
    const traits = list(v.traits)
    const shelterId = str(v.shelter_id)
    const fields = {
      name: str(v.name),
      code: str(v.code),
      species: str(v.species) === 'cat' ? ('cat' as const) : ('dog' as const),
      breed: str(v.breed),
      gender: str(v.gender) === 'male' ? ('male' as const) : ('female' as const),
      age_months: parseAgeMonths(str(v.age)),
      weight_kg: parseWeight(str(v.weight)),
      status: ANIMAL_STATUS_BY_LABEL[str(v.status)] ?? 'available',
      shelter_id: shelterId,
      lifestyles: list(v.lifestyles).filter((x): x is Animal['lifestyles'][number] => lifestyleOptions.some((o) => o.value === x)),
      traits,
      quote: str(v.quote),
      description: str(v.description),
      vaccine_status: vaccine,
      is_neutered: neutered,
      microchip_id: str(v.microchip_id),
    }
    if (base) {
      const photos = base.photos.length ? [{ ...base.photos[0], url: photoUrl }, ...base.photos.slice(1)] : [{ url: photoUrl, alt: fields.name }]
      return { ...base, ...fields, photos }
    }
    const id = slugify(fields.name)
    return {
      id,
      ...fields,
      photos: [{ url: photoUrl, alt: fields.name, thumb_alt: fields.name }],
      vaccinations: [],
      location_label: shelterName(shelterId),
      character: '',
      home_fit: '',
      story: [fields.description],
      card_tags: traits.slice(0, 2),
      health_badges: [
        ...(vaccine === 'complete' ? [{ icon: 'verified', tone: 'olive' as const, label: 'Aşıları Tam' }] : []),
        ...(neutered ? [{ icon: 'medical_services', tone: 'olive' as const, label: 'Kısırlaştırılmış' }] : []),
      ],
      is_featured: false,
    }
  }

  const editAnimal = (a: Animal | null) => {
    setEditor({
      eyebrow: 'Barınak Envanteri',
      title: a ? `${a.name} — Düzenle` : 'Yeni Hayvan Ekle',
      submitLabel: a ? 'Değişiklikleri Kaydet' : 'Barınağa Ekle',
      fields: animalFields(),
      values: a
        ? animalToForm(a)
        : { species: 'dog', gender: 'female', status: 'Sahiplenilebilir', shelter_id: data.shelters[0]?.id ?? '', vaccine: 'Tam', neutered: 'Yapılmadı', lifestyles: [], traits: [] },
      onSubmit: (v) => {
        if (a) {
          update('animals', (prev) => prev.map((x) => (x.id === a.id ? formToAnimal(v, x) : x)))
          toast(`${str(v.name)} güncellendi.`)
        } else {
          const n = formToAnimal(v, null)
          update('animals', (prev) => [n, ...prev])
          toast(`${n.name} barınağa eklendi.`)
          setTab('animals')
        }
      },
      onDelete: a
        ? () => {
            if (!confirmDelete(a.name)) return false
            update('animals', (prev) => {
              const rest = prev.filter((x) => x.id !== a.id)
              // The featured animal was deleted → the first one takes its place
              if (a.is_featured && rest[0]) rest[0] = { ...rest[0], is_featured: true }
              return rest
            })
            toast(`${a.name} silindi.`)
          }
        : undefined,
    })
  }

  const setAnimalOfMonth = (id: string) => {
    update('animals', (prev) => prev.map((a) => ({ ...a, is_featured: a.id === id })))
    toast('Ayın hayvanı güncellendi.')
  }

  const editStory = () => {
    setEditor({
      eyebrow: 'Dostlarımız sayfası • Haftanın Hikayesi',
      title: 'Öne Çıkan Hikayeyi Düzenle',
      values: { title: data.story.title, note: data.story.note, author: data.story.author },
      fields: [
        { name: 'title', label: 'Hikaye Başlığı', required: true, full: true },
        { name: 'note', label: 'Bakıcı Notu', type: 'textarea', required: true, full: true },
        { name: 'author', label: 'Notu Yazan', placeholder: 'Örn. Veteriner Teknikeri Selin K.', full: true },
      ],
      onSubmit: (v) => {
        update('story', (prev) => ({ ...prev, title: str(v.title), note: str(v.note), author: str(v.author) }))
        toast('Haftanın hikayesi güncellendi.')
      },
    })
  }

  /* ================================================================ */
  /* 3) Urgent support campaigns                                       */
  /* ================================================================ */
  const campaignFields = (): EditorField[] => [
    { name: 'title', label: 'Kampanya Başlığı', required: true, full: true, placeholder: 'Örn. Yavru Köpek Kuru Mama İhtiyacı' },
    { name: 'subtitle', label: 'Alt Başlık / Birim', full: true, placeholder: 'Örn. Merkez Barınak Yavru Bakım Ünitesi • 18 Yavru' },
    { name: 'priority', label: 'Öncelik', type: 'select', options: Object.values(URGENCY_LABEL) },
    { name: 'status', label: 'Yayın Durumu', type: 'select', options: Object.values(SUPPORT_STATUS_LABEL) },
    { name: 'unit', label: 'İhtiyaç Birimi', required: true, placeholder: 'Paket, Doz, Seans…' },
    { name: 'item', label: 'Birim Açıklaması', placeholder: 'Örn. 15 kg Yavru Mama' },
    { name: 'target', label: 'Hedef Miktar', type: 'number', min: 1, required: true },
    { name: 'collected', label: 'Toplanan Miktar', type: 'number', min: 0 },
    { name: 'unit_price', label: 'Birim Fiyatı (₺)', type: 'number', min: 0, step: '1' },
    { name: 'deadline', label: 'Hedef Tarih', type: 'date' },
    { name: 'image', label: 'Kampanya Görseli', type: 'photo', full: true },
    { name: 'description', label: 'Bu Destek Neden Kritik?', type: 'textarea', required: true, full: true },
    { name: 'delivery', label: 'Teslimat Bilgisi', full: true, placeholder: 'Örn. Her Cuma 14:00 — barınak deposu' },
    { name: 'featured', label: 'Ana kampanya olarak öne çıkar (Acil Destek sayfası & özet kartı)', type: 'checkbox', full: true },
  ]

  const formToCampaign = (v: FormValues, base: SupportNotification | null): SupportNotification => {
    const target = num(v.target)
    const fields = {
      title: str(v.title),
      subtitle: str(v.subtitle),
      urgency: URGENCY_BY_LABEL[str(v.priority)] ?? 'high',
      status: SUPPORT_STATUS_BY_LABEL[str(v.status)] ?? 'published',
      unit: str(v.unit),
      item: str(v.item),
      target_amount: target,
      collected_amount: Math.min(num(v.collected), target),
      unit_price: num(v.unit_price),
      deadline: str(v.deadline),
      image: str(v.image),
      description: str(v.description),
      delivery: str(v.delivery),
      is_featured: bool(v.featured),
    }
    if (base) return { ...base, ...fields }
    return {
      id: slugify(fields.title),
      code: `KD-${String(data.supports.length + 1).padStart(2, '0')}`,
      animal_id: null,
      support_type: 'supplies',
      unit_size_kg: null,
      collected_noun: '',
      image_alt: fields.title,
      details: '',
      delivery_time: '',
      contribute_text: 'Seçtiğiniz destek bedeli belediye tedarik havuzuna aktarılır ve barınağa ulaştırılır.',
      package_notes: ['', '', ''],
      ...fields,
    }
  }

  const saveCampaign = (c: SupportNotification, isNew: boolean) => {
    update('supports', (prev) => {
      const next = isNew ? [c, ...prev] : prev.map((x) => (x.id === c.id ? c : x))
      return c.is_featured ? next.map((x) => ({ ...x, is_featured: x.id === c.id })) : next
    })
  }

  const editCampaign = (c: SupportNotification | null) => {
    setEditor({
      eyebrow: 'Acil Destek',
      title: c ? 'Kampanyayı Düzenle' : 'Yeni Acil Destek Kampanyası',
      submitLabel: c ? 'Değişiklikleri Kaydet' : 'Kampanyayı Oluştur',
      fields: campaignFields(),
      values: c
        ? {
            title: c.title,
            subtitle: c.subtitle,
            priority: urgencyLabel(c.urgency),
            status: SUPPORT_STATUS_LABEL[c.status],
            unit: c.unit,
            item: c.item,
            target: c.target_amount,
            collected: c.collected_amount,
            unit_price: c.unit_price,
            deadline: c.deadline,
            image: c.image,
            description: c.description,
            delivery: c.delivery,
            featured: c.is_featured,
          }
        : { priority: 'Acil', status: 'Yayında', unit: 'Paket', target: 50, collected: 0, unit_price: 0, image: '/assets/acil-mama.png', featured: false },
      onSubmit: (v) => {
        saveCampaign(formToCampaign(v, c), !c)
        toast(c ? 'Kampanya güncellendi.' : 'Kampanya oluşturuldu.')
      },
      onDelete: c
        ? () => {
            if (!confirmDelete(c.title)) return false
            update('supports', (prev) => prev.filter((x) => x.id !== c.id))
            toast('Kampanya silindi.')
          }
        : undefined,
    })
  }

  const changeCollected = (id: string, delta: number) =>
    update('supports', (prev) => prev.map((c) => (c.id === id ? { ...c, collected_amount: Math.min(c.target_amount, Math.max(0, c.collected_amount + delta)) } : c)))

  const featureCampaign = (id: string) => {
    update('supports', (prev) => prev.map((c) => ({ ...c, is_featured: c.id === id })))
    toast('Ana kampanya değiştirildi.')
  }

  /* ================================================================ */
  /* 4) Shelters (map points)                                          */
  /* ================================================================ */
  const editShelter = (s: Shelter | null) => {
    setEditor({
      eyebrow: 'Barınak Haritası',
      title: s ? `${s.name} — Düzenle` : 'Yeni Barınak Ekle',
      submitLabel: s ? 'Değişiklikleri Kaydet' : 'Barınağı Ekle',
      values: s ? { ...s } : {},
      fields: [
        { name: 'name', label: 'Barınak Adı', required: true, full: true },
        { name: 'district', label: 'İlçe · Mahalle', required: true, placeholder: 'Örn. Bornova · Erzene' },
        { name: 'phone', label: 'Telefon', placeholder: 'Örn. 0232 000 00 00' },
        { name: 'address', label: 'Açık Adres', required: true, full: true, placeholder: 'Mahalle, sokak, no — ilçe / İzmir' },
        { name: 'geo', type: 'geocode', full: true },
        { name: 'lat', label: 'Enlem', type: 'number', step: 'any', required: true, help: 'Örn. 38.4622' },
        { name: 'lng', label: 'Boylam', type: 'number', step: 'any', required: true, help: 'Örn. 27.2196' },
      ],
      onSubmit: (v) => {
        const lat = num(v.lat)
        const lng = num(v.lng)
        if (!(lat > 35 && lat < 43 && lng > 25 && lng < 45)) {
          window.alert('Konum Türkiye sınırları içinde değil. “Adresten konumu bul” ile ya da elle doğru enlem/boylam girin.')
          return false
        }
        const fields = { name: str(v.name), district: str(v.district), phone: str(v.phone), address: str(v.address), lat, lng }
        if (s) {
          update('shelters', (prev) => prev.map((x) => (x.id === s.id ? { ...x, ...fields } : x)))
          toast('Barınak güncellendi.')
        } else {
          update('shelters', (prev) => [...prev, { id: slugify(fields.name), ...fields }])
          toast('Barınak eklendi; haritada görünecek.')
        }
      },
      onDelete: s
        ? () => {
            const count = data.animals.filter((a) => a.shelter_id === s.id).length
            if (count && !window.confirm(`${s.name} barınağında ${count} hayvan kayıtlı. Silerseniz bu hayvanlar “Barınak atanmadı” olarak kalır. Devam edilsin mi?`)) return false
            if (!count && !confirmDelete(s.name)) return false
            update('shelters', (prev) => prev.filter((x) => x.id !== s.id))
            update('animals', (prev) => prev.map((a) => (a.shelter_id === s.id ? { ...a, shelter_id: '' } : a)))
            toast('Barınak silindi; haritadan kaldırılacak.')
          }
        : undefined,
    })
  }

  // Downloads the list in the barinaklar.json format the map used to read
  const downloadSheltersJson = () => {
    const json = data.shelters.map((s) => ({ id: s.id, name: s.name, district: s.district, lat: Number(s.lat), lng: Number(s.lng), address: s.address }))
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'barinaklar.json'
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    toast('barinaklar.json indirildi.')
  }

  /* ================================================================ */
  /* 5) Volunteering: roles & shifts                                   */
  /* ================================================================ */
  const editRole = (r: VolunteerRole | null) => {
    setEditor({
      eyebrow: 'Gönüllü Başvuru Sayfası',
      title: r ? 'Gönüllü Rolünü Düzenle' : 'Yeni Gönüllü Rolü',
      values: r ? { title: r.title, icon: r.icon, description: r.description } : { icon: 'volunteer_activism' },
      fields: [
        { name: 'title', label: 'Rol Adı', required: true, placeholder: 'Örn. Köpek Yürüyüşü' },
        { name: 'icon', label: 'Simge', type: 'select', options: roleIconOptions },
        { name: 'description', label: 'Kısa Açıklama', required: true, full: true, placeholder: 'Örn. Park gezisi & oyun' },
      ],
      onSubmit: (v) => {
        const fields = { title: str(v.title), icon: str(v.icon), description: str(v.description) }
        if (r) update('roles', (prev) => prev.map((x) => (x.id === r.id ? { ...x, ...fields } : x)))
        else update('roles', (prev) => [...prev, { id: slugify(fields.title), summary_label: fields.title, ...fields }])
        toast('Gönüllü rolü kaydedildi.')
      },
      onDelete: r
        ? () => {
            if (!confirmDelete(r.title)) return false
            update('roles', (prev) => prev.filter((x) => x.id !== r.id))
            toast('Rol silindi.')
          }
        : undefined,
    })
  }

  const editShift = (s: VolunteerShift | null) => {
    setEditor({
      eyebrow: 'Hafta Sonu Kontenjanları',
      title: s ? 'Vardiyayı Düzenle' : 'Yeni Vardiya',
      values: s ? { label: s.label, time: s.time, quota: s.quota, filled: s.filled } : { quota: 8, filled: 0 },
      fields: [
        { name: 'label', label: 'Gün & Bölüm', required: true, placeholder: 'Örn. Cumartesi Sabah' },
        { name: 'time', label: 'Saat Aralığı', required: true, placeholder: 'Örn. 10:00 – 13:00' },
        { name: 'quota', label: 'Toplam Kontenjan', type: 'number', min: 1, required: true },
        { name: 'filled', label: 'Dolu Kontenjan', type: 'number', min: 0 },
      ],
      onSubmit: (v) => {
        const quota = num(v.quota)
        const fields = { label: str(v.label), time: str(v.time), quota, filled: Math.min(num(v.filled), quota) }
        if (s) update('shifts', (prev) => prev.map((x) => (x.id === s.id ? { ...x, ...fields } : x)))
        else update('shifts', (prev) => [...prev, { id: slugify(fields.label), ...fields }])
        toast('Vardiya kaydedildi.')
      },
      onDelete: s
        ? () => {
            if (!confirmDelete(`${s.label} (${s.time})`)) return false
            update('shifts', (prev) => prev.filter((x) => x.id !== s.id))
            toast('Vardiya silindi.')
          }
        : undefined,
    })
  }

  const changeFilled = (id: string, delta: number) =>
    update('shifts', (prev) => prev.map((s) => (s.id === id ? { ...s, filled: Math.min(s.quota, Math.max(0, s.filled + delta)) } : s)))

  /* ================================================================ */
  /* 6) Happy tails                                                    */
  /* ================================================================ */
  const editTail = (t: HappyTail | null) => {
    setEditor({
      eyebrow: 'Yuvasına Kavuşan Dostlarımız',
      title: t ? 'Mutlu Son Kaydını Düzenle' : 'Yeni Mutlu Son',
      values: t ? { animal: t.animal_name, family: t.family, when: t.adopted_when, photo: t.photo, quote: t.quote } : { when: 'Bu hafta' },
      fields: [
        { name: 'animal', label: 'Dostumuzun Adı', required: true, placeholder: 'Örn. Karamel' },
        { name: 'family', label: 'Yeni Ailesi', required: true, placeholder: 'Örn. Demir Ailesi' },
        { name: 'when', label: 'Ne Zaman', placeholder: 'Örn. 2 hafta önce' },
        { name: 'photo', label: 'Fotoğraf', type: 'photo', required: true },
        { name: 'quote', label: 'Aileden Söz', type: 'textarea', rows: 2, full: true },
      ],
      onSubmit: (v) => {
        const fields = { animal_name: str(v.animal), family: str(v.family), adopted_when: str(v.when), photo: str(v.photo), quote: str(v.quote) }
        if (t) update('tails', (prev) => prev.map((x) => (x.id === t.id ? { ...x, ...fields } : x)))
        else update('tails', (prev) => [{ id: slugify(fields.animal_name), ...fields }, ...prev])
        toast('Mutlu son kaydedildi.')
      },
      onDelete: t
        ? () => {
            if (!confirmDelete(`${t.animal_name} & ${t.family}`)) return false
            update('tails', (prev) => prev.filter((x) => x.id !== t.id))
            toast('Kayıt silindi.')
          }
        : undefined,
    })
  }

  /* ================================================================ */
  /* 7) Site settings                                                  */
  /* ================================================================ */
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(data.settings)
  const saveSettings = (e: FormEvent) => {
    e.preventDefault()
    update('settings', () => ({
      weekday_hours: settingsDraft.weekday_hours.trim(),
      weekend_hours: settingsDraft.weekend_hours.trim(),
      visit_note: settingsDraft.visit_note.trim(),
      monthly_adoptions: Number(settingsDraft.monthly_adoptions) || 0,
    }))
    toast('Site ayarları kaydedildi.')
  }

  /* ================================================================ */
  /* Derived values                                                    */
  /* ================================================================ */
  const requests = data.requests.filter((r) => reqFilter === 'all' || r.type === reqFilter)
  const aq = animalQuery.trim().toLocaleLowerCase('tr')
  const animals = data.animals.filter(
    (a) =>
      (animalStatus === 'all' || a.status === animalStatus) &&
      (animalShelter === 'all' || a.shelter_id === animalShelter) &&
      (!aq || `${a.name} ${a.breed} ${a.code}`.toLocaleLowerCase('tr').includes(aq)),
  )
  const campaigns = data.supports.filter((c) => campaignStatus === 'all' || c.status === campaignStatus)
  const aotm = data.animals.find((a) => a.is_featured)
  const featuredCampaign = data.supports.find((c) => c.is_featured)
  const pendingCount = data.requests.filter((r) => r.status === 'Beklemede').length
  const activeAnimals = data.animals.filter((a) => a.status !== 'adopted').length

  return (
    <PageContainer title="Barınak Yönetim Paneli — PatiYuva">
      <DashboardHeader userTitle={currentUser.title} />
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-md lg:px-xl py-xl lg:py-2xl flex flex-col gap-xl">
          <section aria-labelledby="panel-heading" className="flex flex-col lg:flex-row lg:items-end justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h1 id="panel-heading" className="font-headline text-headline-lg-mobile lg:text-headline-lg text-charcoal">Barınak Operasyon Merkezi</h1>
              <p className="font-body text-body-md text-light-on-surface-muted text-pretty">
                Talepleri sonuçlandırın; hayvanları, acil destek kampanyalarını, barınakları, gönüllü vardiyalarını ve sitedeki içerikleri tek yerden yönetin.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-sm shrink-0">
              <button
                type="button"
                onClick={() => editCampaign(null)}
                className="inline-flex items-center justify-center gap-xs rounded-full bg-ivory border border-border-crisp hover:border-charcoal text-charcoal px-lg py-sm transition-colors duration-state-change"
              >
                <Icon name="campaign" className="text-[18px]" />{' '}
                <span className="font-label text-label-lg">Yeni Kampanya</span>
              </button>{' '}
              <button
                type="button"
                onClick={() => editAnimal(null)}
                className="inline-flex items-center justify-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm transition-colors duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
              >
                <Icon name="add_circle" className="text-[18px]" />{' '}
                <span className="font-label text-label-lg">Yeni Hayvan Ekle</span>
              </button>
            </div>
          </section>

          {/* KPIs */}
          <section aria-label="Özet Göstergeler" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
            <div className="bg-ivory border border-border-crisp rounded-xl p-lg flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-label text-label-md text-light-on-surface-muted">Bekleyen Talepler</span>{' '}
                <Icon name="pending_actions" className="text-[20px] text-terracotta" />
              </div>
              <span id="metric-pending" className="font-headline text-headline-lg text-charcoal tabular-nums">{pendingCount}</span>{' '}
              <span className="font-body text-body-sm text-light-on-surface-muted">Sahiplenme, gönüllü, ziyaret & katkı</span>
            </div>
            <div className="bg-ivory border border-border-crisp rounded-xl p-lg flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-label text-label-md text-light-on-surface-muted">Kayıtlı Dostlarımız</span>{' '}
                <Icon name="pets" className="text-[20px] text-olive" />
              </div>
              <span id="metric-animals" className="font-headline text-headline-lg text-charcoal tabular-nums">{activeAnimals}</span>{' '}
              <span className="font-body text-body-sm text-light-on-surface-muted">Yuva bekleyen dostlar</span>
            </div>
            <div className="bg-olive-tint border border-border-crisp rounded-xl p-lg flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-label text-label-md text-charcoal">Bu Ayın Hayvanı</span>{' '}
                <Icon name="star" className="text-[20px] text-olive" />
              </div>
              <span id="metric-aotm" className="font-headline text-headline-lg text-charcoal">{aotm ? aotm.name : '—'}</span>{' '}
              <span className="font-body text-body-sm text-charcoal">Ana sayfada öne çıkarılıyor</span>
            </div>
            <div className="bg-charcoal text-ivory rounded-xl p-lg flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-label text-label-md text-dark-on-surface-muted">Ana Acil Kampanya</span>{' '}
                <Icon name="volunteer_activism" className="text-[20px] text-terracotta" />
              </div>
              <span id="metric-campaign" className="font-headline text-headline-lg text-ivory tabular-nums">{featuredCampaign ? `%${campaignPercent(featuredCampaign)}` : '—'}</span>{' '}
              <span id="metric-campaign-label" className="font-body text-body-sm text-olive-tint">{featuredCampaign ? featuredCampaign.title : 'Öne çıkan kampanya yok'}</span>
            </div>
          </section>

          {/* Tabs */}
          <div role="tablist" aria-label="Panel Bölümleri" className="flex flex-wrap items-center gap-sm border-b border-border-crisp pb-md">
            {TABS.map((t) => (
              <TogglePill
                key={t.key}
                role="tab"
                aria="selected"
                active={tab === t.key}
                onClick={() => setTab(t.key)}
                className="panel-tab inline-flex items-center gap-xs rounded-full px-lg py-sm transition-colors duration-state-change"
                inactiveClassName="bg-ivory border border-border-crisp hover:border-light-outline-strong text-charcoal"
              >
                <Icon name={t.icon} className="text-[18px]" />{' '}
                <span className="font-label text-label-lg">{t.label}</span>
              </TogglePill>
            ))}
          </div>

          {/* 1) Requests */}
          <section hidden={tab !== 'requests'} className="flex flex-col gap-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
              <div className="flex flex-wrap items-center gap-xs">
                {REQUEST_FILTERS.map((f) => (
                  <TogglePill
                    key={f.value}
                    active={reqFilter === f.value}
                    onClick={() => setReqFilter(f.value)}
                    className="req-filter rounded-full px-md py-xs transition-colors duration-state-change"
                    inactiveClassName="bg-ivory border border-border-crisp text-charcoal"
                  >
                    <span className="font-label text-label-md">{f.label}</span>
                  </TogglePill>
                ))}
              </div>
              <span className="font-body text-body-sm text-light-on-surface-muted">
                Buradan girilen yanıtlar vatandaşın <strong>Başvuru Takip</strong> ekranında görünür. Teslim alınan katkılar kampanya ilerlemesine eklenir.
              </span>
            </div>
            <div id="requests-list" className="flex flex-col gap-md">
              {requests.length === 0 && <PanelEmptyState text="Bu kategoride talep yok." />}
              {requests.map((r) => (
                <article key={r.id} className={cx(CARD, 'p-lg flex flex-col lg:flex-row lg:items-center justify-between gap-md')}>
                  <div className="flex flex-col gap-xs">
                    <div className="flex flex-wrap items-center gap-sm">
                      <PanelBadge label={REQUEST_TYPE_LABEL[r.type]} className="bg-alabaster border border-border-crisp text-charcoal" />
                      <PanelBadge label={r.status} />
                      <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
                        #{r.id} • {r.date_label}
                      </span>
                    </div>
                    <h3 className="font-title text-title-lg text-charcoal">
                      {r.applicant} — <span className="text-olive">{requestTarget(r)}</span>
                    </h3>
                    <span className="font-body text-body-sm text-light-on-surface-muted tabular-nums">Telefon: {r.phone}</span>
                    {r.reply && (
                      <p className="mt-xs rounded-lg bg-alabaster border border-border-crisp px-md py-sm font-body text-body-sm text-charcoal">
                        <strong>Personel Yanıtı:</strong> {r.reply}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-sm shrink-0">
                    <button type="button" className={BTN_PRIMARY} onClick={() => resolveRequest(r)}>
                      <Icon name="rate_review" className="text-[17px]" />
                      <span>Yanıtla &amp; Sonuçlandır</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 2) Animals */}
          <section hidden={tab !== 'animals'} className="flex flex-col gap-xl">
            <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-lg">
              <div className="bg-charcoal text-ivory rounded-xl p-xl grid grid-cols-1 md:grid-cols-[200px_1fr] gap-xl items-center">
                <img id="aotm-photo" src={aotm?.photos[0]?.url ?? '/assets/pamuk.png'} alt="Ayın Hayvanı" className="w-full h-[180px] object-cover rounded-lg border border-dark-outline" />
                <div className="flex flex-col gap-sm">
                  <span className="inline-flex items-center gap-xs self-start rounded-full bg-ochre text-charcoal px-md py-xs">
                    <Icon name="star" className="text-[16px]" />{' '}
                    <span className="font-label text-label-sm">Seçili Ayın Hayvanı</span>
                  </span>
                  <h2 id="aotm-name" className="font-headline text-headline-md text-ivory">
                    {aotm && (
                      <>
                        <AnimalNameLink id={aotm.id} name={aotm.name} onDark newTab /> ({aotm.breed} • {ageLabel(aotm.age_months)})
                      </>
                    )}
                  </h2>
                  <p id="aotm-desc" className="font-body text-body-md text-dark-on-surface-muted text-pretty">{aotm?.description}</p>
                  <span className="font-body text-body-sm text-dark-on-surface-muted">Listeden “Ayın Hayvanı Seç” ile değiştirebilirsiniz.</span>
                </div>
              </div>
              <div className="bg-olive-tint border border-border-crisp rounded-xl p-xl flex flex-col gap-sm">
                <span className="font-label text-label-md text-olive">Dostlarımız • Haftanın Hikayesi</span>
                <h2 id="story-title" className="font-headline text-headline-md text-charcoal">{data.story.title}</h2>
                <p id="story-note" className="font-body text-body-md text-charcoal text-pretty">
                  “{data.story.note}” — {data.story.author}
                </p>
                <button
                  type="button"
                  onClick={editStory}
                  className="mt-auto self-start inline-flex items-center gap-xs rounded-full bg-ivory border border-border-crisp hover:border-charcoal text-charcoal px-md py-sm font-label text-label-md transition-colors duration-state-change"
                >
                  <Icon name="edit" className="text-[16px]" />
                  <span>Hikayeyi Düzenle</span>
                </button>
              </div>
            </div>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-md">
              <h2 className="font-title text-title-lg text-charcoal">Barınaktaki Dostlarımız</h2>
              <div className="flex flex-col sm:flex-row gap-sm">
                <input
                  id="animal-search"
                  type="search"
                  placeholder="İsim, ırk veya kayıt no..."
                  aria-label="Hayvan ara"
                  className="rounded-full bg-ivory border border-border-crisp px-md py-sm font-body text-body-md text-charcoal focus:border-charcoal focus:ring-0"
                  value={animalQuery}
                  onChange={(e) => setAnimalQuery(e.target.value)}
                />{' '}
                <select id="animal-status-filter" aria-label="Durum filtresi" className={FILTER_SELECT} value={animalStatus} onChange={(e) => setAnimalStatus(e.target.value as AnimalStatus | 'all')}>
                  <option value="all">Durum: Tümü</option>
                  {(Object.keys(ANIMAL_STATUS_LABEL) as AnimalStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {ANIMAL_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>{' '}
                <select
                  id="animal-shelter-filter"
                  aria-label="Barınak filtresi"
                  className={FILTER_SELECT}
                  value={byId(data.shelters, animalShelter) ? animalShelter : 'all'}
                  onChange={(e) => setAnimalShelter(e.target.value)}
                >
                  <option value="all">Barınak: Tümü</option>
                  {data.shelters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>{' '}
                <AddButton label="Yeni Hayvan" onClick={() => editAnimal(null)} />
              </div>
            </div>
            <div id="animals-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
              {animals.length === 0 && <PanelEmptyState text="Filtreye uyan hayvan yok." />}
              {animals.map((a) => (
                <article key={a.id} className={cx('bg-ivory border rounded-xl overflow-hidden flex flex-col', a.is_featured ? 'border-charcoal' : 'border-border-crisp')}>
                  <div className="relative h-[180px] bg-alabaster">
                    <img src={a.photos[0]?.url} alt={a.name} className="w-full h-full object-cover" />
                    {a.is_featured && (
                      <StatusBadge
                        tone="star"
                        icon="star"
                        label="Ayın Hayvanı"
                        className="absolute top-sm left-sm inline-flex items-center gap-xs font-label text-label-sm z-10"
                        labelClassName=""
                      />
                    )}
                  </div>
                  <div className="p-lg flex-1 flex flex-col justify-between gap-md">
                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between gap-sm">
                        <h3 className="font-title text-title-lg text-charcoal">
                          <AnimalNameLink id={a.id} name={a.name} newTab />
                        </h3>
                        <PanelBadge label={ANIMAL_STATUS_LABEL[a.status]} />
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-muted">
                        {[speciesLabel[a.species], a.breed, genderLabel[a.gender], ageLabel(a.age_months)].filter(Boolean).join(' • ')}
                      </span>
                      <span className="inline-flex items-center gap-xs font-label text-label-sm text-olive">
                        <Icon name="location_on" className="text-[14px]" />
                        {shelterName(a.shelter_id)}
                      </span>
                      {a.traits.length > 0 && (
                        <div className="flex flex-wrap gap-xs pt-xs">
                          {a.traits.map((t) => (
                            <span key={t} className={cx(BADGE, 'bg-alabaster border border-border-crisp text-charcoal')}>
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="pt-sm border-t border-border-crisp flex flex-wrap items-center gap-sm">
                      <button
                        type="button"
                        onClick={() => setAnimalOfMonth(a.id)}
                        className={cx(
                          'flex-1 inline-flex items-center justify-center gap-xs rounded-full px-md py-sm font-label text-label-md transition-colors duration-state-change',
                          a.is_featured ? 'bg-charcoal text-ivory' : 'bg-alabaster border border-border-crisp hover:border-charcoal text-charcoal',
                        )}
                      >
                        <Icon name="star" className="text-[16px]" />
                        <span>{a.is_featured ? 'Ayın Hayvanı' : 'Ayın Hayvanı Seç'}</span>
                      </button>
                      <button type="button" className={BTN_GHOST} aria-label={`${a.name} düzenle`} onClick={() => editAnimal(a)}>
                        <Icon name="edit" className="text-[16px]" />
                        <span>Düzenle</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 3) Campaigns */}
          <section hidden={tab !== 'campaigns'} className="flex flex-col gap-lg">
            <SectionIntro
              title="Acil Destek Kampanyaları"
              text="“Yayında” olanlar ana sayfadaki Acil Destek Bildirimleri’nde ve Acil Destek sayfasında görünür. Ana kampanya, Acil Destek sayfasının başında gösterilir."
            >
              <div className="flex items-center gap-sm shrink-0">
                <select
                  id="campaign-status-filter"
                  aria-label="Kampanya durumu"
                  className={FILTER_SELECT}
                  value={campaignStatus}
                  onChange={(e) => setCampaignStatus(e.target.value as SupportNotification['status'] | 'all')}
                >
                  <option value="all">Durum: Tümü</option>
                  {(Object.keys(SUPPORT_STATUS_LABEL) as SupportNotification['status'][]).map((s) => (
                    <option key={s} value={s}>
                      {SUPPORT_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>{' '}
                <AddButton label="Yeni Kampanya" onClick={() => editCampaign(null)} />
              </div>
            </SectionIntro>
            <div id="campaigns-list" className="grid grid-cols-1 xl:grid-cols-2 gap-lg">
              {campaigns.length === 0 && <PanelEmptyState text="Bu durumda kampanya yok." />}
              {campaigns.map((c) => {
                const p = campaignPercent(c)
                const bar = c.urgency === 'critical' ? 'bg-ochre' : c.urgency === 'high' ? 'bg-terracotta' : 'bg-olive'
                return (
                  <article key={c.id} className={cx(CARD, 'overflow-hidden grid grid-cols-1 sm:grid-cols-[180px_1fr]', c.is_featured && 'ring-2 ring-charcoal')}>
                    <img src={c.image} alt="" className="w-full h-[160px] sm:h-full object-cover bg-alabaster" />
                    <div className="p-lg flex flex-col gap-sm">
                      <div className="flex flex-wrap items-center gap-xs">
                        <PanelBadge label={urgencyLabel(c.urgency)} />
                        <PanelBadge label={SUPPORT_STATUS_LABEL[c.status]} />
                        {c.is_featured && (
                          <span className={cx(BADGE, 'bg-charcoal text-ivory')}>
                            <Icon name="star" className="text-[14px]" /> Ana Kampanya
                          </span>
                        )}
                      </div>
                      <h3 className="font-title text-title-lg text-charcoal">{c.title}</h3>
                      {c.subtitle && <span className="font-body text-body-sm text-light-on-surface-muted">{c.subtitle}</span>}
                      <div className="flex items-center justify-between gap-sm font-label text-label-md text-charcoal tabular-nums">
                        <span>
                          {c.collected_amount} / {c.target_amount} {c.unit}
                        </span>
                        <span>%{p}</span>
                      </div>
                      <ProgressBar percent={p} fillClassName={`h-full ${bar} rounded-full`} />
                      <div className="flex flex-wrap gap-md font-body text-body-sm text-light-on-surface-muted tabular-nums">
                        <span>
                          <Icon name="payments" className="text-[14px]" /> Birim: {money(c.unit_price)}
                        </span>
                        <span>
                          <Icon name="event" className="text-[14px]" /> Hedef: {longDate(c.deadline)}
                        </span>
                        <span>
                          <Icon name="account_balance_wallet" className="text-[14px]" /> Kalan: {money(Math.max(0, c.target_amount - c.collected_amount) * c.unit_price)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-sm pt-sm border-t border-border-crisp mt-auto">
                        <button type="button" className={BTN_GHOST} aria-label="Toplananı 1 azalt" onClick={() => changeCollected(c.id, -1)}>
                          <Icon name="remove" className="text-[16px]" />
                        </button>
                        <button type="button" className={BTN_GHOST} aria-label="Toplananı 1 artır" onClick={() => changeCollected(c.id, 1)}>
                          <Icon name="add" className="text-[16px]" />
                        </button>
                        {!c.is_featured && (
                          <button type="button" className={BTN_GHOST} onClick={() => featureCampaign(c.id)}>
                            <Icon name="star" className="text-[16px]" />
                            <span>Öne Çıkar</span>
                          </button>
                        )}
                        <button type="button" className={cx(BTN_PRIMARY, 'ml-auto')} onClick={() => editCampaign(c)}>
                          <Icon name="edit" className="text-[16px]" />
                          <span>Düzenle</span>
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          {/* 4) Shelters */}
          <section hidden={tab !== 'shelters'} className="flex flex-col gap-lg">
            <SectionIntro title="Barınaklar" text="Ana sayfadaki haritada ve Dostlarımız sayfasındaki “Sana En Yakın Barınak” aramasında kullanılır.">
              <div className="flex flex-wrap items-center gap-sm shrink-0">
                <button
                  type="button"
                  onClick={downloadSheltersJson}
                  className="inline-flex items-center justify-center gap-xs rounded-full bg-ivory border border-border-crisp hover:border-charcoal text-charcoal px-md py-sm font-label text-label-md transition-colors duration-state-change"
                >
                  <Icon name="download" className="text-[17px]" />
                  <span>JSON İndir</span>
                </button>{' '}
                <AddButton icon="add_location_alt" label="Yeni Barınak" onClick={() => editShelter(null)} />
              </div>
            </SectionIntro>
            <div id="shelters-list" className="flex flex-col gap-md">
              {data.shelters.length === 0 && <PanelEmptyState text="Kayıtlı barınak yok. Haritada hiçbir nokta görünmeyecek." />}
              {data.shelters.map((s) => {
                const count = data.animals.filter((a) => a.shelter_id === s.id).length
                return (
                  <article key={s.id} className={cx(CARD, 'p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md')}>
                    <div className="flex items-start gap-md">
                      <span className="inline-flex items-center justify-center w-2xl h-2xl rounded-full bg-olive-tint text-olive shrink-0">
                        <Icon name="pets" className="text-[22px]" />
                      </span>
                      <div className="flex flex-col gap-xs">
                        <h3 className="font-title text-title-lg text-charcoal">{s.name}</h3>
                        <span className="font-body text-body-sm text-light-on-surface-muted">
                          {s.district} — {s.address}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
                          <Icon name="my_location" className="text-[14px]" /> {Number(s.lat).toFixed(4)}, {Number(s.lng).toFixed(4)}
                          {s.phone && (
                            <Fragment>
                              {' • '}
                              <Icon name="call" className="text-[14px]" /> {s.phone}
                            </Fragment>
                          )}
                          {` • ${count} hayvan`}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-sm shrink-0">
                      <a href={`https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=16/${s.lat}/${s.lng}`} target="_blank" rel="noopener" className={BTN_GHOST}>
                        <Icon name="map" className="text-[16px]" />
                        <span>Haritada Gör</span>
                      </a>
                      <button type="button" className={BTN_PRIMARY} onClick={() => editShelter(s)}>
                        <Icon name="edit" className="text-[16px]" />
                        <span>Düzenle</span>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          {/* 5) Volunteering */}
          <section hidden={tab !== 'volunteer'} className="grid grid-cols-1 lg:grid-cols-2 gap-xl items-start">
            <div className="bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col gap-md">
              <div className="flex items-center justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 className="font-title text-title-lg text-charcoal">Gönüllü Rolleri</h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted">Gönüllü başvuru formundaki “Hangi alanda destek olmak istersin?” seçenekleri.</p>
                </div>
                <AddButton label="Rol Ekle" onClick={() => editRole(null)} className="shrink-0" />
              </div>
              <div id="roles-list" className="flex flex-col gap-sm">
                {data.roles.length === 0 && <PanelEmptyState text="Gönüllü rolü yok." />}
                {data.roles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-md rounded-lg bg-alabaster border border-border-crisp px-md py-sm">
                    <div className="flex items-center gap-sm">
                      <Icon name={r.icon} className="text-[20px]" />
                      <div className="flex flex-col">
                        <span className="font-label text-label-lg text-charcoal">{r.title}</span>
                        <span className="font-body text-body-sm text-light-on-surface-muted">{r.description}</span>
                      </div>
                    </div>
                    <button type="button" className={BTN_GHOST} onClick={() => editRole(r)}>
                      <Icon name="edit" className="text-[16px]" />
                      <span>Düzenle</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col gap-md">
              <div className="flex items-center justify-between gap-md">
                <div className="flex flex-col gap-xs">
                  <h2 className="font-title text-title-lg text-charcoal">Hafta Sonu Vardiyaları</h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted">Ana sayfadaki gönüllü takvimi ve başvuru sayfasındaki kontenjanlar.</p>
                </div>
                <AddButton label="Vardiya Ekle" onClick={() => editShift(null)} className="shrink-0" />
              </div>
              <div id="shifts-list" className="flex flex-col gap-sm">
                {data.shifts.length === 0 && <PanelEmptyState text="Vardiya yok." />}
                {data.shifts.map((s) => {
                  const left = Math.max(0, s.quota - s.filled)
                  return (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-md rounded-lg bg-alabaster border border-border-crisp px-md py-sm">
                      <div className="flex flex-col">
                        <span className="font-label text-label-lg text-charcoal">
                          {s.label} <span className="text-light-on-surface-muted">({s.time})</span>
                        </span>
                        <span className={cx('font-label text-label-sm tabular-nums', left ? 'text-light-primary' : 'text-light-on-surface-muted')}>
                          {left ? `${left} kişi kaldı` : 'Kontenjan doldu'} • {s.filled}/{s.quota}
                        </span>
                      </div>
                      <div className="flex items-center gap-xs">
                        <button type="button" className={BTN_GHOST} aria-label="Dolu kontenjanı azalt" onClick={() => changeFilled(s.id, -1)}>
                          <Icon name="remove" className="text-[16px]" />
                        </button>
                        <button type="button" className={BTN_GHOST} aria-label="Dolu kontenjanı artır" onClick={() => changeFilled(s.id, 1)}>
                          <Icon name="add" className="text-[16px]" />
                        </button>
                        <button type="button" className={BTN_GHOST} onClick={() => editShift(s)}>
                          <Icon name="edit" className="text-[16px]" />
                          <span>Düzenle</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>

          {/* 6) Happy tails */}
          <section hidden={tab !== 'tails'} className="flex flex-col gap-lg">
            <SectionIntro title="Yuvasına Kavuşan Dostlarımız" text="Dostlarımız sayfasındaki “Mutlu Sonlar” şeridi ve ana sayfadaki aile yorumu.">
              <AddButton label="Mutlu Son Ekle" onClick={() => editTail(null)} className="shrink-0" />
            </SectionIntro>
            <div id="tails-list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-lg">
              {data.tails.length === 0 && <PanelEmptyState text="Henüz mutlu son kaydı yok." />}
              {data.tails.map((t) => (
                <article key={t.id} className={cx(CARD, 'overflow-hidden flex flex-col')}>
                  <img src={t.photo} alt={t.animal_name} className="w-full h-[160px] object-cover bg-alabaster" />
                  <div className="p-lg flex flex-col gap-xs flex-1">
                    <h3 className="font-title text-title-md text-charcoal">
                      {t.animal_name} &amp; {t.family}
                    </h3>
                    <span className="font-body text-body-sm text-light-on-surface-muted">{t.adopted_when} sahiplenildi</span>
                    {t.quote && <p className="font-body text-body-sm text-charcoal">“{t.quote}”</p>}
                    <div className="pt-sm mt-auto">
                      <button type="button" className={cx(BTN_GHOST, 'w-full')} onClick={() => editTail(t)}>
                        <Icon name="edit" className="text-[16px]" />
                        <span>Düzenle</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 7) Settings */}
          <section hidden={tab !== 'settings'} className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-xl items-start">
            <form id="settings-form" className="bg-ivory border border-border-crisp rounded-xl p-xl flex flex-col gap-md" onSubmit={saveSettings}>
              <h2 className="font-title text-title-lg text-charcoal">Ziyaret Saatleri & Genel Bilgiler</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-md text-charcoal">Hafta İçi Ziyaret Saatleri</span>{' '}
                  <input
                    name="weekday_hours"
                    type="text"
                    required
                    className={SETTINGS_INPUT}
                    value={settingsDraft.weekday_hours}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, weekday_hours: e.target.value }))}
                  />
                </label>{' '}
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-md text-charcoal">Hafta Sonu Ziyaret Saatleri</span>{' '}
                  <input
                    name="weekend_hours"
                    type="text"
                    required
                    className={SETTINGS_INPUT}
                    value={settingsDraft.weekend_hours}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, weekend_hours: e.target.value }))}
                  />
                </label>{' '}
                <label className="flex flex-col gap-xs sm:col-span-2">
                  <span className="font-label text-label-md text-charcoal">Ziyaret Notu</span>{' '}
                  <textarea
                    name="visit_note"
                    rows={2}
                    className={SETTINGS_INPUT}
                    value={settingsDraft.visit_note}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, visit_note: e.target.value }))}
                  />
                </label>{' '}
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-label-md text-charcoal">Bu Ay Sahiplendirilen Dost Sayısı</span>{' '}
                  <input
                    name="monthly_adoptions"
                    type="number"
                    min="0"
                    className={cx(SETTINGS_INPUT, 'tabular-nums')}
                    value={settingsDraft.monthly_adoptions}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, monthly_adoptions: Number(e.target.value) }))}
                  />{' '}
                  <span className="font-body text-body-sm text-light-on-surface-muted">“Bu ay {data.settings.monthly_adoptions} yeni yuva” ifadelerinde gösterilir.</span>
                </label>
              </div>
              <div className="flex justify-end pt-sm border-t border-border-crisp">
                <button type="submit" className="inline-flex items-center gap-xs rounded-full bg-terracotta hover:bg-terracotta-hover text-charcoal px-lg py-sm font-label text-label-lg transition-colors duration-state-change">
                  <Icon name="save" className="text-[18px]" />
                  <span>Ayarları Kaydet</span>
                </button>
              </div>
            </form>
            <div className="bg-olive-tint border border-border-crisp rounded-xl p-xl flex flex-col gap-sm">
              <h3 className="font-title text-title-lg text-charcoal">Bu ayarlar nerede görünür?</h3>
              <ul className="flex flex-col gap-xs font-body text-body-sm text-charcoal list-disc pl-lg">
                <li>Ana sayfadaki “Hafta Sonu Barınak Ziyaretine Bekleriz” bölümü</li>
                <li>Ziyaret randevu ekranları</li>
                <li>Ana sayfa ve Dostlarımız’daki aylık sahiplendirme sayısı</li>
              </ul>
            </div>
          </section>
        </div>
      </main>
      <EditorModal config={editor} photoSuggestions={panelPhotoSuggestions} onClose={() => setEditor(null)} />
      <PanelToast message={toastMsg} />
    </PageContainer>
  )
}
