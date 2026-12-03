const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function checkHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${API_URL}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return false;
    const data = await res.json();
    return data?.status === "ok";
  } catch {
    return false;
  }
}

export async function streamChat(messages, { onToken, onError, signal }) {
  const startTime = performance.now();
  let tokenCount = 0;

  const res = await fetch(`${API_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";

    for (const event of events) {
      if (!event.startsWith("data: ")) continue;
      const data = JSON.parse(event.slice(6));
      if (data.token) {
        tokenCount += 1;
        const elapsedSec = Math.max((performance.now() - startTime) / 1000, 0.05);
        onToken(data.token, {
          tokens: tokenCount,
          tps: (tokenCount / elapsedSec).toFixed(1),
          elapsed: elapsedSec.toFixed(1),
        });
      }
      if (data.error) onError(data.error);
      if (data.done) return;
    }
  }
}
