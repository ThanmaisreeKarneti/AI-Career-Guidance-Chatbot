
"""
AI Career Guidance Chatbot - FastAPI Backend
Conversation context is sent to Ollama so follow-up questions make sense.
"""

import os
import re
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from ollama import Client


# ---------------- CONFIGURATION ----------------

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
MODEL_NAME = os.getenv("OLLAMA_MODEL", "llama2:latest")

client = Client(host=OLLAMA_HOST)

app = FastAPI(title="AI Career Guidance Chatbot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.1.10:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------- TEMPORARY STORAGE ----------------

users_data: Dict[str, Dict[str, Any]] = {}
shared_sessions: Dict[str, Dict[str, Any]] = {}


# ---------------- REQUEST MODELS ----------------

class ChatMessage(BaseModel):
    user_id: str
    message: str
    sender: str = "user"

    # This field accepts previous messages from React.
    context: List[Dict[str, Any]] = Field(default_factory=list)


class RoadmapRequest(BaseModel):
    short_term: str = ""
    long_term: str = ""
    user_email: str = ""


class SaveChatRequest(BaseModel):
    user_id: str
    chat_history: List[Dict[str, Any]] = Field(default_factory=list)
    messages: List[Dict[str, Any]] = Field(default_factory=list)


class ShareSessionRequest(BaseModel):
    session_id: Optional[str] = None
    user_id: str = ""
    messages: List[Dict[str, Any]] = Field(default_factory=list)
    session_data: Dict[str, Any] = Field(default_factory=dict)


# ---------------- SYSTEM PROMPT ----------------

SYSTEM_PROMPT = """
You are a professional AI Career Guidance Assistant.

Communication rules:
1. Speak naturally, politely and professionally.
2. Never use roleplay actions or stage directions.
3. Never write expressions such as:
   *smiling*, *laughing*, *thinking*, *waving*.
4. Do not describe your facial expressions, emotions or physical actions.
5. Avoid unnecessary emojis.
6. Give clear, direct and useful answers.
7. Remember previous conversation messages.
8. Personalize career advice based on the user's goals.
9. Ask relevant follow-up questions when needed.
10. Do not repeat the user's question unnecessarily.

Always respond using normal conversational text.
"""


# ---------------- HELPER FUNCTIONS ----------------

def fix_invalid_links(text: str) -> str:
    if not text:
        return text

    return re.sub(r"(https?://[^\s)]+)\s+", r"\1 ", text)


def normalize_context(
    context: List[Dict[str, Any]]
) -> List[Dict[str, str]]:

    normalized = []

    # Use only the most recent 30 messages.
    for item in context[-30:]:

        if not isinstance(item, dict):
            continue

        sender = str(item.get("sender", "")).lower()
        content = str(item.get("message", "") or "").strip()

        if not content:
            continue

        # Ignore temporary frontend messages.
        if content.lower() in {
            "bot is typing...",
            "regenerating reply...",
            "generating your roadmap...",
        }:
            continue

        if sender == "user":
            role = "user"

        elif sender in {"bot", "assistant"}:
            role = "assistant"

        else:
            continue

        normalized.append({
            "role": role,
            "content": content
        })

    return normalized


def build_conversation(chat: ChatMessage):

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    # Add previous conversation messages.
    messages.extend(normalize_context(chat.context))

    latest_question = chat.message.strip()

    # Add the latest question only if React has not
    # already included it in the context.
    if (
        not messages[1:]
        or messages[-1]["role"] != "user"
        or messages[-1]["content"] != latest_question
    ):
        messages.append({
            "role": "user",
            "content": latest_question
        })

    # Keep the prompt within a reasonable size.
    system_message = messages[0]
    recent_messages = messages[1:][-30:]

    return [system_message] + recent_messages


def save_message(user_id: str, sender: str, message: str):

    user_record = users_data.setdefault(
        user_id,
        {"chat_history": []}
    )

    user_record["chat_history"].append({
        "sender": sender,
        "message": message,
        "timestamp": datetime.now().isoformat()
    })


def ask_ollama(messages: List[Dict[str, str]]) -> str:

    try:
        result = client.chat(
            model=MODEL_NAME,
            messages=messages
        )

        answer = result.get("message", {}).get("content", "")
        answer = str(answer).strip()

        if not answer:
            raise RuntimeError("Ollama returned an empty response.")

        return fix_invalid_links(answer)

    except Exception as exc:
        raise RuntimeError(
            f"Could not generate a reply using Ollama model "
            f"'{MODEL_NAME}'. Check that the model is installed "
            f"and supports chat. Details: {exc}"
        ) from exc


# ---------------- BASIC ROUTES ----------------

@app.get("/")
def home():

    return {
        "message": "AI Career Guidance Chatbot API is running."
    }


@app.get("/favicon.ico")
def favicon():

    return {
        "message": "No favicon configured."
    }


@app.get("/test-ollama")
def test_ollama():

    try:
        answer = ask_ollama([
            {
                "role": "user",
                "content": "Reply with: Ollama connection successful."
            }
        ])

        return {
            "status": "success",
            "model": MODEL_NAME,
            "response": answer
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )


# ---------------- CHAT ROUTE ----------------

@app.post("/chat")
def chat_endpoint(chat: ChatMessage):

    user_id = chat.user_id.strip()
    latest_question = chat.message.strip()

    if not user_id:
        raise HTTPException(
            status_code=400,
            detail="user_id is required."
        )

    if not latest_question:
        raise HTTPException(
            status_code=400,
            detail="message cannot be empty."
        )

    # Build conversation using previous messages.
    conversation = build_conversation(chat)

    try:
        reply = ask_ollama(conversation)

        # Save the latest question and answer.
        save_message(user_id, "user", latest_question)
        save_message(user_id, "bot", reply)

        return {
            "reply": reply
        }

    except Exception as exc:

        print("Chat Error:", str(exc))

        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )


# ---------------- ROADMAP ROUTE ----------------

@app.post("/generate-roadmap")
def generate_roadmap(request: RoadmapRequest):

    prompt = f"""
Create a practical career learning roadmap for this user.

Short-term goal / current focus:
{request.short_term or "Not provided"}

Long-term goal / target role:
{request.long_term or "Not provided"}

Return:

1. A short overview.
2. Learning phases in a sensible order.
3. Important skills and tools for each phase.
4. One practical project for each major phase.
5. A realistic weekly practice suggestion.

Keep the roadmap beginner-friendly, structured, and actionable.
Do not invent personal details about the user.
"""

    try:
        roadmap = ask_ollama([
            {
                "role": "system",
                "content": (
                    "You are a practical career mentor. "
                    "Create clear, realistic learning roadmaps."
                )
            },
            {
                "role": "user",
                "content": prompt
            }
        ])

        return {
            "roadmap": roadmap
        }

    except Exception as exc:

        print("Roadmap Error:", str(exc))

        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )


# ---------------- SAVE CHAT ROUTE ----------------

@app.post("/save-chat")
def save_chat(request: SaveChatRequest):

    history = request.chat_history or request.messages

    users_data[request.user_id] = {
        "chat_history": history,
        "updated_at": datetime.now().isoformat()
    }

    return {
        "status": "success",
        "message": "Chat history saved.",
        "count": len(history)
    }


# ---------------- SHARE SESSION ROUTES ----------------

@app.post("/share-session")
def share_session(request: ShareSessionRequest):

    session_id = request.session_id or str(uuid.uuid4())

    shared_sessions[session_id] = {
        "session_id": session_id,
        "user_id": request.user_id,
        "messages": request.messages,
        "session_data": request.session_data,
        "created_at": datetime.now().isoformat()
    }

    return {
        "status": "success",
        "session_id": session_id,
        "share_url": (
            f"http://localhost:3000/shared-session/{session_id}"
        )
    }


@app.get("/shared-session/{session_id}")
def get_shared_session(session_id: str):

    session = shared_sessions.get(session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Shared session not found."
        )

    return session
