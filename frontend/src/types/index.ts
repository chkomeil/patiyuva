/**
 * Domain types for PatiYuva.
 * Field names follow the backend data model (snake_case) so the mock data in
 * `src/data/mock.ts` can later be replaced with API responses without renaming.
 */

/* ------------------------------------------------------------------ */
/* Animals                                                             */
/* ------------------------------------------------------------------ */
export type Species = 'dog' | 'cat'
export type Gender = 'female' | 'male'
export type AnimalStatus = 'available' | 'pending_adoption' | 'adopted' | 'under_treatment'
export type VaccineStatus = 'complete' | 'in_progress' | 'none'
/** Lifestyle tags used by the "Yaşam Tarzına Göre Eşleştir" matcher */
export type Lifestyle = 'apartman' | 'bahce' | 'cocuklu' | 'sakin' | 'aktif'
export type AgeGroup = 'young' | 'adult' | 'senior'

export interface AnimalPhoto {
  url: string
  /** Long description used on the main image */
  alt: string
  /** Short description used on gallery thumbnails */
  thumb_alt?: string
}

export type MedicalRecordType = 'vaccination' | 'surgery' | 'microchip' | 'checkup' | 'treatment'

export interface MedicalRecord {
  id: string
  animal_id: string
  record_type: MedicalRecordType
  title: string
  notes: string
  /** ISO date (YYYY-MM-DD) */
  date_administered: string
  next_due_date: string | null
}

/** Small icon + label chip shown on the home page animal cards */
export interface HealthBadge {
  icon: string
  tone: 'olive' | 'ochre'
  label: string
}

export interface Animal {
  id: string
  name: string
  species: Species
  breed: string
  /** Short breed label used on listing cards (falls back to `breed`) */
  breed_short?: string
  age_months: number
  gender: Gender
  weight_kg: number
  /** Short story shown in quick view, panel and "Ayın Hayvanı" */
  description: string
  status: AnimalStatus
  photos: AnimalPhoto[]
  vaccinations: MedicalRecord[]

  /* --- presentation fields (also expected from the backend) --- */
  code: string
  shelter_id: string
  /** e.g. "Merkez Belediye Barınağı • Bölüm B" */
  location_label: string
  vaccine_status: VaccineStatus
  is_neutered: boolean
  microchip_id: string
  /** Detail page fact grid */
  character: string
  home_fit: string
  /** Detail page story paragraphs */
  story: string[]
  lifestyles: Lifestyle[]
  /** Quick view traits / panel "Öne Çıkan Özellikler" */
  traits: string[]
  /** Card chips on the "Dostlarımız" showcase */
  card_tags: string[]
  /** One of `card_tags` shown with the ochre (attention) style */
  alert_tag?: string
  /** Card chips on the home page grid */
  health_badges: HealthBadge[]
  /** One-liner in the animal's own voice (showcase card) */
  quote: string
  /** "Biriyle Tanış" spotlight; animals without it are not shuffled in */
  spotlight?: { quote: string; trait: string }
  /** Caretaker quote shown when the animal is featured on the home page */
  caretaker_note?: { text: string; author: string }
  /** "Bu Ayın Hayvanı" — featured on the home page */
  is_featured: boolean
}

/* ------------------------------------------------------------------ */
/* Support campaigns (Acil Destek)                                      */
/* ------------------------------------------------------------------ */
export type SupportType = 'food' | 'medical' | 'supplies'
export type Urgency = 'low' | 'medium' | 'high' | 'critical'
export type SupportStatus = 'published' | 'draft' | 'completed'

export interface SupportNotification {
  id: string
  animal_id: string | null
  support_type: SupportType
  title: string
  description: string
  urgency: Urgency
  status: SupportStatus
  target_amount: number

  /* --- campaign page fields --- */
  code: string
  subtitle: string
  collected_amount: number
  unit: string
  /** When set, quantities are also shown in kilograms */
  unit_size_kg: number | null
  /** Noun used in the "Toplanan" summary, e.g. "Mama" → "540 kg Mama" */
  collected_noun: string
  unit_price: number
  /** ISO date (YYYY-MM-DD) */
  deadline: string
  image: string
  image_alt: string
  /** Second "Bu Destek Neden Kritik?" paragraph */
  details: string
  item: string
  delivery: string
  delivery_time: string
  contribute_text: string
  /** Descriptions of the 1 / 2 / 5 unit packages */
  package_notes: [string, string, string]
  /** Main campaign shown first on the Acil Destek page */
  is_featured: boolean
}

/* ------------------------------------------------------------------ */
/* Shelters                                                            */
/* ------------------------------------------------------------------ */
export interface Shelter {
  id: string
  name: string
  /** e.g. "Bornova · Erzene" */
  district: string
  address: string
  phone: string
  lat: number
  lng: number
}

export interface LatLng {
  lat: number
  lng: number
}

/* ------------------------------------------------------------------ */
/* Volunteering                                                        */
/* ------------------------------------------------------------------ */
export interface VolunteerRole {
  id: string
  title: string
  description: string
  icon: string
  /** Full name shown in the application summary */
  summary_label: string
}

export interface VolunteerShift {
  id: string
  label: string
  time: string
  quota: number
  filled: number
}

/** Static weekend highlights on the home page and volunteer page */
export interface QuotaHighlight {
  id: string
  label: string
  icon?: string
  remaining_label: string
  tone: 'primary' | 'olive'
}

/* ------------------------------------------------------------------ */
/* Happy tails & stories                                               */
/* ------------------------------------------------------------------ */
export interface HappyTail {
  id: string
  animal_name: string
  family: string
  photo: string
  adopted_when: string
  quote: string
}

export interface WeeklyStory {
  animal_id: string
  /** Title starts with the animal name, which is rendered as a link */
  title: string
  summary: string
  note: string
  author: string
  badges: { icon: string; label: string }[]
}

export interface SiteSettings {
  weekday_hours: string
  weekend_hours: string
  visit_note: string
  monthly_adoptions: number
}

/* ------------------------------------------------------------------ */
/* Citizen tracking (Başvuru Takip)                                     */
/* ------------------------------------------------------------------ */
export type TrackingCategory = 'adoption' | 'volunteer' | 'donation' | 'visit'

export interface StaffResponse {
  author: string
  time: string
  message: string
}

interface TrackingRecordBase {
  id: string
  category: TrackingCategory
  /** e.g. "14 Aralık 2026" */
  date_label: string
  status_label: string
  status_icon: string
  status_tone: 'success' | 'pending'
}

/** Adoption application as seen by the citizen */
export interface Adoption extends TrackingRecordBase {
  category: 'adoption'
  animal_id: string
  details: string
  response: StaffResponse | null
}

export interface VolunteerApplication extends TrackingRecordBase {
  category: 'volunteer'
  title: string
  details: string
  response: StaffResponse | null
}

export interface Donation extends TrackingRecordBase {
  category: 'donation'
  campaign_id?: string | null
  icon: string
  title: string
  /** Animals named (as links) at the start of the note */
  note_animal_ids: string[]
  note: string
}

export interface Visit extends TrackingRecordBase {
  category: 'visit'
  animal_id: string
  title: string
  details: string
  response: StaffResponse | null
}

export type TrackingRecord = Adoption | VolunteerApplication | Donation | Visit

/* ------------------------------------------------------------------ */
/* Staff panel                                                         */
/* ------------------------------------------------------------------ */
export type RequestType = 'adoption' | 'volunteer' | 'visit' | 'contribution'

export interface StaffRequest {
  id: string
  type: RequestType
  applicant: string
  phone: string
  animal_id: string | null
  target: string
  campaign_id: string | null
  quantity: number
  date_label: string
  status: string
  reply: string
  /** Contribution already added to the campaign progress */
  counted: boolean
}

export interface RequestDetail extends StaffRequest {
  email: string | null
  amount: number
  created_at: string
  role_id: string | null
  shift_id: string | null
  reply_author: string | null
  replied_at: string | null
  public_details: string | null
  public_note: string | null
  note_animal_ids: string[]
  details: {
    housing?: 'apartment' | 'garden' | 'detached'
    other_pets?: 'yes' | 'no'
    reason?: string
    consent?: boolean
    experience?: string
    note?: string
    preferred_date?: string | null
    anonymous?: boolean
  }
}

export type UserRole = 'citizen' | 'staff' | 'vet' | 'admin'

export interface User {
  id: string
  full_name: string
  email: string
  contact_email?: string | null
  phone?: string | null
  role: UserRole
  title: string
}

/* ------------------------------------------------------------------ */
/* Static page content                                                 */
/* ------------------------------------------------------------------ */
export interface ProcessStep {
  icon: string
  title: string
  description: string
}

export interface Testimonial {
  quote: string
  author: string
}
