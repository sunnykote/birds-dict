// Дні птушак. Дата: [месяц, дзень], { month, weekday, nth } (0 = нядзеля, 6 = субота; nth: -1 — апошні ў месяцы)
// або { calendar, month, day, shift } паводле іншага календара: "chinese", "dangi" (карэйскі), "persian",
// { month, rooster: true } — першы ў месяцы дзень Пеўня ўсходняга 12-дзённага цыкла,
// або { years: { год: [месяц, дзень] } }, калі дату на кожны год трэба ўпісваць уручную.
// Калі відаў некалькі, птушка выбіраецца выпадкова. folk — народнае свята, без яго — сучасны дзень птушак.
const ANY_BIRD = ["Upupa epops", "Alcedo atthis", "Merops apiaster", "Pyrrhula pyrrhula", "Carduelis carduelis", "Erithacus rubecula"];
const SONGBIRDS = ["Luscinia luscinia", "Turdus philomelos", "Sylvia atricapilla", "Fringilla coelebs"];
const WINTER_BIRDS = ["Pyrrhula pyrrhula", "Bombycilla garrulus", "Parus major"];
const MIGRANTS = ["Hirundo rustica", "Grus grus", "Ciconia ciconia", "Cuculus canorus"];

// Птушкі святаў, якіх няма ў слоўніку: паказваюцца з англійскай назвай.
const EXTRA_BIRDS = [
    { la: "Aptenodytes forsteri", en: "Emperor Penguin", ebird: "emppen1", inat: "3820" },
    { la: "Spheniscus demersus", en: "African Penguin", ebird: "jacpen1", inat: "3813" },
    { la: "Pygoscelis adeliae", en: "Adelie Penguin", ebird: "adepen1", inat: "3810" },
    { la: "Struthio camelus", en: "Common Ostrich", ebird: "ostric2", inat: "20526" },
    { la: "Pharomachrus mocinno", en: "Resplendent Quetzal", ebird: "resque1", inat: "20856" },
    { la: "Turdus rufiventris", en: "Rufous-bellied Thrush", ebird: "rubthr1", inat: "12738" },
    { la: "Pithecophaga jefferyi", en: "Philippine Eagle", ebird: "grpeag1", inat: "5413" },
    { la: "Archilochus colubris", en: "Ruby-throated Hummingbird", ebird: "rthhum", inat: "6432" },
    { la: "Selasphorus rufus", en: "Rufous Hummingbird", ebird: "rufhum", inat: "6363" },
    { la: "Vultur gryphus", en: "Andean Condor", ebird: "andcon1", inat: "4747" },
    { la: "Casuarius casuarius", en: "Southern Cassowary", ebird: "soucas1", inat: "20500" },
    { la: "Grus americana", en: "Whooping Crane", ebird: "whocra", inat: "34" },
    { la: "Grus nigricollis", en: "Black-necked Crane", ebird: "blncra1", inat: "25" },
    { la: "Corvus splendens", en: "House Crow", ebird: "houcro1", inat: "8031" },
    { la: "Corvus macrorhynchos", en: "Large-billed Crow", ebird: "labcro1", inat: "8026" },
    { la: "Padda oryzivora", en: "Java Sparrow", ebird: "javspa", inat: "72992" },
    { la: "Furnarius rufus", en: "Rufous Hornero", ebird: "rufhor2", inat: "11275" },
    { la: "Gallus gallus", en: "Red Junglefowl", ebird: "redjun", inat: "882" }
];

// Пастаяннае фота для 10 жніўня, абранае ўручную: НЕ МЯНЯЦЬ. Копія ляжыць у праекце.
const PIGEON_PHOTO = {
    url: "photos/holub-10-08.jpg",
    attribution: "(c) jack_x585, some rights reserved (CC BY-NC)",
    page: "https://www.inaturalist.org/observations/144723973"
};

// Парадак важны: калі на адзін дзень прыпадае некалькі святаў, першым ідзе тое, што вышэй.
// Спачатку Беларусь, потым Украіна, Расія, Польшча і астатні свет.
const HOLIDAYS = [
    // Беларускі народны каляндар: belshkola.org/narodny-kaliandar-2027, seminarzkr.narod.ru, be.wikipedia.org (Благавешчанне)
    { country: "Беларусь", date: [1, 31], name: "Апанас, Гусінае свята", folk: true, species: ["Anser anser"] },
    { country: "Беларусь", date: [3, 14], name: "Аўдоцця Вясноўка", note: "Гукалі вясну і выпякалі фігуркі птушак", folk: true, species: ["Alauda arvensis"] },
    { country: "Беларусь", date: [3, 17], name: "Герасім Гракоўнік", note: "Герасім гракоў прыгнаў", folk: true, species: ["Corvus frugilegus"] },
    { country: "Беларусь", date: [3, 18], name: "Марк", note: "Грак вяртаецца з выраю", folk: true, species: ["Corvus frugilegus"] },
    { country: "Беларусь", date: [3, 19], name: "Язэп", note: "На Вілейшчыне чакалі прылёту бусла", folk: true, species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [3, 22], name: "Саракі, свята птушак", note: "На Саракі сарока пачынае віць гняздо", folk: true, species: ["Pica pica"] },
    { country: "Беларусь", date: [3, 25], name: "Дабравешчанне", note: "Чакалі прылёту бусла і пяклі «буславы лапы»", folk: true, species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [4, 1], name: "Міжнародны дзень птушак", species: ANY_BIRD },
    { country: "Беларусь", date: [4, 7], name: "Благавешчанне", note: "Свята прылёту бусла", folk: true, species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [4, 23], name: "Войцах", note: "Святы Войцах выпусціў жаўранка з меху", folk: true, species: ["Alauda arvensis"] },
    { country: "Беларусь", date: [5, 6], name: "Юр'е", note: "З Юр'я пачынае куваць зязюля", folk: true, species: ["Cuculus canorus"] },
    { country: "Беларусь", date: [5, 15], name: "Барыс", note: "Дзень салаўінага спеву", folk: true, species: ["Luscinia luscinia"] },
    { country: "Беларусь", date: [5, 29], name: "Магдалена", note: "Магдалена зязюльку прысылае", folk: true, species: ["Cuculus canorus"] },
    { country: "Беларусь", date: [6, 4], name: "Васіліск", note: "Ад Васіліска і салавей блізка", folk: true, species: ["Luscinia luscinia"] },
    { country: "Беларусь", date: [6, 29], name: "Ціхан", note: "Пеўчыя птушкі заціхаюць", folk: true, species: SONGBIRDS },
    { country: "Беларусь", date: [6, 29], name: "Пятрок", note: "Да Пятра зязюльцы кукаваці", folk: true, species: ["Cuculus canorus"] },
    { country: "Беларусь", date: [7, 29], name: "Афінаген", note: "Заціхаюць птушкі", folk: true, species: SONGBIRDS },
    { country: "Беларусь", date: [8, 19], name: "Яблычны Спас", note: "Дзень адлёту буслоў", folk: true, species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [8, 24], name: "Баўтрамей", note: "Святы Баўтрамей высылае буслоў па дзяцей", folk: true, species: ["Ciconia ciconia"] },
    { country: "Беларусь", date: [9, 13], name: "Кіпрыян", note: "Журавель збіраецца ў вырай", folk: true, species: ["Grus grus"] },
    // Міёры: трэцяя субота верасня (так было ў 2024–2026), дакладную дату штогод абвяшчаюць арганізатары
    { country: "Беларусь", date: { month: 9, weekday: 6, nth: 3 }, name: "Журавы і журавіны", note: "Экалагічнае свята ў Міёрах", species: ["Grus grus"] },
    { country: "Беларусь", date: [10, 25], name: "Марцін", note: "Марцін святы — любіцель гагаты", folk: true, species: ["Anser anser"] },

    // Украінскі народны каляндар: engage.org.ua, ukrinform.ua
    { country: "Украіна", date: [3, 14], name: "Яўдохі", note: "Ластавак частавалі хлебнымі крошкамі", folk: true, species: ["Hirundo rustica"] },
    { country: "Украіна", date: [3, 17], name: "Герасім-гракоўнік", note: "Чакалі гракоў з выраю", folk: true, species: ["Corvus frugilegus"] },
    { country: "Украіна", date: [3, 22], name: "Сорак святых", note: "Пяклі печыва ў выглядзе жаўрукоў", folk: true, species: ["Alauda arvensis"] },
    { country: "Украіна", date: [3, 30], name: "Цёплага Аляксея", note: "Месцамі пяклі печыва ў выглядзе жаўрукоў", folk: true, species: ["Alauda arvensis"] },
    { country: "Украіна", date: [4, 1], name: "Дзень птушак", species: ANY_BIRD },
    { country: "Украіна", date: [4, 7], name: "Дабравешчанне", note: "Пяклі печыва ў выглядзе птушак і «буславы лапкі»", folk: true, species: ["Ciconia ciconia"] },
    { country: "Украіна", date: [5, 15], name: "Барысаў дзень", note: "Салаўінае свята", folk: true, species: ["Luscinia luscinia"] },
    { country: "Украіна", date: [9, 13], name: "Купрыянаў дзень", note: "Жураўліны адлёт", folk: true, species: ["Grus grus"] },
    { country: "Украіна", date: [9, 14], name: "Сямёнаў дзень", note: "Святкавалі, каб вераб'і не раскублілі страху", folk: true, species: ["Passer domesticus"] },

    // Расія: Саюз аховы птушак Расіі (rbcu.ru), народны каляндар (opentextnn.ru)
    { country: "Расія", date: [1, 15], name: "Дзень зімуючых птушак", species: WINTER_BIRDS },
    { country: "Расія", date: [3, 14], name: "Жаўрукі", note: "Веснавыя птушкі абвяшчаюць прыход вясны", folk: true, species: ["Alauda arvensis"] },
    { country: "Расія", date: [3, 17], name: "Герасім-гракоўнік", note: "Пяклі печыва ў выглядзе гракоў", folk: true, species: ["Corvus frugilegus"] },
    { country: "Расія", date: [3, 22], name: "Саракі", note: "Сорак птушак прылятае", folk: true, species: ["Alauda arvensis"] },
    { country: "Расія", date: [4, 1], name: "Дзень птушак", species: ANY_BIRD },
    { country: "Расія", date: [4, 7], name: "Дабравешчанне", note: "На Дабравешчанне сустракай буслоў", folk: true, species: ["Ciconia ciconia"] },
    { country: "Расія", date: [4, 17], name: "Іосіф-Песняпевец", note: "Жураўлі вяртаюцца з поўдня", folk: true, species: ["Grus grus"] },
    { country: "Расія", date: [4, 27], name: "Мартын, крумкачова свята", note: "Крумкачу выстаўлялі кашу", folk: true, species: ["Corvus corax"] },
    { country: "Расія", date: [5, 8], name: "Маркаў дзень", note: "Чакалі прылёту пеўчых птушак", folk: true, species: SONGBIRDS },
    { country: "Расія", date: [5, 15], name: "Барыс і Глеб", note: "Салаўіны дзень", folk: true, species: ["Luscinia luscinia"] },
    { country: "Расія", date: [7, 3], name: "Мяфодзій, свята перапёлачнікаў", folk: true, species: ["Coturnix coturnix"] },
    { country: "Расія", date: { month: 9, weekday: 0, nth: 2 }, name: "Дзень жураўля", species: ["Grus grus"] },
    { country: "Расія", date: [11, 12], name: "Сініцын дзень", species: ["Parus major"] },

    // Польшча, назвы па-польску: gov.pl/web/rdos-bydgoszcz, zoofaster.pl
    { country: "Польшча", date: [1, 21], name: "Świętej Agnieszki", note: "Święta Agnieszka wypuszcza skowronka z mieszka", folk: true, species: ["Alauda arvensis"] },
    { country: "Польшча", date: [3, 20], name: "Dzień Wróbla", species: ["Passer domesticus"] },
    { country: "Польшча", date: [3, 25], name: "Zwiastowanie, powitanie bocianów", note: "Na Podlasiu pieczono „busłowe łapy”", folk: true, species: ["Ciconia ciconia"] },
    { country: "Польшча", date: [4, 9], name: "Dzień Gołębia", species: ["Columba livia"] },
    { country: "Польшча", date: [5, 31], name: "Dzień Bociana Białego", species: ["Ciconia ciconia"] },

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
    { country: "Увесь свет", date: [6, 7], name: "Сусветны дзень свіргуля", species: ["Apus apus"] },
    { country: "Увесь свет", date: [6, 19], name: "Сусветны дзень альбатроса", species: ["Thalassarche melanophris"] },
    { country: "Увесь свет", date: [7, 3], name: "Сусветны дзень марскіх птушак", species: ["Morus bassanus"] },
    { country: "Увесь свет", date: [8, 4], name: "Міжнародны дзень савы", species: ["Strix aluco", "Athene noctua", "Bubo bubo"] },
    { country: "Увесь свет", date: { month: 9, weekday: 6, nth: 1 }, name: "Міжнародны дзень грыфаў", species: ["Gyps fulvus"] },
    { country: "Увесь свет", date: [9, 6], name: "Сусветны дзень кулікоў", species: ["Calidris alpina", "Vanellus vanellus"] },
    { country: "Увесь свет", date: { month: 10, weekday: 6, nth: 2 }, name: "Сусветны дзень мігрыруючых птушак", species: MIGRANTS },
    { country: "Вялікабрытанія", date: [12, 21], name: "Дзень малінаўкі", species: ["Erithacus rubecula"] },
    { country: "Аргенціна", date: [1, 10], name: "Сусветны дзень птушак", species: ANY_BIRD },
    { country: "Аргенціна", date: [10, 5], name: "Нацыянальны дзень птушкі", species: ["Furnarius rufus"] },
    { country: "Германія", date: { month: 1, weekday: 0, nth: 2 }, name: "Гадзіна зімовых птушак", note: "Апошні дзень зімовага ўліку птушак у садах", species: WINTER_BIRDS },
    { country: "Германія", date: { month: 5, weekday: 0, nth: 2 }, name: "Гадзіна садовых птушак", note: "Апошні дзень веснавога ўліку птушак у садах", species: ["Turdus merula", "Passer domesticus", "Parus major"] },
    { country: "Італія", date: [1, 29], name: "Дні чорнага дразда", note: "Паводле легенды, тры самыя халодныя дні зімы", folk: true, species: ["Turdus merula"] },
    { country: "Італія", date: [3, 21], name: "Святы Бенядзікт", note: "На святога Бенядзікта ластаўка пад дахам", folk: true, species: ["Hirundo rustica"] },
    { country: "Літва", date: [3, 25], name: "Гандрынес, дзень вяртання буслоў", folk: true, species: ["Ciconia ciconia"] },
    { country: "Балгарыя", date: [3, 25], name: "Благавец", note: "Зязюля абвяшчае, што зіма скончылася", folk: true, species: ["Cuculus canorus"] },
    { country: "Вялікабрытанія", date: [2, 14], name: "Тыдзень шпакоўняў", note: "З 14 па 21 лютага", species: ["Sturnus vulgaris", "Parus major", "Cyanistes caeruleus"] },
    { country: "Вялікабрытанія", date: [4, 14], name: "Дзень зязюлі", note: "Традыцыйны дзень першай зязюлі", folk: true, species: ["Cuculus canorus"] },
    { country: "Японія", date: [5, 10], name: "Тыдзень птушак", note: "З 10 па 16 мая", species: ANY_BIRD },
    { country: "Індыя", date: [11, 12], name: "Нацыянальны дзень птушак", note: "Дзень нараджэння арнітолага Саліма Алі", species: ["Upupa epops", "Alcedo atthis"] },
    { country: "ЗША", date: [2, 3], name: "Дзень кармлення птушак", species: WINTER_BIRDS },
    { country: "ЗША", date: [4, 8], name: "Дзень малявання птушак", species: ANY_BIRD },
    { country: "ЗША", date: [5, 4], name: "Дзень птушкі", species: ANY_BIRD },
    { country: "ЗША", date: [6, 13], name: "Нацыянальны дзень голуба", species: ["Columba livia"] },
    { country: "ЗША", date: [9, 29], name: "Дзень гусі", species: ["Anser anser"] },
    { country: "ЗША", date: [12, 14], name: "Калядны ўлік птушак", note: "З 14 снежня па 5 студзеня", species: WINTER_BIRDS },
    { country: "Увесь свет", date: [5, 31], name: "Сусветны дзень папугая", species: ["Psittacula krameri"] },
    { country: "Кітай", date: { calendar: "chinese", month: 7, day: 7 }, name: "Цысі, свята сарок", note: "Сарокі будуюць мост праз Млечны Шлях для закаханых", folk: true, species: ["Pica pica"] },
    { country: "Карэя", date: { calendar: "dangi", month: 7, day: 7 }, name: "Чхільсок", note: "Сарокі будуюць мост праз Млечны Шлях для закаханых", folk: true, species: ["Pica pica"] },
    { country: "Карэя", date: { calendar: "dangi", month: 1, day: 1, shift: -1 }, name: "Сарочы Новы год", note: "Пярэдадзень карэйскага Новага года", folk: true, species: ["Pica pica"] },
    { country: "Карэя", date: { calendar: "dangi", month: 3, day: 3 }, name: "Самджыннал", note: "Ластаўкі вяртаюцца з поўдня", folk: true, species: ["Hirundo rustica"] },
    { country: "Карэя", date: { calendar: "dangi", month: 9, day: 9 }, name: "Чунъянджоль", note: "Ластаўкі адлятаюць на поўдзень", folk: true, species: ["Hirundo rustica"] },
    { country: "Кітай", date: { calendar: "chinese", month: 2, day: 1 }, name: "Ганьняацзе, птушынае свята народа яа", note: "Птушак частуюць рысавымі аладкамі, каб не дзяўблі пасевы", folk: true, species: ANY_BIRD },
    { country: "Кітай", date: [3, 20], name: "Дзень птушак у Гуандуне", note: "Тыдзень аховы птушак, з 20 па 26 сакавіка", species: ANY_BIRD },
    { country: "Японія", date: [1, 7], name: "Абмен гілямі ў Дадзайфу", note: "Драўлянага гіля мяняюць, каб няшчасце стала няпраўдай", folk: true, species: ["Pyrrhula pyrrhula"] },
    { country: "Японія", date: [1, 24], name: "Абмен гілямі ў Токіа", note: "Святыня Камэйда, 24 і 25 студзеня", folk: true, species: ["Pyrrhula pyrrhula"] },
    { country: "Японія", date: [8, 10], name: "Дзень суіснавання птушак і людзей", note: "8 і 10 па-японску гучаць як «хато» — голуб", species: ["Columba livia"], photo: PIGEON_PHOTO },
    { country: "Індыя", date: [1, 14], name: "Гхугхуція", note: "Дзеці клічуць варон і частуюць іх печывам", folk: true, species: ["Corvus macrorhynchos"] },
    // Непальскі каляндар браўзеры не ведаюць: новыя гады дапісваць уручную. 2027 — папярэдняя дата.
    { country: "Непал", date: { years: { 2026: [11, 7], 2027: [10, 27] } }, name: "Кааг Тыхар, дзень варон", note: "Варон частуюць як вестуноў бога Ямы", folk: true, species: ["Corvus splendens"] },
    { country: "Манголія", date: { month: 10, weekday: 6, nth: 1 }, name: "Фестываль арлоў-маркутаў", note: "Паляўнічыя з маркутамі ў Баян-Улгіі", species: ["Aquila chrysaetos"] },
    { country: "Іран", date: { calendar: "persian", month: 9, day: 3 }, name: "Нацыянальны дзень назірання за птушкамі", species: ANY_BIRD },
    { country: "Японія", date: { month: 11, rooster: true }, name: "Торы-но-іці, дзень Пеўня", note: "Першы дзень Пеўня ў лістападзе; паўтараецца праз 12 дзён", folk: true, species: ["Gallus gallus"] },
    { country: "Японія", date: [10, 24], name: "Дзень рысаўкі", species: ["Padda oryzivora"] },
    { country: "Бутан", date: [11, 11], name: "Фестываль чарнашыйных жураўлёў", note: "Жураўлі прылятаюць на зімоўку ў даліну Пхабджыкха", species: ["Grus nigricollis"] },
    { country: "Увесь свет", date: [1, 20], name: "Дзень ведаў пра пінгвінаў", species: ["Spheniscus demersus", "Aptenodytes forsteri"] },
    { country: "Увесь свет", date: [4, 25], name: "Сусветны дзень пінгвінаў", note: "У гэты час пінгвіны Адэлі сыходзяць на поўнач", species: ["Pygoscelis adeliae"] },
    { country: "ЗША", date: [5, 28], name: "Дзень амерыканскага жураўля", species: ["Grus americana"] },
    { country: "ЗША", date: { month: 9, weekday: 6, nth: 1 }, name: "Нацыянальны дзень калібры", species: ["Archilochus colubris", "Selasphorus rufus"] },
    { country: "Эквадор", date: [7, 7], name: "Нацыянальны дзень андскага кондара", species: ["Vultur gryphus"] },
    { country: "Аўстралія", date: [9, 26], name: "Сусветны дзень казуара", species: ["Casuarius casuarius"] },
    { country: "Увесь свет", date: [2, 2], name: "Сусветны дзень страуса", species: ["Struthio camelus"] },
    { country: "Гватэмала", date: [9, 5], name: "Нацыянальны дзень кетцаля", species: ["Pharomachrus mocinno"] },
    { country: "Германія", date: [1, 25], name: "Птушынае вяселле", note: "Свята лужыцкіх сербаў: крумкач жэніцца з сарокай", folk: true, species: ["Pica pica", "Corvus corax"] },
    { country: "Балгарыя", date: [3, 1], name: "Баба Марта", note: "Марцяніцу носяць, пакуль не ўбачаць бусла ці ластаўку", folk: true, species: ["Ciconia ciconia", "Hirundo rustica"] },
    { country: "Грэцыя", date: [3, 1], name: "Хелідонізма", note: "Дзеці спяваюць вясновыя песні пра ластаўку", folk: true, species: ["Hirundo rustica"] },
    { country: "Вялікабрытанія", date: { month: 1, weekday: 0, nth: -1 }, name: "Вялікі ўлік садовых птушак", note: "Апошні дзень трохдзённага ўліку", species: ["Erithacus rubecula", "Passer domesticus", "Cyanistes caeruleus"] },
    { country: "Японія", date: [7, 7], name: "Танабата", note: "Сарокі дапамагаюць закаханым перайсці Млечны Шлях", folk: true, species: ["Pica pica"] },
    { country: "В'етнам", date: { calendar: "chinese", month: 7, day: 7 }, name: "Тхат Ціт", note: "В'етнамскі варыянт свята Цысі", folk: true, species: ["Pica pica"] },
    { country: "Філіпіны", date: [6, 4], name: "Тыдзень філіпінскага арла", note: "З 4 па 10 чэрвеня", species: ["Pithecophaga jefferyi"] },
    { country: "Бразілія", date: [10, 5], name: "Дзень птушкі", species: ["Turdus rufiventris"] },
    { country: "Увесь свет", date: [7, 7], name: "Міжнародны дзень андскага кондара", species: ["Vultur gryphus"] }
];

const MONTHS = ["студзеня", "лютага", "сакавіка", "красавіка", "мая", "чэрвеня",
    "ліпеня", "жніўня", "верасня", "кастрычніка", "лістапада", "снежня"];

// Дні лічацца ў UTC, каб пераход на летні час не збіваў рознасць.
const DAY_MS = 86400000;
const calendarCache = new Map();

// Шукае дзень іншага календара з дапамогай браўзера; null, калі ён такога календара не ведае.
function calendarTime({ calendar, month, day, shift = 0 }, year) {
    const key = [calendar, month, day, shift, year].join();
    if (!calendarCache.has(key)) {
        const format = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { month: "numeric", day: "numeric", timeZone: "UTC" });
        let found = null;
        if (format.resolvedOptions().calendar === calendar) {
            for (let time = Date.UTC(year, 0, 1); time < Date.UTC(year + 1, 0, 1) && found === null; time += DAY_MS) {
                const parts = Object.fromEntries(format.formatToParts(time).map(part => [part.type, part.value]));
                // Устаўны месяц мае выгляд "7bis" і таму не супадае.
                if (parts.month === String(month) && parts.day === String(day)) found = time + shift * DAY_MS;
            }
        }
        calendarCache.set(key, found);
    }
    return calendarCache.get(key);
}

function holidayTime(date, year) {
    if (Array.isArray(date)) return Date.UTC(year, date[0] - 1, date[1]);
    if (date.calendar) return calendarTime(date, year);
    if (date.rooster) {
        const start = Date.UTC(year, date.month - 1, 1);
        const cycle = 12 * DAY_MS;
        return start + ((Date.UTC(2026, 10, 7) - start) % cycle + cycle) % cycle; // 7.11.2026 — дзень Пеўня
    }
    if (date.years) return date.years[year] ? holidayTime(date.years[year], year) : null;
    if (date.nth === -1) {
        const last = new Date(Date.UTC(year, date.month, 0));
        return last.getTime() - (last.getUTCDay() - date.weekday + 7) % 7 * DAY_MS;
    }
    const firstWeekday = new Date(Date.UTC(year, date.month - 1, 1)).getUTCDay();
    const day = 1 + (date.weekday - firstWeekday + 7) % 7 + (date.nth - 1) * 7;
    return Date.UTC(year, date.month - 1, day);
}

function holidaysInYear(year) {
    return HOLIDAYS
        .map(holiday => ({ ...holiday, time: holidayTime(holiday.date, year) }))
        .filter(holiday => holiday.time !== null);
}

function nextHoliday(now) {
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return [now.getFullYear(), now.getFullYear() + 1]
        .flatMap(holidaysInYear)
        .filter(holiday => holiday.time >= today)
        .sort((a, b) => a.time - b.time)
        .map(holiday => ({ ...holiday, daysLeft: Math.round((holiday.time - today) / DAY_MS) }))[0];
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
function loadImage(url, alt) {
    return new Promise((resolve, reject) => {
        const image = element("img");
        image.alt = alt;
        image.addEventListener("load", () => resolve(image));
        image.addEventListener("error", () => reject(new Error(`Фота не адкрылася: ${url}`)));
        image.src = url;
    });
}

async function addHolidayPhoto(box, credit, bird, fixedPhoto) {
    credit.textContent = "Фота загружаецца…";
    const loader = element("div", "holiday-loader is-loading");
    box.prepend(loader);
    try {
        let photos = fixedPhoto ? [fixedPhoto] : await loadMedia(bird, "photo", { urgent: true });
        if (photos.length === 0) {
            credit.textContent = "Фота не знайшлося";
            return;
        }
        for (let attempt = 1; ; attempt += 1) {
            const photo = pickRandom(photos);
            try {
                const image = await loadImage(photo.url, bird.be || bird.en);
                if (fixedPhoto) image.classList.add("fixed-photo");
                box.prepend(image);
                showCredit(credit, photo);
                return;
            } catch (error) {
                photos = photos.filter(item => item !== photo);
                if (attempt === 3 || photos.length === 0) throw error;
            }
        }
    } catch (error) {
        const retry = element("button", "holiday-more", "Фота не загрузілася. Паспрабаваць яшчэ раз");
        retry.type = "button";
        retry.addEventListener("click", () => addHolidayPhoto(box, credit, bird, fixedPhoto));
        credit.replaceChildren(retry);
    } finally {
        loader.remove();
    }
}

async function fillHoliday(box, holiday, when) {
    const latin = pickRandom(holiday.species);
    const bird = [...birds, ...EXTRA_BIRDS].find(item => item.la === latin);
    const text = element("div", "holiday-text");
    const credit = element("p", "holiday-credit");
    text.append(
        element("p", "holiday-when", `${when} · ${holiday.country}`),
        element("h2", "", holiday.name),
        ebirdLink(bird, `${birdName(bird)} на eBird ↗`),
        credit
    );
    if (holiday.note) text.querySelector("h2").after(element("p", "holiday-note", holiday.note));
    box.replaceChildren(text);
    box.hidden = false;

    await addHolidayPhoto(box, credit, bird, holiday.photo);
}

const upcomingHoliday = nextHoliday(new Date());

function showUpcomingHoliday() {
    const box = document.getElementById("holiday");
    fillHoliday(box, upcomingHoliday, holidayWhen(upcomingHoliday));

    const { time } = upcomingHoliday;
    const sameDay = holidaysInYear(new Date(time).getUTCFullYear()).filter(holiday => holiday.time === time);
    if (sameDay.length < 2) return;
    const others = sameDay.slice(1).map(holiday => `${holiday.name} (${holiday.country})`).join(", ");
    const more = element("button", "holiday-more", `Яшчэ ў гэты дзень: ${others}`);
    more.type = "button";
    more.addEventListener("click", () => openHolidays(sameDay)); // openHolidays — у calendar.js
    box.querySelector(".holiday-credit").before(more);
}

if (document.getElementById("holiday")) showUpcomingHoliday(); // на старонках птушак блока няма
