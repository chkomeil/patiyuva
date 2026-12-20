from datetime import date
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    NonNegativeFloat,
    NonNegativeInt,
    PositiveInt,
    create_model,
    model_serializer,
)

from app.enums import (
    AnimalStatus,
    Gender,
    Housing,
    Lifestyle,
    MedicalRecordType,
    OtherPets,
    Species,
    SupportStatus,
    SupportType,
    Urgency,
    UserRole,
    VaccineStatus,
    VolunteerExperience,
)

EmptyString = Annotated[str, BeforeValidator(lambda v: str(v or ""))]
Password = Annotated[str, Field(min_length=8, max_length=256)]
Name = Annotated[str, Field(min_length=1, max_length=120)]
Phone = Annotated[str, Field(min_length=1, max_length=40, pattern=r"\d")]
Note = Annotated[str, Field(max_length=2000)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False, str_max_length=10000)


class Identified(Input):
    id: str | None = Field(None, pattern=r"^[\w-]{1,120}$")


class Read(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class OmitMissing(Read):
    @model_serializer(mode="wrap")
    def without_missing(self, handler):
        data = handler(self)
        for key in (
            "breed_short",
            "alert_tag",
            "spotlight",
            "caretaker_note",
            "thumb_alt",
        ):
            if data.get(key) is None:
                data.pop(key, None)
        return data


def partial(model):
    """Allow omission without accepting null for non-nullable columns."""
    return create_model(
        model.__name__.replace("Create", "Update"),
        __base__=Input,
        **{
            k: (field.rebuild_annotation(), None)
            for k, field in model.model_fields.items()
            if k != "id"
        },
    )


class Badge(Input):
    icon: str
    label: str


class HealthBadge(Badge):
    tone: Literal["olive", "ochre"]


class Spotlight(Input):
    quote: str
    trait: str


class CaretakerNote(Input):
    text: str
    author: str


class ContactUpdate(Input):
    full_name: Name
    phone: Phone
    email: EmailStr


class UserCreate(Input):
    full_name: str
    email: EmailStr
    staff_no: str | None = None
    phone: str | None = None
    role: UserRole
    title: str
    is_active: bool = True
    password: Password


class UserRead(Read):
    contact_email: EmailStr | None
    id: str
    full_name: str
    email: EmailStr
    staff_no: str | None
    phone: str | None
    role: UserRole
    title: str


UserUpdate = partial(UserCreate)


class ShelterCreate(Identified):
    name: str
    district: str
    address: str
    phone: str = ""
    lat: float
    lng: float


class ShelterRead(Read):
    id: str
    name: str
    district: str
    address: str
    phone: str
    lat: float
    lng: float


ShelterUpdate = partial(ShelterCreate)


class AnimalPhotoCreate(Input):
    url: str
    alt: str
    thumb_alt: str | None = None


class AnimalPhotoRead(OmitMissing):
    url: str
    alt: str
    thumb_alt: str | None


class AnimalPhotoUpdate(Input):
    alt: str = Field(default=None)
    thumb_alt: str | None = None
    position: NonNegativeInt = Field(default=None)


class MedicalRecordCreate(Input):
    record_type: MedicalRecordType
    title: str
    notes: str = ""
    date_administered: date
    next_due_date: date | None = None


class MedicalRecordRead(Read):
    id: str
    animal_id: str
    record_type: MedicalRecordType
    title: str
    notes: str
    date_administered: date
    next_due_date: date | None


MedicalRecordUpdate = partial(MedicalRecordCreate)


class AnimalCreate(Identified):
    name: str
    species: Species
    breed: str
    breed_short: str | None = None
    age_months: NonNegativeInt
    gender: Gender
    weight_kg: NonNegativeFloat = 0
    description: str = ""
    status: AnimalStatus
    code: str = ""
    shelter_id: str | None = None
    location_label: str = ""
    vaccine_status: VaccineStatus = "none"
    is_neutered: bool = False
    microchip_id: str = ""
    character: str = ""
    home_fit: str = ""
    story: list[str] = []
    lifestyles: list[Lifestyle] = []
    traits: list[str] = []
    card_tags: list[str] = []
    alert_tag: str | None = None
    health_badges: list[HealthBadge] = []
    quote: str = ""
    spotlight: Spotlight | None = None
    caretaker_note: CaretakerNote | None = None
    is_featured: bool = False
    photos: list[AnimalPhotoCreate] = []


class AnimalRead(OmitMissing):
    id: str
    name: str
    species: Species
    breed: str
    breed_short: str | None
    age_months: NonNegativeInt
    gender: Gender
    weight_kg: NonNegativeFloat
    description: str
    status: AnimalStatus
    code: str
    shelter_id: EmptyString
    location_label: str
    vaccine_status: VaccineStatus
    is_neutered: bool
    microchip_id: str
    character: str
    home_fit: str
    story: list[str]
    lifestyles: list[Lifestyle]
    traits: list[str]
    card_tags: list[str]
    alert_tag: str | None
    health_badges: list[HealthBadge]
    quote: str
    spotlight: Spotlight | None
    caretaker_note: CaretakerNote | None
    is_featured: bool
    photos: list[AnimalPhotoRead]
    vaccinations: list[MedicalRecordRead]


AnimalUpdate = partial(AnimalCreate)


class SupportCreate(Identified):
    animal_id: str | None = None
    support_type: SupportType
    title: str
    description: str = ""
    urgency: Urgency
    status: SupportStatus
    target_amount: PositiveInt
    code: str = ""
    subtitle: str = ""
    collected_amount: int = 0
    unit: str
    unit_size_kg: float | None = None
    collected_noun: str = ""
    unit_price: NonNegativeInt = 0
    deadline: date | Literal[""] | None = None
    image: str = ""
    image_alt: str = ""
    details: str = ""
    item: str = ""
    delivery: str = ""
    delivery_time: str = ""
    contribute_text: str = ""
    package_notes: tuple[str, str, str] = ("", "", "")
    is_featured: bool = False


class SupportRead(Read):
    id: str
    animal_id: str | None
    support_type: SupportType
    title: str
    description: str
    urgency: Urgency
    status: SupportStatus
    target_amount: PositiveInt
    code: str
    subtitle: str
    collected_amount: int
    unit: str
    unit_size_kg: float | None
    collected_noun: str
    unit_price: NonNegativeInt
    deadline: EmptyString
    image: str
    image_alt: str
    details: str
    item: str
    delivery: str
    delivery_time: str
    contribute_text: str
    package_notes: tuple[str, str, str]
    is_featured: bool


SupportUpdate = partial(SupportCreate)


class VolunteerRoleCreate(Identified):
    title: str
    description: str
    icon: str
    summary_label: str = ""


class VolunteerRoleRead(Read):
    id: str
    title: str
    description: str
    icon: str
    summary_label: str


VolunteerRoleUpdate = partial(VolunteerRoleCreate)


class VolunteerShiftCreate(Identified):
    label: str
    time: str
    quota: PositiveInt
    filled: int = 0


class VolunteerShiftRead(Read):
    id: str
    label: str
    time: str
    quota: PositiveInt
    filled: int


VolunteerShiftUpdate = partial(VolunteerShiftCreate)


class HappyTailCreate(Identified):
    animal_name: str
    family: str
    photo: str
    adopted_when: str = ""
    quote: str = ""


class HappyTailRead(Read):
    id: str
    animal_name: str
    family: str
    photo: str
    adopted_when: str
    quote: str


HappyTailUpdate = partial(HappyTailCreate)


class WeeklyStoryCreate(Input):
    animal_id: str | None = None
    title: str = ""
    summary: str = ""
    note: str = ""
    author: str = ""
    badges: list[Badge] = []


class WeeklyStoryRead(Read):
    animal_id: EmptyString
    title: str
    summary: str
    note: str
    author: str
    badges: list[Badge]


WeeklyStoryUpdate = partial(WeeklyStoryCreate)


class SiteSettingsCreate(Input):
    weekday_hours: str
    weekend_hours: str
    visit_note: str
    monthly_adoptions: NonNegativeInt


class SiteSettingsRead(Read):
    weekday_hours: str
    weekend_hours: str
    visit_note: str
    monthly_adoptions: NonNegativeInt


SiteSettingsUpdate = partial(SiteSettingsCreate)


class Delta(Input):
    delta: int


class VerifiedForm(Input):
    sms_code: str | None = Field(None, max_length=64, exclude=True)


class Adoption(VerifiedForm):
    animal_id: Name
    name: Name
    phone: Phone
    email: EmailStr
    housing: Housing
    other_pets: OtherPets
    reason: Note = ""
    consent: Literal[True]


class Visit(VerifiedForm):
    animal_id: Name | None = None
    full_name: Name
    phone: Phone
    email: EmailStr | None = None
    preferred_date: date | None = None
    note: Note = ""


class Volunteer(VerifiedForm):
    role_id: Name
    shift_id: Name
    full_name: Name
    phone: Phone
    email: EmailStr
    experience: VolunteerExperience
    note: Note = ""
    consent: Literal[True]


class Contribution(VerifiedForm):
    quantity: PositiveInt
    donor_name: Annotated[str, Field(max_length=120)]
    donor_email: EmailStr
    anonymous: bool
    donor_phone: Phone | None = None


class Resolve(Input):
    status: str
    reply: Annotated[Note, Field(pattern=r"\S")]
