// Асобная старонка птушкі. Назвы ўжо ёсць у HTML, тут дадаюцца фота, голас і святы.
const bird = JSON.parse(document.getElementById("bird-data").textContent);

const media = createMedia(bird, () => true);
document.getElementById("bird-media").append(media.frame, media.photoCredit);
document.getElementById("bird-controls").append(media.actions, media.soundBox);
media.loadPhoto();

function birdHolidays(now) {
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const nearest = new Map();
    [now.getFullYear(), now.getFullYear() + 1].flatMap(holidaysInYear)
        // Агульныя святы з доўгім спісам выпадковых птушак сюды не адносяцца
        .filter(holiday => holiday.time >= today && holiday.species.length <= 3 && holiday.species.includes(bird.la))
        .sort((a, b) => a.time - b.time)
        .forEach(holiday => {
            const key = `${holiday.country}|${holiday.name}`;
            if (!nearest.has(key)) nearest.set(key, holiday);
        });
    return [...nearest.values()];
}

const holidayItems = birdHolidays(new Date()).map(holiday => {
    const item = element("li");
    item.append(
        element("strong", "", holiday.name),
        element("span", "", `${holidayDay(holiday.time)} ${new Date(holiday.time).getUTCFullYear()} · ${holiday.country}`)
    );
    if (holiday.note) item.append(element("em", "", holiday.note));
    return item;
});
if (holidayItems.length > 0) {
    const section = document.getElementById("bird-holidays");
    section.querySelector("ul").append(...holidayItems);
    section.hidden = false;
}
