// Дні птушак. Дата: [месяц, дзень] або { month, weekday, nth } (0 = нядзеля, 6 = субота).
// Калі відаў некалькі, птушка выбіраецца выпадкова.
const ANY_BIRD = ["Upupa epops", "Alcedo atthis", "Merops apiaster", "Pyrrhula pyrrhula", "Carduelis carduelis", "Erithacus rubecula"];
const MIGRANTS = ["Hirundo rustica", "Grus grus", "Ciconia ciconia", "Cuculus canorus"];

const HOLIDAYS = [
    { date: [1, 5], name: "Нацыянальны дзень птушак (ЗША)", species: ANY_BIRD },
    { date: [1, 10], name: "Дзень абароны арлоў", species: ["Haliaeetus albicilla", "Aquila chrysaetos"] },
    { date: [3, 17], name: "Герасім-гракоўнік, народны дзень грака", species: ["Corvus frugilegus"] },
    { date: [3, 20], name: "Сусветны дзень вераб'я", species: ["Passer domesticus"] },
    { date: [3, 22], name: "Саракі, народнае свята вясны", species: ["Pica pica"] },
    { date: [4, 1], name: "Міжнародны дзень птушак", species: ANY_BIRD },
    { date: [4, 14], name: "Сусветны дзень тупіка", species: ["Fratercula arctica"] },
    { date: [4, 21], name: "Сусветны дзень кулёна", species: ["Numenius arquata"] },
    { date: [4, 26], name: "Міжнародны дзень фламінга", species: ["Phoenicopterus ruber"] },
    { date: [4, 27], name: "Міжнародны дзень крумкача і вароны", species: ["Corvus corax"] },
    { date: { month: 5, weekday: 0, nth: 1 }, name: "Міжнародны дзень світальнага хору птушак", species: ["Luscinia luscinia", "Turdus merula"] },
    { date: { month: 5, weekday: 6, nth: 2 }, name: "Сусветны дзень мігрыруючых птушак", species: MIGRANTS },
    { date: [5, 31], name: "Дзень белага бусла (Польшча)", species: ["Ciconia ciconia"] },
    { date: [6, 7], name: "Сусветны дзень свіргуля", species: ["Apus apus"] },
    { date: [6, 19], name: "Сусветны дзень альбатроса", species: ["Thalassarche melanophris"] },
    { date: [7, 3], name: "Сусветны дзень марскіх птушак", species: ["Morus bassanus"] },
    { date: [8, 4], name: "Міжнародны дзень савы", species: ["Strix aluco", "Athene noctua", "Bubo bubo"] },
    { date: { month: 9, weekday: 6, nth: 1 }, name: "Міжнародны дзень грыфаў", species: ["Gyps fulvus"] },
    { date: [9, 6], name: "Сусветны дзень кулікоў", species: ["Calidris alpina", "Vanellus vanellus"] },
    { date: { month: 10, weekday: 6, nth: 2 }, name: "Сусветны дзень мігрыруючых птушак", species: MIGRANTS },
    { date: [11, 12], name: "Сініцын дзень", species: ["Parus major"] },
    { date: [12, 21], name: "Дзень малінаўкі (Вялікабрытанія)", species: ["Erithacus rubecula"] }
];

const MONTHS = ["студзеня", "лютага", "сакавіка", "красавіка", "мая", "чэрвеня",
    "ліпеня", "жніўня", "верасня", "кастрычніка", "лістапада", "снежня"];

// Дні лічацца ў UTC, каб пераход на летні час не збіваў рознасць.
function holidayTime(date, year) {
    if (Array.isArray(date)) return Date.UTC(year, date[0] - 1, date[1]);
    const firstWeekday = new Date(Date.UTC(year, date.month - 1, 1)).getUTCDay();
    const day = 1 + (date.weekday - firstWeekday + 7) % 7 + (date.nth - 1) * 7;
    return Date.UTC(year, date.month - 1, day);
}

function nextHoliday(now) {
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return [now.getFullYear(), now.getFullYear() + 1]
        .flatMap(year => HOLIDAYS.map(holiday => ({ ...holiday, time: holidayTime(holiday.date, year) })))
        .filter(holiday => holiday.time >= today)
        .sort((a, b) => a.time - b.time)
        .map(holiday => ({ ...holiday, daysLeft: Math.round((holiday.time - today) / 86400000) }))[0];
}

function holidayWhen({ time, daysLeft }) {
    const date = new Date(time);
    const text = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
    if (daysLeft === 0) return `Сёння, ${text}`;
    if (daysLeft === 1) return `Заўтра, ${text}`;
    const tens = daysLeft % 100;
    const ones = daysLeft % 10;
    let word = "дзён";
    if (tens < 11 || tens > 14) {
        if (ones === 1) word = "дзень";
        else if (ones >= 2 && ones <= 4) word = "дні";
    }
    return `${text}, праз ${daysLeft} ${word}`;
}

async function showHoliday(now) {
    const holiday = nextHoliday(now);
    const latin = pickRandom(holiday.species);
    const bird = birds.find(item => item.la === latin);
    const box = document.getElementById("holiday");
    const text = element("div", "holiday-text");
    const credit = element("p", "holiday-credit");
    text.append(
        element("p", "holiday-when", holidayWhen(holiday)),
        element("h2", "", holiday.name),
        externalLink(ebirdUrl(bird), `${bird.be} на eBird ↗`),
        credit
    );
    box.replaceChildren(text);
    box.hidden = false;

    try {
        const photos = await loadMedia(bird, "photo", { urgent: true });
        if (photos.length === 0) return;
        const photo = pickRandom(photos);
        const image = element("img");
        image.alt = bird.be;
        image.addEventListener("load", () => {
            box.prepend(image);
            showCredit(credit, photo);
        });
        image.src = photo.url;
    } catch (error) {
        // Без фота блок застаецца карысным: дата, назва і спасылка ўжо паказаны.
    }
}

showHoliday(new Date());
