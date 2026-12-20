from typing import Literal

Species = Literal["dog", "cat"]
Gender = Literal["female", "male"]
AnimalStatus = Literal["available", "pending_adoption", "adopted", "under_treatment"]
VaccineStatus = Literal["complete", "in_progress", "none"]
Lifestyle = Literal["apartman", "bahce", "cocuklu", "sakin", "aktif"]
AgeGroup = Literal["young", "adult", "senior"]
MedicalRecordType = Literal[
    "vaccination", "surgery", "microchip", "checkup", "treatment"
]
SupportType = Literal["food", "medical", "supplies"]
Urgency = Literal["low", "medium", "high", "critical"]
SupportStatus = Literal["published", "draft", "completed"]
RequestType = Literal["adoption", "volunteer", "visit", "contribution"]
TrackingCategory = Literal["adoption", "volunteer", "donation", "visit"]
UserRole = Literal["citizen", "staff", "vet", "admin"]
Housing = Literal["apartment", "garden", "detached"]
OtherPets = Literal["no", "yes"]
VolunteerExperience = Literal["experienced", "first-time", "professional"]
