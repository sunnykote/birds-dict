// Агульнае для слоўніка і старонак птушак: медыя, аналітыка, згода на cookie.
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

// Фота, голас і кнопкі птушкі: для карткі ў слоўніку і для асобнай старонкі.
// isVisible кажа, ці яшчэ патрэбна фота: запыты для схаваных картак адмяняюцца.
function createMedia(bird, isVisible) {
    const frame = element("div", "bird-photo");
    const status = element("span", "bird-status", "Фота загружаецца…");
    const image = element("img");
    image.alt = bird.be;
    image.hidden = true;
    frame.append(status, image);
    const photoCredit = element("p", "credit");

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

    let photos = [];
    let currentPhoto = null;
    let photoState = "idle";

    // Лоадар круціцца, пакуль чакаем і адказ iNaturalist, і сам файл фота.
    function setLoading(isLoading) {
        frame.classList.toggle("is-loading", isLoading);
    }

    function showPhoto() {
        currentPhoto = pickRandom(photos, currentPhoto);
        setLoading(true);
        image.src = currentPhoto.url;
    }

    function photoFailed(message) {
        setLoading(false);
        image.hidden = true;
        status.hidden = false;
        status.textContent = message;
        photoCredit.replaceChildren();
    }

    image.addEventListener("load", () => {
        setLoading(false);
        image.hidden = false;
        status.hidden = true;
        showCredit(photoCredit, currentPhoto);
    });
    image.addEventListener("error", () => photoFailed("Не ўдалося загрузіць фота"));

    async function loadPhoto() {
        if (photoState !== "idle") return;
        photoState = "loading";
        status.textContent = "Фота загружаецца…";
        setLoading(true);
        try {
            const items = await loadMedia(bird, "photo", { isWanted: isVisible });
            if (items === null) {
                photoState = "idle";
                setLoading(false);
                // Картка магла вярнуцца на экран, пакуль запыт адмяняўся.
                if (isVisible()) loadPhoto();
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
    }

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

    return { frame, photoCredit, actions, soundBox, loadPhoto };
}

document.querySelector(".donate-button").addEventListener("click", () => track("donate_click"));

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
