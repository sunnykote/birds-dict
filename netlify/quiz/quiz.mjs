// Віктарына: выбар варыянтаў і захаванне пытанняў.
const NEIGHBOURS = 6; // птушкі ў спісе ідуць сістэматычна, таму суседзі падобныя

function takeRandom(items) {
    return items.splice(Math.floor(Math.random() * items.length), 1)[0];
}

// Чатыры розныя птушкі ў выпадковым парадку: правільная, адна падобная і дзве любыя.
export function quizOptions(birds, answer) {
    const position = birds.indexOf(answer);
    const options = [answer];
    const addFrom = candidates => {
        const pool = candidates.filter(bird => !options.some(option => option.be === bird.be));
        if (pool.length > 0) options.push(takeRandom(pool));
    };
    addFrom(birds.slice(Math.max(0, position - NEIGHBOURS), position + NEIGHBOURS + 1));
    while (options.length < 4) addFrom(birds);

    const shuffled = [];
    while (options.length > 0) shuffled.push(takeRandom(options));
    return shuffled;
}

// Запісы: «нумар» — пытанне, «нумар/try/хто» — спробы, «нумар/end» і «нумар/next» — каб
// закрыць пытанне ці пачаць наступнае мог толькі нехта адзін, нават калі націснулі адначасова.
export function createQuizzes(store, playerId) {
    const once = async key => (await store.set(key, "1", { onlyIfNew: true })).modified;
    return {
        save: (id, question) => store.set(id, JSON.stringify(question)),
        load: id => store.get(id, { type: "json" }),
        attempt: (id, userId) => once(`${id}/try/${playerId(userId)}`),
        close: id => once(`${id}/end`),
        next: id => once(`${id}/next`),
        async cleanUp(id) {
            const { blobs } = await store.list({ prefix: `${id}/try/` });
            await Promise.all([id, ...blobs.map(({ key }) => key)].map(key => store.delete(key)));
        }
    };
}
