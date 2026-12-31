// Выпадковыя фота і галасы птушак з iNaturalist (толькі адкрытыя ліцэнзіі).
const INAT_API = "https://api.inaturalist.org/v2/observations";
const LICENSES = ["cc0", "cc-by", "cc-by-nc"];
// iNaturalist просіць каля 60 запытаў у хвіліну: першыя ідуць адразу, далей адзін за секунду.
const REQUEST_BURST = 12;
const REQUEST_GAP_MS = 1000;
const RETRY_DELAYS_MS = [1500, 4000]; // паўторы, калі сетка ці iNaturalist часова не адказалі

const mediaCache = new Map();
const pendingMedia = new Map();
const requestQueue = [];
let tokens = REQUEST_BURST;
let refillTimer = null;

function refill() {
    tokens += 1;
    if (tokens >= REQUEST_BURST) {
        clearInterval(refillTimer);
        refillTimer = null;
    }
    runQueue();
}

function retryLater(job, error) {
    if (error.isFinal || job.retries >= RETRY_DELAYS_MS.length) {
        job.reject(error);
        return;
    }
    setTimeout(() => {
        requestQueue.unshift(job);
        runQueue();
    }, RETRY_DELAYS_MS[job.retries]);
    job.retries += 1;
}

function runQueue() {
    while (requestQueue.length > 0 && tokens > 0) {
        const job = requestQueue.shift();
        if (!job.isWanted()) {
            job.resolve(null);
            continue;
        }
        tokens -= 1;
        if (refillTimer === null) refillTimer = setInterval(refill, REQUEST_GAP_MS);
        fetch(job.url)
            .then(response => {
                if (!response.ok) {
                    const error = new Error(`iNaturalist: ${response.status}`);
                    error.isFinal = response.status < 500 && response.status !== 429;
                    throw error;
                }
                return response.json();
            })
            .then(job.resolve, error => retryLater(job, error));
    }
}

// Просьбы карыстальніка (urgent) ідуць наперадзе фонавай загрузкі фота.
function queuedFetch(url, { urgent = false, isWanted = () => true } = {}) {
    return new Promise((resolve, reject) => {
        const job = { url, isWanted, resolve, reject, retries: 0 };
        if (urgent) requestQueue.unshift(job);
        else requestQueue.push(job);
        runQueue();
    });
}

function photoUrl(bird, onlyAlive) {
    const alive = onlyAlive ? "&term_id=17&term_value_id=18" : "";
    // sounds=false: да запісаў голасу часта дадаюць спектраграму замест фота птушкі.
    return `${INAT_API}?taxon_id=${bird.inat}&quality_grade=research&sounds=false` +
        `&photo_license=${LICENSES.join(",")}${alive}&order_by=votes&per_page=30` +
        "&fields=(uri:!t,photos:(url:!t,attribution:!t,license_code:!t))";
}

function soundUrl(bird) {
    return `${INAT_API}?taxon_id=${bird.inat}&quality_grade=research&sounds=true` +
        `&sound_license=${LICENSES.join(",")}&order_by=votes&per_page=30` +
        "&fields=(uri:!t,sounds:(file_url:!t,attribution:!t,license_code:!t))";
}

function collect(data, key, urlField, limit = Infinity) {
    return data.results.flatMap(observation =>
        (observation[key] || [])
            .slice(0, limit)
            .filter(item => item[urlField] && LICENSES.includes(item.license_code))
            .map(item => ({
                url: item[urlField],
                attribution: item.attribution,
                page: observation.uri
            })));
}

// Вяртае спіс файлаў або null, калі картка ўжо сышла з экрана.
function loadMedia(bird, kind, options = {}) {
    if (!options.urgent) return fetchMedia(bird, kind, options);
    // Некалькі картак адной птушкі чакаюць адзін агульны запыт.
    const key = `${kind}:${bird.inat}`;
    if (!pendingMedia.has(key)) {
        pendingMedia.set(key, fetchMedia(bird, kind, options).finally(() => pendingMedia.delete(key)));
    }
    return pendingMedia.get(key);
}

async function fetchMedia(bird, kind, options) {
    const cacheKey = `${kind}:${bird.inat}`;
    if (mediaCache.has(cacheKey)) return mediaCache.get(cacheKey);
    if (!bird.inat) return [];

    let items = [];
    const urls = kind === "photo" ? [photoUrl(bird, true), photoUrl(bird, false)] : [soundUrl(bird)];
    for (const url of urls) {
        const data = await queuedFetch(url, options);
        if (data === null) return null;
        items = kind === "photo"
            // Першае фота звычайна найлепшае, далей часта ідуць крылы, хвост ці краявід.
            // Анімацыі (GIF) прапускаем: яны важаць да дзясяткаў мегабайт.
            ? collect(data, "photos", "url", 1).filter(p => /\.(jpe?g|png|webp)$/i.test(p.url)).map(p => ({ ...p, url: p.url.replace("/square.", "/medium.") }))
            : collect(data, "sounds", "file_url");
        if (items.length > 0) break;
    }
    mediaCache.set(cacheKey, items);
    return items;
}

// Выпадковы элемент, па магчымасці не той самы, што зараз паказаны.
function pickRandom(items, current) {
    const others = items.filter(item => item !== current);
    const pool = others.length > 0 ? others : items;
    return pool[Math.floor(Math.random() * pool.length)];
}
