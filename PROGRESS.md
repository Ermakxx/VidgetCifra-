# PROGRESS.md

Журнал прогресса проекта.

## Текущий статус

- **Текущий этап:** Этап 1 — Инициализация проекта и окружения (Ubuntu/Android)
- **Текущая задача:** 2.1 Доменные типы и тестовые фикстуры расписания
- **Статус:** Этап 1 завершён; начинается Этап 2

## Следующий шаг

Начать 2.1: описать доменные типы `Lesson`, `DaySchedule`, `WeekSchedule`, `WidgetState` и подготовить фикстуры для сценариев из `SPEC.md`; проверить компиляцию и использование фикстур в тестах (TDD).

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
