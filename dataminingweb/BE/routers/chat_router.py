from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from services.rag_service import rag_service
from repositories.sqlite_repo import sqlite_repo

router = APIRouter()

class ChatRequest(BaseModel):
    session_id: str
    message: str

class ChatResponse(BaseModel):
    answer: str
    standalone_query: str
    sources: List[str]

class SessionResponse(BaseModel):
    id: str
    title: str
    created_at: str

class MessageResponse(BaseModel):
    role: str
    content: str

@router.post("/sessions", response_model=SessionResponse)
def create_session():
    new_session = sqlite_repo.create_session()
    return {
        "id": new_session.id,
        "title": new_session.title,
        "created_at": new_session.created_at.isoformat()
    }

@router.get("/sessions", response_model=List[SessionResponse])
def get_sessions():
    sessions = sqlite_repo.get_sessions()
    return [
        {
            "id": s.id,
            "title": s.title,
            "created_at": s.created_at.isoformat()
        } for s in sessions
    ]

@router.delete("/sessions/{session_id}")
def delete_session(session_id: str):
    success = sqlite_repo.delete_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found or error deleting")
    return {"message": "Success"}

@router.get("/sessions/{session_id}/history", response_model=List[MessageResponse])
def get_history(session_id: str):
    messages = sqlite_repo.get_history(session_id)
    return [
        {
            "role": m.role,
            "content": m.content
        } for m in messages
    ]

@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    try:
        result = rag_service.process_chat(request.session_id, request.message)
        return {
            "answer": result["answer"],
            "standalone_query": result["standalone_query"],
            "sources": result["sources"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
