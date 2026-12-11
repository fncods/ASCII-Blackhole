# Движок Glyph Nova

[Описание проекта](../README.md) · [История версий](CHANGELOG.md) · [Отчёт о проверках](VALIDATION.md)

Техническая документация браузерного ASCII/Glyph-движка на TypeScript, Three.js и WebGL2. Демонстрация TON-618 — художественная визуализация, не научный GR-решатель.

## Разработка и сборка

Из корня репозитория:

```bash
cd glyph-nova
bun install --frozen-lockfile
bun run dev
```

- Разработка: `http://localhost:5173`, HMR включён.
- `bun run build`: strict TypeScript + Vite, результат в `../glyph-nova-website/`.
- `bun run serve`: готовый сайт на `http://localhost:4173`, нужен Bun и собранная папка сайта.
- `bun run preview`: просмотр той же сборки средствами Vite.
- `bun test`: unit/regression-тесты без GPU.

Серверы запускаются вручную. Они не публикуют приложение в интернете и не являются production-хостингом. Не открывайте сборку через `file://`.

Сборка использует `base: './'` и `emptyOutDir: false`. Она обновляет сгенерированные файлы в соседней папке сайта, не удаляя дополнительные пользовательские файлы. Устаревшие hashed assets могут оставаться; при публикации используйте актуальные ресурсы из `index.html`.

## Пайплайн рендеринга

1. Процедурный шейдер или обычная сцена Three.js создают источник света.
2. При смене сцены может применяться crossfade замороженного предыдущего кадра.
3. Два blur-прохода формируют мягкое свечение.
4. Финальный проход выбирает символ по яркости, считывает glyph-атлас и выводит цветные символы со свечением.

## Плотность и качество

Демонстрация использует classic ASCII, 1020 столбцов, оранжево-золотую палитру, 120-секундный цикл и лимит 120 FPS. Автоматическое снижение качества в ней отключено.

Сетка символов независима от светового буфера: до 768 ray-столбцов и около 380 тысяч пикселей, 144 шага при высокой фиксированной плотности. Цвета источника интерполируются в glyph-сетку. Экранный supersampling ограничен примерно четырьмя миллионами пикселей.

Чтобы вернуть автоматическое качество в собственной сцене:

```ts
engine.setColumns(undefined);
engine.setQuality('auto');
engine.setTargetFps(60);
```

Presets: low — 125 столбцов/48 шагов, medium — 185/64, high — 255/80, ultra — 340/104. `setColumns(1020)` переопределяет предел столбцов, а не меняет preset. Для произвольного Three.js world число объектов автоматически не уменьшается.

Реальный FPS зависит от устройства, экрана и браузера. На небольшом экране символы могут быть субпиксельными; большое число столбцов не заменяет физическое разрешение дисплея.

## Управление демонстрацией

Зажатая левая кнопка мыши или один палец меняют ракурс. Азимут не ограничен; наклон ограничен у полюсов. После отпускания положение сохраняется. На странице нет плеера, настроек и надписей.

`prefers-reduced-motion` отключает автоматическую анимацию материала, но не ручное вращение. При скрытой вкладке рендер пропускается.
## Архитектура и API

Публичные экспорты доступны из `src/engine/index.ts` (импорт `./engine` внутри `src`).

- **`GlyphEngine`** владеет WebGLRenderer, RAF, resize/visibility/pointer-событиями, drag-orbit и GPU-ресурсами. Источник рендерится в отдельный render target источника света с **`depthBuffer: true`** для корректной глубины Three world; затем опциональный crossfade, двухпроходный blur и glyph-postprocess на экран. У postprocess-targets глубина отключена.
- **`GlyphScene` / `SceneContext`** — контракт: `id`, `uniforms`, `timeline`, `update({ time, aspect, pointer, orbit, reducedMotion })`, опциональный `dispose()`. Источник — либо `fragmentShader`, либо пара `world` + `camera`. При наличии shader он имеет приоритет.
- **Shader API:** fullscreen vertex shader передаёт `vUv`. `Ton618` обновляет `uTime`, `uAspect`, `uOrbit`, `uMotion`; движок подставляет качество в `uSteps`, если uniform существует. GLSL в `src/shaders/ton618.ts` создаёт художественный объёмный источник; `post.ts` содержит blur, blend и выбор glyph по яркости. Собственная shader-сцена должна объявить используемые uniforms и обновлять их в `update`.
- **`Orbit`** — модель drag-вращения без DOM: неограниченный азимут, ограниченный наклон и плавное затухание. `SceneContext.orbit` содержит углы камеры.
- **`GlyphAtlas`** создаёт Canvas2D-атлас символов для GPU; `RAMPS` предлагает `classic`, `stars`, `blocks`. Canvas нужен только браузерному слою, не тестам таймлайна.
- **`WorldScene`** — абстрактная основа с `world: Scene`, перспективной `camera` (45°, near 0.1, far 200, z=12), `uniforms` и `timeline`. Переопределите `id` и `animate(context)`; базовый `update` обновляет aspect камеры. `dispose()` обходит `Mesh`, `Points` и `Line`, освобождает их геометрии/материалы и очищает world. Текстуры остаются owner-owned: их и прочие внешние ресурсы освобождает владелец.
- **`Timeline`** — детерминированные часы, `tick(dt)`, `seek(t)`, `paused`, `loop`, cues и плавные fades `envelope(cue, fade=1.5)`. Loop оборачивает и отрицательное время; без loop seek ограничен `[0, duration]`. Отрицательный dt не двигает часы назад. Cue активен в `[start, end)`.
- **`ScalarTrack` / `VectorTrack`** — stateless-анимация по абсолютному времени. Ключи сортируются/копируются, дубликаты времени запрещены, вне диапазона возвращается крайнее значение. `ease` **конечного ключа сегмента** задаёт `linear`; по умолчанию применяется `smooth` (smoothstep). `VectorTrack.at(t)` возвращает `[x,y,z]`.
- **`createParticles`** — seeded layout, `Points` и GPU-анимация одним draw call: `{ points, update(time), dispose() }`. При seek передавайте абсолютное время, а не накапливайте dt. `WorldScene.dispose()` теперь очищает и Points. Явный `particles.dispose()` также допустим; в примере Points сначала удаляются из world, чтобы избежать повторного освобождения тех же ресурсов.
- **`FilmDirector`** — ленивые factories клипов и управление общими абсолютными часами фильма; см. ниже.

Основные методы движка: `setScene(scene, crossfadeSeconds=0)`, `start()`, `stop()`, `seek(seconds)`, `togglePause()`, `setQuality(mode)`, `setColumns(number | undefined)`, `setTargetFps(30|60|120)`, `setRamp(name)`, `setPalette(index)`, `setGlow(value)`, `setExposure(value)`, `setReducedMotion(value)`, `resize()`, `dispose()`. `activeScene` открывает текущую сцену, `onStats` получает FPS, сетку, tier и состояние часов. При смене сцены движок сам вызывает dispose старой сцены. `stop()` останавливает RAF, а полная очистка — `dispose()`.

### Рабочий Three WorldScene: mesh, particles и tracks

В отдельном браузерном entry, например `src/example.ts` (canvas должен уже присутствовать в HTML):

```ts
import { Mesh, SphereGeometry, MeshBasicMaterial } from 'three';
import {
  GlyphEngine, WorldScene, Timeline, ScalarTrack, VectorTrack,
  createParticles, type SceneContext,
} from './engine';
import { Ton618 } from './scenes/Ton618';

class OrbScene extends WorldScene {
  id = 'orb';
  timeline = new Timeline(12, true, [
    { start: 1, end: 5, text: 'Свет из символов' },
  ]);
  sphere = new Mesh(
    new SphereGeometry(2, 32, 24),
    new MeshBasicMaterial({ color: '#f2b5d4', wireframe: true }),
  );
  particles = createParticles({ count: 1200, seed: 618, spread: 12 });
  spin = new ScalarTrack([
    { time: 0, value: 0 },
    { time: 12, value: Math.PI * 2, ease: 'linear' },
  ]);
  position = new VectorTrack(
    new ScalarTrack([{ time: 0, value: -1 }, { time: 6, value: 1 }, { time: 12, value: -1 }]),
    new ScalarTrack([{ time: 0, value: 0 }, { time: 6, value: 0.5 }, { time: 12, value: 0 }]),
    new ScalarTrack([{ time: 0, value: 0 }]),
  );
  constructor() {
    super();
    this.world.add(this.sphere, this.particles.points);
  }
  animate(c: SceneContext) {
    this.sphere.rotation.y = this.spin.at(c.time);
    this.sphere.position.set(...this.position.at(c.time));
    this.particles.update(c.reducedMotion ? 0 : c.time);
  }
  dispose() {
    this.world.remove(this.particles.points); // частицы очищаем явно, отдельно от traverse
    this.particles.dispose();
    super.dispose(); // Mesh/Points/Line, оставшиеся в world
  }
}

const canvas = document.querySelector<HTMLCanvasElement>('canvas');
if (!canvas) throw new Error('Нужен canvas');
const engine = new GlyphEngine(canvas);
engine.setScene(new Ton618());
engine.start();
// Даём первой сцене отрисоваться, прежде чем замораживать её изображение.
const timer = window.setTimeout(() => {
  const scene = new OrbScene();
  engine.setScene(scene, 2); // двухсекундный crossfade
}, 3000);
window.addEventListener('pagehide', () => {
  clearTimeout(timer);
  engine.dispose();
}, { once: true });
```

Crossfade смешивает замороженный предыдущий источник с новой живой сценой: старая сцена уже освобождена и дальше не анимируется. `engine.seek(t)` пересчитывает текущую сцену даже на паузе, отмечая кадр dirty. Не запускайте этот entry одновременно с `main.ts` на том же canvas.

### FilmDirector и абсолютный master clock

Для внешних часов (например, текущего времени аудио) используйте абсолютное время всего фильма, а не время с начала текущего клипа:

```ts
import { FilmDirector } from './engine';
// engine и OrbScene из примера выше; альтернативно используйте свои factories.
const director = new FilmDirector(engine, [
  { duration: 10, create: () => new Ton618() },
  { duration: 12, create: () => new OrbScene(), crossfade: 2 },
]);
director.seek(0);
// На каждом обновлении master clock:
director.seek(13, true); // 13 секунд фильма => 3 секунды второго клипа
```

`director.duration` — сумма длительностей. Director ограничивает время диапазоном фильма, выбирает клип и вызывает `engine.seek(localTime)`. **`scene.timeline.duration = clip.duration`**, `loop = false`, `paused = true`: локальные часы не конкурируют с внешними. При переходе создаётся новая сцена; при seek внутри того же клипа factory повторно не вызывается. Возврат к прошлому клипу создаёт его заново.

`director.seek(time, true)` разрешает crossfade при смене клипа (`clip.crossfade`, по умолчанию 1.5 секунды); обычный `seek(time)` переключает мгновенно — удобно для scrub. Crossfade идёт по времени RAF движка, а не восстанавливается детерминированно из master clock; для точного одиночного кадра используйте `false`. Движок должен быть `start()` для отрисовки и переходов; pause локальной timeline не останавливает dirty-кадры или crossfade.

## Проверки

Unit-тесты проверяют Timeline, fades, tracks, seededRandom, AdaptiveQuality, Orbit и ограничения разрешения. Отдельные regression-тесты проверяют структуру GLSL и неизменность фонового шейдера. Они не требуют DOM или WebGL. Запуск: `bun test`.

Отдельный браузерный smoke harness требует dev-сервер и GPU:

```sh
bun run dev
# Открыть http://localhost:5173/tests/browser.html
```

В версии 0.5.0 выполнены **51 unit-тест (0 ошибок) и 23 browser smoke checks — PASS**. При повторном запуске итог смотрите в `PASS: 23 browser checks` / `FAIL` на странице. Harness проверяет WebGL2, продвижение времени, компиляцию программ, Three world/crossfade, paused seek, glyph-атласы, настройки, landscape **1280 × 720** и portrait **390 × 844**, seek первого клипа FilmDirector и переход ко второму клипу, фиксированные 340 и 1020 столбцов, независимый бюджет ray-буфера, включение 144 шагов, полный оборот через синтетические PointerEvents, сохранение ракурса после отпускания, разницу верхнего и нижнего ракурса, изменение центральной области кольца между 1 и 2 секундами при неподвижной камере, GPU-сравнение кадров 120 и 0 секунды с включённой анимацией и неподвижной камерой для бесшовного цикла, отсутствие ошибок shader-компиляции и очистку ресурсов. Это функциональная проверка браузера, не измерение гарантированных 120 FPS и не тест реального смартфона. HTML harness доступен в dev-сервере; стандартная сборка основного entry не публикует его автоматически в `../glyph-nova-website/`.
