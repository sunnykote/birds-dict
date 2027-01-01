// Віктарына: выбар варыянтаў адказу.
const NEIGHBOURS = 6; // птушкі ў спісе ідуць сістэматычна, таму суседзі падобныя

function takeRandom(items) {
    return items.splice(Math.floor(Math.random() * items.length), 1)[0];
}

// Чатыры розныя птушкі ў выпадковым парадку: правільная, адна падобная і дзве любыя.
export function quizOptions(birds, answer) {
    const position = birds.indexOf(answer);
    const options = [answer];
    const addFrom = candidates => {
        const pool = candidates.filter(bird => !options.some(option => option.be === bird.be));
        if (pool.length > 0) options.push(takeRandom(pool));
    };
    addFrom(birds.slice(Math.max(0, position - NEIGHBOURS), position + NEIGHBOURS + 1));
    while (options.length < 4) addFrom(birds);

    const shuffled = [];
    while (options.length > 0) shuffled.push(takeRandom(options));
    return shuffled;
}
