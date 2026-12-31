const NO_DATA = "Няма дадзеных";
const NAME_ROWS = [
    ["la", "Лацінская"],
    ["en", "Англійская"],
    ["pt", "Партугальская"],
    ["pl", "Польская"],
    ["ru", "Руская"]
];

const searchInput = document.getElementById("search-input");
const birdList = document.getElementById("all-birds");
let playingAudio = null;

// Падзеі для Google Analytics. Без згоды на cookie gtag не існуе, і нічога не адпраўляецца.
function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params);
}

function birdName(bird) {
    return bird.be || bird.en;
}

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
}

function externalLink(href, text) {
    const link = element("a", "", text);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
}

function ebirdUrl(bird) {
    return `https://media.ebird.org/catalog?birdOnly=true&taxonCode=${bird.ebird}`;
}

function ebirdLink(bird, text) {
    const link = externalLink(ebirdUrl(bird), text);
    link.addEventListener("click", () => track("ebird_click", { bird_name: birdName(bird) }));
    return link;
}

function showCredit(node, item) {
    node.replaceChildren(externalLink(item.page, item.attribution));
}

function createCard(bird) {
    const card = element("li", "bird-card");

    const frame = element("div", "bird-photo");
    const status = element("span", "bird-status", "Фота загружаецца…");
    const image = element("img");
    image.alt = bird.be;
    image.hidden = true;
    frame.append(status, image);
    const photoCredit = element("p", "credit");

    const names = element("dl");
    NAME_ROWS.forEach(([key, label]) => {
        const value = element("dd", key === "la" ? "latin" : "", bird[key] || NO_DATA);
        value.lang = key;
        names.append(element("dt", "", label), value);
    });

    const actions = element("div", "bird-actions");
    const nextPhoto = element("button", "", "🔄 Іншае фота");
    nextPhoto.type = "button";
    nextPhoto.hidden = true;
    const listen = element("button", "", "▶ Паслухаць");
    listen.type = "button";
    actions.append(nextPhoto, listen);
    if (bird.ebird) {
        actions.append(ebirdLink(bird, "eBird ↗"));
    }

    const soundBox = element("div", "bird-sound");
    const body = element("div", "bird-body");
    body.append(element("h3", "", bird.be), names, actions, soundBox);
    card.append(frame, photoCredit, body);

    let photos = [];
    let currentPhoto = null;
    let photoState = "idle";

    function showPhoto() {
        currentPhoto = pickRandom(photos, currentPhoto);
        image.src = currentPhoto.url;
        image.hidden = false;
        status.hidden = true;
        showCredit(photoCredit, currentPhoto);
    }

    function photoFailed(message) {
        image.hidden = true;
        status.hidden = false;
        status.textContent = message;
        photoCredit.replaceChildren();
    }

    image.addEventListener("error", () => photoFailed("Не ўдалося загрузіць фота"));

    card.loadPhoto = async () => {
        if (photoState !== "idle") return;
        photoState = "loading";
        try {
            const items = await loadMedia(bird, "photo", { isWanted: () => card.isVisible });
            if (items === null) {
                photoState = "idle";
                // Картка магла вярнуцца на экран, пакуль запыт адмяняўся.
                if (card.isVisible) card.loadPhoto();
                return;
            }
            photoState = "done";
            photos = items;
            if (photos.length === 0) {
                photoFailed("Фота няма");
                return;
            }
            nextPhoto.hidden = photos.length < 2;
            showPhoto();
        } catch (error) {
            photoState = "idle"; // паспрабуем зноў, калі картка вернецца на экран
            photoFailed("Не ўдалося загрузіць фота");
        }
    };

    nextPhoto.addEventListener("click", () => {
        track("bird_photo_next", { bird_name: birdName(bird) });
        showPhoto();
    });

    let currentSound = null;
    listen.addEventListener("click", async () => {
        track("bird_listen", { bird_name: birdName(bird) });
        listen.disabled = true;
        listen.textContent = "Загрузка…";
        try {
            const sounds = await loadMedia(bird, "sound", { urgent: true });
            if (sounds.length === 0) {
                soundBox.textContent = "Запісаў голасу няма";
                listen.hidden = true;
                return;
            }
            currentSound = pickRandom(sounds, currentSound);
            const audio = element("audio");
            audio.controls = true;
            audio.src = currentSound.url;
            audio.addEventListener("play", () => {
                if (playingAudio && playingAudio !== audio) playingAudio.pause();
                playingAudio = audio;
            });
            const credit = element("p", "credit");
            showCredit(credit, currentSound);
            audio.addEventListener("error", () => {
                credit.textContent = "Не ўдалося прайграць гэты запіс";
            });
            if (playingAudio) playingAudio.pause();
            soundBox.replaceChildren(audio, credit);
            // Браўзер можа забараніць аўтазапуск; тады застаецца кнопка плэера.
            audio.play().catch(() => {});
            listen.textContent = sounds.length > 1 ? "🔄 Іншы голас" : "▶ Яшчэ раз";
        } catch (error) {
            soundBox.textContent = "Не ўдалося загрузіць голас";
            listen.textContent = "▶ Паслухаць";
        } finally {
            listen.disabled = false;
        }
    });

    return card;
}

const photoObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
        target.isVisible = isIntersecting;
        if (isIntersecting) target.loadPhoto();
    });
}, { rootMargin: "200px" });

// Карткі ствараюцца адзін раз, пошук толькі хавае лішнія.
const entries = birds.map(bird => ({
    card: createCard(bird),
    text: ["be", "la", "en", "us", "pt", "pl", "ru"].map(key => bird[key] || "").join("\n").toLowerCase()
}));
birdList.append(...entries.map(entry => entry.card));
entries.forEach(entry => photoObserver.observe(entry.card));

function searchBirds() {
    const query = searchInput.value.trim().toLowerCase();
    let found = 0;
    entries.forEach(({ card, text }) => {
        const matches = text.includes(query);
        card.hidden = !matches;
        if (matches) found += 1;
    });
    document.getElementById("result-count").textContent =
        found > 0 ? `Знойдзена: ${found}` : "Нічога не знойдзена";
    return found;
}

const SEARCH_PAUSE_MS = 1500; // лічым пошук завершаным, калі столькі не друкуюць
let searchTimer = null;
let lastTrackedQuery = "";

function trackSearch() {
    clearTimeout(searchTimer);
    const query = searchInput.value.trim().toLowerCase().slice(0, 100);
    // Адна літара — яшчэ не запыт, а адрасы пошты ў статыстыку трапляць не павінны
    if (query.length < 2 || query.includes("@") || query === lastTrackedQuery) return;
    lastTrackedQuery = query;
    track("search", { search_term: query });
    if (searchBirds() === 0) track("search_no_results", { search_term: query });
}

searchInput.addEventListener("input", () => {
    searchBirds();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(trackSearch, SEARCH_PAUSE_MS);
});
document.getElementById("search-form").addEventListener("submit", event => {
    event.preventDefault();
    searchBirds();
    trackSearch();
});
document.querySelector(".donate-button").addEventListener("click", () => track("donate_click"));
searchBirds();

function loadGoogleAnalytics() {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=G-9BHYMS09HX";
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;

    gtag('js', new Date());
    gtag('config', 'G-9BHYMS09HX');
    // Каляндар мог адкрыцца па прамой спасылцы яшчэ да загрузкі аналітыкі
    if (location.hash === "#calendar") track("calendar_open");
}

function acceptCookies() {
    localStorage.setItem("cookie_consent", "accepted");
    document.getElementById("cookie-banner").style.display = "none";
    loadGoogleAnalytics();
}

function declineCookies() {
    localStorage.setItem("cookie_consent", "declined");
    document.getElementById("cookie-banner").style.display = "none";
}

window.onload = function() {
    var consent = localStorage.getItem("cookie_consent");

    if (consent === "accepted") {
        loadGoogleAnalytics();
    } else if (!consent) {
        document.getElementById("cookie-banner").style.display = "flex";
    }
};
