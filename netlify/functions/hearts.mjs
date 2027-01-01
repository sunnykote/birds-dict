// GET /hearts — сэрцайкі ўсіх фота, POST /hearts — паставіць ці зняць сваё.
import { countHearts, isValidVote, saveVote } from "../hearts/hearts.mjs";
import { heartStore } from "../hearts/store.mjs";

// Netlify чытае config без запуску кода, таму тут толькі простыя значэнні.
export const config = {
    path: "/hearts",
    rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] }
};

export default async function handler(request, context) {
    const store = heartStore(context);

    try {
        if (request.method === "GET") {
            return Response.json(await countHearts(store), {
                headers: {
                    "Cache-Control": "public, max-age=0, must-revalidate",
                    // Лічым не часцей як раз на хвіліну, колькі б ні было наведвальнікаў
                    "Netlify-CDN-Cache-Control": "public, durable, max-age=60, stale-while-revalidate=600"
                }
            });
        }
        if (request.method === "POST") {
            const vote = await request.json().catch(() => ({}));
            if (!isValidVote(vote ?? {})) return Response.json({ ok: false }, { status: 400 });
            await saveVote(store, vote);
            return Response.json({ ok: true });
        }
        return new Response(null, { status: 405 });
    } catch (error) {
        console.error(error.message);
        return Response.json({ ok: false }, { status: 502 });
    }
}
