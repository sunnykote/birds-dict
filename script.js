const NO_DATA = "Няма дадзеных";
const NAME_ROWS = [
    ["la", "Лацінская"],
    ["en", "Англійская"],
    ["pt", "Партугальская"],
    ["uk", "Украінская"],
    ["pl", "Польская"],
    ["ru", "Руская"]
];

const searchInput = document.getElementById("search-input");
const birdList = document.getElementById("all-birds");

// Старонкі птушак стварае tools/build_birds.py; адрас мусіць супадаць з page_path у ім.
function birdPage(bird) {
    return `/birds/${bird.la.toLowerCase().replaceAll(" ", "-")}/`;
}

function createCard(bird) {
    const card = element("li", "bird-card");
    const media = createMedia(bird, () => card.isVisible);
    card.loadPhoto = media.loadPhoto;

    const names = element("dl");
    NAME_ROWS.forEach(([key, label]) => {
        const value = element("dd", key === "la" ? "latin" : "", bird[key] || NO_DATA);
        value.lang = key;
        names.append(element("dt", "", label), value);
    });

    const title = element("h3");
    const pageLink = element("a", "", bird.be);
    pageLink.href = birdPage(bird);
    title.append(pageLink);

    const body = element("div", "bird-body");
    body.append(title, names, media.actions, media.soundBox);
    card.append(media.frame, media.photoCredit, body);
    return card;
}

const photoObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
        target.isVisible = isIntersecting;
        if (isIntersecting) target.loadPhoto();
    });
}, { rootMargin: "200px" });

// Апостраф набіраюць па-рознаму, таму для пошуку ўсе варыянты лічацца адным.
function searchText(text) {
    return text.toLowerCase().replace(/[’ʼ‘`]/g, "'");
}

// Пры кожным адкрыцці птушкі ідуць у новым выпадковым парадку. Пасля кнопкі «Назад»
// парадак застаецца ранейшым, каб не згубіць месца ў спісе.
function shuffledBirds() {
    const [navigation] = performance.getEntriesByType("navigation");
    const saved = JSON.parse(sessionStorage.getItem("bird_order") || "[]");
    if (navigation && navigation.type === "back_forward" && saved.length === birds.length) {
        return saved.map(index => birds[index]);
    }
    const order = birds.map((bird, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    sessionStorage.setItem("bird_order", JSON.stringify(order));
    return order.map(index => birds[index]);
}

// Карткі ствараюцца адзін раз, пошук толькі хавае лішнія.
const entries = shuffledBirds().map(bird => ({
    card: createCard(bird),
    text: searchText(["be", "la", "old", "en", "us", "pt", "pl", "uk", "ru"].map(key => bird[key] || "").join("\n"))
}));
birdList.append(...entries.map(entry => entry.card));
entries.forEach(entry => photoObserver.observe(entry.card));

function searchBirds() {
    const query = searchText(searchInput.value.trim());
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
searchBirds();
// Пасля кнопкі «Назад» браўзер вяртае тэкст пошуку ўжо пасля загрузкі старонкі
window.addEventListener("pageshow", searchBirds);
