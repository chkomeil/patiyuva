from sqlalchemy import update


def clear_feature(db, model):
    db.execute(update(model).where(model.is_featured).values(is_featured=False))
