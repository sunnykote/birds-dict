// Каляндар птушыных свят на ўвесь год. Адкрываецца па адрасе #calendar.
const MONTH_TITLES = ["Студзень", "Люты", "Сакавік", "Красавік", "Май", "Чэрвень",
    "Ліпень", "Жнівень", "Верасень", "Кастрычнік", "Лістапад", "Снежань"];
const WEEKDAYS = ["Пн", "Аў", "Ср", "Чц", "Пт", "Сб", "Нд"];

const calendarView = document.getElementById("calendar");
const dayDialog = document.getElementById("day-dialog");
let calendarYear = new Date(upcomingHoliday.time).getUTCFullYear();
let listScroll = 0;
const MAIN_COUNTRIES = ["Беларусь", "Украіна", "Расія", "Польшча", "Увесь свет"]; // астатнія — пад кнопкай «Іншыя краіны»
const chosenCountries = new Set(); // пусты набор азначае ўсе краіны
let onlyMagpies = false; // уключаецца кнопкай «Сарока» ў легендзе

function openHolidays(holidays) {
    const cards = holidays.map(holiday => {
        track("holiday_open", { holiday_name: holiday.name, holiday_country: holiday.country });
        const card = element("article", "holiday-card");
        fillHoliday(card, holiday, holidayDay(holiday.time));
        return card;
    });
    document.getElementById("day-holidays").replaceChildren(...cards);
    dayDialog.showModal();
    dayDialog.scrollTop = 0;
}

function isMagpieHoliday(holiday) {
    return holiday.species.includes("Pica pica");
}

function dayKind(holidays) {
    if (holidays.every(holiday => holiday.folk)) return "folk";
    return holidays.some(holiday => holiday.folk) ? "mixed" : "modern";
}

function createMonth(year, month, holidaysByTime, today) {
    const section = element("section", "month");
    const grid = element("div", "month-days");
    WEEKDAYS.forEach(name => grid.append(element("span", "weekday", name)));

    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
        const time = Date.UTC(year, month, day);
        const holidays = holidaysByTime.get(time);
        const cell = element(holidays ? "button" : "span", "day", String(day));
        if (day === 1) cell.style.gridColumnStart = (new Date(time).getUTCDay() + 6) % 7 + 1;
        if (time === today) {
            cell.classList.add("today");
            cell.setAttribute("aria-current", "date");
        }
        if (holidays) {
            const names = holidays.map(holiday => holiday.name).join("; ");
            cell.type = "button";
            cell.classList.add("bird-day", dayKind(holidays));
            if (holidays.some(isMagpieHoliday)) cell.classList.add("magpie-day");
            cell.title = names;
            if (holidays.length > 1) cell.dataset.count = holidays.length;
            cell.setAttribute("aria-label", `${holidayDay(time)}: ${names}`);
            cell.addEventListener("click", () => openHolidays(holidays));
        }
        grid.append(cell);
    }
    section.append(element("h3", "", MONTH_TITLES[month]), grid);
    return section;
}

function isChosen(holiday) {
    if (onlyMagpies) return isMagpieHoliday(holiday);
    return chosenCountries.size === 0 || chosenCountries.has(holiday.country);
}

function createFilter() {
    const counts = new Map();
    HOLIDAYS.forEach(({ country }) => counts.set(country, (counts.get(country) || 0) + 1));
    const all = element("button", "", `Усе (${HOLIDAYS.length})`);
    const buttons = new Map([...counts].map(([country, count]) =>
        [country, element("button", "", `${country} (${count})`)]));

    const others = [...buttons.keys()].filter(country => !MAIN_COUNTRIES.includes(country));
    const more = element("button", "more-countries", `Іншыя краіны (${others.length})`);
    const magpies = document.getElementById("magpie-filter");
    let expanded = false;

    function update() {
        more.setAttribute("aria-expanded", expanded);
        // Выбраная краіна застаецца бачнай і ў згорнутым спісе
        others.forEach(country => { buttons.get(country).hidden = !expanded && !chosenCountries.has(country); });
        all.setAttribute("aria-pressed", chosenCountries.size === 0 && !onlyMagpies);
        magpies.setAttribute("aria-pressed", onlyMagpies);
        buttons.forEach((button, country) => button.setAttribute("aria-pressed", chosenCountries.has(country)));
        renderCalendar();
    }

    all.addEventListener("click", () => {
        chosenCountries.clear();
        onlyMagpies = false;
        update();
    });
    // Сарокі і краіны не спалучаюцца: выбар аднаго скідвае другое
    magpies.addEventListener("click", () => {
        onlyMagpies = !onlyMagpies;
        if (onlyMagpies) track("calendar_filter", { filter_name: "Сарока" });
        chosenCountries.clear();
        update();
    });
    buttons.forEach((button, country) => button.addEventListener("click", () => {
        onlyMagpies = false;
        if (!chosenCountries.delete(country)) {
            chosenCountries.add(country);
            track("calendar_filter", { filter_name: country });
        }
        update();
    }));
    more.addEventListener("click", () => {
        expanded = !expanded;
        update();
    });
    const ordered = [all, ...MAIN_COUNTRIES.map(country => buttons.get(country)), more, ...others.map(country => buttons.get(country))];
    ordered.forEach(button => { button.type = "button"; });
    document.getElementById("country-filter").append(...ordered);
    update();
}

function renderCalendar() {
    const holidaysByTime = new Map();
    holidaysInYear(calendarYear).filter(isChosen).forEach(found => {
        const holiday = onlyMagpies ? { ...found, species: ["Pica pica"] } : found;
        holidaysByTime.set(holiday.time, [...(holidaysByTime.get(holiday.time) || []), holiday]);
    });
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    document.getElementById("calendar-year").textContent = calendarYear;
    document.getElementById("months").replaceChildren(
        ...MONTH_TITLES.map((title, month) => createMonth(calendarYear, month, holidaysByTime, today)));
}

function changeYear(step) {
    calendarYear += step;
    renderCalendar();
}

function showCurrentView() {
    const open = location.hash === "#calendar";
    if (open === !calendarView.hidden) return;
    if (open) {
        track("calendar_open");
        listScroll = window.scrollY;
    } else if (dayDialog.open) {
        dayDialog.close();
    }
    calendarView.hidden = !open;
    document.body.classList.toggle("calendar-open", open);
    window.scrollTo(0, open ? 0 : listScroll);
}

document.getElementById("previous-year").addEventListener("click", () => changeYear(-1));
document.getElementById("next-year").addEventListener("click", () => changeYear(1));
document.getElementById("close-day").addEventListener("click", () => dayDialog.close());
dayDialog.addEventListener("click", event => {
    if (event.target === dayDialog) dayDialog.close(); // клік па фоне вакол акна
});
window.addEventListener("hashchange", showCurrentView);
createFilter();
showCurrentView();
