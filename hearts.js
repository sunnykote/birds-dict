// Сэрцайкі фота: агульныя для ўсіх наведвальнікаў, захоўваюцца ў netlify/functions/hearts.mjs.
const HEARTS_TIMEOUT_MS = 2000; // даўжэй не чакаем: фота важнейшыя
const HEART_WEIGHT = 5;         // адно сэрцайка — шанец у 6 разоў большы
const MAX_COUNTED_HEARTS = 10;  // каб адно фота не выцесніла ўсе астатнія
const RANDOM_SHARE = 1 / 3;     // частка паказаў без уліку сэрцайкаў, каб новыя фота таксама бачылі

let heartCounts = {};

// Мае сэрцайкі і выпадковы нумар браўзера застаюцца ў браўзеры; нумар ствараецца з першым сэрцайкам.
function readStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch (error) {
        return fallback;
    }
}

const myHearts = new Set(readStorage("my_hearts", []));

function voterId() {
    let id = readStorage("heart_voter", null);
    if (!id) {
        id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
        localStorage.setItem("heart_voter", JSON.stringify(id));
    }
    return id;
}

const heartsReady = Promise.race([
    fetch("/hearts")
        .then(response => (response.ok ? response.json() : {}))
        .then(counts => { heartCounts = counts; })
        .catch(() => {}), // без сэрцайкаў фота проста выбіраюцца выпадкова
    new Promise(resolve => setTimeout(resolve, HEARTS_TIMEOUT_MS))
]);

function photoId(photo) {
    const match = photo.url.match(/\/photos\/(\d+)\//);
    return match ? match[1] : null;
}

function isHearted(photo) {
    return myHearts.has(photoId(photo));
}

function photoWeight(photo) {
    // Сваё сэрцайка ўлічваем адразу, нават калі агульны лік яшчэ не абнавіўся
    const hearts = Math.max(heartCounts[photoId(photo)] || 0, isHearted(photo) ? 1 : 0);
    return 1 + HEART_WEIGHT * Math.min(hearts, MAX_COUNTED_HEARTS);
}

// Выпадковае фота, але тыя, што з сэрцайкамі, трапляюцца часцей.
function pickPhoto(photos, current) {
    if (Math.random() < RANDOM_SHARE) return pickRandom(photos, current);
    const others = photos.filter(photo => photo !== current);
    const pool = others.length > 0 ? others : photos;
    const weights = pool.map(photoWeight);
    let point = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
    return pool.find((photo, index) => (point -= weights[index]) < 0) || pool[pool.length - 1];
}

async function setHeart(photo, liked) {
    const id = photoId(photo);
    const remember = isLiked => {
        if (isLiked) myHearts.add(id);
        else myHearts.delete(id);
        localStorage.setItem("my_hearts", JSON.stringify([...myHearts]));
    };
    remember(liked);
    try {
        const response = await fetch("/hearts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ photo: id, voter: voterId(), liked })
        });
        if (!response.ok) throw new Error(`hearts: ${response.status}`);
    } catch (error) {
        remember(!liked);
        throw error;
    }
}

// Кнопка-сэрцайка ў куце фота. show(photo) паказвае стан для гэтага фота, show(null) хавае кнопку.
function createHeartButton(bird) {
    const button = element("button", "heart-button");
    button.type = "button";
    button.hidden = true;
    let current = null;

    function show(photo) {
        current = photo;
        button.hidden = !photo || !photoId(photo);
        if (button.hidden) return;
        const liked = isHearted(photo);
        button.textContent = liked ? "♥\uFE0E" : "♡";
        button.title = liked ? "Прыбраць сэрцайка" : "Падабаецца: паказваць часцей";
        button.setAttribute("aria-label", "Падабаецца гэтае фота");
        button.setAttribute("aria-pressed", String(liked));
    }

    button.addEventListener("click", async () => {
        if (button.disabled) return;
        const photo = current;
        const liked = !isHearted(photo);
        button.disabled = true;
        try {
            const saving = setHeart(photo, liked);
            show(photo);
            await saving;
            if (liked) track("photo_heart", { bird_name: birdName(bird) });
        } catch (error) {
            // Фота маглі ўжо змяніць, таму паказваем стан бягучага
            show(current);
            button.title = "Не ўдалося захаваць. Паспрабуйце яшчэ раз";
        } finally {
            button.disabled = false;
        }
    });

    return { button, show };
}
