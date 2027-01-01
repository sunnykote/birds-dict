import { pickPhotos } from "../hearts/hearts.mjs";
import { quizOptions } from "../quiz/quiz.mjs";

// Логіка бота без прывязкі да Netlify: пошук птушкі, картка, кнопкі.
export const SITE = "https://european-birds.netlify.app";

const INAT_API = "https://api.inaturalist.org/v2/observations";
const LICENSES = ["cc0", "cc-by", "cc-by-nc"];
const NAME_FIELDS = ["be", "la", "en", "pt", "uk", "pl", "ru", "us", "old"]; // us і old толькі для пошуку
const NAME_ROWS = [
    ["la", "Лацінская"], ["en", "Англійская"], ["pt", "Партугальская"],
    ["uk", "Украінская"], ["pl", "Польская"], ["ru", "Руская"]
];
const BOT_NAME = "phalacrocorax_bot";
const MAX_CHOICES = 10;
const PHOTO_ATTEMPTS = 3;
const QUIZ_ATTEMPTS = 4; // колькі птушак паспрабаваць, калі ў птушкі няма фота
const HEARTS_TIMEOUT_MS = 1500;
const HELP = "Напішы назву птушкі па-беларуску, па-ўкраінску, па-польску, па-руску, па-англійску, " +
    "па-партугальску ці на латыні, і я прынясу картку.\n\nПаспрабуй: сарока, бусел, magpie\n" +
    "Ці атрымай выпадковую птушку: /random\nА можна пагуляць: /quiz";

const GROUP_HELP = "У групе я адказваю на каманды:\n/bird сарока — картка птушкі\n/random — выпадковая птушка\n/quiz — адгадай птушку па фота";

// Меню каманд у Тэлеграме
export const COMMANDS = [
    { command: "bird", description: "Знайсці птушку: /bird сарока" },
    { command: "random", description: "Выпадковая птушка" },
    { command: "quiz", description: "Адгадай птушку па фота" },
    { command: "help", description: "Як карыстацца ботам" }
];

export function createTelegram(token) {
    return async function telegram(method, params = {}) {
        const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(params)
        });
        const data = await response.json();
        if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
        return data.result;
    };
}

// Без вялікіх літар, дыякрытыкі (ў = у, ё = е, ą = a) і розных апострафаў.
export function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
        .replace(/ł/g, "l").replace(/['’ʼ`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const next = [i];
        for (let j = 1; j <= b.length; j += 1) {
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        row = next;
    }
    return row[b.length];
}

// { birds, isGuess }: isGuess — дакладнага супадзення няма, гэта падобныя назвы.
export function search(birds, text) {
    const query = normalize(text);
    if (query.length < 2) return { birds: [], isGuess: false };
    const indexed = birds.map(bird => ({
        bird,
        names: NAME_FIELDS.filter(field => bird[field]).map(field => normalize(bird[field]))
    }));
    const pick = test => indexed.filter(({ names }) => names.some(test)).map(({ bird }) => bird);

    const exact = pick(name => name === query);
    if (exact.length > 0) return { birds: exact, isGuess: false };
    const wordStart = pick(name => ` ${name}`.includes(` ${query}`));
    if (wordStart.length > 0) return { birds: wordStart, isGuess: false };
    const inside = pick(name => name.includes(query));
    if (inside.length > 0) return { birds: inside, isGuess: false };

    const limit = query.length < 4 ? 0 : query.length < 7 ? 1 : 2;
    if (limit === 0) return { birds: [], isGuess: false };
    const close = indexed
        .map(({ bird, names }) => ({
            bird,
            // Пры роўнай адлегласці поўная назва важнейшая за асобнае слова ў ёй
            score: Math.min(...names.flatMap(name => [[name, 0], ...name.split(" ").map(word => [word, 0.5])])
                .filter(([word]) => Math.abs(word.length - query.length) <= limit)
                .map(([word, penalty]) => distance(word, query) + penalty))
        }))
        .filter(({ score }) => score <= limit + 0.5)
        .sort((a, b) => a.score - b.score);
    return { birds: close.map(({ bird }) => bird), isGuess: true };
}

function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function slug(bird) {
    return bird.la.toLowerCase().replace(/ /g, "-");
}

function credit(item) {
    return `<a href="${escapeHtml(item.page)}">${escapeHtml(item.attribution)}</a>`;
}

function beName(bird) {
    return bird.be.replace(/\s+/g, " ");
}

function caption(bird, photo, noPhotoText) {
    const rows = NAME_ROWS.filter(([field]) => bird[field]).map(([field, label]) => {
        const name = escapeHtml(bird[field]);
        return `${label}: ${field === "la" ? `<i>${name}</i>` : name}`;
    });
    const lines = [`<b>${escapeHtml(beName(bird))}</b>`, "", ...rows];
    lines.push("", photo ? `Фота: ${credit(photo)}` : noPhotoText);
    return lines.join("\n");
}

// Кнопка пад карткай агульная для ўсёй групы, таму паказвае колькасць, а не чыё сэрцайка.
function heartText(count) {
    return count > 0 ? `❤️ ${count}` : "🤍";
}

// photo патрэбна, каб наступнае фота не паўтарыла гэтае і каб ведаць, каму сэрцайка.
function keyboard(bird, photo, hasOtherPhotos) {
    const rows = [[], [{ text: "▶ Паслухаць", callback_data: `s:${slug(bird)}` }]];
    if (photo?.id) rows[0].push({ text: heartText(photo.hearts), callback_data: `h:${photo.id}` });
    if (hasOtherPhotos) rows[0].push({ text: "🔄 Іншае фота", callback_data: `p:${slug(bird)}:${photo.index}` });
    if (bird.ebird) {
        rows[1].push({ text: "eBird ↗", url: `https://media.ebird.org/catalog?birdOnly=true&taxonCode=${bird.ebird}` });
    }
    rows.push([{ text: "Старонка птушкі ↗", url: `${SITE}/birds/${slug(bird)}/` }]);
    return { inline_keyboard: rows.filter(row => row.length > 0) }; // не больш за дзве ў радку: на тэлефоне цесна
}

// Тыя ж правілы, што ў media.js на сайце: адкрытыя ліцэнзіі, толькі жывыя птушкі,
// першае фота назірання, без спектраграм і GIF.
async function loadMedia(bird, kind) {
    if (!bird.inat) return [];
    const filter = kind === "photo"
        ? `&sounds=false&term_id=17&term_value_id=18&photo_license=${LICENSES.join(",")}` +
            "&fields=(uri:!t,photos:(url:!t,attribution:!t,license_code:!t))"
        : `&sounds=true&sound_license=${LICENSES.join(",")}` +
            "&fields=(uri:!t,sounds:(file_url:!t,attribution:!t,license_code:!t))";
    const response = await fetch(
        `${INAT_API}?taxon_id=${bird.inat}&quality_grade=research&order_by=votes&per_page=30${filter}`
    );
    if (!response.ok) throw new Error(`iNaturalist: ${response.status}`);
    const { results } = await response.json();
    return results.flatMap(observation => {
        const files = kind === "photo"
            ? (observation.photos || []).slice(0, 1).map(item => ({ ...item, url: item.url?.replace("/square.", "/large.") }))
            : (observation.sounds || []).map(item => ({ ...item, url: item.file_url }));
        return files
            .filter(item => item.url && LICENSES.includes(item.license_code))
            .filter(item => kind !== "photo" || /\.(jpe?g|png|webp)$/i.test(item.url))
            .map(item => ({ url: item.url, attribution: item.attribution, page: observation.uri }));
    });
}

function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

// Куды адказваць: чат і, калі група падзелена на тэмы, патрэбная тэма.
function targetOf(message) {
    return {
        chat_id: message.chat.id,
        ...(message.is_topic_message && { message_thread_id: message.message_thread_id })
    };
}

// Тое самае без адказу на паведамленне: sendChatAction яго не прымае.
function place({ reply_parameters, ...target }) {
    return target;
}

export function createBot({ birds, telegram, hearts, quizzes }) {
    const findBird = name => birds.find(bird => slug(bird) === name);

    // Без сэрцайкаў бот таксама працуе, таму доўга іх не чакаем.
    function heartCounts() {
        return Promise.race([
            hearts.count().catch(error => {
                console.error(error.message);
                return {};
            }),
            new Promise(resolve => setTimeout(resolve, HEARTS_TIMEOUT_MS, {}))
        ]);
    }

    async function loadPhotos(bird) {
        const [items, counts] = await Promise.all([loadMedia(bird, "photo"), heartCounts()]);
        const photos = items.map((photo, index) => {
            const id = photo.url.match(/\/photos\/(\d+)\//)?.[1];
            return { ...photo, index, id, hearts: counts[id] || 0 };
        });
        return { photos, counts };
    }

    // Вяртае "sent", "none" (фота няма) ці "failed".
    // Спрабуе некалькі фота: Тэлеграм сам спампоўвае файл і часам не можа.
    async function withPhoto(bird, skipIndex, send) {
        const { photos, counts } = await loadPhotos(bird);
        const candidates = pickPhotos(photos.filter(photo => photo.index !== skipIndex), counts, PHOTO_ATTEMPTS);
        for (const photo of candidates) {
            try {
                await send(photo, keyboard(bird, photo, photos.length > 1));
                return "sent";
            } catch (error) {
                console.error(error.message);
            }
        }
        return photos.length === 0 ? "none" : "failed";
    }

    async function sendCard(target, bird) {
        await telegram("sendChatAction", { ...place(target), action: "upload_photo" }).catch(() => {});
        const result = await withPhoto(bird, null, (photo, markup) => telegram("sendPhoto", {
            ...target,
            photo: photo.url,
            caption: caption(bird, photo),
            parse_mode: "HTML",
            reply_markup: markup
        })).catch(error => console.error(error.message));
        if (result === "sent") return;
        // Без фота картка ўсё роўна карысная
        await telegram("sendMessage", {
            ...target,
            text: caption(bird, null, result === "none" ? "Фота няма" : "Не ўдалося загрузіць фота"),
            parse_mode: "HTML",
            reply_markup: keyboard(bird, null, false)
        });
    }

    async function answerSearch(target, text) {
        const say = (message, markup) => telegram("sendMessage", { ...target, text: message, reply_markup: markup });
        const found = search(birds, text.slice(0, 100));
        if (found.birds.length === 0) {
            await say("Такой птушкі не знайшлося. Правер назву ці паспрабуй іншую мову.");
            return;
        }
        if (found.birds.length === 1 && !found.isGuess) {
            await sendCard(target, found.birds[0]);
            return;
        }
        const shown = found.birds.slice(0, MAX_CHOICES);
        let title = found.isGuess ? "Дакладна такой няма. Можа, гэта:" : `Знайшлося птушак: ${found.birds.length}. Якую паказаць?`;
        if (found.birds.length > shown.length) title += `\nТут першыя ${shown.length}, для астатніх удакладні назву.`;
        await say(title, {
            inline_keyboard: shown.map(bird => [{ text: `${beName(bird)} · ${bird.la}`, callback_data: `b:${slug(bird)}` }])
        });
    }

    async function sendSound(target, bird) {
        await telegram("sendChatAction", { ...place(target), action: "upload_voice" }).catch(() => {});
        const sounds = shuffled(await loadMedia(bird, "sound"));
        if (sounds.length === 0) {
            await telegram("sendMessage", { ...target, text: `${beName(bird)}: запісаў голасу няма` });
            return;
        }
        // Тэлеграм прайгравае толькі mp3 і m4a
        const playable = sounds.filter(sound => /\.(mp3|m4a)(\?|$)/i.test(sound.url)).slice(0, PHOTO_ATTEMPTS);
        for (const sound of playable) {
            try {
                await telegram("sendAudio", {
                    ...target,
                    audio: sound.url,
                    title: beName(bird),
                    performer: bird.la,
                    caption: `Запіс: ${credit(sound)}`,
                    parse_mode: "HTML"
                });
                return;
            } catch (error) {
                console.error(error.message);
            }
        }
        await telegram("sendMessage", {
            ...target,
            text: `${escapeHtml(beName(bird))}: паслухаць можна тут — ${credit(sounds[0])}`,
            parse_mode: "HTML"
        });
    }

    async function startQuiz(target, isPrivate) {
        await telegram("sendChatAction", { ...place(target), action: "upload_photo" }).catch(() => {});
        for (let attempt = 0; attempt < QUIZ_ATTEMPTS; attempt += 1) {
            const answer = birds[Math.floor(Math.random() * birds.length)];
            try {
                const { photos, counts } = await loadPhotos(answer);
                const [photo] = pickPhotos(photos, counts, 1);
                if (!photo) continue;
                const options = quizOptions(birds, answer);
                const id = crypto.randomUUID();
                // Спачатку захоўваем: адказаць могуць адразу, як толькі пытанне з'явіцца
                await quizzes.save(id, { answer: slug(answer), options: options.map(slug), photo });
                await telegram("sendPhoto", {
                    ...target,
                    photo: photo.url,
                    // Без спасылкі на назіранне: там напісана, што гэта за птушка
                    caption: `<b>Што гэта за птушка?</b>\n\nФота: ${escapeHtml(photo.attribution)}`,
                    parse_mode: "HTML",
                    reply_markup: {
                        inline_keyboard: [
                            ...options.map((bird, index) => [{ text: beName(bird), callback_data: `q:${id}:${index}` }]),
                            [{ text: isPrivate ? "🤷 Не ведаю" : "🏳️ Здаёмся", callback_data: `q:${id}:x` }]
                        ]
                    }
                });
                return;
            } catch (error) {
                console.error(error.message);
            }
        }
        await telegram("sendMessage", { ...target, text: "Не ўдалося падрыхтаваць пытанне. Паспрабуй яшчэ раз." });
    }

    async function answerQuiz(id, choice, { from, message }, answer) {
        const question = await quizzes.load(id);
        if (!question || !message) {
            await answer("Гэтае пытанне ўжо закрыта");
            return;
        }
        const isPrivate = message.chat.type === "private";
        const bird = findBird(question.answer);
        const isCorrect = question.options[choice] === question.answer;
        const gaveUp = choice === "x";

        if (!gaveUp && !await quizzes.attempt(id, from.id)) {
            await answer("Твой адказ ужо прыняты, другой спробы няма");
            return;
        }
        // У групе памылка аднаго не закрывае пытанне для астатніх
        if (!isCorrect && !gaveUp && !isPrivate) {
            await answer("Не, гэта іншая птушка");
            return;
        }
        if (!await quizzes.close(id)) {
            await answer("Гэтае пытанне ўжо закрыта");
            return;
        }
        await answer(isCorrect ? "Правільна!" : undefined);

        let result = gaveUp ? "Гэта:" : "❌ Не, гэта:";
        if (isCorrect) result = isPrivate ? "✅ Правільна!" : `🏆 Правільна адказвае ${escapeHtml(from.first_name)}!`;
        const text = `${result}\n\n${caption(bird, question.photo)}`;
        const markup = keyboard(bird, question.photo, false);
        markup.inline_keyboard.push([{ text: "❓ Яшчэ пытанне", callback_data: `n:${id}` }]);
        try {
            await telegram("editMessageCaption", {
                chat_id: message.chat.id,
                message_id: message.message_id,
                caption: text,
                parse_mode: "HTML",
                reply_markup: markup
            });
        } catch (error) {
            console.error(error.message);
            await telegram("sendMessage", { ...targetOf(message), text, parse_mode: "HTML", reply_markup: markup });
        }
        await quizzes.cleanUp(id).catch(error => console.error(error.message));
    }

    async function handleQuizButton(action, id, choice, query, answer) {
        try {
            if (action === "q") {
                await answerQuiz(id, choice, query, answer);
            } else if (query.message && await quizzes.next(id)) {
                await answer();
                await startQuiz(targetOf(query.message), query.message.chat.type === "private");
            } else {
                await answer("Наступнае пытанне ўжо ёсць ніжэй");
            }
        } catch (error) {
            console.error(error.message);
            await answer("Нешта пайшло не так. Паспрабуй яшчэ раз.");
        }
    }

    async function handleHeart(photoId, { from, message }, answer) {
        let vote;
        try {
            vote = await hearts.toggle(photoId, from.id);
        } catch (error) {
            console.error(error.message);
            await answer("Не ўдалося захаваць сэрцайка. Паспрабуй яшчэ раз.");
            return;
        }
        await answer(vote.liked ? "Дзякуй! Гэта фота будзе паказвацца часцей" : "Сэрцайка прыбрана");
        // Мяняем толькі сэрцайка, астатнія кнопкі пакідаем як ёсць
        const rows = message?.reply_markup?.inline_keyboard;
        if (!rows) return;
        await telegram("editMessageReplyMarkup", {
            chat_id: message.chat.id,
            message_id: message.message_id,
            reply_markup: {
                inline_keyboard: rows.map(row => row.map(button =>
                    button.callback_data === `h:${photoId}` ? { ...button, text: heartText(vote.count) } : button))
            }
        }).catch(error => console.error(error.message)); // напрыклад, лік на кнопцы ўжо такі
    }

    async function handleButton(query) {
        const { id, data = "", message } = query;
        const [action, name, index] = data.split(":");
        const answer = text => telegram("answerCallbackQuery", { callback_query_id: id, text }).catch(() => {});
        if (action === "h") {
            await handleHeart(name, query, answer);
            return;
        }
        if (action === "q" || action === "n") {
            await handleQuizButton(action, name, index, query, answer);
            return;
        }
        const bird = findBird(name);
        if (!bird || !message) {
            await answer("Гэтая кнопка ўжо не працуе. Напішы назву птушкі яшчэ раз.");
            return;
        }
        const target = targetOf(message);
        if (action === "b") {
            await answer();
            await sendCard(target, bird);
        } else if (action === "s") {
            await answer("Шукаю запіс…");
            await sendSound(target, bird).catch(async error => {
                console.error(error.message);
                await telegram("sendMessage", { ...target, text: "Не ўдалося загрузіць голас. Паспрабуй яшчэ раз." });
            });
        } else if (action === "p") {
            const result = await withPhoto(bird, Number(index), (photo, markup) => telegram("editMessageMedia", {
                chat_id: message.chat.id,
                message_id: message.message_id,
                media: { type: "photo", media: photo.url, caption: caption(bird, photo), parse_mode: "HTML" },
                reply_markup: markup
            })).catch(error => console.error(error.message));
            await answer(result === "sent" ? undefined : "Не ўдалося загрузіць фота. Паспрабуй яшчэ раз.");
        } else {
            await answer();
        }
    }

    async function handleMessage(message) {
        const isPrivate = message.chat.type === "private";
        const text = message.text?.trim() || "";
        const [, rawCommand, address, query] = text.match(/^\/(\w+)(?:@(\w+))?(?:\s+([\s\S]*))?$/) || [];
        const command = rawCommand?.toLowerCase(); // тэлефон можа напісаць /Bird
        // У групе адказваем толькі на свае каманды і не ўмешваемся ў размову
        if (address && address.toLowerCase() !== BOT_NAME) return;
        if (!isPrivate && !["bird", "random", "quiz", "help", "start"].includes(command)) return;

        const target = targetOf(message);
        if (!isPrivate) {
            target.reply_parameters = { message_id: message.message_id, allow_sending_without_reply: true };
        }
        const say = reply => telegram("sendMessage", { ...target, text: reply });

        if (command === "random") await sendCard(target, birds[Math.floor(Math.random() * birds.length)]);
        else if (command === "quiz") await startQuiz(target, isPrivate);
        else if (command === "bird" && query) await answerSearch(target, query);
        else if (command === "bird") await say("Напішы назву пасля каманды, напрыклад: /bird сарока");
        else if (!isPrivate) await say(GROUP_HELP);
        else if (command === "start") await say(`Прывітанне! Я ведаю ${birds.length} птушак Еўропы.\n\n${HELP}`);
        else if (!text || text.startsWith("/")) await say(HELP);
        else await answerSearch(target, text);
    }

    async function handleUpdate(update) {
        if (update.callback_query) await handleButton(update.callback_query);
        else if (update.message) await handleMessage(update.message);
    }

    return { handleUpdate };
}
