from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import models, database
from email_utils import send_email_reminder

router = APIRouter()

# Update or create progress for a skill
@router.post("/update_progress/{user_id}")
def update_progress(user_id: str, skill: str, increment: float = 10.0, db: Session = Depends(database.get_db)):
    user_progress = db.query(models.Progress).filter_by(user_id=user_id, skill=skill).first()
    if not user_progress:
        user_progress = models.Progress(user_id=user_id, skill=skill, progress=min(100.0, increment), last_updated=datetime.now())
        db.add(user_progress)
    else:
        user_progress.progress = min(100.0, user_progress.progress + increment)
        user_progress.last_updated = datetime.now()
    db.commit()
    return {"message": f"Progress updated for {skill}", "current_progress": user_progress.progress}

# Get all progress for a user
@router.get("/progress/{user_id}")
def get_progress(user_id: str, db: Session = Depends(database.get_db)):
    data = db.query(models.Progress).filter_by(user_id=user_id).all()
    return [{"skill": p.skill, "progress": p.progress, "last_updated": p.last_updated} for p in data]

# Check missed skills and send email reminders
@router.post("/check_missed/{user_id}")
def check_missed(user_id: str, background_tasks: BackgroundTasks, db: Session = Depends(database.get_db)):
    user_progress = db.query(models.Progress).filter_by(user_id=user_id).all()
    for p in user_progress:
        if datetime.now() - p.last_updated > timedelta(days=1) and p.progress < 100:
            background_tasks.add_task(send_email_reminder, user_id, p.skill)
    return {"message": "Reminder check triggered"}
