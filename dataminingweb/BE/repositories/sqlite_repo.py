from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import uuid
from core.config import settings

Base = declarative_base()

class ChatSession(Base):
    __tablename__ = 'chat_sessions'
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, default="New Chat")
    created_at = Column(DateTime, default=datetime.utcnow)

class ChatMessage(Base):
    __tablename__ = 'chat_messages'
    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String, index=True)
    role = Column(String) # 'user' or 'assistant'
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

engine = create_engine(settings.DATABASE_URL, connect_args={"check_same_thread": False})

# Enable WAL mode for better concurrency
from sqlalchemy import event
@event.listens_for(engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA synchronous=NORMAL")
    cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    Base.metadata.create_all(bind=engine)

class SQLiteRepo:
    def get_db(self):
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    def create_session(self, title="New Chat"):
        db = SessionLocal()
        new_session = ChatSession(title=title)
        db.add(new_session)
        db.commit()
        db.refresh(new_session)
        db.close()
        return new_session

    def get_sessions(self):
        db = SessionLocal()
        # Chỉ lấy những session đã có ít nhất 1 tin nhắn
        sessions = db.query(ChatSession)\
            .filter(ChatSession.id.in_(db.query(ChatMessage.session_id)))\
            .order_by(ChatSession.created_at.desc()).all()
        db.close()
        return sessions

    def save_message(self, session_id: str, role: str, content: str):
        db = SessionLocal()
        new_msg = ChatMessage(session_id=session_id, role=role, content=content)
        db.add(new_msg)
        db.commit()
        db.close()

    def update_session_title(self, session_id: str, title: str):
        db = SessionLocal()
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        if session:
            session.title = title
            db.commit()
        db.close()

    def get_history(self, session_id: str):
        db = SessionLocal()
        messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.id.asc()).all()
        db.close()
        return messages

    def delete_session(self, session_id: str):
        db = SessionLocal()
        try:
            db.query(ChatMessage).filter(ChatMessage.session_id == session_id).delete()
            db.query(ChatSession).filter(ChatSession.id == session_id).delete()
            db.commit()
            return True
        except:
            db.rollback()
            return False
        finally:
            db.close()

sqlite_repo = SQLiteRepo()
