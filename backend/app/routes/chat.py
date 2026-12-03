import json
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from openai import AsyncOpenAI, OpenAIError
from pydantic import BaseModel

from app.config import OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL

router = APIRouter()
client = AsyncOpenAI(api_key=OPENAI_API_KEY, base_url=OPENAI_BASE_URL)

SYSTEM_PROMPT = "You are a helpful assistant."


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]


class ChatResponse(BaseModel):
    reply: str


def build_messages(req: ChatRequest) -> list[dict]:
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    messages += [m.model_dump() for m in req.messages]
    return messages


def sse(data: dict) -> str:
    # One Server-Sent Event: "data: <json>" followed by a blank line
    return f"data: {json.dumps(data)}\n\n"


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    try:
        completion = await client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=build_messages(req),
        )
    except OpenAIError as e:
        raise HTTPException(status_code=502, detail=str(e))

    return ChatResponse(reply=completion.choices[0].message.content or "")


@router.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    messages = build_messages(req)

    async def event_generator():
        try:
            stream = await client.chat.completions.create(
                model=OPENAI_MODEL,
                messages=messages,
                stream=True,
            )
            async for chunk in stream:
                if not chunk.choices:
                    continue
                token = chunk.choices[0].delta.content
                if token:
                    yield sse({"token": token})
        except OpenAIError as e:
            yield sse({"error": str(e)})
        yield sse({"done": True})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )