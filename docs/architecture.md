# Архитектура проекта

## Структура файлов

```text
index.html                  # Страница открытки для получателя (/)
create/index.html           # Русскоязычный конструктор персональных ссылок (/create/)
assets/
  css/
    card.css                # Стили открытки (100dvh, стекло, анимация входа)
    create.css              # Стили конструктора (2 колонки + мобильный адаптив)
  js/
    holidays.js             # Реестр праздников, ролей, языков и шаблонов поздравлений
    codec.js                # Компактное base64url-кодирование/декодирование (?c=...)
    bells-audio.js          # Web Audio FM+модальный синтезатор колокольчиков и 5 мелодий
    tree-scene.js           # Полноценная WebGL 3D-сцена ёлки (Three.js, PBR, подарки, 3D-салюты)
    card-app.js             # Контроллер страницы открытки
    create-app.js           # Контроллер конструктора ссылок и localStorage-истории
  vendor/
    three.module.min.js     # Локальный Three.js v0.170 (MIT) без внешних CDN
  img/
    favicon.svg             # Иконка сайта
    og-newyear-2027.png     # Open Graph обложка 1200x630 для превью в мессенджерах
CNAME                       # Кастомный домен newyear.romanbilousov.com для GitHub Pages
.nojekyll                   # Отключает обработку Jekyll на GitHub Pages
```

## Как добавить новый праздник в будущем

1. Добавить объект нового праздника в `HOLIDAYS` внутри `assets/js/holidays.js` (уникальный короткий `id`, например `'bday'` или `'march8'`, `labelRu`, `ui` на `ru`/`ua`/`en`, `templates` по ролям, `signatures`, `defaults`).
2. При необходимости новой визуальной сцены (например, 3D ASCII-букет, сердце или фейерверк) — добавить модуль в `assets/js/` с тем же интерфейсом (`applyPreset`, `ignite`, `pulseBeat`, `spawnSparkBurst`, `setVerticalBias`) и выбрать его по `hol.scene` в `card-app.js`.
3. Конструктор `/create/` и кодек `codec.js` подхватят новый праздник автоматически — существующие ссылки на Новый год 2027 продолжат работать без изменений.
