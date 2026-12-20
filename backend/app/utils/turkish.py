import re
import secrets
import string
from datetime import UTC
from zoneinfo import ZoneInfo

IST = ZoneInfo("Europe/Istanbul")
SHORT = [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
]
LONG = [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
]


def local(dt):
    return (dt if dt.tzinfo else dt.replace(tzinfo=UTC)).astimezone(IST)


def short_date(dt):
    d = local(dt)
    return f"{d.day:02} {SHORT[d.month - 1]} {d.year}"


def long_date(dt):
    d = local(dt)
    return f"{d.day} {LONG[d.month - 1]} {d.year}"


def reply_time(dt):
    d = local(dt)
    return f"{d.day} {LONG[d.month - 1]} • {d:%H:%M}"


def tr_lower(value):
    return value.replace("I", "ı").replace("İ", "i").lower()


def slugify(value):
    name = tr_lower(value).translate(str.maketrans("ığüşöç", "igusoc"))
    base = re.sub("[^a-z0-9]+", "-", name).strip("-") or "kayit"
    return (
        base
        + "-"
        + "".join(
            secrets.choice(string.digits + string.ascii_lowercase) for _ in range(4)
        )
    )
