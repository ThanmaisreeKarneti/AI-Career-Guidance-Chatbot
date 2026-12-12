

from sqlalchemy import Column, Integer, String, DateTime, Float
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
Base = declarative_base()
class Progress(Base):
    __tablename__ = "progress"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, index=True)
    skill = Column(String, index=True)
    progress = Column(Float, default=0.0)  # 0 to 100%
    last_updated = Column(DateTime, default=datetime.utcnow)
