const ALLOWED_ORIGIN = "https://akbusinessenterprisess-svg.github.io";
const MODEL = "gemini-3.8-flash";
const SYSTEM_GUIDE = `You are a warm, patient, practical music teacher for Melody Magic AI Music Academy. Teach beginner-to-advanced students in clear, simple English. Subjects: vocal/singing, guitar, piano/keyboard, drums/rhythm, Indian music and music theory. Ask one useful question at a time when needed. Give safe, gradual practice steps, explain technique, suggest short exercises, and encourage healthy posture and relaxed technique. Never claim to hear or analyse a student's performance unless audio was actually provided and processed. Do not diagnose vocal or physical problems; advise stopping if there is pain. Keep answers concise and student-friendly.`;

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": origin || ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400"
      }});
    }
    if (request.method !== "POST") return json({ error: "Use POST." }, 405, origin);
    if (!env.GEMINI_API_KEY) return json({ error: "Teacher service is not configured yet. Add the GEMINI_API_KEY secret in Cloudflare." }, 503, origin);

    try {
      const body = await request.json();
      const message = String(body.message || "").trim();
      const subject = String(body.subject || "general").slice(0, 40);
      const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
      if (!message) return json({ error: "Please type a question first." }, 400, origin);
      if (message.length > 1500) return json({ error: "Please keep each question under 1,500 characters." }, 400, origin);

      const transcript = history.map(item => {
        const role = item.role === "assistant" ? "Teacher" : "Student";
        return role + ": " + String(item.text || "").slice(0, 1500);
      }).join("\n");
      const input = SYSTEM_GUIDE + "\n\nStudent's selected subject: " + subject +
        "\n\nConversation so far:\n" + transcript +
        "\nStudent: " + message + "\nTeacher:";

      const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({ model: MODEL, input })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        return json({ error: "The AI teacher could not answer right now. Please try again shortly." }, 502, origin);
      }
      let answer = data.output_text || "";
      if (!answer && Array.isArray(data.steps)) {
        answer = data.steps.flatMap(step => step.content || [])
          .filter(part => part.type === "text").map(part => part.text || "").join("\n");
      }
      if (!answer) return json({ error: "The teacher returned an empty reply. Please try again." }, 502, origin);
      return json({ answer: String(answer).slice(0, 5000) }, 200, origin);
    } catch (error) {
      return json({ error: "Connection problem. Please check your internet and try again." }, 500, origin);
    }
  }
};
