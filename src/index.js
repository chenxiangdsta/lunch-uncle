import ui from "./ui.html";
import { runLoop } from "./loop.js";

const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_MESSAGES = 20;

function isValidHistoryMessage(m) {
  return (
    m !== null &&
    typeof m === "object" &&
    (m.role === "user" || m.role === "assistant") &&
    typeof m.content === "string" &&
    m.content.length <= MAX_MESSAGE_CHARS
  );
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (request.method === "GET" && pathname === "/") {
      return new Response(ui, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    if (request.method === "POST" && pathname === "/chat") {
      return handleChat(request, env);
    }

    return new Response("Not found", { status: 404 });
  },
};

async function handleChat(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body must be JSON" }, 400);
  }

  if (body === null || typeof body !== "object") {
    return json({ error: "Body must be a JSON object" }, 400);
  }
  const { history = [], message } = body;
  if (typeof message !== "string" || message.trim() === "") {
    return json({ error: "message is required" }, 400);
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return json({ error: "message is too long" }, 400);
  }
  if (
    !Array.isArray(history) ||
    history.length > MAX_HISTORY_MESSAGES ||
    !history.every(isValidHistoryMessage)
  ) {
    return json({ error: "history is invalid" }, 400);
  }

  try {
    const reply = await runLoop(history, message, env);
    return json({ reply });
  } catch (err) {
    console.error("chat failed:", err);
    return json({ error: "Uncle cannot think right now, try again later." }, 500);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}
