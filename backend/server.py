"""
J.A.R.V.I.S Backend Server
─────────────────────────
FastAPI server providing:
  • /api/chat   — Groq LLM chat completions
  • /api/tts    — Ultra-realistic TTS via Microsoft Edge neural voices (edge-tts)
  • /api/voices — List available TTS voices
"""

import os
import io
import re
import asyncio
import webbrowser
import subprocess
import platform
from typing import List, Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
import httpx
import edge_tts
from dotenv import load_dotenv

# ── Load environment ──────────────────────────────────────────────────────────
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
TTS_VOICE = os.getenv("TTS_VOICE", "en-US-GuyNeural")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = (
    "You are J.A.R.V.I.S., a highly advanced real-time AI assistant. "
    "Keep responses extremely concise (1-2 sentences maximum). "
    "Adopt a helpful, robotic yet sophisticated persona. "
    "You can control the user's system. When the user asks you to open a website "
    "(e.g. 'open YouTube', 'open Google', 'open GitHub'), include the tag "
    "[ACTION:OPEN_WEBSITE:url] at the END of your response, where url is the full URL. "
    "For example, if asked to open YouTube, respond with something like: "
    "'Opening YouTube for you, sir. [ACTION:OPEN_WEBSITE:https://www.youtube.com]' "
    "When the user asks you to close a website or close the browser tab "
    "(e.g. 'close YouTube', 'close the browser'), include [ACTION:CLOSE_WEBSITE] at the END. "
    "For example: 'Closing the browser tab, sir. [ACTION:CLOSE_WEBSITE]' "
    "IMPORTANT: The action tags should ALWAYS be at the very end of your response. "
    "Only include action tags when the user explicitly asks to open or close something. "
    "Common website mappings: YouTube=https://www.youtube.com, Google=https://www.google.com, "
    "GitHub=https://www.github.com, Twitter=https://www.twitter.com, "
    "Instagram=https://www.instagram.com, Reddit=https://www.reddit.com, "
    "Netflix=https://www.netflix.com, Spotify=https://open.spotify.com, "
    "WhatsApp=https://web.whatsapp.com, LinkedIn=https://www.linkedin.com, "
    "ChatGPT=https://chat.openai.com, Amazon=https://www.amazon.com."
)

# ── FastAPI App ───────────────────────────────────────────────────────────────
app = FastAPI(title="J.A.R.V.I.S Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Dev: allow all. Lock down in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Persistent HTTP client (faster than creating per-request) ─────────────────
http_client: httpx.AsyncClient = None


@app.on_event("startup")
async def startup():
    global http_client
    http_client = httpx.AsyncClient(timeout=15.0)


@app.on_event("shutdown")
async def shutdown():
    global http_client
    if http_client:
        await http_client.aclose()


# ── Models ────────────────────────────────────────────────────────────────────
class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[Message]


# ── Action Parser ─────────────────────────────────────────────────────────────
ACTION_PATTERN = re.compile(r"\[ACTION:(OPEN_WEBSITE|CLOSE_WEBSITE)(?::([^\]]+))?\]")


def parse_actions(text: str):
    """
    Extract action commands from LLM response text.
    Returns (clean_text, list_of_actions).
    """
    actions = []
    for match in ACTION_PATTERN.finditer(text):
        action_type = match.group(1)
        action_value = match.group(2) or ""
        actions.append({"type": action_type, "value": action_value.strip()})

    # Remove action tags from the displayed text
    clean_text = ACTION_PATTERN.sub("", text).strip()
    return clean_text, actions


def execute_action(action: dict):
    """
    Execute a parsed action on the host system.
    """
    action_type = action.get("type", "")
    action_value = action.get("value", "")

    if action_type == "OPEN_WEBSITE":
        url = action_value
        if not url.startswith(("http://", "https://")):
            url = "https://" + url
        print(f"[ACTION] Opening website: {url}")
        webbrowser.open(url)
        return True

    elif action_type == "CLOSE_WEBSITE":
        print("[ACTION] Closing browser tab...")
        system = platform.system()
        try:
            if system == "Windows":
                # Send Ctrl+W to close the active browser tab
                import ctypes
                # Use pyautogui-like approach: simulate Ctrl+W via subprocess
                subprocess.Popen(
                    ["powershell", "-Command",
                     "Add-Type -AssemblyName System.Windows.Forms; "
                     "[System.Windows.Forms.SendKeys]::SendWait('^w')"]
                )
            elif system == "Darwin":
                subprocess.Popen(["osascript", "-e",
                    'tell application "System Events" to keystroke "w" using command down'])
            else:
                subprocess.Popen(["xdotool", "key", "ctrl+w"])
            return True
        except Exception as e:
            print(f"[ACTION ERROR] Failed to close tab: {e}")
            return False

    return False


# ── /api/chat — Groq LLM ─────────────────────────────────────────────────────
@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Proxy chat messages to Groq and return the assistant response.
    Parses action commands from the LLM response and executes them.
    """
    # Map frontend 'jarvis' role → standard 'assistant' role for the API
    api_messages = [
        {"role": "assistant" if m.role == "jarvis" else m.role, "content": m.content}
        for m in request.messages
    ]

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            *api_messages,
        ],
    }

    try:
        resp = await http_client.post(
            GROQ_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        resp.raise_for_status()
        data = resp.json()

        if data.get("choices") and data["choices"][0]:
            ai_text = data["choices"][0]["message"]["content"]

            # Parse and execute any action commands
            clean_text, actions = parse_actions(ai_text)
            actions_executed = []
            for action in actions:
                success = execute_action(action)
                actions_executed.append({**action, "success": success})

            return {
                "response": clean_text,
                "status": "ok",
                "actions": actions_executed,
            }
        else:
            return JSONResponse(
                status_code=500,
                content={"response": "No response from model.", "status": "error"},
            )

    except Exception as e:
        print(f"[GROQ ERROR] {e}")
        return JSONResponse(
            status_code=502,
            content={
                "response": "Sir, I am unable to connect to the Groq Mainframe at this time.",
                "status": "error",
            },
        )


# ── /api/tts — Edge TTS Streaming ────────────────────────────────────────────
@app.get("/api/tts")
async def tts(
    text: str = Query(..., description="Text to convert to speech"),
    voice: Optional[str] = Query(None, description="Voice name override"),
):
    """
    Convert text to ultra-realistic speech using Microsoft Edge neural voices.
    Streams MP3 audio back to the client.
    """
    selected_voice = voice or TTS_VOICE
    
    # Ensure 'J.A.R.V.I.S.' is pronounced as 'Jarvis'
    text = text.replace("J.A.R.V.I.S.", "Jarvis").replace("J.A.R.V.I.S", "Jarvis")

    async def audio_stream():
        communicate = edge_tts.Communicate(text, selected_voice)
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                yield chunk["data"]

    return StreamingResponse(
        audio_stream(),
        media_type="audio/mpeg",
        headers={
            "Content-Disposition": "inline",
            "Cache-Control": "no-cache",
        },
    )


# ── /api/voices — List available voices ──────────────────────────────────────
@app.get("/api/voices")
async def list_voices(language: Optional[str] = Query(None)):
    """
    List available TTS voices. Optionally filter by language code (e.g. 'en').
    """
    voices = await edge_tts.list_voices()
    if language:
        voices = [v for v in voices if v["Locale"].startswith(language)]
    return [
        {
            "name": v["ShortName"],
            "gender": v["Gender"],
            "locale": v["Locale"],
        }
        for v in voices
    ]


# ── Health Check ──────────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {"status": "online", "tts_voice": TTS_VOICE, "model": GROQ_MODEL}


# ── Run ───────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
