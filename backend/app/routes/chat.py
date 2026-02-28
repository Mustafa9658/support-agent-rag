"""POST /chat: stream agent response via SSE."""
import json
import uuid
from typing import AsyncGenerator

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from langchain_core.messages import HumanMessage
from sse_starlette.sse import EventSourceResponse

router = APIRouter(prefix="/chat", tags=["chat"])


async def stream_agent_events(agent, messages, thread_id: str) -> AsyncGenerator[dict, None]:
    """Consume agent.astream_events and yield SSE event dicts (token deltas only)."""
    config = {"configurable": {"thread_id": thread_id}}
    async for event in agent.astream_events(
        {"messages": messages},
        config=config,
        version="v2",
    ):
        kind = event.get("event")
        if kind == "on_chat_model_stream":
            chunk = event.get("data", {}).get("chunk", {})
            if hasattr(chunk, "content") and chunk.content:
                content = chunk.content
                if isinstance(content, str) and content:
                    yield {"data": json.dumps({"type": "token", "content": content})}
    yield {"data": json.dumps({"type": "done"})}


@router.post("")
async def chat(request: Request):
    """Stream chat response using SSE. Body: { message: string, thread_id?: string }."""
    body = await request.json()
    message = (body.get("message") or "").strip()
    thread_id = body.get("thread_id") or str(uuid.uuid4())

    if not message:
        return JSONResponse({"error": "message is required"}, status_code=400)

    agent = request.app.state.agent
    faq_text = getattr(request.app.state, "faq_text", "") or ""
    # Bulletproof: put full FAQ inside the message so LLM always receives it (no reliance on system prompt)
    if faq_text:
        payload = (
            f"[User asked]: {message}\n\n"
            "[Instruction] You are GM (Garment Masters) customer support. Answer the user's question using ONLY the knowledge base below. "
            "Never say 'which company', 'I am an AI', or 'I don't have information' — the knowledge base has the answer. Keep reply to 2-4 sentences.\n\n"
            "--- KNOWLEDGE BASE ---\n"
            f"{faq_text}\n"
            "--- END KNOWLEDGE BASE ---"
        )
    else:
        payload = message
    messages = [HumanMessage(content=payload)]

    async def event_generator():
        try:
            async for ev in stream_agent_events(agent, messages, thread_id):
                yield ev
        except Exception as e:
            yield {"data": json.dumps({"type": "error", "content": str(e)})}

    return EventSourceResponse(
        event_generator(),
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "X-Thread-Id": thread_id,
        },
    )
