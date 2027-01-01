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

const PHOTO_RETRY_DELAYS_MS = [500, 1500, 3000]; // паўторы, калі файл фота не адкрыўся

function loadImage(url, alt) {
    return new Promise((resolve, reject) => {
        const image = element("img");
        image.alt = alt;
        image.addEventListener("load", () => resolve(image));
        image.addEventListener("error", () => reject(new Error(`Фота не адкрылася: ${url}`)));
        image.src = url;
    });
}

// Загружае выпадковае фота. Калі яно не адкрылася, пасля паўзы спрабуе іншае (ці тое самае, калі яно адно).
async function loadAnyPhoto(photos, current, alt) {
    await heartsReady; // hearts.js
    let previous = current;
    for (let attempt = 0; ; attempt += 1) {
        const photo = pickPhoto(photos, previous);
        try {
            return { photo, image: await loadImage(photo.url, alt) };
        } catch (error) {
            if (attempt === PHOTO_RETRY_DELAYS_MS.length) throw error;
            previous = photo;
            await new Promise(resolve => setTimeout(resolve, PHOTO_RETRY_DELAYS_MS[attempt]));
        }
    }
}

// Фота, голас і кнопкі птушкі: для карткі ў слоўніку і для асобнай старонкі.
// isVisible кажа, ці яшчэ патрэбна фота: запыты для схаваных картак адмяняюцца.
function createMedia(bird, isVisible) {
    const frame = element("div", "bird-photo");
    const status = element("span", "bird-status", "Фота загружаецца…");
    let image = element("img");
    image.alt = bird.be;
    image.hidden = true;
    const heart = createHeartButton(bird); // hearts.js
    frame.append(status, image, heart.button);
    const photoCredit = element("p", "credit");

    const actions = element("div", "bird-actions");
    const nextPhoto = element("button", "", "🔄 Іншае фота");
    nextPhoto.type = "button";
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

    async function showPhoto() {
        setLoading(true);
        try {
            const loaded = await loadAnyPhoto(photos, currentPhoto, bird.be);
            currentPhoto = loaded.photo;
            image.replaceWith(loaded.image);
            image = loaded.image;
            status.hidden = true;
            showCredit(photoCredit, currentPhoto);
            heart.show(currentPhoto);
            nextPhoto.disabled = photos.length < 2;
            setLoading(false);
        } catch (error) {
            nextPhoto.disabled = false; // кнопкай можна паспрабаваць яшчэ раз
            photoFailed("Не ўдалося загрузіць фота");
        }
    }

    function photoFailed(message) {
        setLoading(false);
        image.hidden = true;
        status.hidden = false;
        status.textContent = message;
        heart.show(null);
        photoCredit.replaceChildren();
    }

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
                nextPhoto.disabled = true;
                photoFailed("Фота няма");
                return;
            }
            await showPhoto();
        } catch (error) {
            photoState = "idle"; // паспрабуем зноў, калі картка вернецца на экран
            photoFailed("Не ўдалося загрузіць фота");
        }
    }

    nextPhoto.addEventListener("click", () => {
        if (frame.classList.contains("is-loading")) return; // фота ўжо загружаецца
        if (photos.length === 0) {
            loadPhoto();
            return;
        }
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
document.querySelectorAll(".bot-link").forEach(link => link.addEventListener("click", () => track("bot_click")));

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
