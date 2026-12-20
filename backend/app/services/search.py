from app.utils.turkish import tr_lower


def search_text(a):
    return tr_lower(
        " ".join(
            [
                a.name,
                a.breed,
                "Köpek" if a.species == "dog" else "Kedi",
                *a.card_tags,
                *a.traits,
                a.code,
            ]
        )
    )
