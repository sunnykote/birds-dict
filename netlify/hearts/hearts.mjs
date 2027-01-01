// Сэрцайкі фота. Кожны голас — асобны запіс «фота/хто», таму два галасы адначасова
// не сатруць адзін аднаго, а паўторны голас таго ж чалавека нічога не дадае.
const PHOTO = /^\d{1,15}$/;
const VOTER = /^[a-z0-9-]{8,64}$/;

export function isValidVote({ photo, voter, liked } = {}) {
    return PHOTO.test(photo) && VOTER.test(voter) && typeof liked === "boolean";
}

export async function saveVote(store, { photo, voter, liked }) {
    const key = `${photo}/${voter}`;
    if (liked) await store.set(key, "1");
    else await store.delete(key);
}

// { "нумар фота": колькасць сэрцайкаў }
export async function countHearts(store) {
    const { blobs } = await store.list();
    const hearts = {};
    for (const { key } of blobs) {
        const photo = key.split("/")[0];
        hearts[photo] = (hearts[photo] || 0) + 1;
    }
    return hearts;
}

// Ставіць сэрцайка або здымае, калі яно ўжо ёсць. Вяртае новы стан і колькасць.
export async function toggleVote(store, { photo, voter }) {
    if (!isValidVote({ photo, voter, liked: true })) throw new Error("Няправільны голас");
    const { blobs } = await store.list({ prefix: `${photo}/` });
    const liked = !blobs.some(({ key }) => key === `${photo}/${voter}`);
    await saveVote(store, { photo, voter, liked });
    return { liked, count: blobs.length + (liked ? 1 : -1) };
}

// Тыя ж лікі, што ў hearts.js на сайце.
const HEART_WEIGHT = 5;
const MAX_COUNTED_HEARTS = 10;
const RANDOM_SHARE = 1 / 3;

// Да count розных фота ў выпадковым парадку; тыя, што з сэрцайкамі, часцей трапляюць наперад.
export function pickPhotos(photos, hearts, count) {
    const pool = [...photos];
    const picked = [];
    while (pool.length > 0 && picked.length < count) {
        const isRandom = Math.random() < RANDOM_SHARE;
        const weights = pool.map(({ id }) =>
            isRandom ? 1 : 1 + HEART_WEIGHT * Math.min(hearts[id] || 0, MAX_COUNTED_HEARTS));
        let point = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
        const index = weights.findIndex(weight => (point -= weight) < 0);
        picked.push(...pool.splice(index === -1 ? pool.length - 1 : index, 1));
    }
    return picked;
}
