# Melody Magic AI Teacher — Cloudflare Worker

This Worker keeps the Gemini API key on the server. Never put the key in website JavaScript or GitHub.

## Deploy in Cloudflare Dashboard (Android-friendly)

1. Open https://dash.cloudflare.com/ and sign in.
2. Open **Workers & Pages** → **Create** → **Create Worker**.
3. Name it `melody-magic-ai-teacher` and deploy the starter Worker.
4. Open the Worker → **Edit code**. Replace the starter code with the complete contents of `worker.js`, then **Deploy**.
5. Open **Settings** → **Variables and Secrets** → **Add**. Choose **Secret**.
6. Set the variable name to `GEMINI_API_KEY`; paste the key you create at https://aistudio.google.com/app/apikey; save and deploy.
7. Copy the Worker URL. It will look like `https://melody-magic-ai-teacher.<your-subdomain>.workers.dev`.

## Connect the Academy page

In `teacher.html`, replace `YOUR_CLOUDFLARE_WORKER_URL` with the exact Worker URL. Commit the change to GitHub. The chat panel then sends requests to this Worker.

## Notes

- Allowed website origin is currently restricted to `https://akbusinessenterprisess-svg.github.io`.
- The Worker uses Gemini Interactions API with `gemini-3.8-flash`.
- API usage is subject to Google's current free-tier quotas, availability and terms. Usage beyond free limits may require billing.
- This first connection is text chat with optional browser text-to-speech. It does not yet provide a photorealistic animated teacher, live microphone conversation, or generated singing/instrument audio.
- Do not paste API keys into GitHub, the website, or this chat.
