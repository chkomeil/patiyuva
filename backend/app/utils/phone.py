import re


def normalize_phone(value):
    digits = re.sub(r"\D", "", value or "")
    if len(digits) == 12 and digits.startswith("90"):
        return "0" + digits[2:]
    if len(digits) == 10 and digits.startswith("5"):
        return "0" + digits
    return digits
