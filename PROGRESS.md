# PROGRESS.md

Журнал прогресса проекта.

## Текущий статус

- **Текущий этап:** Этап 7 — UI приложения и финальное E2E/UI тестирование (завершён); переименование приложения и релизного APK в `CifraVidget` (2026-12-21)
- **Текущая задача:** переименование приложения/виджета и релизного APK в `CifraVidget` (TDD)
- **Статус:** все unit-тесты зелёные (60 suites, 323/323: 320 прежних + 3 новых), `tsc --noEmit` без ошибок; собран release APK (`android/app/build/outputs/apk/release/CifraVidget.apk`, 76M, `application-label: CifraVidget`)
- **Ограничения проверки:** проверка на реальном устройстве Realme C53 в этой сессии не выполнялась (устройство не подключено); нативные изменения проверены сборкой release APK и contract-тестами

## Следующий шаг

Показать пользователю список изменённых файлов и после подтверждения сделать коммит переименования в `CifraVidget`.

## История изменений

### 2026-12-15 — Создание проектной документации (планирование)

**Что сделано:**
- Созданы управляющие файлы проекта: `AGENTS.md`, `SPEC.md`, `PLAN.md`, `PROGRESS.md`.
- Зафиксированы правила работы (TDD, поэтапная разработка, запреты, процесс коммитов).
- Зафиксированы продуктовые/технические требования к приложению и Android-виджету.
- Составлен поэтапный план с зависимостями, проверками и списком независимых задач.

**Технические решения (на этапе планирования):**
- Стек подтверждён: TypeScript, React Native + Expo (Development Build), `expo-widgets`, `expo-sqlite`, `react-native-webview`, Jest, Maestro + Android Emulator + ADB.
- Бизнес-логика расписания будет выделена в чистый модуль `Schedule Core` (TDD-first), отдельно от UI/Android API.
- Для парсинга сайта будут использоваться сохранённые реальные фикстуры ответов сервера.
- Обновления виджета планируются через точные `AlarmManager`-триггеры на границы пар/перемен + периодическая фоновая синхронизация (15–30 мин).

**Проверки:**
- Тесты/сборка не запускались (изменения только в документации, код проекта ещё не инициализирован).

**Блокеры / риски:**
- Не проверено наличие Android SDK/Emulator/ADB и корректность окружения Ubuntu (задача 1.1).
- Не исследован реальный AJAX-поток сайта `j.zifra42.ru/dist/` (задача 5.1, но лучше выявить риски заранее).

### 2026-12-15 — Этап 1.1: проверка окружения Ubuntu (Android toolchain)

**Что сделано:**
- Проверены версии/наличие инструментов: Node.js, npm/npx, Java/Javac, Android SDK/ADB/Emulator/AVD.
- Проверено подключение ADB к устройствам.
- Зафиксирован риск пути проекта (кириллица + пробел): `/home/ermak/Рабочий стол/MyVidget`.

**Команды проверки (выполнены):**
- `node -v && npm -v && java -version`
- `echo $ANDROID_HOME $ANDROID_SDK_ROOT; command -v adb emulator sdkmanager avdmanager`
- `adb version`
- `adb devices -l`
- `java -version`, `javac -version`, `echo $JAVA_HOME`
- `emulator -list-avds`
- `ls /home/ermak/Android/Sdk/platform-tools /home/ermak/Android/Sdk/platforms /home/ermak/Android/Sdk/build-tools`

**Результаты окружения:**
- Node.js: `v22.22.1` (установлен, `/usr/bin/node`).
- npm: **не найден** (`npm: command not found`), `npx` также не найден в PATH.
- Java: OpenJDK `17.0.21.1` (runtime + `javac 17.0.21.1`), `JAVA_HOME` не задан.
- Android SDK: найден в `/home/ermak/Android/Sdk` (`ANDROID_HOME` задан, `ANDROID_SDK_ROOT` пустой).
- ADB: `Android Debug Bridge version 1.0.41` (`/home/ermak/Android/Sdk/platform-tools/adb`), работает.
- Emulator: бинарник найден (`/home/ermak/Android/Sdk/emulator/emulator`).
- AVD: найден `Medium_Phone_API_37.0`.
- `adb devices -l`: подключённых устройств/эмуляторов нет (`List of devices attached` пуст).
- SDK компоненты (выборочно): `platform-tools`, `platforms/android-37.0`, `build-tools/36.0.0`.

**Технические решения / выводы:**
- Android toolchain частично готов (SDK/adb/emulator/AVD/Java есть), но для Expo/React Native шага 1.2 критично отсутствует `npm` (и `npx`).
- Эмулятор не запущен сейчас — это не блокер самой проверки, но потребуется для сборки/запуска на следующих шагах.

**Блокеры / риски:**
- **Блокер для 1.2 (на момент проверки):** отсутствовал `npm`/`npx` в PATH.
- **Риск пути:** исходный путь содержал кириллицу и пробел (`/home/ermak/Рабочий стол/MyVidget`). На этапах `npm install`/Android build возможны проблемы с инструментами/скриптами.
- `JAVA_HOME` не был настроен (могло мешать Gradle/Android сборке).

**Что дальше (на тот момент):**
- Устранить блокер `npm`/`npx`, подтвердить перенос в ASCII-путь, затем начать 1.2.

### 2026-12-15 — Этап 1.1: блокер устранён, проект перенесён

**Что сделано:**
- Пользователь установил `npm` и `npx`, настроил `JAVA_HOME`.
- Проект перенесён в чистый ASCII-путь без пробелов: `/home/ermak/projects/MyVidget`.
- Актуализирован статус задачи 1.1 в `PROGRESS.md`.

**Актуальное окружение (проверено):**
- Путь проекта: `/home/ermak/projects/MyVidget`
- Node.js: `v22.22.1`
- npm: `10.9.2` (`/home/ermak/.npm-global/bin/npm`)
- npx: `10.9.2` (`/home/ermak/.npm-global/bin/npx`)
- Java: OpenJDK `17.0.21.1`
- javac: `17.0.21.1`
- `JAVA_HOME`: `/usr/lib/jvm/java-17-openjdk-amd64`
- Android SDK/ADB/Emulator/AVD: ранее подтверждены (см. запись выше), повторная проверка AVD/устройств не выполнялась в этой сессии.

**Технические решения / выводы:**
- Блокер старта 1.2 снят: пакетный менеджер и Java-переменная окружения доступны.
- Риск кириллицы/пробелов в пути проекта устранён переносом в ASCII-путь.

**Проверки:**
- Выполнены команды проверки версий/путей (`pwd`, `which npm/npx`, `npm --version`, `npx --version`, проверка `JAVA_HOME` и наличия `java` в JDK).

**Блокеры / риски:**
- Остаётся операционный риск: `adb devices` в прошлой проверке не показывал запущенных устройств (эмулятор не запущен). Это не блокирует 1.2/1.3, но понадобится для 1.4+ и сборки/запуска Android.

**Что дальше:**
- Начать 1.2: инициализировать Expo TypeScript проект в текущем репозитории, не затерев `AGENTS.md/SPEC.md/PLAN.md/PROGRESS.md`.

### 2026-12-15 — Этап 1.2: инициализация Expo + TypeScript

**Что сделано:**
- В текущем репозитории создан каркас Expo SDK 58 на шаблоне `blank-typescript` (`/tmp/opencode/expo-init` как промежуточная директория), без затирания управляющих документов.
- Добавлены `package.json`, `app.json`, `tsconfig.json`, `index.ts`, `App.tsx`, `assets/`, `.gitignore`, каталог `src/`.
- Имя проекта: `myvidget`; slug `myvidget`; отображаемое имя `MyVidget`; `userInterfaceStyle: automatic`; Android package `com.myvidget.app`.
- Скрипты `package.json`: `start`, `android`, `ios`, `web`, `test`, `test:watch`.
- `npm install` выполнен успешно (642 пакета; 22 moderate-уязвимости от transitive deps — в работу не вмешивались).

**Проверки:**
- `node -v` → `v22.22.1`; `npx expo --version` → `58.1.25`.
- `npx tsc --noEmit` — без ошибок.
- `npx expo start --port 8081` — Metro успешно стартовал, servidor на `http://localhost:8081` (smoke, остановлен по таймауту).

**Технические решения:**
- Expo-конфигурация задана через `app.json` (без `app.config.ts` на этом этапе).
- Базовый TypeScript строгий (`expo/tsconfig.base` + `strict: true`).
- Хост-зависимости не добавлялись сверх шаблона, чтобы не выходить за рамки задачи 1.2.

**Блокеры / риски:**
- `npm audit` сообщает о 22 moderate-уязвимостях в транзитивных зависимостях Expo SDK 58; не блокируют инициализацию, требуют отдельной оценки (не автоматического `audit fix --force`).
- `./android` ещё не создан: Gradle-сборка появится после `expo run:android`/`expo prebuild` (Этап 4).

### 2026-12-15 — Этап 1.3: Jest (TDD smoke)

**Что сделано (red → green):**
- RED: добавлен `src/smoke.test.ts`, проверяющий `EXPO_PROJECT_NAME === 'MyVidget'`; `npm test` упал (отсутствует `./config`, а также не подключены типы Jest).
- GREEN: добавлены `src/config.ts`, `jest.config.js` (`preset: ts-jest`, `testEnvironment: node`, `roots: src`), в `tsconfig.json` подключены `types: ["jest", "node"]`.
- Локальные dev-зависимости: `jest@29`, `ts-jest@29`, `@types/jest@29`.
- `package.json`: `test: jest --runInBand`, `test:watch: jest --watch`.

**Проверки:**
- `npm test`: 1 suite, 1 test — PASS.
- `npx tsc --noEmit` — без ошибок (включая тесты).

**Технические решения:**
- Для чистых unit-тестов выбран `ts-jest` + `testEnvironment: node` без Expo/RN-пресета; это соответствует архитектуре `Schedule Core` без UI/Android API.
- Тесты размещаются в `src/**/*.test.ts`.

### 2026-12-15 — Этап 1.4: сверка команд запуска

**Что сделано:**
- Обновлён раздел «Команды проекта» в `AGENTS.md`: удалена пометка «проект не инициализирован», добавлены `npm start` / `npm run android`, уточнён вызов Jest (`npm test` уже с `--runInBand`), отмечено отсутствие `./android` до первого prebuild/run.

**Проверки:**
- Команды сверены с фактическими скриптами `package.json`.
- Полный прогон: `npm test` — PASS; `npx tsc --noEmit` — без ошибок; `npx expo start` — стартует.

**Блокеры / риски:**
- Android-сборка (`npx expo run:android --variant debug`, `cd android && ./gradlew assembleDebug`) не запускалась: это задачи Этапа 4; требуется запущенный эмулятор/устройство. E2E/Maestro — после Этапа 7.

**Что дальше:**
- Перейти к Этапу 2, задача 2.1: доменные типы (`Lesson`, `DaySchedule`, `WeekSchedule`, `WidgetState`) и фикстуры по сценариям `SPEC.md`.

### 2026-12-15 — Коммит Этапа 1

- Сделан коммит `c6bb656` (`Initialize Expo TypeScript project with Jest (Stage 1)`) после подтверждения пользователем.
- В коммит вошли все файлы каркаса Expo/Jest и обновлённая документация этапа 1.

### 2026-12-15 — Этап 2.1: доменные типы и фикстуры (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен тест `src/__fixtures__/schedule.fixtures.test.ts` по сценариям `SPEC.md` 6.1 (неделя с 4 парами + перемена, пустой день, подгруппа/дистанционная пара, пустая неделя для offline). `npm test -- src/__fixtures__/schedule.fixtures.test.ts` упал: отсутствует модуль фикстур.
- GREEN: добавлены:
  - `src/domain/schedule.ts`: типы `Lesson`, `DaySchedule`, `WeekSchedule`, `LessonState`, `WidgetLessonCard`, `WidgetState` (без привязки к UI/Android, без хардкода длительностей — SPEC.md 3.4/5.2).
  - `src/__fixtures__/schedule.fixtures.ts`: `weekWithLessonsAndEmptyDayFixture`, `emptyWeekFixture`.
- Полный прогон `npm test`: 2 suites, 3 tests — PASS. `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Время в домене — строка из источника/фикстуры (`HH:mm` в текущих фикстурах), бизнес-логика не навязывает длительности пар/перемен.
- `WidgetState` описан в домене, но конкретные строки/форматирование будут реализованы в 2.4; базовый каркас добавлен заранее, чтобы не переписывать типы позже.
- Реальные ответы сайта ещё не собраны (5.1/5.3): текущие фикстуры синтетические и будут заменены/дополнены обезличенными реальными.

**Блокеры / риски:**
- Нет блокеров для 2.2. Для 2.4/2.5 может потребоваться уточнение формата дат из реального источника (сейчас ISO `YYYY-MM-DD`).

**Что дальше:**
- 2.2: TDD-тесты и реализация `Schedule Core` resolver'а состояния на момент `now`.

### 2026-12-15 — Этап 2.2: Schedule Core resolver (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен `src/domain/scheduleCore.test.ts` с 6 сценариями из `SPEC.md` 4.1/6.1: идёт 1-я пара, перемена после 1-й, последняя пара, конец дня, день без пар, дата вне загруженной недели. Тест упал (нет `scheduleCore.ts`).
- GREEN: добавлен `src/domain/scheduleCore.ts` с чистой функцией `resolveScheduleState(week, nowIso)`.
- Полный прогон: 3 suites, 9 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Состояния: `lesson`, `break`, `day-finished`, `day-off`; card states: `empty`, `past`, `current`, `next`.
- Время берётся из доменных данных (`lesson.start/end`) и переданного `now`; нет хардкода длительностей (SPEC.md 3.4).
- Дата определяется из префикса ISO-строки `nowIso.slice(0, 10)`, время — локальные часы/минуты `Date`, чтобы не зависеть от UTC-сдвига хоста (проверено: в окружении `+07`, naive ISO без `Z` парсится в локальное время).
- `nextSchoolDay` выбирается как первый день с непустыми парами после текущей даты; при выходе за границы недели — `undefined`.
- Верхняя карточка при текущей паре — предыдущая (`mon-3` для `mon-4`), что соответствует SPEC.md 4.1.2. Ожидание в новом тесте было исправлено с явного разрешения пользователя (ошибка в только что созданном тесте).

**Блокеры / риски:**
- Поведение при разных таймзонах/ISO со смещением (`Z`, `+03:00`) пока не тестировалось; сейчас тесты используют naive локальные ISO-строки.
- Начало дня до первой пары классифицируется как `day-off` с пустыми карточками; отдельный сценарий «до начала занятий» в SPEC.md не описан.

**Что дальше:**
- 2.3: выделить/проверить селектор 3 карточек для всех кейсов SPEC.md 4.1.2 и добавить тесты на пустые соседние карточки.

### 2026-12-16 — Этап 2.3: селектор контекстной ленты (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен `src/domain/contextCards.test.ts` с 12 кейсами по `SPEC.md` 4.1.2 (1-я/2-я/средняя/последняя пара, перемены после 1-й/перед 1-й/перед последней, конец дня, день выходной, одиночная пара, пустой день). Тест упал: отсутствует `./contextCards`.
- GREEN: добавлен `src/domain/contextCards.ts` с чистой функцией `selectContextCards(lessons, context)` и типом `CardContext`; `scheduleCore.ts` переведён на этот селектор (дублирование логики карточек удалено).
- Полный прогон: 4 suites, 21 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Селектор полностью детерминирован и не знает о UI/Android: вход — массив пар + контекст (`lesson`/`break`/`day-finished`/`day-off`), выход — ровно 3 карточки.
- Отсутствующая соседняя пара превращается в явную карточку `empty`, а не в `past`/`next` без данных — layout не ломается (SPEC.md 4.1.2).
- Перемена без следующей пары безопасно падает на `day-finished`-контекст (защита от невалидного индекса).
- `resolveScheduleState` сохранил прежние результаты для всех тестов 2.2: рефакторинг не изменил поведение.

**Блокеры / риски:**
- Нет. Отдельный сценарий «до начала занятий» по-прежнему не специфицирован (сейчас = `day-off`).

**Что дальше:**
- 2.4: TDD-утилиты обратного отсчёта и человекочитаемого форматирования времени.

### 2026-12-16 — Этап 2.4: обратный отсчёт и форматирование (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен `src/domain/timing.test.ts` (22 теста): минуты до конца пары/до следующей пары, границы 0 и точного совпадения, русское склонение (0/1/2/4/5/11/21/22/29/44/75), форматы интервалов и интеграция с `resolveScheduleState`. Тест упал: отсутствует `./timing`.
- GREEN: добавлен `src/domain/timing.ts` с чистыми функциями `remainingMinutes`, `minutesUntil`, `pluralizeMinutes`, `formatCountdown`, `formatTimeRange`, `formatBreakRange`.
- Интеграция: `resolveScheduleState` теперь заполняет `subtitle` (интервал пары/перемены) и `countdown` для состояний `lesson`/`break`; для `day-finished`/`day-off` отсчёт остаётся `undefined`.
- Полный прогон: 5 suites, 43 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Минуты считаются из времени в данных (`lesson.start/end`) и локальных часов `new Date(nowIso)`, как и в 2.2 — без UTC-сдвига и без хардкода длительностей (SPEC.md 3.4).
- Отрицательные значения обрезаются в 0 (пары уже закончились/начались).
- Склонение реализовано через остатки `% 100` и `% 10` (корректно для 11–14, 21, 22 и т.д.); строки countdown формата `N минута/минуты/минут до конца|до следующей пары`.
- Интервалы форматируются строками из источника (`HH:mm - HH:mm`), без пересчёта.

**Блокеры / риски:**
- Форматирование даты следующего учебного дня ещё не определено — это задача 2.5/реализация виджета.
- ISO со смещением (`Z`, `+03:00`) по-прежнему не покрыто тестами; используются naive локальные строки.

**Что дальше:**
- 2.5: выделить `selectNextSchoolDay` и покрыть тестами пустые дни/края недели.

### 2026-12-16 — Этап 2.5: ближайший следующий учебный день (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен `src/domain/nextSchoolDay.test.ts` с 10 кейсами (пропуск пустого дня, конец недели, дата до начала недели, пустая неделя, все дни пустые, независимость от порядка дней, интеграция с `resolveScheduleState` для `day-finished`/`day-off`). Тест упал: отсутствует `./nextSchoolDay`.
- GREEN: добавлен `src/domain/nextSchoolDay.ts` с чистой функцией `selectNextSchoolDay(week, nowIso)`; приватный `findNextSchoolDay` удалён из `scheduleCore.ts`, вызов заменён на селектор.
- Полный прогон: 6 suites, 53 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Селектор фильтрует дни с датой строго позже текущей и непустыми парами, затем сортирует по ISO-дате (`localeCompare`) — результат не зависит от порядка дней в исходных данных.
- Дата сравнивается как строка `YYYY-MM-DD` из `nowIso`, без привязки к таймзоне (консистентно с 2.2/2.4).
- Для состояния «день окончен/выходной» `WidgetState.nextSchoolDay` — это весь `DaySchedule` из фикстуры/источника, без форматирования на уровне ядра.

**Блокеры / риски:**
- Формат показа следующего дня (дата/первая пара) будет уточняться на этапе реализации виджета (4.x) — ядро отдаёт структуру данных.

### 2026-12-16 — Этап 2: финальная проверка

**Проверки:**
- `npm test`: 6 suites, 53 tests — PASS.
- `npx tsc --noEmit`: без ошибок.
- Все задачи `PLAN.md` 2.1–2.5 отмечены выполненными.

**Итог архитектуры `Schedule Core` (SPEC.md 5.2):**
- `src/domain/schedule.ts` — доменные типы без UI/Android-зависимостей.
- `src/domain/scheduleCore.ts` — детерминированный `resolveScheduleState(week, nowIso)`.
- `src/domain/contextCards.ts` — селектор ленты из 3 карточек.
- `src/domain/timing.ts` — минуты/склонение/форматирование интервалов.
- `src/domain/nextSchoolDay.ts` — селектор следующего учебного дня.
- `src/__fixtures__/schedule.fixtures.ts` — синтетические фикстуры (до появления реальных ответов сайта из 5.1/5.3).

**Блокеры / риски Этапа 2:**
- Реальные фикстуры сайта ещё не собраны (задача 5.1); сценарии и форматы времени базируются на синтетических данных.
- ISO со смещением (`Z`, `+03:00`) и сценарий «до начала занятий» не покрыты; при необходимости будут добавлены отдельными тестами с разрешения пользователя.

**Что дальше:**
- Коммит Этапа 2 после подтверждения пользователем, затем Этап 3 (SQLite/репозитории).

### 2026-12-16 — Коммит Этапа 2

- Сделан коммит `36b401c` (`Implement Schedule Core with TDD (Stage 2)`) после подтверждения пользователем.
- В коммит вошли 13 файлов: доменные типы, `Schedule Core`, селекторы, утилиты тайминга и фикстуры с тестами, а также обновлённые `PLAN.md`/`PROGRESS.md`.

### 2026-12-16 — Этап 3.1: схема SQLite (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен `src/storage/schema.test.ts` (7 тестов): версия схемы, 4 таблицы (`schedule_weeks`, `schedule_days`, `schedule_lessons`, `sync_metadata`), поля источника (`start_time`, `end_time`, `room`, `subgroup`, `format`), поля синхронизации, каскадные связи, индексы, ordered-инициализация. Тест упал: нет `./schema`.
- GREEN: добавлен `src/storage/schema.ts`: `SCHEMA_VERSION = 1`, `SCHEMA_STATEMENTS`, `initializeSchema(db)`.

**Спроектированная схема:**
- `schedule_weeks(week_start PK, week_end, updated_at)` — снимок недели.
- `schedule_days(id PK AUTOINCREMENT, week_start FK → schedule_weeks ON DELETE CASCADE, date, UNIQUE(week_start, date))`.
- `schedule_lessons(id PK, day_id FK → schedule_days ON DELETE CASCADE, position, subject, room, start_time, end_time, subgroup, format)` — все поля пар из источника, без вычисления длительностей.
- `sync_metadata(id PK CHECK(id=1), status, last_success_at, last_error, updated_at)` — одна строка статуса синхронизации.
- Индексы: `idx_schedule_days_week`, `idx_schedule_lessons_day`.

**Проверки:** 1 suite / 7 tests PASS; общий прогон после 3.1 — зелёный.

**Технические решения:** схема — в коде (без отдельного `.sql`-файла), прикладной интерфейс `SchemaExecutor` — минимальный (`execAsync`), что позволяет тестировать без нативного модуля.

### 2026-12-16 — Этап 3.2: репозиторий расписания (TDD)

**Что сделано (RED → GREEN):**
- RED: `src/storage/scheduleRepository.test.ts` (6 тестов) на `InMemoryScheduleRepository`: пустое хранилище, сохранение/чтение, замена существующей недели, выбор новой недели как latest, защита от регресса, изоляция мутаций. Упал: нет модуля.
- GREEN: `src/storage/scheduleRepository.ts` — интерфейс `ScheduleRepository` + in-memory реализация с deep-copy.
- RED: `src/storage/sqliteScheduleRepository.test.ts` (8 тестов) на SQL-билдеры, маппер строк и SQLite-репозиторий с fake DB. Упал: нет модуля.
- GREEN: `src/storage/sqliteScheduleRepository.ts` — узкий интерфейс `SqliteDatabase`, `buildReplaceStatements`, `encodeLessonId`, `mapWeekRows`, `createSqliteScheduleRepository`.
- RED: `src/storage/sqliteDatabase.test.ts` (1 тест) с `jest.mock('expo-sqlite')` на открытие БД и инициализацию схемы. Упал: нет модуля.
- GREEN: `src/storage/sqliteDatabase.ts` — `openScheduleDatabase()` через `expo-sqlite` + `initializeSchema`.
- Зависимость установлена: `expo-sqlite@58.0.19` (`npx expo install expo-sqlite`, plugin `expo-sqlite` добавлен в `app.json`).

**Проверки:** 10 suites, 75 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Замена недели = upsert в `schedule_weeks` + `DELETE FROM schedule_days WHERE week_start = ?` (каскадно удаляются старые уроки) + вставка дней/уроков; `updated_at` передаётся параметром.
- ID урока в БД композитный `weekStart|date|lessonId`, при чтении декодируется обратно в доменный `Lesson.id`.
- Пустые дни сохраняются и возвращаются (`LEFT JOIN schedule_lessons`, строчки без урока превращаются в `lessons: []`).
- Платформенный слой завернут в узкий `SqliteDatabase` — unit-тесты работают с fake DB, без эмулятора.
- `expo-sqlite` — open-source зависимость из `SPEC.md`, платных/проприетарных пакетов не добавлялось.

**Блокеры / риски:**
- Реальная SQLite-сборка/запуск на Android не проверялись (Этап 4+); unit-тесты покрывают только SQL-генерацию, маппинг и вызовы адаптера.
- Транзакционность замены (`withTransactionAsync`) пока не реализована — последовательные `runAsync`; можно добавить на интеграции с нативной БД.
- `npm audit` по-прежнему сообщает о 22 moderate-уязвимостях транзитивных зависимостей Expo — не блокирует этап.

**Что дальше:**
- 3.3: тесты и реализация `SyncMetadataRepository` + offline-fallback сервиса.

### 2026-12-16 — Этап 3.3: статус синхронизации и офлайн (TDD)

**Что сделано (RED → GREEN):**
- RED: `src/storage/syncMetadataRepository.test.ts` (9 тестов): idle-старт, успех, ошибка с сохранением последнего успеха, очистка ошибки, маппинг SQLite-строки, upsert, чтение/запись через адаптер. Упал: нет модуля.
- GREEN: `src/storage/syncMetadataRepository.ts` — `SyncStatus`, `SyncMetadata`, `SyncMetadataRepository`, `InMemorySyncMetadataRepository`, `mapSyncRow`, `buildSyncUpsertStatement`, `createSqliteSyncMetadataRepository`.
- RED: `src/storage/offlineScheduleService.test.ts` (6 тестов): чтение кеша, пустое хранилище, успешный refresh, fallback при сетевой ошибке, fallback без кеша, не-Error исключение. Упал: нет модуля.
- GREEN: `src/storage/offlineScheduleService.ts` — `createOfflineScheduleService({ scheduleRepository, metadataRepository, fetchSchedule, now })` с методами `load()` и `refresh()`.

**Проверки:** 12 suites, 90 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Статусы: `idle` → `success`/`error`; при ошибке `lastSuccessAt` сохраняется, `updatedAt` обновляется, при последующем успехе `lastError` очищается.
- SQLite: одна строка `sync_metadata` с `id = 1` через upsert; и in-memory, и SQLite-репозитории реализуют одинаковый контракт.
- Offline-сервис полностью чистый: зависимости инъектируются (репозитории, `fetchSchedule`, `now`), поэтому тестируется без сети и нативного кода.
- При падении `fetchSchedule` данные в `ScheduleRepository` не перезаписываются; возвращается последний снимок + статус ошибки и `fromCache: true`.

**Блокеры / риски:**
- Источник `fetchSchedule` ещё не реализован (Этап 5); тесты используют фикстуры и управляемый фейк.
- Реальное поведение `expo-sqlite` на устройстве не проверялось — только контракты и SQL-генерация; интеграция в Этапе 4/5.

### 2026-12-16 — Этап 3: финальная проверка

**Проверки:**
- `npm test`: 12 suites, 90 tests — PASS.
- `npx tsc --noEmit`: без ошибок.
- Все задачи `PLAN.md` 3.1–3.3 отмечены выполненными.

**Итог архитектуры хранения (SPEC.md 5.2/3.3):**
- `src/storage/schema.ts` — версия и SQL схемы (`schedule_weeks`, `schedule_days`, `schedule_lessons`, `sync_metadata`) + `initializeSchema`.
- `src/storage/sqliteDatabase.ts` — открытие `expo-sqlite` БД `myvidget.db` и применение схемы.
- `src/storage/scheduleRepository.ts` — контракт + in-memory реализация (для тестов и будущих адаптеров).
- `src/storage/sqliteScheduleRepository.ts` — SQL-билдеры, маппинг строк, SQLite-репозиторий через узкий `SqliteDatabase`.
- `src/storage/syncMetadataRepository.ts` — статус синхронизации (память + SQLite).
- `src/storage/offlineScheduleService.ts` — чтение кеша и offline-fallback при ошибке синхронизации.

**Блокеры / риски Этапа 3:**
- Транзакции при замене недели не реализованы (последовательные `runAsync`); можно усилить при интеграции с нативной БД.
- `expo-sqlite` добавлен (`58.0.19`, config plugin); реальная сборка Android ещё не запускалась.

**Что дальше:**
- Коммит Этапа 3 после подтверждения пользователем, затем Этап 4 (`expo-widgets`, прототип виджета).

### 2026-12-16 — Коммит Этапа 3

- Сделан коммит (`Implement SQLite storage and offline repositories with TDD (Stage 3)`) после подтверждения пользователем.
- В коммит вошли `PLAN.md`, `PROGRESS.md`, `app.json`, `package.json`, `package-lock.json` и 12 файлов `src/storage/`.

### 2026-12-16 — Этап 4.3 (TDD): маппинг данных и пропсов виджета

**Что сделано (RED → GREEN):**
- RED: `src/widgets/widgetViewModel.test.ts` (6 тестов): пара/перемена/конец дня/выходной, подгруппа и дистанционная форма, сводка следующего учебного дня. Упал: нет модуля.
- GREEN: `src/widgets/widgetViewModel.ts` — чистый адаптер `buildScheduleWidgetProps(state)`: `Schedule Core` → сериализуемые пропсы (левая карточка + ровно 3 карточки ленты).
- RED: `src/widgets/widgetScenarios.test.ts` (8 тестов): 4 демо-состояния, типы/заголовки, initial props, countdown, реальный следующий учебный день. Упал: нет модуля.
- GREEN: `src/widgets/widgetScenarios.ts` — `WIDGET_SCENARIOS`, `buildScenarioProps(id)`, `initialWidgetProps` (моменты из фикстур, без хардкода правил расписания).
- RED: `src/widgets/widgetUpdater.test.ts` (2 теста): передача выбранного состояния в `updateSnapshot`, повторные переключения. Упал: нет модуля.
- GREEN: `src/widgets/widgetUpdater.ts` — `createWidgetUpdater(target)` с узким интерфейсом `WidgetUpdateTarget` (тестируется без нативного кода).

**Проверки:** 15 suites, 106 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения:**
- Пропсы виджета плоские (`statusTitle`, `statusDetail`, `countdown`, `nextDaySummary`, `cards[3]`), чтобы их можно было передать через `updateSnapshot` без доступа к доменным объектам в изолированном runtime виджета.
- Заголовок состояния берётся напрямую из `WidgetState.title`; для «выходного» используется `Учебный день окончен` по `SPEC.md` 4.1.1 (ожидание в новом тесте уточнено до написания кода).
- `initialWidgetProps` использует сценарий «Идёт пара», поэтому виджет отображает осмысленное состояние ещё до первого обновления из приложения.

### 2026-12-16 — Этап 4.1: подключение `expo-widgets` и нативная конфигурация

- Установлены open-source зависимости `expo-widgets@58.0.33` и `@expo/ui@58.1.2` (`npx expo install`, без проприетарных пакетов).
- `app.json`: добавлен config plugin `expo-widgets` с `enableAndroid: true`, виджетом `ScheduleWidget` (`displayName: Расписание`), размером 4×2 ячейки и `initialLayout: ./src/widgets/ScheduleWidget.tsx`.
- `npx expo prebuild --platform android` прошёл успешно; сгенерированы `ScheduleWidgetProvider.kt`, `schedule_widget_info.xml`, `expo_widgets.xml` и `expo-widgets-layout-registry.config.json`, receiver зарегистрирован в `AndroidManifest.xml`.
- Создан `src/widgets/ScheduleWidget.tsx`: layout на `@expo/ui/jetpack-compose` (левая карточка фокуса + правая колонка из 3 карточек), `'widget'` directive, все константы объявлены внутри функции, поддержка светлой/тёмной темы через `environment.colorScheme`.

### 2026-12-16 — Этап 4.2: верстка виджета по макету

- Левая карточка: метка состояния, заголовок, интервал времени, обратный отсчёт, сводка ближайшего учебного дня.
- Правая колонка: три карточки с меткой (`ПРОШЛАЯ`/`ТЕКУЩАЯ`/`СЛЕДУЮЩАЯ`/`НЕТ ПАРЫ`), предметом и деталями (`аудитория · подгруппа · формат`, интервал).
- Использованы только компоненты/модификаторы из поддерживаемого Android-подмножества `expo-widgets` (`Row`, `Column`, `Spacer`, `Text`, `background`, `padding`, `paddingAll`, `width`, `fillMaxSize`, `fillMaxHeight`).

### 2026-12-16 — Этап 4.3: ручное обновление тестовыми данными

- `App.tsx` заменён на прототип-экран: 4 кнопки сценариев из `WIDGET_SCENARIOS`, каждая вызывает `widgetUpdater.apply(id)` → `ScheduleWidget.updateSnapshot(...)`; экран respects системную тему.
- Прямое открытие сайта по нажатию на виджет (`SPEC.md` 4.1.3) в прототипе не реализовано — запланировано вместе с WebView/интеграцией (Этап 5).

**Блокеры / риски:**
- Визуальная проверка в эмуляторе и скриншоты ADB — выполнены (см. запись ниже).
- На Android доступен только `updateSnapshot` (таймлайны — iOS-only); точные будильники обновления по `SPEC.md` 5.1 будут реализованы в Этапе 7.

**Что дальше:**
- Завершить сборку/запуск в эмуляторе, проверить виджет скриншотами, затем коммит Этапа 4 после подтверждения пользователем.

### 2026-12-16 — Этап 4: проверка в Android Emulator (APK, виджет на экране, скриншоты)

**Что сделано (без пересборки Gradle и без запуска нового эмулятора):**
- Установлен уже собранный APK: `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` → `Success` (`applicationId=com.myvidget.app`, `versionName 0.1.0`, эмулятор `emulator-5554`).
- Виджет добавлен на главный экран через системный widget picker: long-press пустой области → `Widgets` → поиск `MyVidget` → раскрытие карточки `Расписание 4×2` → drag-and-drop на рабочий стол.
- Подтверждена привязка: `dumpsys appwidget` → `id=8`, `host=…nexuslauncher`, `provider=com.myvidget.app/com.myvidget.app.ScheduleWidgetProvider`.
- Прогнаны все 4 тестовых состояния (`updateSnapshot` из экрана-прототипа `App.tsx`) + тёмная тема; сняты скриншоты ADB.
- Полный прогон `npm test`: 15 suites / 106 tests — PASS; `npx tsc --noEmit` — без ошибок (код этапа не менялся, проверка контрольная).

**Результаты визуальной проверки (SPEC.md 4.1/6.2):**
- «Идёт пара»: `СЕЙЧАС / Математика / 09:00 - 10:30 / 75 минут до конца / 2026-12-18 · Физика · 09:00`; лента — `НЕТ ПАРЫ`, `ТЕКУЩАЯ Математика 101`, `СЛЕДУЮЩАЯ История 102`.
- «Идёт перемена»: `ПЕРЕМЕНА / 10:30 - 10:45 / 10 минут до следующей пары`; лента — `ПРОШЛАЯ Математика`, `СЛЕДУЮЩАЯ История`, `СЛЕДУЮЩАЯ Информатика`.
- «Учебный день окончен»: `Учебный день окончен` + сводка ближайшего учебного дня (`2026-12-18 · Физика · 09:00`); лента — последние пары дня (`Информатика`, `Английский язык`) и пустая карточка.
- «Выходной»: `Учебный день окончен` + та же сводка следующего учебного дня; лента — 3 карточки `НЕТ ПАРЫ` (layout не ломается).
- Тёмная тема: и экран приложения, и виджет переключаются на тёмную палитру (`environment.colorScheme`).
- Переключение состояний работает в обе стороны: кнопка прототипа → `ScheduleWidget.updateSnapshot(...)` → виджет на рабочем столе обновляется сразу.

**Скриншоты (ADB, `/tmp/opencode/widget-check/`):**
- `widget-01-lesson-light.png` — идёт пара (после установки, initial props).
- `widget-02-break-light.png` — перемена.
- `widget-03-day-finished-light.png` — учебный день окончен.
- `widget-04-day-off-light.png` — выходной.
- `widget-05-lesson-after-app-push.png` — возврат в состояние «пара» через кнопку прототипа.
- `widget-06-dark-check-before-update.png` / `widget-07-lesson-dark.png` — тёмная тема до/после принудительного обновления.
- `app-01-prototype-dark.png`, `app-02-prototype-light.png` — экран-прототип в тёмной/светлой теме.

**Технические решения / наблюдения окружения:**
- Debug-сборка без встроенного JS-бандла грузит JS только с Metro. Эмулятор не смог достучаться до хоста по `http://10.0.2.2:8081` (`isMetroRunning() = false`, затем `loadJSBundleFromAssets` → red screen). Решение без пересборки: `adb reverse tcp:8081 tcp:8081` + переопределение debug-хоста через SharedPreferences (`run-as com.myvidget.app`, ключ `debug_http_host = localhost:8081`) — после этого `isMetroRunning() = true` и приложение запускается с Metro.
- `expo-widgets` на Android собирает TSX-layout в готовый бандл `res/raw/expo_widgets_bundle.bundle`; props (состояние) приходят в рантайме через `updateSnapshot`. Поэтому правки `ScheduleWidget.tsx` (вёрстка) без Gradle-пересборки в установленном APK не видны — только props обновляются на лету.
- Виджет-провайдер и метаданные (`schedule_widget_info.xml`) корректны: 4×2, `updatePeriodMillis=0`, `resizeMode=both`.

**Визуальные отклонения (зафиксированы, требуют отдельной задачи + пересборки):**
- Правая колонка имеет фиксированную ширину 150 dp, левая — 130 dp: справа остаётся ~65 dp пустого фона, а «главная» левая карточка по факту уже правой колонки (SPEC.md 4.1).
- Колонка из 3 карточек не растянута по высоте — под третьей карточкой остаётся пустая зона (~40 dp).
- Между карточками ленты нет отступов: визуально они сливаются в один белый блок.
- В состоянии «перемена» нижние две карточки подписаны одинаково (`СЛЕДУЮЩАЯ`), хотя по SPEC.md 4.1.2 это «следующая» и «после следующей».
- В состоянии «конец дня» третья карточка пустая (`НЕТ ПАРЫ`), тогда как SPEC.md 4.1.2 предполагает сохранение последних пар дня.
- Тап по виджету пока ничего не открывает (SPEC.md 4.1.3) — задача 6.3.

**Блокеры / риски:**
- Любая правка вёрстки виджета в этой сессии потребовала бы повторной Gradle-сборки (`assembleDebug`), что не выполнялось по договорённости; поэтому отклонения выше только задокументированы.
- Для проверки сценариев виджета нужен запущенный Metro (debug-сборка), т.е. «чистый» просмотр виджета без ПК возможен только в release-сборке.

**Что дальше:**
- Коммит Этапа 4 после подтверждения пользователем, затем Этап 5.1 (исследование сетевого потока сайта).

### 2026-12-17 — Этап 4.5: левая карточка виджета (прогресс-бар, таймер, аудитория)

**Что сделано (RED → GREEN):**
- RED: добавлены тесты в `src/domain/timing.test.ts` (`progressRatio` на границах 0/0.5/1, наклон до/после интервала, нулевая длительность; `WidgetState.progress` для пары/перемены и отсутствие для конца дня/выходного) и в `src/widgets/widgetViewModel.test.ts` (`progress` и `roomLine` для пары и перемены, нулевой прогресс и пустая строка для конца дня/выходного). Тесты упали до реализации.
- GREEN: 
  - `src/domain/timing.ts`: чистая `progressRatio(start, end, nowIso)` с clamp в 0..1.
  - `src/domain/schedule.ts`: поле `progress?: number` в `WidgetState`.
  - `src/domain/scheduleCore.ts`: заполнение `progress` для состояний `lesson` и `break` по времени из данных.
  - `src/widgets/widgetViewModel.ts`: поля `progress` и `roomLine` в `ScheduleWidgetProps`; `roomLine` = `ауд. <room>` для пары и `след. ауд. <room>` для перемены.
  - `src/widgets/ScheduleWidget.tsx`: новая левая карточка — бейдж, крупный заголовок, время, `LinearProgressIndicator` (высота 8 dp, ширина 177 dp = внутренняя область 205 − 2×14, скругление 4), крупный акцентный таймер, крупная строка аудитории. Строка `Далее: ...` показывается только для `day-finished`/`day-off`; прогресс-бар — только для `lesson`/`break`.
- Полный прогон: 16 suites / 126 tests — PASS; `npx tsc --noEmit` — без ошибок.

**Технические решения / наблюдения:**
- Glance ограничивает `Column` 10 элементами: при 11 элементах лог `GlanceAppWidget: Truncated Column container from 11 to 10 elements` и последний элемент (аудитория) отбрасывался. Убрали отдельный `Spacer` перед аудиторией, заменив верхним `padding(0, 3, 0, 0)` у `Text` — теперь в активной карточке ровно 10 элементов, предупреждений нет.
- Gradle-задача `generateExpoWidgetsBundle`/`LayoutRegistry` у `expo-widgets` не отслеживает `src/widgets/ScheduleWidget.tsx` во входах; для гарантированной пересборки widget-бандла нужно удалять `node_modules/expo-widgets/android/build/generated/expo-widgets` перед `./gradlew assembleDebug`.
- Сборка: `./gradlew assembleDebug --max-workers=2` (Gradle JVM `-Xmx2048m`) — BUILD SUCCESSFUL; APK установлен через `adb install -r`.
- Debug-сборка для обновления snapshot и layout в prefs требует запущенный Metro + `adb reverse tcp:8081 tcp:8081` и нажатие кнопки сценария в `App.tsx`; после этого виджет на рабочем столе обновляется.

**Проверка скриншотами (эмулятор `emulator-5554`):**
- Пара: `СЕЙЧАС / Математика / 09:00 - 10:30`, синий прогресс-бар (~1/6), `75 минут до конца`, `ауд. 101`, без `Далее: ...` — `/tmp/opencode/task45-lesson-final.png`.
- Перемена: `ПЕРЕМЕНА / 10:30 - 10:45`, янтарный прогресс-бар (~1/3), `10 минут до следующей пары`, `след. ауд. 102`, без `Далее: ...` — `/tmp/opencode/task45-break-final.png`.
- Конец дня и выходной: прогресс-бара и аудитории нет, `Далее: 18.12 · Физика · 09:00` сохранено — `/tmp/opencode/task45-dayfinished-final.png`, `/tmp/opencode/task45-dayoff-final.png`.

**Блокеры / риски:**
- Нет. Ограничение Glance (не более 10 детей `Column`) стоит учитывать при дальнейших доработках левой карточки.

**Что дальше:**
- Коммит задачи 4.5 после подтверждения пользователем, затем Этап 5.1.

### 2026-12-17 — Этап 5: WebView-авторизация, парсер и синхронизация `j.zifra42.ru/dist/` (TDD)

**5.1 Исследование сетевого потока сайта:**
- Разобран Vite-бандл SPA `https://j.zifra42.ru/dist/` (сборка 2026-12-16): авторизация через cookie `PHPSESSID` (`HttpOnly`, `Secure`, `SameSite=Lax`), проверка сессии `GET ./api/auth/me.php`, вход `POST ./api/1c/auth.php`, выход `POST ./api/auth/logout.php`.
- Расписание: `POST ./api/1c/schedule.php` с JSON `{type:"group", group, date:"YYYY-MM-DD", fresh?:1}` (по одному дню, 7 запросов пн–вс); ответ — массив уроков или `{lessons:[...]}`, при ошибке `{error}`; поля урока `date`, `number`, `subject`, `teacher`, `room`, `subgroup`, `groupName`.
- Время звонков берётся из данных сайта (снимок `lesson-times.json`, 6 пар), а не вычисляется в коде.
- Без авторизации endpoint вернул реальный 401 `{"error":"Не авторизован"}` — сохранён в `src/__fixtures__/zifra/unauthorized.json`. Поскольку живые ответы расписания недоступны без сессии пользователя, `day-*.json` составлены по схеме полей из клиентского кода с обезличенными ФИО; после входа через WebView их можно заменить живыми обезличенными ответами. Документация — `src/__fixtures__/zifra/README.md`.

**5.2 WebView авторизации с сохранением cookies:**
- Установлен open-source `react-native-webview@14.0.1` (`npx expo install`).
- `src/auth/authSession.ts` — чистые хелперы: URL сайта/API, разбор `/auth/me.php` (authenticated/unauthenticated/offline, whitelist полей пользователя без пароля), детект истёкшей сессии (401 или текст ошибки).
- `src/auth/webViewBridge.ts` — мост: инжектит fetch внутри страницы с `credentials:"include"` (HttpOnly-cookie не покидает WebView), принимает JSON-сообщения обратно, поддерживает таймаут/отмену, ошибки сети.
- `src/auth/webViewTransport.ts` — адаптер моста к `ScheduleTransport`.
- `src/auth/AuthWebView.tsx` — экран WebView с `sharedCookiesEnabled`/`thirdPartyCookiesEnabled`/`domStorageEnabled`, проверкой сессии после загрузки и кнопкой закрытия; подключён в `App.tsx` кнопкой «Вход в расписание (WebView)». Из-за ошибки типов `react-native-webview@14` (`WebView<P = undefined>` даёт `never` в strict TS) компонент перетипизирован локальным `ComponentType` с ref-хэндлом.
- Cookies сохраняются штатным cookie-store WebView Android/iOS. Ручная проверка входа/перезапуска в эмуляторе не выполнялась (нужна пересборка APK с новым нативным модулем).

**5.3 TDD-парсер ответа расписания:**
- RED: `src/parser/scheduleParser.test.ts` (11 тестов) упал до реализации.
- GREEN: `src/parser/scheduleParser.ts` — `parseDayResponse`, `parseWeekResponses`, `ScheduleApiError`; поддержка массива и `{lessons}`, подгрупп (`"1"` → `"1 подгруппа"`, нечисловые метки сохраняются, пусто/0 = общая), дистанционного формата (`format`/`remote`/`distance`/`online`), пустых дней, времени из урока или слота (без хардкода), ошибок сервера и 401, детерминированных ID, сортировки по номеру пары.
- `src/parser/zifraLessonTimes.ts` — снимок времени пар из данных сайта.

**5.4 Интеграция fetch → parse → SQLite:**
- RED: `src/parser/zifraScheduleClient.test.ts`, `src/auth/webViewTransport.test.ts`, `src/sync/scheduleSyncService.test.ts` упали до реализации.
- GREEN:
  - `src/parser/zifraScheduleClient.ts` — 7 дневных POST-запросов на неделю, `SessionExpiredError`, читаемые ошибки HTTP.
  - `src/sync/scheduleSyncService.ts` — `currentWeekStart(now)` (понедельник ISO-недели) и `createZifraSyncService` поверх `createOfflineScheduleService` (fetch→parse→SQLite, статус синхронизации, офлайн-fallback).
- Интеграционный тест на stateful SQLite-заглушке проверяет сохранение недели, чтение офлайн, статус ошибки при обрыве сети и истёкшей сессии; распарсенная неделя проверена через `resolveScheduleState`.

**Проверки:**
- RED→GREEN по каждому модулю; полный `npm test`: 22 suites, 159/159 tests — PASS.
- `npx tsc --noEmit` — без ошибок.
- `PLAN.md` 5.1–5.4 отмечены выполненными.

**Блокеры / риски:**
- Живой авторизованный ответ `schedule.php` не снят (нужен вход пользователем); фикстуры расписания синтетические по фактической схеме, не содержат персональных данных.
- Ручная проверка WebView и сохранения сессии после перезапуска в эмуляторе требует пересборки APK (`react-native-webview` добавлен в нативные зависимости) и не выполнялась по договорённости.
- Если сервер отдаёт `subgroup`/`format` в иных значениях, парсер может потребовать уточнения по живому ответу.


### 2026-12-17 — Этап 6: фоновая синхронизация, точные будильники и обновление виджета из БД (TDD)

**Что сделано (RED → GREEN):**

- **6.1 Точные AlarmManager-триггеры:**
  - `src/widgets/widgetScheduler.ts` — чистые `computeWidgetTriggerTimes`/`buildWidgetTimeline`: границы начала/окончания пар и перемен из данных недели, уникальные сортированные будущие моменты, лимит 64; `widgetScheduler.test.ts` (6 тестов).
  - `src/widgets/widgetAlarmScheduler.ts` — адаптер `createWidgetAlarmScheduler` (отмена старых будильников, затем планирование timeline, пропуск schedule при пустом timeline); `widgetAlarmScheduler.test.ts` (4 теста).
  - `src/widgets/widgetAlarmBridge.ts` — сериализация timeline в JSON для нативного модуля; `widgetAlarmBridge.test.ts` (1 тест).
  - Локальный Expo-модуль `modules/widget-alarm`: `WidgetAlarmModule` (`scheduleTimeline`, `cancelAlarms`), `WidgetAlarmScheduler` (SharedPreferences `myvidget.widget_alarm`, точные `AlarmManager.setExactAndAllowWhileIdle` с fallback `setAndAllowWhileIdle`, уникальные PendingIntent по data URI, запись props в `expo.modules.widgets`/`__expo_widgets_ScheduleWidget_props` и broadcast обновления `ScheduleWidgetProvider`), `ScheduleAlarmReceiver`; манифест модуля объявляет `SCHEDULE_EXACT_ALARM` и неэкспортируемый receiver. Автолинковка проверена через `expo-modules-autolinking resolve --platform android`.

- **6.2 Периодическая фоновая синхронизация (15–30 мин):**
  - Установлены open-source `expo-background-task` и `expo-task-manager` через `npx expo install`; config plugin `expo-background-task` добавлен в `app.json`.
  - `src/sync/backgroundSync.ts` — раннер: refresh, затем всегда обновление виджета из кеша (офлайн не ломает отображение), статус success/error и fromCache/widgetUpdated; `backgroundSync.test.ts` (5 тестов).
  - `src/sync/backgroundSyncTask.ts` — `defineBackgroundSyncTask`/`registerBackgroundSync` с интервалом 15 мин (clamp 15–30), маппинг исходов в числовые `BackgroundTaskResult` для production; `backgroundSyncTask.test.ts` (3 теста) и `backgroundTaskProduction.test.ts` (2 теста).
  - `src/sync/fetchScheduleTransport.ts` — RN fetch-транспорт с `credentials: 'include'` (переиспользует cookie WebView через `ForwardingCookieHandler`/CookieManager), JSON/raw-ответы, читаемая ошибка `Нет связи с сервером`; `fetchScheduleTransport.test.ts` (3 теста).
  - `src/storage/settingsRepository.ts` — in-memory и SQLite-репозиторий группы (`app_settings`); `settingsRepository.test.ts` (2 теста).
  - `src/runtime/scheduleRuntime.ts` — оркестрация: загрузка кеша → пайплайн виджета, refresh по сохранённой группе, сохранение группы из `auth/me.php`, регистрация фоновой задачи; `scheduleRuntime.test.ts` (7 тестов).
  - `index.ts` — глобальное `TaskManager.defineTask` до `registerRootComponent`, headless-исполнитель вызывает runtime refresh.

- **6.3 Тап по виджету:**
  - `src/widgets/widgetTapAction.ts` — чистый резолвер (`in-app-webview`/`browser`, проверка URL `https://j.zifra42.ru/dist/`); `widgetTapAction.test.ts` (5 тестов).
  - `src/widgets/ScheduleWidget.tsx` — `openURL('https://j.zifra42.ru/dist/')` на корневом `Box` (URL внутри `'widget'`-функции для Hermes); `widgetOpenUrlLayout.test.ts` (2 теста).
  - `app.json` — `android.intentFilters` для `VIEW`/`DEFAULT`/`BROWSABLE` (`https`, host `j.zifra42.ru`, pathPrefix `/dist`); тот же фильтр продублирован в локально сгенерированном `android/app/src/main/AndroidManifest.xml` (каталог `android` в `.gitignore`).
  - `App.tsx` — обработка `Linking.getInitialURL()` и события `url`: открытие встроенного `AuthWebView`, fallback в системный браузер через `Linking.openURL`.

- **6.4 Единый production-пайплайн БД → Schedule Core → view model → виджет:**
  - `src/widgets/widgetUpdatePipeline.ts` — `createWidgetUpdatePipeline` читает последнюю неделю из репозитория, считает `resolveScheduleState` → `buildScheduleWidgetProps` → `updateSnapshot`, затем пересчитывает точные будильники; `widgetUpdatePipeline.test.ts` (5 тестов).
  - `src/runtime/productionRuntime.ts` — ленивый singleton, связывающий `openScheduleDatabase` + SQLite-репозитории расписания/метаданных/настроек, `ScheduleWidget.updateSnapshot`, нативный `WidgetAlarm`, `createZifraSyncService` поверх fetch-транспорта и `ZIFRA_LESSON_TIMES`, регистрацию фоновой задачи.
  - `App.tsx` — прототипные кнопки-сценарии заменены на production-поток: загрузка кеша/обновление виджета при старте, статус синхронизации, кнопка «Обновить расписание», вход через WebView с сохранением группы и последующим обновлением.

**Проверки:**
- RED→GREEN по каждому новому модулю; полный `npm test`: 34 suites, 204/204 tests — PASS.
- `npx tsc --noEmit` — без ошибок.
- `npx expo-modules-autolinking resolve --platform android` — локальный модуль `widget-alarm` и новые `expo-background-task`/`expo-task-manager` обнаружены.
- `PLAN.md` 6.1–6.4 отмечены выполненными.

**Технические решения:**
- Точные будильники планируются только на границы пар/перемен, полученные из данных расписания (SPEC.md 3.4/5.1); при отсутствии разрешения `SCHEDULE_EXACT_ALARM` используется `setAndAllowWhileIdle` fallback.
- Снимки виджета для будущих границ считаются заранее в JS и передаются в нативный модуль JSON; `ScheduleAlarmReceiver` при срабатывании пишет нужный snapshot в SharedPreferences `expo-widgets` и инициирует broadcast обновления провайдера без запуска JS.
- Фоновая задача использует WorkManager через `expo-background-task` (минимальный интервал 15 минут); headless-исполнитель переиспользует тот же runtime и обновляет виджет из SQLite даже при ошибке сети.
- Cookie сессии WebView переиспользуются сетевым слоем RN через `credentials: 'include'` (Android WebView CookieManager <=> RN ForwardingCookieHandler).
- Группа пользователя сохраняется в SQLite (`app_settings`), чтобы фоновая синхронизация знала группу без открытого WebView.

**Блокеры / риски:**
- Руная проверка точных будильников, фоновой синхронизации, deep-link/тапа и WebView в эмуляторе не выполнялась в этой сессии: требуется пересборка debug APK (новые нативные зависимости и локальный модуль `widget-alarm`).
- Живой авторизованный ответ `schedule.php` по-прежнему не снят; используются синтетические фикстуры по фактической схеме.
- `android/` не отслеживается git (`.gitignore`); изменения манифеста для deep-link воспроизводятся из `app.json` при prebuild, а манифест локального модуля и его Kotlin-код версионируются в `modules/widget-alarm`.

### 2026-12-18 — Этап 7: UI приложения, статус синхронизации, Maestro и финальный DoD-чек (TDD)

**Что сделано (RED → GREEN):**
- **7.1 Экран недельного расписания:**
  - Добавлены модули `src/ui/theme.ts` (светлая/тёмная палитра в стиле виджета), `src/ui/scheduleViewModel.ts` (недельные карточки, склонения, относительное время, статус синка/сессии), `src/ui/scheduleScreenState.ts` (reducer фаз/уведомлений/сессии/WebView). RED-тесты: `theme.test.ts`, `scheduleViewModel.test.ts`, `scheduleScreenState.test.ts`.
  - Компоненты: `src/ui/components/{ActionButton,ScreenHeader,GroupCard,SyncBanner,DayCard}.tsx`, экран `src/ui/ScheduleScreen.tsx` (карточка группы, статус синка, pull-to-refresh, кнопки «Обновить расписание»/«Личный кабинет», недельные дни с подсветкой сегодняшнего дня и текущей пары, пустые дни/выходные, уведомления). `App.tsx` заменён на `<ScheduleScreen />`.
  - В `ScheduleRuntime` добавлен `getGroup()` (тесты `src/runtime/scheduleRuntimeGroup.test.ts`) для показа сохранённой группы.
- **7.2 Статус синхронизации и повторный вход:**
  - Баннер показывает успех/кеш/ошибку, время последнего успеха, кнопку «Войти заново» на карточке группы при истёкшей сессии; обновление берёт расписание через runtime (`refresh()` → `load()`), офлайн сохраняет кеш.
  - При проверке живого API обнаружена защита сайта по Origin: без заголовков `schedule.php` отвечает 403 `Не удалось подтвердить адрес сайта…`, с `Origin: https://j.zifra42.ru` и `Referer: https://j.zifra42.ru/dist/` — 401 `Не авторизован`. RED-тест `src/sync/fetchScheduleTransportOrigin.test.ts` упал, затем в `src/auth/authSession.ts` выделен `ZIFRA_ORIGIN` и добавлены `Origin`/`Referer` в `src/sync/fetchScheduleTransport.ts`.
  - В эмуляторе на засеянном кеше ручное обновление вернуло `Сессия истекла. Войдите заново`, сохранило неделю и `last_success_at`, записало ошибку в `sync_metadata`; UI показал «Ошибка синхронизации», «Требуется вход», кнопку «Войти заново» и уведомление «показаны данные из кеша».
- **7.3 Maestro flows и ADB-скриншоты:**
  - Добавлены `flows/01-launch-and-webview.yaml` (запуск, экран, WebView «Личный кабинет» → «Готово»), `flows/02-refresh-status.yaml` (ручное обновление, ошибка истёкшей сессии, «Войти заново»), `flows/03-open-widget-site.yaml` (Home → тап по виджету → открытие `https://j.zifra42.ru/dist/`).
  - Maestro 2.14.0 скачан во временный каталог `/tmp/opencode/maestro/maestro/bin/maestro` (вне репозитория); все 3 flow прошли на `emulator-5554`.
  - Проверены светлая/тёмная тема, состояния виджета и экрана на засеянных фикстурах SQLite: текущая пара, перемена, учебный день окончен со сводкой следующего дня, выходной/пустой день, пустая неделя/список дней, WebView входа, deep-link в приложение и ошибка сессии.
  - Скриншоты: `/tmp/opencode/stage7/app-*.png`, `/tmp/opencode/stage7/home-*.png` (ключевые: `app-15-lesson-current-light.png`, `app-14-lesson-current-dark.png`, `app-17-break-top-light.png`, `app-18-dayoff-today-light.png`, `app-19-deeplink-webview-light.png`, `app-23-error-polished-light.png`, `home-02-widget-lesson-dark.png`, `home-03-widget-lesson-light.png`, `home-05-widget-break-light.png`, `home-06-widget-day-finished-light.png`, `home-07-widget-dayoff-light.png`).
- **7.4 Финальная проверка:**
  - Сборка: удалён сгенерированный widget-бандл, выполнен `cd android && ./gradlew assembleDebug --max-workers=2` → `BUILD SUCCESSFUL`; `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` → `Success`.
  - Debug-запуск: Metro `npx expo start --port 8081` + `adb reverse tcp:8081 tcp:8081`, в SharedPreferences сохранён `debug_http_host=localhost:8081`. Точные будильники пересчитываются при обновлении состояния (`dumpsys alarm`: 8→6→2 записей для разных наборов пар).
  - `npm test`: 39 suites, 246/246 tests — PASS; `npx tsc --noEmit` — без ошибок. Новых npm-зависимостей на этапе не добавлялось; существующие тесты не изменялись.
  - В `.gitignore` добавлено игнорирование `modules/*/android/build/`, чтобы артефакты сборки локального модуля не попадали в git.

**Технические решения:**
- Вся логика экрана вынесена в чистые TS-модули (`theme.ts`, `scheduleViewModel.ts`, `scheduleScreenState.ts`), компоненты только рендерят view model и диспатчат действия reducer; это соответствует архитектуре `SPEC.md` 5.2 и позволяет тестировать UI-логику без RN/Android.
- Палитра приложения синхронизирована с палитрой `ScheduleWidget.tsx` (светлый фон `#F4F6FA`, тёмный `#181A20`, акценты `#3B49B4`/`#A9B4FF`).
- После визуальной проверки убраны дублирующиеся ссылки «Войти заново» из баннера: основная кнопка повторного входа остаётся на карточке группы, баннер показывает статус/уведомление.
- Для интеграции с реальным сайтом добавлены обязательные `Origin`/`Referer` в fetch-транспорт; проверить успешный авторизованный ответ без реальных учётных данных невозможно.

**Блокеры / риски:**
- Живая авторизованная сессия и реальные данные пользователя не использовались; SQLite эмулятора засевался синтетическими фикстурами `src/__fixtures__/zifra/`.
- Смена системного времени на production-образе эмулятора недоступна (`adb root` запрещён, `date` → `Operation not permitted`), поэтому состояния пары/перемены/конца дня/выходного проверялись засевом данных под текущие часы, а не переводом часов.
- Ссылка `j.zifra42.ru` не верифицирована через Digital Asset Links, поэтому на Android 12+ выбор обработчика ссылок для приложения по умолчанию отключён: тап по виджету через `openURL` на эмуляторе открывает системный браузер (Chrome, fallback по `SPEC.md` 4.1.3). Явный VIEW-intent/deep-link в `MainActivity` открывает встроенный `AuthWebView` корректно; для приоритетного in-app открытия из виджета потребуется отдельный механизм (например, пользовательский выбор обработчика или отдельная схема) и отдельное решение пользователя.
- `android/` и `modules/*/android/build/` не отслеживаются git; Maestro установлен только во временный каталог `/tmp/opencode/maestro` и не является зависимостью проекта.

**Что дальше:**
- Показать пользователю список изменённых файлов и после подтверждения сделать финальный коммит Этапа 7.

### 2026-12-18 — Исправление реальной группы и загрузки живого расписания (TDD)

**Диагностика (без сброса данных и перезапуска эмулятора):**
- `adb logcat`: приложение работало на debug-сборке с Metro; ошибок JS/краша не было, WebView открывался и входил в SPA.
- SQLite (`files/SQLite/myvidget.db`): `app_settings.group = 'Веб-221'` (демо-данные), `sync_metadata.last_error = 'Нет доступа к расписанию'`, в кеше старые 11 синтетических пар.
- WebView cookie-store: активные cookies `PHPSESSID` и `zifra_remember` для `j.zifra42.ru` сохранены.
- Живые ответы сайта с этими cookies: `auth/me.php` → `200 {"user":{"status":"success","group":"ИС-251",...}}`; `schedule.php` для `ИС-251` → `200` массив уроков (реальные поля `isOnline`, `link`, `territory`; подгруппы числами; пары 5–6 в среду; 19 пар за неделю), для `Веб-221` → `403 {"error":"Нет доступа к расписанию"}`.

**Причины:**
- Вход в SPA происходит AJAX-запросом без навигации, поэтому `onLoadEnd` WebView срабатывал до входа; кнопка «Готово» закрывала WebView без повторной проверки `auth/me.php`, и группа `ИС-251` не сохранялась.
- Парсер не учитывал реальный флаг `isOnline`.
- При первом успешном получении реального расписания проявился дефект SQLite: `PRAGMA foreign_keys` был выключен, `DELETE FROM schedule_days` не каскадно удалял уроки, возникал `UNIQUE constraint failed: schedule_lessons.id`; прерванная замена оставляла orphan-уроки.

**Что сделано (RED → GREEN):**
- RED: добавлены новые тесты `src/auth/authProbe.test.ts` (реальный фикстура `auth-me-is-251.json`), `src/parser/zifraRealSchedule.test.ts` (живой обезличенный ответ недели `week-2026-12-14-is-251.json` + `isOnline`), `src/ui/scheduleViewModelAccess.test.ts`, `src/storage/schemaForeignKeys.test.ts` — все упали до правок.
- GREEN:
  - `src/auth/authProbe.ts`: чистые `probeAuthSession` и `probeSessionAndClose`; `AuthWebView` проверяет сессию и сохраняет группу перед закрытием по «Готово», `onLoadEnd` использует тот же хелпер.
  - `ScheduleScreen`: `handleAuthStateChange` awaited-сохранение группы до закрытия WebView и запуск обновления.
  - `scheduleParser`: `isOnline: true` → формат `дистанционно`.
  - `scheduleViewModel`: ошибка «Нет доступа к расписанию» помечается как требующая повторного входа/обновления группы.
  - `schema.ts`: `PRAGMA foreign_keys = ON;` и очистка orphan-уроков при инициализации БД (самовосстановление уже повреждённого кеша без `pm clear`).
  - Обновлён `src/__fixtures__/zifra/README.md` с реальной схемой ответа.

**Проверки:**
- `npm test`: 43 suites, 255/255 PASS; `npx tsc --noEmit` — без ошибок; существующие тесты не изменялись.
- `cd android && ./gradlew assembleDebug --max-workers=2` → `BUILD SUCCESSFUL`; `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` → `Success` (данные/cookies сохранены).
- На `emulator-5554`: после запуска orphan-уроки очищены, группа `ИС-251`; после «Обновить расписание» — `Синхронизировано`, `Неделя 14.12 — 20.12 · 19 пар`, в SQLite 7 дней / 19 уроков реальной группы `ИС-251`, `sync_metadata.status = 'success'`, виджет обновлён реальными данными (`Далее: 19.12 · СР Иностранный язык в профессиональной деятельности · 08:30`).
- Скриншот: `/tmp/opencode/investigate/real-schedule.png`.

### 2026-12-21 — Ночное состояние виджета до первой пары, текущая неделя из БД и будильник смены суток (TDD)

**Причины бага (00:30 понедельника, новая неделя загружена, виджет показывает «Учебный день окончен»):**
- `src/domain/scheduleCore.ts`: ветка `nextIndex === 0` (время до начала первой пары) возвращала `kind: 'day-off'` с заголовком «Учебный день окончен» и пустыми карточками вместо ожидания первой пары.
- `src/widgets/widgetUpdatePipeline.ts`: конвейер всегда читал `scheduleRepository.getLatest()`, а не неделю, содержащую текущий момент `now`; при наличии более новой/будущей записи или расхождении с текущей неделей снапшот виджета строился не по актуальной неделе.
- `src/widgets/widgetScheduler.ts`: точные будильники планировались только на границы пар/перемен; не было обязательного будильника на `00:01` следующего дня (включая воскресенье → понедельник), поэтому ночью виджет оставался на вчерашнем снапшоте.

**Что сделано (RED → GREEN):**
- RED: добавлены тесты:
  - `scheduleCore.test.ts`: `2026-12-14T00:30` → ожидание первой пары (не `day-off`), название/время/обратный отсчёт/карточки сегодняшних пар;
  - `timing.test.ts`: `formatCountdown(..., 'waiting')` → «N минут до начала»;
  - `widgetViewModel.test.ts`: ожидание маппится в `statusTitle` = первая пара, `statusDetail` = время, `roomLine` = аудитория, `countdown` до начала, карточки справа;
  - `widgetUpdatePipeline.test.ts`: приоритет недели, содержащей `now`, над более новой сохранённой неделей; состояние понедельника 00:30 после загрузки новой недели (`480 минут до начала`);
  - `widgetScheduler.test.ts`: будильники `00:01` на смену суток, включая переход вс→пн, и после последнего урока; существующие ожидания списков границ актуализированы под новое требование.
  - RED-прогон: 5 suites, 9 проверок упали.
- GREEN:
  - `src/domain/timing.ts`: в `formatCountdown` добавлен контекст `'waiting'` («до начала»).
  - `src/domain/scheduleCore.ts`: при `nextIndex === 0` возвращается `kind: 'break'` (статус `ПЕРЕМЕНА` в чипе виджета), `title` = предмет первой пары, `subtitle` = её интервал, `countdown` до начала, `progress: 0`, карточки `break/nextIndex: 0` (сегодняшние пары справа).
  - `src/widgets/widgetUpdatePipeline.ts`: неделя выбирается как `getWeek(currentWeekStart(nowIso))` с fallback на `getLatest()`; `updateSnapshot` и пересчёт будильников выполняются сразу по выбранной неделе. `src/storage/sqliteScheduleRepository.ts` проверен: `getWeek(week_start)` и `getLatest()` корректно читают нужную неделю, изменений не потребовалось.
  - `src/widgets/widgetScheduler.ts`: `computeWidgetTriggerTimes`/`buildWidgetTimeline` добавляют обязательные границы `00:01` для каждого дня недели (от `weekStart` до `weekEnd + 1`, включая переход воскресенье → понедельник), если в неделе есть пары; лимит будильников сохранён.

**Проверки:**
- `npm test`: 43 suites, 261/261 PASS.
- `npx tsc --noEmit`: без ошибок.
- `cd android && ./gradlew assembleRelease --max-workers=2`: `BUILD SUCCESSFUL in 1m 3s`; APK: `android/app/build/outputs/apk/release/app-release.apk` (77M, 2026-12-21 00:35).
- E2E/эмулятор не запускались: `adb devices` не показал подключённых устройств.

**Технические решения:**
- Для ожидания первой пары переиспользован существующий активный `break`-контекст виджета (чип `ПЕРЕМЕНА`, прогресс-бар, обратный отсчёт, аудитория, правая лента), но заголовок и время берутся из первой пары, а обратный отсчёт имеет отдельный контекст `waiting` («до начала»).
- Выбор недели в конвейере привязан к `currentWeekStart(nowIso)`; fallback на `getLatest()` сохраняет офлайн-режим, если текущей недели в кеше ещё нет.
- Будильники смены суток строятся по календарю `weekStart..weekEnd + 1`, поэтому покрывают пустые/выходные дни и переход на следующий понедельник; для полностью пустой недели (нет пар) они не создаются.

**Что дальше:**
- Показать пользователю список изменённых файлов и после подтверждения сделать коммит.

### 2026-12-21 — Аудит краевых багов: время/календарь, сложное расписание, сеть/БД, нативный модуль (TDD)

**Что сделано (RED → GREEN):**
- Добавлены 11 новых тестовых файлов (существующие тесты не изменялись):
  - `src/domain/auditTime.test.ts` — локальная дата/время для ISO со смещением (`Z`/`±HH:MM`), неделя по локальной дате, переходы 31.12→01.01 и 29.02;
  - `src/domain/auditSchedule.test.ts` — окна между парами, две подгруппы одновременно (`current/current` и `next/next`), метка «ТА ЖЕ ПАРА», пустой день в середине недели;
  - `src/ui/auditLessonNumber.test.ts` — сохранение исходных номеров пар (5–6 в среду, 1 и 4 не превращаются в 1 и 2, обе подгруппы пары №3);
  - `src/parser/auditParserCalendar.test.ts` — отклонение невозможных дат (`2026-02-30`, `2026-13-01`, невалидный `weekStart` в HTTP-клиенте) с `ScheduleApiError`;
  - `src/widgets/auditScheduler.test.ts` — лимит триггеров увеличен (не теряется конец полной недели), невозможные даты не переносятся JS-ролловером;
  - `src/auth/auditSessionExpiry.test.ts` — HTTP 403 трактуется как истёкшая сессия, кеш недели сохраняется, ошибка требует повторного входа;
  - `src/sync/auditNetworkResilience.test.ts` — падение 4-го из 7 запросов не портит кеш, таймаут зависшего fetch, ошибка чтения тела → «Нет связи с сервером»;
  - `src/storage/auditRepositoryTransaction.test.ts` — замена снапшота выполняется одной транзакцией;
  - `src/runtime/auditRuntimeErrors.test.ts` — ошибки refresh без группы/при неожиданном сбое синхронизации записываются в `sync_metadata`;
  - `src/widgets/auditEmptyState.test.ts` — нейтральное пустое состояние виджета до авторизации/при пустой БД и начальный fallback нативного виджета;
  - `src/widgets/auditNativeAlarmContract.test.ts` — `RECEIVE_BOOT_COMPLETED`, `BootCompletedReceiver`, `restoreAlarms`, дедупликация/лимит будильников.
- RED-прогон: 11 suites упали (16 runtime-провалов + 3 suite из-за отсутствующих API), после правок — GREEN.

**Технические решения / исправления:**
- Время/календарь: добавлены `localDateString`/`localNowMinutes` в `src/domain/timing.ts`; `resolveScheduleState`, `selectNextSchoolDay`, `currentWeekStart`, `buildDay`, `formatRelativeDateTime` используют локальную дату/время с учётом смещения. Строгий парсинг календарных дат в `scheduleParser.parseIsoDate` (экспортирован) и `zifraScheduleClient.fetchWeek`; строгая валидация дат/времени в `widgetScheduler`.
- Сложное расписание: `selectContextCards` при параллельных парах одной подгруппы/времени возвращает все текущие пары как `current`; `buildScheduleWidgetProps` помечает вторую одновременную `next`-карточку как «ТА ЖЕ ПАРА» (отличая от «ДАЛЬШЕ»). В `Lesson` добавлено опциональное `number`, парсер его сохраняет, `buildWeekViewModel` показывает исходный номер (fallback — позиция). Номер также кодируется в служебном `encoded lesson id` для сохранения после round-trip SQLite без изменения схемы/параметров SQL (обратная совместимость со старыми id).
- Сеть/сессия: `isSessionExpiredPayload` считает 401 и 403 истёкшей сессией (включая payload с «Нет доступа к расписанию»); `createFetchScheduleTransport` получил опциональный `timeoutMs` (по умолчанию 15 с) с ошибкой «Превышено время ожидания ответа сайта» и оборачивает сбой `response.text()` в «Нет связи с сервером».
- БД/ошибки runtime: `replaceSnapshot` выполняет все statements внутри `withTransactionAsync`, если адаптер его поддерживает; `createScheduleRuntime` при ошибке до/вне `offline.refresh` (нет группы, неожиданный throw) пишет `markFailure` в `sync_metadata`; `settingsRepository.ensureTable` сбрасывает кеш отклонённого промиса для повторной попытки.
- Виджет/пустая БД: добавлены `buildEmptyWidgetProps`/`emptyWidgetProps` без демо-данных; `ScheduleWidget` использует `emptyWidgetProps` как начальный fallback; конвейер принимает `emptyProps`/`onEmpty` и при пустой БД пушит нейтральный снапшот и сбрасывает старые будильники; production-runtime подключает это. `nextDaySummary` выбирает самую раннюю по времени пару следующего дня.
- Нативный модуль: `MAX_ALARMS = 256` (= `DEFAULT_MAX_WIDGET_TRIGGERS`), дедупликация по timestamp через `LinkedHashMap` с сортировкой и усечением, обработка `SecurityException` при точных/неточных будильниках; добавлен `BootCompletedReceiver` (`BOOT_COMPLETED`/`MY_PACKAGE_REPLACED`) и `restoreAlarms` с восстановлением будущих будильников и применением последнего наступившего снапшота; в манифест добавлены `RECEIVE_BOOT_COMPLETED` и receiver.

**Проверки:**
- `npm test`: 54 suites, 294/294 PASS.
- `npx tsc --noEmit`: без ошибок.
- `cd android && ./gradlew :widget-alarm:compileDebugKotlin --offline --max-workers=2`: `BUILD SUCCESSFUL`.
- Существующие 261 тест не изменялись; новые проверки — в отдельных `audit*.test.ts`.
- E2E/эмулятор и полная APK-сборка не запускались в рамках этого аудита.

**Что дальше:**
- Показать пользователю список изменённых файлов и после подтверждения сделать коммит исправлений по результатам аудита.

### 2026-12-21 — Доработки по проверке релизного APK на Realme C53 (TDD)

**Что сделано (RED → GREEN):**
- **Live-тики таймера и прогресс-бара:**
  - RED: добавлены `src/widgets/widgetMinuteTicks.test.ts` (4 теста) и `src/widgets/widgetLiveUpdatesContract.test.ts` (2 теста) — проверка минутных тиков в паре/перемене, 15-минутных ночных тиков и минутных в последний час до первой пары, лимита 180 будильников, нативного refill и читаемости длинного отсчёта.
  - GREEN: `src/widgets/widgetScheduler.ts` — `buildWidgetTimeline` по умолчанию генерирует промежуточные тики: каждую минуту внутри активной пары и перемены, каждые 15 минут в ожидании первой пары (пока > 60 минут) и каждую минуту в последний час; сохранены границы пар/перемен и `00:01` смены суток. `DEFAULT_MAX_WIDGET_TRIGGERS` снижен до 180; `computeWidgetTriggerTimes` оставлен boundary-only для чистых тестов границ.
  - GREEN (native): `WidgetAlarmScheduler.kt` — `MAX_ALARMS = 180`, добавлен `scheduleUpcoming(context)` с перепланированием ближайших будущих тиков из сохранённого timeline после каждого срабатывания (`applyEntryForTimestamp`); при открытии приложения и фоновой синхронизации (каждые 15 минут) `widgetUpdatePipeline` пересчитывает окно из сохранённой недели.
- **Формат длительного обратного отсчёта:**
  - RED: добавлен `src/domain/longCountdown.test.ts` (4 теста): склонения часов (`час/часа/часов`), формат `X часов Y минут` при >= 60 минут с пропуском нулевых минут, сохранение минутного формата < 60 минут, интеграция с `resolveScheduleState`.
  - GREEN: `src/domain/timing.ts` — `pluralizeHours`, `formatDuration`, обновлён `formatCountdown`; `ScheduleWidget.tsx` — таймер уменьшен до 16sp с `maxLines={2}`, чтобы длинная строка вида `14 часов 1 минута до начала` помещалась в левую карточку без обрезания.
  - Актуализированы ожидания 9 существующих проверок в 6 тестовых файлах под новый формат/тики (тесты не удалялись; прежние 294 теста сохранены, всего 320/320).
- **Запрос отключения оптимизации батареи:**
  - RED: добавлены `src/runtime/batteryOptimization.test.ts` (5 тестов) и `src/widgets/batteryOptimizationContract.test.ts` (4 теста).
  - GREEN: `modules/widget-alarm` — `BatteryOptimization.kt` (`PowerManager.isIgnoringBatteryOptimizations`, `Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` с `package:<packageName>`, fallback на `ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS` при `ActivityNotFoundException`/`SecurityException`), методы `isIgnoringBatteryOptimizations`/`requestIgnoreBatteryOptimizations` в `WidgetAlarmModule.kt`, разрешение `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` в манифесте модуля.
  - JS-обёртка: `src/runtime/batteryOptimization.ts` (чистый single-shot контроллер с безопасным fallback) и `src/runtime/batteryOptimizationNative.ts` (`requireNativeModule('WidgetAlarm')`, `ensureBatteryOptimizationRequest`). `ScheduleScreen.tsx` вызывает проверку/запрос один раз при монтировании экрана (в рамках сессии), если оптимизация ещё не отключена.

**Проверки:**
- `npm test`: 59 suites, 320/320 PASS (294 прежних + 26 новых).
- `npx tsc --noEmit`: без ошибок.
- `rm -rf node_modules/expo-widgets/android/build/generated/expo-widgets && cd android && ./gradlew assembleRelease --max-workers=2`: `BUILD SUCCESSFUL in 3m 4s`; APK `android/app/build/outputs/apk/release/app-release.apk` (77M, 2026-12-21 01:24). В merged manifest подтверждено `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`.

**Технические решения:**
- Промежуточные тики считаются чисто из данных расписания (без хардкода длительностей): минутные диапазоны строятся по `lesson.start/end`, ночное ожидание — от начала дня до первой пары; лимит окна 180 тиков ограничивает число одновременно запланированных `AlarmManager`-будильников.
- Нативный receiver после срабатывания перепланирует ближайшие будущие тики из сохранённого timeline (`scheduleUpcoming`), а приложение/фоновая задача пополняет окно из SQLite-недели.
- Запрос батареи идёт через системный диалог; при блокировке оболочкой Kotlin открывает общий экран оптимизации батареи, а JS-обёртка не роняет приложение при ошибке нативного вызова.

**Блокеры / риски:**
- Реальная проверка на Realme C53 (живые минутные обновления виджета, показ системного диалога батареи и вёрстка длинного отсчёта) требует установки нового APK на устройство и не выполнялась в этой сессии.
- После 180 тиков без открытия приложения/фоновой синхронизации окно будильников не пополняется; штатная фоновая задача (15 минут) и открытие приложения пересчитывают его из сохранённой недели.

**Что дальше:**
- Показать пользователю список изменённых файлов и после подтверждения сделать коммит доработок.

### 2026-12-21 — Переименование приложения и релизного APK в `CifraVidget` (TDD)

**Что сделано (RED → GREEN):**
- RED: добавлен `src/ui/appBranding.test.ts` (3 теста: `expo.name` в `app.json` = `CifraVidget`, `EXPO_PROJECT_NAME` синхронен с `app.json`, заголовок `ScreenHeader` содержит `CIFRAVIDGET` и не содержит `MYVIDGET`) и обновлено ожидание в `src/smoke.test.ts`; прогон упал (3 failed / 1 passed).
- GREEN:
  - `app.json`: `expo.name` → `CifraVidget`; slug `myvidget` и Android package `com.myvidget.app` не менялись.
  - `src/config.ts`: `EXPO_PROJECT_NAME = 'CifraVidget'`.
  - `src/ui/components/ScreenHeader.tsx`: eyebrow-надпись `MYVIDGET` → `CIFRAVIDGET` (визуальный заголовок главного экрана).
  - `android/app/src/main/res/values/strings.xml`: `app_name` → `CifraVidget`.
  - `android/app/build.gradle`: `androidComponents.onVariants(selector().withBuildType("release"))` задаёт `outputFileName = "CifraVidget.apk"` (AGP 9.2.1; legacy `applicationVariants` удалён).

**Проверки:**
- `npm test`: 60 suites, 323/323 PASS (320 прежних + 3 новых; в `smoke.test.ts` обновлено ожидание имени).
- `npx tsc --noEmit`: без ошибок.
- `rm -rf node_modules/expo-widgets/android/build/generated/expo-widgets && cd android && ./gradlew assembleRelease --max-workers=2` → `BUILD SUCCESSFUL in 36s`; APK `android/app/build/outputs/apk/release/CifraVidget.apk` (79 872 878 bytes, 2026-12-21 01:33); старый `app-release.apk` удалён перед сборкой.
- `aapt2 dump badging`: `application-label:'CifraVidget'`; в `output-metadata.json` `"outputFile": "CifraVidget.apk"`.

**Технические решения:**
- Технические идентификаторы не переименовывались: package `com.myvidget.app`, slug `myvidget`, БД `myvidget.db`, фоновая задача `myvidget-background-sync`, `appId` в Maestro flow — смена package сломала бы обновление установленного приложения и доступ к существующим данным, а остальные не показываются пользователю.
- Метка самого виджета `displayName: "Расписание"` в `app.json` сохранена как функциональный заголовок виджета; в списке виджетов имя приложения отображается из `app_name` и теперь `CifraVidget`.
- `android/` в `.gitignore`: правки `build.gradle` и `strings.xml` не попадают в git; `strings.xml` воспроизводится prebuild'ом из `app.json`, правило имени APK в `build.gradle` после `expo prebuild --clean` нужно применить повторно.

**Блокеры / риски:**
- Имя выходного APK задано только в локальном `android/app/build.gradle` (каталог вне git); для постоянного воспроизведения потребуется config plugin (не добавлялся в рамках задачи).

**Что дальше:**
- Показать пользователю список изменённых файлов и после подтверждения сделать коммит переименования.
