// Тэлеграм-бот @phalacrocorax_bot. Токен ляжыць у наладах Netlify (TELEGRAM_BOT_TOKEN), не ў кодзе.
import { createHash, timingSafeEqual } from "node:crypto";
import birds from "../bot/birds.mjs";
import { COMMANDS, SITE, createBot, createTelegram } from "../bot/bot.mjs";

// Netlify чытае config без запуску кода, таму адрас тут тэкстам, не зменнай.
export const config = { path: "/telegram-bot" };

// Тэлеграм дасылае гэты сакрэт з кожным запытам: так відаць, што піша сапраўды ён.
function webhookSecret(token) {
    return createHash("sha256").update(`webhook:${token}`).digest("hex");
}

function isFromTelegram(request, token) {
    const expected = Buffer.from(webhookSecret(token));
    const received = Buffer.from(request.headers.get("x-telegram-bot-api-secret-token") || "");
    return received.length === expected.length && timingSafeEqual(received, expected);
}

export default async function handler(request, context) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return Response.json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not set" }, { status: 503 });
    const telegram = createTelegram(token);

    // Адкрыць адрас у браўзеры: праверыць токен, а на асноўным сайце яшчэ і падключыць бота.
    if (request.method === "GET") {
        try {
            const { username } = await telegram("getMe");
            const isProduction = context.deploy?.context === "production";
            if (isProduction) {
                await telegram("setWebhook", {
                    url: SITE + config.path,
                    secret_token: webhookSecret(token),
                    allowed_updates: ["message", "callback_query"]
                });
                await telegram("setMyCommands", { commands: COMMANDS });
            }
            return Response.json({ ok: true, bot: username, connected: isProduction });
        } catch (error) {
            console.error(error.message);
            return Response.json({ ok: false, error: error.message }, { status: 502 });
        }
    }

    if (request.method !== "POST") return new Response(null, { status: 405 });
    if (!isFromTelegram(request, token)) return new Response(null, { status: 401 });

    try {
        await createBot({ birds, telegram }).handleUpdate(await request.json());
    } catch (error) {
        console.error(error.message);
    }
    // Заўсёды 200: інакш Тэлеграм будзе дасылаць тое самае паведамленне зноў і зноў.
    return new Response(null, { status: 200 });
}
