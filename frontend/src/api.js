const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Send a message and stream the response via SSE.
 * @param {{ message: string, threadId?: string }} opts
 * @param {{ onToken: (text: string) => void, onDone: () => void, onError: (err: string) => void }} callbacks
 * @returns {Promise<string>} thread_id from response (for next request)
 */
export async function streamChat({ message, threadId }, { onToken, onDone, onError }) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, thread_id: threadId || undefined }),
  });
  const newThreadId = res.headers.get('X-Thread-Id') || threadId || '';

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    onError(err.error || res.statusText);
    return newThreadId;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'token' && data.content) onToken(data.content);
            if (data.type === 'done') onDone();
            if (data.type === 'error') onError(data.content || 'Unknown error');
          } catch (_) {}
        }
      }
    }
    if (buffer.startsWith('data: ')) {
      try {
        const data = JSON.parse(buffer.slice(6));
        if (data.type === 'token' && data.content) onToken(data.content);
        if (data.type === 'done') onDone();
        if (data.type === 'error') onError(data.content || 'Unknown error');
      } catch (_) {}
    }
    onDone();
  } catch (e) {
    onError(e.message || 'Stream error');
  }
  return newThreadId;
}
