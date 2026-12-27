/**
 * Реестр праздников и шаблонов поздравлений (RU / UA / EN).
 * Архитектура рассчитана на добавление новых праздников в будущем:
 * достаточно добавить запись в HOLIDAYS и (при необходимости) свою сцену.
 */

export const ROLES = [
  { id: 'family', short: 'f', labelRu: 'Родные', defaultFormal: false, defaultShowSite: false },
  { id: 'friends', short: 'fr', labelRu: 'Друзья', defaultFormal: false, defaultShowSite: false },
  { id: 'clients', short: 'c', labelRu: 'Клиенты', defaultFormal: true, defaultShowSite: true },
];

export const LANGS = [
  { id: 'ru', label: 'RU', nameRu: 'Русский' },
  { id: 'ua', label: 'UA', nameRu: 'Українська' },
  { id: 'en', label: 'EN', nameRu: 'English' },
];

export const TRACK_OPTIONS = [
  { id: 'magic', labelRu: 'Зимние чары', labels: { ru: 'Зимние чары', ua: 'Зимові чари', en: 'Winter Spell' } },
  { id: 'shchedryk', labelRu: 'Щедрик (Carol of the Bells)', labels: { ru: 'Щедрик', ua: 'Щедрик', en: 'Carol of the Bells' } },
  { id: 'chimes', labelRu: 'Перезвон колокольчиков', labels: { ru: 'Перезвон', ua: 'Передзвін', en: 'Holiday Chimes' } },
  { id: 'silent_night', labelRu: 'Тиха ніч (Silent Night)', labels: { ru: 'Тиха ніч', ua: 'Тиха ніч', en: 'Silent Night' } },
  { id: 'yolochka', labelRu: 'В лесу родилась ёлочка', labels: { ru: 'Ёлочка', ua: 'Ялинка', en: 'Winter Spruce' } },
  { id: 'jingle', labelRu: 'Jingle Bells', labels: { ru: 'Jingle Bells', ua: 'Jingle Bells', en: 'Jingle Bells' } },
];

export const SOUND_OPTIONS = [
  { id: 'bells', labelRu: 'Колокольчики', labels: { ru: 'Колокольчики', ua: 'Дзвіночки', en: 'Handbells' } },
  { id: 'carillon', labelRu: 'Карильон', labels: { ru: 'Карильон', ua: 'Карильйон', en: 'Carillon' } },
  { id: 'orchestra', labelRu: 'Оркестр', labels: { ru: 'Оркестр', ua: 'Оркестр', en: 'Orchestra' } },
];

export const SETTINGS = [
  { id: 'lake', labelRu: 'Северное сияние' },
  { id: 'salon', labelRu: 'У камина' },
];

export const PRESET_OPTIONS = [
  { id: 'festive', labelRu: 'Праздник', labels: { ru: 'Праздник', ua: 'Свято', en: 'Festive' } },
  { id: 'cozy', labelRu: 'Тёплое золото', labels: { ru: 'Золото', ua: 'Золото', en: 'Cozy Gold' } },
  { id: 'reel', labelRu: 'Изумруд', labels: { ru: 'Изумруд', ua: 'Смарагд', en: 'Emerald' } },
  { id: 'frost', labelRu: 'Зимний лёд', labels: { ru: 'Лёд', ua: 'Крига', en: 'Frost' } },
];

export const SITE_URL = 'https://romanbilousov.com/';
export const SITE_HOST = 'romanbilousov.com';
export const DEFAULT_PUBLIC_ORIGIN = 'https://newyear.romanbilousov.com';

export const HOLIDAYS = {
  'ny27': {
    id: 'ny27',
    labelRu: 'Новый год 2027',
    badge: '2027',
    scene: 'winter-tree',
    defaults: {
      role: 'friends',
      lang: 'ru',
      formal: false,
      setting: 'lake',
      preset: 'festive',
      track: 'shchedryk',
      sound: 'bells',
      variant: 0,
    },
    signatures: {
      family:  { ru: 'Рома', ua: 'Рома', en: 'Roman' },
      friends: { ru: 'Рома', ua: 'Рома', en: 'Roman' },
      clients: { ru: 'Роман Белоусов', ua: 'Роман Білоусов', en: 'Roman Bilousov' },
    },
    ui: {
      ru: {
        treeControls: 'Ёлка. Стрелки поворачивают, пробел добавляет игрушку, Enter открывает подарок.',
        pageTitle: 'С Новым 2027 годом!',
        badge: '2027',
        introTitle: ['С Новым', 'годом!'],
        spinHint: 'Поверните ёлку или коснитесь ветки',
        introCta: 'Зажечь ёлку',
        introHint: 'Лучше со звуком',
        trackLabel: 'Мелодия',
        changeSound: 'Сменить звучание',
        musicFallback: 'Запись недоступна. Играет «Перезвон».',
        headingNamed: (name) => `${name}, с Новым 2027 годом!`,
        headingGeneric: 'С Новым 2027 годом!',
        hideCard: 'Скрыть текст',
        showCard: 'Поздравление',
        starHint: 'Нажимайте на ветки, подарки, небо и звезду',
        informal: { starHint: 'Нажимай на ветки, подарки, небо и звезду' },
        soundOn: 'Звук',
        soundOff: 'Тихо',
        chimeBtn: 'Звякнуть',
        fireworkBtn: 'Салют',
        snowGlobeBtn: 'Снежный шар',
        wishBtn: 'Загадать желание',
        fortuneBtn: 'Предсказание на 2027',
        styleBtn: 'Стиль ёлки',
        keepsake: 'Личный шар', stars: 'Созвездия', close: 'Закрыть',
        gather: 'Соберите созвездие', shapes: ['Сердце', 'Снежинка', 'Ёлка'],
        touch: 'Коснитесь звёзд', star: 'Звезда', again: 'Собрать заново', complete: 'Созвездие сияет!',
        gifts: 'Открыто подарков', day: 'д', until: 'До 2027', midnight: 'С Новым годом!',
        wishes: {
          family: 'Пусть дома всегда будет тепло и почаще собираются все, кого вы любите.',
          friends: 'Пусть одна из самых смелых идей в этом году станет любимой историей.',
          clients: 'Пусть в новом году для каждой большой идеи найдутся время и единомышленники.',
        },
        wishTitle: 'Загадай желание на 2027',
        wishPlaceholder: 'Напиши желание — оно улетит к звёздам…',
        wishSend: 'Отпустить в небо',
        wishSent: 'Желание отправлено в 2027 ✦',
        ornamentToast: (n) => `Шарик повешен на ёлку (${n})`,
        snowGlobeToast: 'Снежный шар встряхнули ❄️',
        fortuneTitle: 'Пожелание-сюрприз на 2027',
        fortuneNext: 'Ещё одно',
        sharePrefixInformal: 'С Новым 2027 годом! Зажги ёлку здесь 👇',
        sharePrefixFormal: 'С Новым 2027 годом! Приготовил для вас небольшую живую открытку 👇',
      },
      ua: {
        treeControls: 'Ялинка. Стрілки обертають, пробіл додає прикрасу, Enter відкриває подарунок.',
        pageTitle: 'З Новим 2027 роком!',
        badge: '2027',
        introTitle: ['З Новим', 'роком!'],
        spinHint: 'Поверніть ялинку або торкніться гілки',
        introCta: 'Запалити ялинку',
        introHint: 'Краще зі звуком',
        trackLabel: 'Мелодія',
        changeSound: 'Змінити звучання',
        musicFallback: 'Запис недоступний. Грає «Передзвін».',
        headingNamed: (name) => `${name}, з Новим 2027 роком!`,
        headingGeneric: 'З Новим 2027 роком!',
        hideCard: 'Сховати текст',
        showCard: 'Привітання',
        starHint: 'Торкніться гілки, подарунка, неба чи зірки',
        soundOn: 'Звук',
        soundOff: 'Тихо',
        chimeBtn: 'Дзвінок',
        fireworkBtn: 'Салют',
        snowGlobeBtn: 'Снігова куля',
        wishBtn: 'Загадати бажання',
        fortuneBtn: 'Передбачення на 2027 рік',
        styleBtn: 'Стиль ялинки',
        keepsake: 'Моя кулька', stars: 'Сузір’я', close: 'Закрити',
        gather: 'Зберіть сузір’я', shapes: ['Серце', 'Сніжинка', 'Ялинка'],
        touch: 'Торкніться зірок', star: 'Зірка', again: 'Зібрати знову', complete: 'Сузір’я сяє!',
        gifts: 'Відкрито подарунків', day: 'д', until: 'До 2027', midnight: 'З Новим роком!',
        wishes: {
          family: 'Нехай удома завжди буде тепло, а рідні частіше збираються за одним столом.',
          friends: 'Хай одна з найсміливіших ідей цього року стане улюбленою історією.',
          clients: 'Нехай у новому році для кожної великої ідеї знайдуться час та однодумці.',
        },
        wishTitle: 'Загадайте бажання на 2027 рік',
        wishPlaceholder: 'Напишіть своє бажання…',
        informal: {
          spinHint: 'Поверни ялинку або торкнися гілки',
          starHint: 'Торкнися гілки, подарунка, неба чи зірки',
          gather: 'Збери сузір’я',
          touch: 'Торкнися зірок',
          wishTitle: 'Загадай бажання на 2027 рік',
          wishPlaceholder: 'Напиши своє бажання…',
        },
        wishSend: 'Відпустити в небо',
        wishSent: 'Бажання полетіло до зірок ✦',
        ornamentToast: (n) => `Кульку повішено на ялинку (${n})`,
        snowGlobeToast: 'Снігову кулю струсили ❄️',
        fortuneTitle: 'Побажання-сюрприз на 2027',
        fortuneNext: 'Ще одне',
        sharePrefixInformal: 'З Новим 2027 роком! Запали ялинку за посиланням 👇',
        sharePrefixFormal: 'З Новим 2027 роком! Підготував для вас новорічну листівку 👇',
      },
      en: {
        treeControls: 'Tree. Use the arrow keys to rotate, Space to add an ornament and Enter to open a gift.',
        pageTitle: 'Happy New Year 2027!',
        badge: '2027',
        introTitle: ['Happy', 'New Year!'],
        spinHint: 'Spin the tree or tap a branch',
        introCta: 'Light the Tree',
        introHint: 'Best enjoyed with sound on',
        trackLabel: 'Music',
        changeSound: 'Change sound',
        musicFallback: 'Recording unavailable. Playing Holiday Chimes.',
        headingNamed: (name) => `Happy New Year 2027, ${name}!`,
        headingGeneric: 'Happy New Year 2027!',
        hideCard: 'Hide note',
        showCard: 'Read note',
        starHint: 'Tap branches, gifts, sky, or star',
        soundOn: 'Sound',
        soundOff: 'Muted',
        chimeBtn: 'Chime',
        fireworkBtn: 'Fireworks',
        snowGlobeBtn: 'Snow Globe',
        wishBtn: 'Make a wish',
        fortuneBtn: '2027 Fortune',
        styleBtn: 'Tree style',
        keepsake: 'My ornament', stars: 'Constellations', close: 'Close',
        gather: 'Make a constellation', shapes: ['Heart', 'Snowflake', 'Tree'],
        touch: 'Tap the stars', star: 'Star', again: 'Start over', complete: 'Your constellation shines!',
        gifts: 'Gifts opened', day: 'd', until: 'Until 2027', midnight: 'Happy New Year!',
        wishes: {
          family: 'May your home be warm and your table often filled with the people you love.',
          friends: 'May one of your boldest ideas turn into your favourite story this year.',
          clients: 'May you find the time and the right people to bring your biggest ideas to life.',
        },
        wishTitle: 'Make a wish for 2027',
        wishPlaceholder: 'Write a wish and send it to the stars…',
        wishSend: 'Send to the sky',
        wishSent: 'Wish launched into 2027 ✦',
        ornamentToast: (n) => `New ornament hung on the tree (${n})`,
        snowGlobeToast: 'Snow globe shaken ❄️',
        fortuneTitle: 'A little 2027 fortune',
        fortuneNext: 'Another one',
        sharePrefixInformal: 'Happy New Year 2027! Light up the tree here 👇',
        sharePrefixFormal: 'Wishing you a wonderful 2027! Here is a small interactive card 👇',
      },
    },
    fortunes: {
      ru: [
        'В 2027-м случится поездка, о которой давно думалось — и она окажется даже лучше планов.',
        'Весной появится идея, которая сначала покажется смелой, а к осени станет главным поводом для гордости.',
        'Этот год подарит спокойный ритм: меньше суеты, больше ясных решений и тёплых вечеров.',
        'Одна случайная встреча в новом году приведёт к очень важному и полезному знакомству.',
        'То, что долго откладывалось «на потом», в 2027-м решится удивительно легко и вовремя.',
        'В новом году будет больше поводов искренне посмеяться в хорошей компании.',
        'Финансовый и рабочий год сложится ровнее и увереннее, чем ожидается сейчас.',
        'Летом ждёт момент, который захочется сохранить в памяти надолго — просто не спеши.',
        'Рядом окажутся именно те люди, с которыми легко, спокойно и по-настоящему интересно.',
        'В 2027-м получится найти редкий баланс: сделать большие дела и при этом нормально выспаться.',
      ],
      ua: [
        'У 2027 році здійсниться давня мрія про подорож. Вражень вистачить на цілий рік!',
        'Навесні з’явиться ідея, яка спершу здаватиметься сміливою, а до осені стане головною гордістю року.',
        'Цього року буде менше метушні й більше затишних вечорів удома.',
        'Несподіване знайомство переросте в міцну дружбу.',
        'Те, що довго відкладалося «на потім», у 2027-му вирішиться напрочуд легко й вчасно.',
        'У новому році буде значно більше приводів щиро посміятися у своїй компанії.',
        'Улюблена справа цього року принесе несподіваний дохід.',
        'Один із літніх вечорів запам’ятається надовго. Усе почнеться із запрошення на прогулянку.',
        'Поруч будуть саме ті люди, з якими легко, спокійно й по-справжньому цікаво.',
        'У 2027 році вистачить часу і на важливі справи, і на довгоочікуваний відпочинок.',
      ],
      en: [
        'A trip you have been thinking about for a while finally happens in 2027 — and beats every expectation.',
        'An idea that feels ambitious in spring turns into your favorite win by autumn.',
        '2027 brings a calmer rhythm: less noise, clearer choices, and better evenings.',
        'One unexpected conversation this year opens a door you did not even know existed.',
        'Something you have postponed for months clicks into place far more smoothly than expected.',
        'Expect more genuine laughs around a table with people who truly matter.',
        'Your work and energy find a steady, rewarding stride without constant burnout.',
        'A quiet summer moment in 2027 becomes a memory you will keep for years.',
      ],
    },
    templates: {
      family: {
        ru: {
          informal: [
            'Пусть 2027-й будет спокойным, тёплым и добрым к нашей семье. Желаю крепкого здоровья, мирного неба, уютных вечеров и побольше поводов собираться вместе за одним столом. Обнимаю!',
            'С Новым годом! Пусть в новом году дома всегда будет тепло, спокойно и радостно, здоровье не подводит, а все тревоги останутся позади. Очень ценю и люблю!',
            'Пусть 2027 год принесёт мир, лёгкость на душе и много хороших новостей. Береги себя, отдыхай чаще и помни, что я всегда рядом. Крепко обнимаю!',
          ],
          formal: [
            'Пусть 2027 год будет мирным, светлым и добрым для вас и всей семьи. Желаю крепкого здоровья, душевного спокойствия, тепла в доме и побольше радостных встреч.',
            'От всей души поздравляю с Новым 2027 годом! Пусть в доме всегда царят уют и согласие, близкие будут здоровы, а новый год принесёт только хорошие вести.',
          ],
        },
        ua: {
          informal: [
            'Бажаю тобі міцного здоров’я й мирного року. Хай усі наші рідні будуть у безпеці. Дуже хочу, щоб ми частіше збиралися за одним столом. Обіймаю!',
            'Хай удома завжди буде тепло й затишно. Бажаю тобі спокійних ночей і добрих новин зранку. Дуже тебе люблю!',
            'Хочу, щоб у 2027 році ми частіше бачилися й довше розмовляли за чаєм. Бережи себе й пам’ятай, що я завжди поруч. Міцно обіймаю!',
          ],
          formal: [
            'Бажаю вам і всій нашій родині миру та міцного здоров’я. Нехай у домі буде тепло, а за святковим столом зберуться всі, за ким ви скучили.',
            'Дякую вам за турботу й підтримку. Хай у новому році рідні частіше тішать вас добрими звістками, а вдома завжди лунає сміх.',
            'Найбільше хочу, щоб усі ми були в безпеці й могли частіше бачитися. Бажаю вам тихих вечорів, спокою на душі й багато теплих обіймів.',
          ],
        },
        en: {
          informal: [
            'Wishing you a peaceful, warm, and healthy 2027. May the coming year bring quiet joy, cozy evenings together, and plenty of reasons to smile. Sending a big hug!',
            'Happy New Year! Hoping 2027 treats you gently, keeps everyone healthy and safe, and brings lots of bright moments at home. Grateful for you every day.',
          ],
          formal: [
            'Wishing you and your family a peaceful, healthy, and joyful 2027. May the new year bring warmth at home and wonderful moments together.',
          ],
        },
      },
      friends: {
        ru: {
          informal: [
            'Пусть 2027-й будет бодрым, интересным и без лишней суеты. Желаю классных поездок, сильных идей, надёжных людей рядом и побольше вечеров, которые захочется вспоминать!',
            'С Новым 2027 годом! Пусть всё задуманное складывается легко, энергии хватает и на большие дела, и на нормальный отдых, а хороших поводов встретиться в этом году будет ещё больше.',
            'Желаю, чтобы 2027-й приятно удивил — новыми впечатлениями, спокойной головой и крутыми результатами во всём, за что возьмёшься. Увидимся в новом году!',
          ],
          formal: [
            'С Новым 2027 годом! Пусть в новом году будет больше поводов для радости, ярких встреч, интересных проектов и спокойного, качественного отдыха.',
          ],
        },
        ua: {
          informal: [
            'Бажаю тобі мирного року, цікавих подорожей і вечорів, які ми потім ще довго згадуватимемо зі сміхом. У 2027-му зустрічаймося частіше!',
            'Хай у тебе вистачає сил на сміливі задуми й часу на відпочинок. А ще бажаю, щоб ми нарешті вибралися разом туди, куди давно збиралися.',
            'Дякую, що ти поруч. Нехай у новому році здійсниться те, про що ти давно мрієш. З нетерпінням чекаю на твоє «У мене вийшло!»',
          ],
          formal: [
            'Бажаю вам миру й добрих новин. Нехай у 2027 році в нас буде більше нагод зустрітися, поговорити про все на світі й разом посміятися.',
            'Хай новий рік подарує вам мандрівку, про яку ви давно мріяли. Бажаю здоров’я, легкої дороги й чудової компанії!',
            'Дякую вам за дружбу й теплі розмови. Бажаю, щоб у новому році поруч із вами завжди були люди, з якими можна бути собою.',
          ],
        },
        en: {
          informal: [
            'Here is to an exciting, grounded, and genuinely fun 2027! Wishing you great trips, bold ideas, good company, and plenty of nights worth remembering.',
            'Happy New Year 2027! Hope everything you are building clicks into place smoothly, with enough energy for big goals and real time to unwind.',
          ],
          formal: [
            'Wishing you a joyful, inspiring 2027 filled with great memories, good health, and exciting new chapters ahead.',
          ],
        },
      },
      clients: {
        ru: {
          formal: [
            'Спасибо за доверие и отличную совместную работу в уходящем году. Пусть 2027-й принесёт вашей команде стабильный рост, сильные решения и спокойный, предсказуемый ритм без авралов.',
            'Поздравляю с Новым 2027 годом! Желаю масштабных проектов, чётких результатов, надёжных партнёров рядом и побольше времени на отдых в эти праздничные дни.',
            'Благодарю за партнёрство в 2026-м — было здорово решать задачи вместе. Пусть в 2027 году все ключевые планы реализуются точно в срок, а бизнес уверенно растёт.',
          ],
          informal: [
            'Спасибо за крутой совместный год и доверие! Пусть 2027-й принесёт сильный рост, ясные решения, крутые запуски и поменьше авралов. Рад работать вместе!',
            'С Новым 2027 годом! Желаю классных результатов, смелых проектов и хорошего отдыха на праздниках — в новом году сделаем ещё мощнее.',
          ],
        },
        ua: {
          formal: [
            'Дякую вам за довіру й спільну роботу. Бажаю вам і вашій команді мирного року, надійних партнерів і проєктів, якими ви пишатиметеся.',
            'Бажаю вам здоров’я, а вашим близьким — безпеки. Нехай свята дадуть змогу відпочити з рідними, а новий рік принесе цікаві пропозиції та вдалі рішення.',
            'Дякую за співпрацю у 2026 році. Ціную вашу відкритість і готовність разом шукати рішення. Нехай у новому році вдасться втілити найважливіші для вас задуми.',
          ],
          informal: [
            'Дякую тобі за довіру! Бажаю мирного року й успішних запусків. Хай у твоїй команді буде менше авралів і більше приводів святкувати разом.',
            'Бажаю тобі добре відпочити на свята й провести час із близькими. Хай у 2027 році вдасться розпочати той проєкт, про який ти давно мрієш.',
            'Мені приємно працювати з тобою. Дякую, що ділишся ідеями й відверто говориш про важливе. Бажаю тобі сміливих рішень і надійних людей поруч!',
          ],
        },
        en: {
          formal: [
            'Thank you for your trust and great collaboration this past year. Wishing you and your team steady growth, smart launches, and a calm, rewarding 2027.',
            'Happy New Year 2027! Wishing you strong results, smooth execution on every ambitious goal, and a well-deserved break over the holidays.',
            'It has been a pleasure building and solving real problems together in 2026. Wishing you a prosperous, focused, and peaceful 2027 ahead.',
          ],
          informal: [
            'Thanks for a great year of working together! Wishing you bold launches, steady wins, and real time to recharge heading into 2027.',
          ],
        },
      },
    },
  },
};

export const DEFAULT_HOLIDAY_ID = 'ny27';

export function getHoliday(id) {
  return HOLIDAYS[id] || HOLIDAYS[DEFAULT_HOLIDAY_ID];
}

export function getRoleMeta(roleId) {
  return ROLES.find((r) => r.id === roleId || r.short === roleId) || ROLES[1];
}

export function getTemplateList(holidayId, roleId, lang, formal) {
  const hol = getHoliday(holidayId);
  const roleBlock = hol.templates[roleId] || hol.templates.friends;
  const langBlock = roleBlock[lang] || roleBlock.ru;
  const key = formal ? 'formal' : 'informal';
  return langBlock[key] || langBlock.informal || langBlock.formal || [];
}

export function getDefaultSignature(holidayId, roleId, lang) {
  const hol = getHoliday(holidayId);
  const roleSig = hol.signatures[roleId] || hol.signatures.friends;
  return roleSig[lang] || roleSig.ru;
}
