// Тэлеграм-бот @phalacrocorax_bot. Токен ляжыць у наладах Netlify (TELEGRAM_BOT_TOKEN), не ў кодзе.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import birds from "../bot/birds.mjs";
import { COMMANDS, SITE, createBot, createTelegram } from "../bot/bot.mjs";
import { countHearts, toggleVote } from "../hearts/hearts.mjs";
import { heartStore, quizStore } from "../hearts/store.mjs";
import { createQuizzes } from "../quiz/quiz.mjs";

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

// Нумар карыстальніка Тэлеграма не захоўваем, толькі яго адбітак: аднавіць нумар без токена нельга.
function voterId(token, userId) {
    return `tg-${createHmac("sha256", token).update(`voter:${userId}`).digest("hex").slice(0, 40)}`;
}

function createHearts(token, context) {
    const store = heartStore(context);
    return {
        count: () => countHearts(store),
        toggle: (photo, userId) => toggleVote(store, { photo, voter: voterId(token, userId) })
    };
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
        const hearts = createHearts(token, context);
        const quizzes = createQuizzes(quizStore(context), userId => voterId(token, userId));
        await createBot({ birds, telegram, hearts, quizzes }).handleUpdate(await request.json());
    } catch (error) {
        console.error(error.message);
    }
    // Заўсёды 200: інакш Тэлеграм будзе дасылаць тое самае паведамленне зноў і зноў.
    return new Response(null, { status: 200 });
}
