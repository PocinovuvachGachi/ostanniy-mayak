# Збереження аудиту P4.7.10

Знімки створені штатним `save()` у `tests/sim/secrets.js`. Для відтворення з каталогу проєкту після збірки:

```sh
TZ=UTC SEED=1 SIMSECRETS=early SIMSAVES=1 node tests/sim/pace.js active 1800
TZ=UTC SEED=1 SIMSECRETS=late SIMHOME=1 SIMSAVES=1 node tests/sim/pace.js active 1800
```

Рядки `AUDITSAVE <назва> <JSON>` містять вміст збережень. Ім’я знімка відповідає назві рядка, крім `late`, який є `explored` пізнього маршруту. Розпакований JSON — звичайний формат localStorage гри. Стан використовується лише для перевірки відновлення й інтерфейсу. Досяжність окремо перевіряється в `tests/logic/p4710.js` від нової гри.
