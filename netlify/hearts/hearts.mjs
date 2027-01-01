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
