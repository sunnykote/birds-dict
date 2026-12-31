// Дні птушак. Дата: [месяц, дзень] або { month, weekday, nth } (0 = нядзеля, 6 = субота).
// Калі відаў некалькі, птушка выбіраецца выпадкова.
const ANY_BIRD = ["Upupa epops", "Alcedo atthis", "Merops apiaster", "Pyrrhula pyrrhula", "Carduelis carduelis", "Erithacus rubecula"];
const MIGRANTS = ["Hirundo rustica", "Grus grus", "Ciconia ciconia", "Cuculus canorus"];

// Парадак важны: калі на адзін дзень прыпадае некалькі святаў, паказваецца тое, што вышэй.
// Спачатку Беларусь, потым Украіна, Расія і астатні свет.
const HOLIDAYS = [
    // Беларускі народны каляндар: belshkola.org/narodny-kaliandar-2027, be.wikipedia.org (Благавешчанне)
    { country: "Беларусь", date: [1, 31], name: "Апанас, Гусінае свята", species: ["Anser anser"] },
    { country: "Беларусь", date: [3, 17], name: "Герасім Гракоўнік", note: "Герасім гракоў прыгнаў", species: ["Corvus frugilegus"] },
    { country: "Беларусь", date: [3, 22], name: "Саракі, свята птушак", note: "Прылятае 40 выраяў", species: ["Alauda arvensis"] },
    { country: "Беларусь", date: [4, 7], name: "Благавешчанне", note: "Свята прылёту бусла", species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [4, 23], name: "Войцах", note: "Святы Войцах выпусціў жаўранка з меху", species: ["Alauda arvensis"] },
    { country: "Беларусь", date: [5, 15], name: "Барыс", note: "Дзень салаўінага спеву", species: ["Luscinia luscinia"] },
    { country: "Беларусь", date: [5, 29], name: "Магдалена", note: "Магдалена зязюльку прысылае", species: ["Cuculus canorus"] },
    { country: "Беларусь", date: [6, 4], name: "Васіліск", note: "Ад Васіліска і салавей блізка", species: ["Luscinia luscinia"] },
    { country: "Беларусь", date: [8, 19], name: "Яблычны Спас", note: "Дзень адлёту буслоў", species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [9, 13], name: "Кіпрыян", note: "Журавель збіраецца ў вырай", species: ["Grus grus"] },

    // Украінскі народны каляндар: engage.org.ua, ukrinform.ua
    { country: "Украіна", date: [3, 14], name: "Яўдохі", note: "Ластавак частавалі хлебнымі крошкамі", species: ["Hirundo rustica"] },
    { country: "Украіна", date: [9, 14], name: "Сямёнаў дзень", note: "Святкавалі, каб вераб'і не раскублілі страху", species: ["Passer domesticus"] },

    // Расія: Саюз аховы птушак Расіі (rbcu.ru), народны каляндар (opentextnn.ru)
    { country: "Расія", date: [1, 15], name: "Дзень зімуючых птушак", species: ["Pyrrhula pyrrhula", "Bombycilla garrulus", "Parus major"] },
    { country: "Расія", date: [7, 3], name: "Мяфодзій, свята перапёлачнікаў", species: ["Coturnix coturnix"] },
    { country: "Расія", date: { month: 9, weekday: 0, nth: 2 }, name: "Дзень жураўля", species: ["Grus grus"] },
    { country: "Расія", date: [11, 12], name: "Сініцын дзень", species: ["Parus major"] },

    // Астатні свет
    { country: "ЗША", date: [1, 5], name: "Нацыянальны дзень птушак", species: ANY_BIRD },
    { country: "Увесь свет", date: [1, 10], name: "Дзень абароны арлоў", species: ["Haliaeetus albicilla", "Aquila chrysaetos"] },
    { country: "Увесь свет", date: [3, 20], name: "Сусветны дзень вераб'я", species: ["Passer domesticus"] },
    { country: "Увесь свет", date: [4, 1], name: "Міжнародны дзень птушак", species: ANY_BIRD },
    { country: "Увесь свет", date: [4, 14], name: "Сусветны дзень тупіка", species: ["Fratercula arctica"] },
    { country: "Увесь свет", date: [4, 21], name: "Сусветны дзень кулёна", species: ["Numenius arquata"] },
    { country: "Увесь свет", date: [4, 26], name: "Міжнародны дзень фламінга", species: ["Phoenicopterus roseus"] },
    { country: "Увесь свет", date: [4, 27], name: "Міжнародны дзень крумкача і вароны", species: ["Corvus corax"] },
    { country: "Увесь свет", date: { month: 5, weekday: 0, nth: 1 }, name: "Міжнародны дзень світальнага хору птушак", species: ["Luscinia luscinia", "Turdus merula"] },
    { country: "Увесь свет", date: { month: 5, weekday: 6, nth: 2 }, name: "Сусветны дзень мігрыруючых птушак", species: MIGRANTS },
    { country: "Польшча", date: [5, 31], name: "Дзень белага бусла", species: ["Ciconia ciconia"] },
    { country: "Увесь свет", date: [6, 7], name: "Сусветны дзень свіргуля", species: ["Apus apus"] },
    { country: "Увесь свет", date: [6, 19], name: "Сусветны дзень альбатроса", species: ["Thalassarche melanophris"] },
    { country: "Увесь свет", date: [7, 3], name: "Сусветны дзень марскіх птушак", species: ["Morus bassanus"] },
    { country: "Увесь свет", date: [8, 4], name: "Міжнародны дзень савы", species: ["Strix aluco", "Athene noctua", "Bubo bubo"] },
    { country: "Увесь свет", date: { month: 9, weekday: 6, nth: 1 }, name: "Міжнародны дзень грыфаў", species: ["Gyps fulvus"] },
    { country: "Увесь свет", date: [9, 6], name: "Сусветны дзень кулікоў", species: ["Calidris alpina", "Vanellus vanellus"] },
    { country: "Увесь свет", date: { month: 10, weekday: 6, nth: 2 }, name: "Сусветны дзень мігрыруючых птушак", species: MIGRANTS },
    { country: "Вялікабрытанія", date: [12, 21], name: "Дзень малінаўкі", species: ["Erithacus rubecula"] }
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

function holidaysInYear(year) {
    return HOLIDAYS.map(holiday => ({ ...holiday, time: holidayTime(holiday.date, year) }));
}

function nextHoliday(now) {
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return [now.getFullYear(), now.getFullYear() + 1]
        .flatMap(holidaysInYear)
        .filter(holiday => holiday.time >= today)
        .sort((a, b) => a.time - b.time)
        .map(holiday => ({ ...holiday, daysLeft: Math.round((holiday.time - today) / 86400000) }))[0];
}

function holidayDay(time) {
    const date = new Date(time);
    return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

function holidayWhen({ time, daysLeft }) {
    const text = holidayDay(time);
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

// Запаўняе картку свята: дата, назва, выпадковая птушка, спасылка на eBird і фота.
async function fillHoliday(box, holiday, when) {
    const latin = pickRandom(holiday.species);
    const bird = birds.find(item => item.la === latin);
    const text = element("div", "holiday-text");
    const credit = element("p", "holiday-credit");
    text.append(
        element("p", "holiday-when", `${when} · ${holiday.country}`),
        element("h2", "", holiday.name),
        externalLink(ebirdUrl(bird), `${bird.be} на eBird ↗`),
        credit
    );
    if (holiday.note) text.querySelector("h2").after(element("p", "holiday-note", holiday.note));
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
        // Без фота картка застаецца карыснай: дата, назва і спасылка ўжо паказаны.
    }
}

const upcomingHoliday = nextHoliday(new Date());
fillHoliday(document.getElementById("holiday"), upcomingHoliday, holidayWhen(upcomingHoliday));
