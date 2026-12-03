import { useEffect, useState } from "react";

const STORAGE_KEY = "bcs515b_chat_threads_v1";

export function createThread(persona = "balanced") {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "New conversation",
    persona,
    updatedAt: Date.now(),
    messages: [],
  };
}

function loadInitialThreads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh thread if storage is corrupted
  }
  return [createThread()];
}

export default function useThreads() {
  const [threads, setThreads] = useState(loadInitialThreads);
  const [activeId, setActiveId] = useState(() => threads[0]?.id || "");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // Ignore quota errors
    }
  }, [threads]);

  const activeThread = threads.find((t) => t.id === activeId) || threads[0];

  function createNewThread(persona = "balanced") {
    const next = createThread(persona);
    setThreads((prev) => [next, ...prev]);
    setActiveId(next.id);
    return next.id;
  }

  function updateThread(id, updater) {
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? updater(t) : t))
    );
  }

  function deleteThread(id) {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createThread();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  }

  return {
    threads,
    activeThread,
    activeId: activeThread?.id,
    setActiveId,
    createNewThread,
    updateThread,
    deleteThread,
  };
}
