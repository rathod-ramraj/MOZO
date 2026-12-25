# Wrapped 2026 (Replay Year) Cards — Exact Design & Animation Spec

Complete source-truth specification of MUZO's **Replay Year (`REPLAY'26`)** full-screen story cards, motion engine, haptics, audio sync, share sheet, Home pill trigger, and credit card component.

Every dimension, color, easing curve, string, and millisecond value below is extracted verbatim from:
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearModel.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearMotion.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearStories.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearSlides.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearAudio.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearShareSheet.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearHost.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/year/BestPart.kt`
- `app/src/main/java/com/music/bitchord/ui/replay/ReplayStories.kt`
- `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/ReplayYearButton.kt`
- `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/replay/ReplayCard.kt`
- `app/src/main/res/values/strings.xml`

---

## 1. Architecture & Global Constants

| Property | Value |
| --- | --- |
| Availability window | `Month.DECEMBER` (Dec 1–31), after `HOME_SETTLE_MS = 900L` if `!data.summary.isEmpty` |
| Outer screen background | `#000000` (`Color.Black`), padded by `statusBarsPadding()` + `navigationBarsPadding()` |
| Story frame aspect ratio | `STORY_ASPECT = 9f / 16f` (fixed canvas, letterboxed on wider/taller screens) |
| Card surface base color | `#17171A` (`Color(0xFF17171A)`) |
| Card duration | `PAGE_MS = 15_000f` (15 s per card) |
| Content padding | `horizontal = 22.dp`, `top = CHROME_HEIGHT + 6.dp` (`102.dp`), `bottom = 72.dp` |
| Chrome reserved height | `CHROME_HEIGHT = 96.dp` |
| Back tap zone | Left `32%` of frame width (`BACK_ZONE = 0.32f`); right `68%` advances |
| Horizontal swipe threshold | `SWIPE_PX = 120f` |
| Artwork request sizes | `ROW_ART_PX = 160`, `CARD_ART_PX = 480`, `HEADER_ART_PX = 720` |
| Share capture canvas | `CARD_WIDTH = 405f` × `CARD_HEIGHT = 720f` dp (`9:16`), `ARGB_8888` PNG |
| Mute preference storage | `SharedPreferences("replay_year")`, key `"muted"` |
| Clock model | Single `SlideClock(elapsed: () -> Float, reduceMotion: Boolean, beats: HapticBeats?)` drives animations, progress bar, audio sync, and haptics simultaneously |

### Three-Beat Card Rhythm
Every card follows the same structural beat timing:
1. **Setup** (`120 ms` default): Kinetic word-by-word headline at the top.
2. **Reveal** (`YearSlide.revealAtMs`): Primary number, artwork, chart, or year slam — synchronized to land on the song clip's chorus (`seek = max(0, best.startMs + SNAP_LEAD_MS - revealAtMs)` where `SNAP_LEAD_MS = 250L`).
3. **Detail** (`revealAtMs + 300..1000 ms`): Supporting caption, count-up translation, or sub-stats.

---

## 2. Color System & Hue Rotation Wheel

### Card Backdrop (`YearBackdrop`)
- Renders `MeshGradientBackground(palette, trackKey = slide.name, animated = false)` with each card's artwork palette rotated around the HSL wheel by its fixed `hue` offset (tone/saturation preserved: `h = (h + degrees) % 360f`).
- Stacked vertical black scrim over the mesh:
  - `0.00f` → `rgba(0, 0, 0, 0.45)`
  - `0.35f` → `rgba(0, 0, 0, 0.10)`
  - `1.00f` → `rgba(0, 0, 0, 0.34)`

### Accent Color Extraction (`accentOf(palette)`)
Picks the palette color maximizing vibrancy:
```text
score(c) = S * (1 - |L - 0.5|)
```
Then forces readability on the darkened mesh:
- `S = max(S, 0.55f)`
- `L = 0.72f`
- Fallback (empty palette): `#FFFFFF`

### Confetti Palette (`confettiOf(palette)`)
For each of the 4 mesh colors:
- `S = max(S, 0.60f)`
- `L = 0.68f`
Plus `#FFFFFF` appended as the 5th color.

### 13-Card Slide Sequence, Hue Wheel, Reveal Time & Eligibility

| # | `YearSlide` | `revealAtMs` | Hue Rotation | Eligibility Condition | Audio Clip Rule (`TOP_RESERVED = 5`) |
| ---: | --- | ---: | ---: | --- | --- |
| 1 | `OPENER` | `1_200 ms` | `0°` | Always | Distinct song outside top 5 (preferred) |
| 2 | `MINUTES` | `1_600 ms` | `40°` | Always | Distinct song outside top 5 (preferred) |
| 3 | `BUSIEST_DAY` | `1_600 ms` | `75°` | `summary.busiestDay != null && summary.busiestDayMs > 0` | Distinct song outside top 5 (preferred) |
| 4 | `CLOCK` | `1_600 ms` | `120°` | `personality != null` | Distinct song outside top 5 (preferred) |
| 5 | `GENRES` | `1_600 ms` | `160°` | `summary.genres.isNotEmpty()` | Distinct song outside top 5 (preferred) |
| 6 | `ARTIST_REVEAL` | `3_400 ms` | `205°` | `summary.artists.isNotEmpty()` | #1 artist's top song |
| 7 | `TOP_ARTISTS` | `1_600 ms` | `235°` | `summary.artists.size >= 3` | #2 artist's top song |
| 8 | `SONG_REVEAL` | `3_000 ms` | `270°` | Always | #1 song |
| 9 | `TOP_SONGS` | `1_600 ms` | `300°` | `summary.songs.size >= 3` | Unused song from ranks 2–5 |
| 10 | `ALBUMS` | `1_600 ms` | `330°` | `summary.albums.size >= 3` | Distinct song outside top 5 (preferred) |
| 11 | `MONTHS` | `1_600 ms` | `20°` | `data.monthTops.size >= 2` | Distinct song outside top 5 (preferred) |
| 12 | `DISCOVERY` | `1_600 ms` | `100°` | Always | Distinct song outside top 5 (preferred) |
| 13 | `SUMMARY` | `1_600 ms` | `180°` | Always | #1 song |

### Listening Personality Thresholds (`personalityOf(hours: List<Long>)`)

| Personality | Hours Checked | Minimum Share | Headline String | Detail String |
| --- | --- | ---: | --- | --- |
| `NIGHT_OWL` | `22–23`, `0–3` | `>= 0.30` | `Night Owl` | `So much of your listening happened after 10 pm.` |
| `EARLY_BIRD` | `5–9` | `>= 0.30` | `Early Riser` | `Your days started with music before 10 am.` |
| `GOLDEN_HOUR` | `17–21` | `>= 0.40` | `Golden Hour` | `Evenings were when the music came out.` |
| `DAYTIME` | `10–16` | `>= 0.50` | `Daytime Drifter` | `You kept the music going through the day.` |
| `ALL_DAY` | Fallback (`total > 0`) | — | `Around the Clock` | `Morning, noon or night, something was playing.` |
| `null` | `total <= 0` | — | *(card skipped)* | — |

---

## 3. Typography Tokens

| Token | Font Size | Line Height | Weight | Letter Spacing | Color | Font Family |
| --- | ---: | ---: | --- | ---: | --- | --- |
| `Setup` | `30.sp` | `34.sp` | `W900` (bold run) / `W500` (plain run) | `-0.5.sp` | `#FFFFFF` / `rgba(255,255,255,0.82)` | App default |
| `Huge` / `huge(size)` | parameter | `size * 0.95f` | `W900` | `-3.sp` (overridden per card) | `#FFFFFF` (or `accent`) | App default |
| `YearDigits` | `112.sp` | `106.4.sp` | `W900` | `-3.sp` | `#FFFFFF` | `sf_pro_display_heavy.otf` (Opener digits only) |
| `Detail` | `19.sp` | `24.sp` | `W600` | default | `#FFFFFF` | App default |
| Chrome title (`Replay 26`, `MUZO`) | `titleMedium` | default | `W700` | default | `#FFFFFF` / `rgba(255,255,255,0.90)` | App default |
| Month narrow grid label | `10.sp` | default | `W700` | default | `rgba(255,255,255,0.60)` | App default |
| RankList row title | `24.sp` (#1) / `19.sp` (rest) | default | `W800` | default | `#FFFFFF` | App default |
| RankList row subtitle | `14.sp` | default | `W500` | default | `rgba(255,255,255,0.70)` | App default |
| Months ribbon song title | `15.sp` | default | `W700` | default | `#FFFFFF` | App default |
| Summary column header / stat label | `14.sp` | default | `W700` | default | `rgba(255,255,255,0.70)` | App default |
| Summary list rank / item | `17.sp` | default | `W900` (rank) / `W700` (name) | default | `accent` / `#FFFFFF` | App default |

> **Why `sf_pro_display_heavy.otf` on `OPENER`:** The app's default font family stops at Bold (falling back on `W900`), which reads too light for the four-digit hero year.

---

## 4. Complete Animation System & Primitives

### 4.1 Easing Functions (`ReplayYearMotion.kt`)
```kotlin
window(t, start, duration) = ((t - start) / max(1, duration)).coerceIn(0f, 1f)
easeOutCubic(x)            = 1f - (1f - x).pow(3)
easeInOutCubic(x)          = if (x < 0.5f) 4f * x³ else 1f - (-2f * x + 2f)³ / 2f
easeOutBack(x, s = 1.70158f) = 1f + (s + 1f) * (x - 1f)³ + s * (x - 1f)²
```

### 4.2 Haptic Beat Scheduler (`HapticBeats`)
- Uses a `TreeMap<Long, Haptic>` keyed by millisecond timestamp.
- Strongest beat in `(afterMs, untilMs]` wins when multiple beats overlap:
  - `Haptic.Slam` = weight `3`
  - `Haptic.Tap` = weight `2`
  - `Haptic.Tick` (and other) = weight `1`
- Under `reduceMotion = true`, `Haptic.Tick` is suppressed (only `Tap`/`Slam` fire).

### 4.3 Layer Modifiers

| Modifier | Parameters & Defaults | Transform / Alpha Curve | Haptic Trigger | Reduced Motion |
| --- | --- | --- | --- | --- |
| `Modifier.enter(...)` | `duration = 560`, `fromY = 36.dp`, `fromX = 0.dp`, `fromScale = 1f`, `fromRotation = 0f`, `haptic = Tick` | `alpha = easeOutCubic(min(1, p * 1.6))`; `e = easeOutBack(p)` drives `translationY`, `translationX`, `scaleX/Y`, `rotationZ` | `start + duration * 45 / 100` | Alpha fade only; no movement/scale/rotation |
| `Modifier.slam(...)` | `duration = 480`, `from = 2.6f` | `alpha = easeOutCubic(min(1, p * 2.2))`; `scale = from + (1 - from) * easeOutBack(p, overshoot = 1.2f)`. Post-landing shake (`after = t - (start + duration)` in `0..420ms`): `decay = exp(-after / 90f)`, `tx = sin(after / 14f) * 14.dp * decay`, `rotZ = sin(after / 19f) * 2.2° * decay` | `Haptic.Slam` at `start + duration * 6 / 10` | Alpha fade only |
| `Modifier.shake(clock, at)` | `SHAKE_MS = 420f` | For `after = t - at` in `0..420ms`: `decay = exp(-after / 110f)`, `tx = sin(after / 11f) * 7.dp * decay`, `ty = cos(after / 13f) * 5.dp * decay` | *(none)* | Disabled |
| `Modifier.breathe(...)` | `amount = 0.025f`, `periodMs = 2_600f` | `after = t - start`; `ramp = min(1, after / 600f)`; `scale = 1f + amount * ramp * sin(2π * after / periodMs)` | *(none)* | Disabled |

### 4.4 Animated Composables

#### `KineticText(runs, start, style, stagger = 55, color = White, center = false)`
- Splits runs into words inside a `FlowRow`.
- Word spacing: `style.fontSize.value.dp * 0.16f`.
- Bold runs: `FontWeight.W900`, alpha `1.0f`; plain runs: `FontWeight.W500`, alpha `0.82f`.
- Each word `i` applies `.enter(clock, start + i * stagger, fromY = 30.dp, fromRotation = if (i % 2 == 0) 7f else -5f)`.

#### `CountUp(target, start, duration, style, color = White, format)`
- Interpolates `0 → target` using `easeOutCubic(window(t, start, duration))`.
- Schedules `COUNT_TICKS = 14` decelerating `Haptic.Tick` beats at:
  `t_k = start + duration * (1 - cbrt(1 - k / 14))`
- Schedules `Haptic.Tap` at `start + duration`.

#### `Burst(at, colors, count = 56, seed = 7)`
- Duration: `BURST_SECONDS = 1.6f`.
- Alpha fade: `1 - (t / 1.6)²`.
- Physics:
  - `reach = size.minDimension / 2f`
  - `gravity = reach * 0.9f`
  - `speed = [0.45..1.20] * reach * 1.7f`
  - `drag = 1 - exp(-t * 3.2f)`
  - `x = cx + cos(angle) * speed * drag / 3.2f`
  - `y = cy + sin(angle) * speed * drag / 3.2f + 0.5f * gravity * t²`
- Particle size: `4..11.dp`.
- 50% rectangles (`side × side / 2`, spinning `spin + t * 540°`); 50% circles (`radius = side / 2.6`).
- Disabled when `reduceMotion = true`.

#### `OrbitRings(start, color)`
- 3 concentric stroked arcs expanding over `900 ms` with `easeOutCubic(window(t, start, 900))`.
- Continuous rotation: `turn = t / 40f`.
- Per ring `i ∈ {0, 1, 2}`:
  - Radius: `base * (0.62f + i * 0.17f) * grow`
  - Start angle: `turn * (if (i % 2 == 0) 1f else -0.7f) + i * 40°`
  - Sweep angle: `250° - i * 50°`
  - Stroke width: `(2.5f - i * 0.5f).dp`
  - Alpha: `0.55f - i * 0.14f`

### 4.5 Slide Transitions (`transitionInto`, cycling by `slide.ordinal % 3`)
- Timing: `enterMs = 420 ms`, `exitMs = 320 ms`.
- Reduced motion fallback: `fadeIn(220 ms)` / `fadeOut(180 ms)`.

| `ordinal % 3` | Transition Style | Forward Enter | Forward Exit | Backward Enter | Backward Exit |
| :---: | --- | --- | --- | --- | --- |
| `0` | **Zoom** | `scaleIn(0.82f) + fadeIn` | `scaleOut(1.20f) + fadeOut` | `scaleIn(1.18f) + fadeIn` | `scaleOut(0.85f) + fadeOut` |
| `1` | **Vertical Rise** | `slideInVertically(+h/2) + fadeIn` | `slideOutVertically(-h/4) + fadeOut` | `slideInVertically(-h/2) + fadeIn` | `slideOutVertically(+h/4) + fadeOut` |
| `2` | **Horizontal Sweep** | `slideInHorizontally(+w) + fadeIn(210 ms)` | `slideOutHorizontally(-w/3) + fadeOut` | `slideInHorizontally(-w) + fadeIn(210 ms)` | `slideOutHorizontally(+w/3) + fadeOut` |

---

## 5. Exact Card-by-Card Specifications (All 13 Slides)

All cards render inside a `Column` with `padding(horizontal = 22.dp, top = 102.dp, bottom = 72.dp)`.

### Card 1 — `OPENER` (`reveal = 1_200 ms`, hue `0°`, Zoom transition)
- **Copy:**
  - Setup: `"Your {year} in MUZO"` (`Setup`, bold)
  - Hero: `{year}` (4 digits individually animated)
  - Detail: `"Let’s look back at what you played."` (`Detail`, `W500`, white `0.80f`)
- **Layout:**
  - `SetupLine`
  - `Spacer(12.dp)`
  - Centered `Box(fillMaxWidth, weight = 1f)`:
    - Layer 1: `CoverWall` — 3 tilted (`rotationZ = -9°`) rows of `96.dp` covers (`RoundedCornerShape(10.dp)`, `CARD_ART_PX = 480`), `10.dp` gap (`WALL_GAP`), extending `90.dp` past each side (`WALL_BLEED`), masked vertically via `CompositingStrategy.Offscreen` + `BlendMode.DstIn` gradient (`0f → transparent`, `0.2f → opaque`, `0.8f → opaque`, `1f → transparent`). Uses up to `WALL_ROWS * 7 = 21` distinct song/album artworks.
    - Layer 2: Radial shade scrim under digits: `0f → rgba(0,0,0,0.68)`, `0.7f → rgba(0,0,0,0.30)`, `1f → transparent`.
    - Layer 3: `Burst(at = 1_200, colors = confetti, count = 56, seed = 7)`.
    - Layer 4: `Row` of 4 digits (`sf_pro_display_heavy`, `112.sp`, `W900`, `letterSpacing = -3.sp`, shadow `rgba(0,0,0,0.60)` offset `(0, 6f)` blur `28f`).
  - `Spacer(12.dp)`
  - Detail text + `Spacer(8.dp)`.
- **Exact Animation Timeline:**
  - `60 ms`: `CoverWall` container settles from scale `1.18 → 1.0` & alpha `0 → 0.6` (`easeOutCubic`, `1_500 ms`).
  - `60 / 180 / 300 ms`: Rows 0/1/2 sweep in horizontally (`340.dp`, `1_100 ms`, `easeOutCubic`), drifting endlessly at `16.dp/s` (row 0 & 2 left, row 1 right). `Tick` beats at `420 / 540 / 660 ms`.
  - `120 ms`: `SetupLine` words enter (`55 ms` stagger).
  - `380 / 570 / 760 / 950 ms`: Digits 0–3 `.slam(from = 3.2f, duration = 480 ms)` (`190 ms` stagger, `Haptic.Slam` each).
  - `1_200 ms`: `Burst` explodes + `Row.shake(1_200)` (`420 ms`).
  - `1_500 ms`: Detail text `.enter()` (`560 ms`, `fromY = 36.dp`).

---

### Card 2 — `MINUTES` (`reveal = 1_600 ms`, hue `40°`, Vertical Rise transition)
- **Copy:**
  - Setup: `"This year you listened for"`
  - Hero: `{grouped(minutes)}` + `"minute"`/`"minutes"` (`accent`)
  - Bottom kinetic sentence: `"That’s "` (plain) + `"{days} days"` (if `days >= 1`, `%.1f`) or `"{hours} hours"` (bold) + `" of music."` (plain), `26.sp` / `30.sp` line height.
- **Layout:**
  - `SetupLine` → `Spacer(weight = 0.7f)`
  - Left-aligned `Box(fillMaxWidth)`:
    - `OrbitRings(start = 1_600, color = accent)` (`aspectRatio(1f)`)
    - `Burst(at = 3_500, colors = confetti)`
    - `Column.shake(clock, 3_500)`:
      - `CountUp`: `104.sp` (or `84.sp` if `digits > 6`), `huge(...)`, white
      - `"minutes"`: `huge(40.sp)`, `accent`
  - `Spacer(weight = 1f)`
  - Bottom `KineticText`.
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `1_600 ms`: `CountUp` begins (`countFor = 1_900 ms`, 14 decelerating `Tick` beats), container `.enter(duration = 320, fromY = 0.dp, fromScale = 0.6f)`, `OrbitRings` expand (`900 ms`).
  - `1_850 ms`: `"minutes"` label `.enter()`.
  - `3_500 ms` (`landed = reveal + 1_900`): `Haptic.Slam`, `Burst` explodes, `Column.shake(3_500)`, and `CountUp` punches scale `1f + 0.14f * sin(p * π)` over `360 ms` anchored at `TransformOrigin(0f, 0.5f)`.
  - `3_950 ms` (`landed + 450`): Bottom `KineticText` enters (`55 ms` stagger).

---

### Card 3 — `BUSIEST_DAY` (`reveal = 1_600 ms`, hue `75°`, Horizontal Sweep transition)
- **Copy:**
  - Setup: `"Your biggest day was"`
  - Hero: `{formatDay(busiest)}` (`huge(58.sp)`, `accent`)
  - Detail: `"{minutes} minutes of music in one day"` (`Detail`)
  - Optional song row: `44.dp` cover (`RoundedCornerShape(5.dp)`, `ROW_ART_PX = 160`) + `12.dp` gap + `"Mostly {song.title}"` (`Detail`, `W500`, max 2 lines, ellipsis)
- **Layout:**
  - `SetupLine` → `Spacer(10.dp)` → Date Hero → `Spacer(18.dp)` → `YearGrid(weight = 1f)` → `Spacer(14.dp)` → Detail → optional `Spacer(10.dp)` + song row.
- **`YearGrid` Canvas (12 months × 31 days):**
  - Left column: narrow month initials (`10.sp`, `W700`, white `0.60f`), `padding(end = 6.dp)`, `SpaceEvenly`.
  - Cells: `rowH = height / 12`, `cell = min(width / 31, rowH)`, `gap = cell * 0.18f`, `box = cell - gap`, `cornerRadius = box * 0.28f`.
  - Inactive day: white alpha `0.08f`. Active day: `accent` alpha `0.25f + 0.75f * (dayMs / maxDayMs)`.
  - Busiest day highlight: solid `#FFFFFF` cell + expanding white stroked ring (`2.dp`), radius `box * (1f + ring * 6f)`, alpha `1 - ring`.
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `200 + m * 70 ms` (`m = 0..11`, ending `970 ms`): Each month label `.enter(fromX = -12.dp, fromY = 0.dp)` and its grid row fades in over `420 ms` (`easeOutCubic`).
  - `1_600 ms`: Hero date `.slam(from = 2.2f)` + busiest day cell turns white and fires `900 ms` pulse ring (`easeOutCubic`, disabled under `reduceMotion`).
  - `2_100 ms` (`reveal + 500`): Minutes caption `.enter()`.
  - `2_450 ms` (`reveal + 850`): `"Mostly {song}"` row `.enter()`.

---

### Card 4 — `CLOCK` (`reveal = 1_600 ms`, hue `120°`, Zoom transition)
- **Copy:**
  - Setup: `"You came alive around"`
  - Center peak label: `{formatHour(peak)}` (`huge(34.sp)`, `letterSpacing = -1.sp`, white)
  - Personality title: e.g. `"Night Owl"` (`huge(50.sp)`, `letterSpacing = -1.5.sp`, `accent`)
  - Personality detail: `Detail` white
- **Layout:**
  - `SetupLine` → `Spacer(weight = 0.4f)` → Radial Clock `Box(fillMaxWidth, aspectRatio = 1.15f)` → `Spacer(weight = 0.5f)` → Personality title → `Spacer(8.dp)` → Personality detail.
- **24-Hour Radial Bar Canvas:**
  - `outer = minDimension / 2f`, `inner = outer * 0.42f`.
  - Hour `h ∈ 0..23`: angle `(h / 24f) * 2π - π/2` (midnight at 12 o'clock, clockwise).
  - Bar length: `(outer - inner) * (0.12f + 0.88f * normalizedHour) * easeOutBack(grow)`.
  - Normal bar: `rgba(255,255,255,0.55)`, `strokeWidth = 5.dp`, `StrokeCap.Round`.
  - Peak bar (after `t > reveal`): `accent`, `strokeWidth = 9.dp`, pulsing length `1f + 0.08f * sin((t - reveal) / 160f)` (disabled under `reduceMotion`).
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `BAR_START = 150 ms`, `BAR_STAGGER = 45 ms`, `BAR_GROW = 520 ms`: Hour bars sweep clockwise (`150..1_185 ms` start, each growing `520 ms` with `easeOutBack`, firing `Haptic.Tick` at `45%` progress).
  - `1_600 ms`: Peak hour `.slam(from = 2f)` + peak ray switches to `accent` and pulses.
  - `2_250 ms` (`reveal + 650`): Personality title `.enter(fromScale = 0.5f, fromY = 0.dp, haptic = Haptic.Tap)`.
  - `2_600 ms` (`reveal + 1_000`): Personality detail `.enter()`.

---

### Card 5 — `GENRES` (`reveal = 1_600 ms`, hue `160°`, Vertical Rise transition)
- **Copy:**
  - Setup: `"Your sound this year"`
  - Up to 5 ranked genres (titlecased first char).
- **Layout:**
  - `SetupLine` → `Spacer(weight = 0.5f)` → `Column(fillMaxWidth, clipToBounds)` → `Spacer(weight = 1f)`.
  - Each row (`Alignment.Bottom`):
    - Rank number: `huge(size * 0.42f)`, `accent`, `padding(end = 8.dp, bottom = 6.dp)`.
    - Genre name (`BasicText`, `maxLines = 1`, `softWrap = false`, `TextAutoSize.StepBased(min = size * 0.45f, max = size, step = 1.sp)`):
      - Rank 1: `70.sp`, `accent`, `lineHeight = 0.95.em`.
      - Ranks 2–5: `60.sp`, `#FFFFFF`, `lineHeight = 0.95.em`.
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `1_600 + index * 240 ms` (`1_600, 1_840, 2_080, 2_320, 2_560 ms`): Each row `.enter(duration = 620, fromX = -300.dp if even else +300.dp, fromY = 0.dp, fromRotation = -8° if even else +8°, haptic = Haptic.Tap)`.
  - `2_300 ms` (`reveal + 700`): Rank 1 starts `.breathe(amount = 0.025f, periodMs = 2_600f)`.

---

### Card 6 — `ARTIST_REVEAL` (`reveal = 3_400 ms`, hue `205°`, Horizontal Sweep transition)
- **Copy:**
  - Setup: `"Your top artist this year was…"`
  - Countdown runners: `"#{rank}  {artist.title}"` (`huge(34.sp)`, `letterSpacing = -1.sp`, white `0.90f`)
  - Hero name: `{top.title}` (`huge(46.sp)`, `letterSpacing = -1.5.sp`, `KineticText`)
  - Detail: `"{minutes} minutes together  ·  {plays} play(s)"` (`Detail`)
- **Layout:**
  - `SetupLine`
  - Centered `Box(fillMaxWidth, weight = 1f)`:
    - Countdown text layer (ranks #5 → #4 → #3 → #2 reversed)
    - `OrbitRings(start = 3_400, color = accent, size = 300.dp)`
    - `Burst(at = 3_780, colors = confetti, size = 340.dp)`
    - Artist `Cover`: `210.dp`, `CircleShape`, `HEADER_ART_PX = 720`, `elevated = true` (`18.dp` shadow).
  - `KineticText` artist name → `Spacer(8.dp)` → Detail.
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `1_500..3_400 ms`: Runners #5→#2 flash sequentially (`step = min(420, (3_400 - 1_500) / runners.size)`). Each runner's alpha = `sin(p * π)` and scale = `0.7f + 0.5f * p`, with `Haptic.Tap` at midpoint.
  - `3_400 ms`: Artist portrait `.slam(from = 2.4f)` + `OrbitRings` expand (`900 ms`).
  - `3_780 ms` (`reveal + 380`): `Burst` explodes.
  - `3_820 ms` (`reveal + 420`): Artist name `KineticText` enters (`55 ms` stagger).
  - `4_300 ms` (`reveal + 900`): Detail text `.enter()` + artist portrait begins `.breathe()`.

---

### Card 7 — `TOP_ARTISTS` (`reveal = 1_600 ms`, hue `235°`, Zoom transition)
Shared `RankList` layout with `title = "Your top artists"`, `summary.artistRows(5)`, `circular = true`.
- **Layout:**
  - `SetupLine` → `Spacer(weight = 0.4f)` → up to 5 rows (`padding(vertical = 7.dp)`):
    - Rank number (`width = 44.dp`, `letterSpacing = -1.sp`): #1 `46.sp` `accent`, rest `32.sp` white `0.85f`.
    - `Cover` (`CircleShape`, `96.dp` / `HEADER` no: `CARD_ART_PX = 480` + `elevated = true` for #1; `62.dp` / `ROW_ART_PX = 160` for rest).
    - `Spacer(14.dp)` → Title (`24.sp` / `19.sp`, `W800`, 1 line ellipsis) + optional Subtitle (`14.sp`, `W500`, white `0.70f`).
  - `Spacer(weight = 1f)`.
- **Exact Animation Timeline (note `RankList` hardcodes internal `reveal = 900 ms`):**
  - `120 ms`: `SetupLine` enters.
  - `900 + index * 170 ms` (`900, 1_070, 1_240, 1_410, 1_580 ms`): Rows `.enter(duration = 600, fromX = 140.dp, fromY = 0.dp, fromRotation = 3°, haptic = Haptic.Tap)`.
  - `1_600 ms` (`900 + 700`): Row #1 cover begins `.breathe()`.

---

### Card 8 — `SONG_REVEAL` (`reveal = 3_000 ms`, hue `270°`, Vertical Rise transition)
- **Copy:**
  - Setup: `"And your song of the year…"`
  - Placeholder sleeve: `"?"` (`huge(110.sp)`, white `0.75f`)
  - Hero song title: typed out letter-by-letter (`huge(42.sp)`, `letterSpacing = -1.2.sp`, max 2 lines ellipsis)
  - Artist: `Detail` (`fontSize = 21.sp`), `accent`
  - Play count: `"Played {plays} time(s)"` (`Detail`)
- **Layout:**
  - `SetupLine`
  - Centered `Box(fillMaxWidth, weight = 1f)`:
    - Mystery sleeve: `230.dp`, `RoundedCornerShape(10.dp)`, `rgba(255,255,255,0.14)`
    - `OrbitRings(start = 3_000, color = accent, size = 320.dp)`
    - `Burst(at = 3_300, colors = confetti, size = 360.dp, seed = 11)`
    - Album `Cover`: `236.dp`, `RoundedCornerShape(10.dp)`, `HEADER_ART_PX = 720`, `elevated = true`
  - Typed title → Artist → `Spacer(6.dp)` → Play count.
- **Exact Animation Timeline:**
  - `0..3_000 ms`: Mystery sleeve breathes (`scale = 0.92 + 0.05 * sin(t / 180f)`, `rotationZ = sin(t / 260f) * 3°`), fades out over `2_880..3_040 ms` (`window(t, reveal - 120, 160)`).
  - `120 ms`: `SetupLine` enters.
  - `3_000 ms`: Album sleeve `.slam(from = 1.8f)` + 3D Y-flip `rotationY = 90° * (1 - easeOutCubic(window(t, 3_000, 420)))` (`cameraDistance = 14f * density`) + `OrbitRings` expand (`900 ms`).
  - `3_250 ms` (`reveal + TYPE_DELAY(250)`): Typewriter begins at `TYPE_MS = 38 ms/char`; `Haptic.Tick` for up to `TYPED_FELT = 40` chars.
  - `3_300 ms` (`reveal + 300`): `Burst` (`seed = 11`) explodes.
  - `3_600 ms` (`reveal + 600`): Artist `.enter()`.
  - `3_900 ms` (`reveal + 900`): Play count `.enter()` + cover begins `.breathe()`.

---

### Card 9 — `TOP_SONGS` (`reveal = 1_600 ms`, hue `300°`, Horizontal Sweep transition)
Shared `RankList` layout with `title = "The rest of your top songs"`, `summary.songRows(5).drop(1)` (ranks #2–#5, square `RoundedCornerShape(6.dp)` covers, `circular = false`).
- Same spacing and animation timeline as Card 7 (`900 + index * 170 ms`, `fromX = 140.dp`, `fromRotation = 3°`, `duration = 600 ms`, `Haptic.Tap`; first visible row breathes at `1_600 ms`).

---

### Card 10 — `ALBUMS` (`reveal = 1_600 ms`, hue `330°`, Zoom transition)
Shared `RankList` layout with `title = "Albums you lived in"`, `summary.albumRows(5)`, square `RoundedCornerShape(6.dp)` covers, `circular = false`.
- Same spacing and animation timeline as Card 7 (`900 + index * 170 ms`, `fromX = 140.dp`, `fromRotation = 3°`, `duration = 600 ms`, `Haptic.Tap`; rank #1 breathes at `1_600 ms`).

---

### Card 11 — `MONTHS` (`reveal = 1_600 ms`, hue `20°`, Vertical Rise transition)
- **Copy:**
  - Setup: `"Your year, month by month"`
  - Per month card: short uppercase month (`huge(28.sp)`, `letterSpacing = 0.sp`, `accent`) + cover + song title (`15.sp`, `W700`, 1 line ellipsis).
- **Layout:**
  - `SetupLine` → `Spacer(weight = 0.5f)` → clipped horizontal ribbon `BoxWithConstraints(height = 226.dp)` (`card 156.dp + 70.dp`), `gap = 14.dp`, cover `156.dp` `RoundedCornerShape(8.dp)` (`CARD_ART_PX = 480`, `elevated = true`) → `Spacer(weight = 1f)`.
  - Alternating polaroid tilt: `rotationZ = -2°` (even) / `+2°` (odd).
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `500 + index * 90 ms`: Each month card `.enter(fromY = 60.dp, fromRotation = -6° if even else +6°)`.
  - `RIBBON_START = 1_500 ms` to `10_500 ms` (`RIBBON_MS = 9_000 ms`): Ribbon translates `0 → -travel` where `travel = max(0, (156 + 14) * count - 14 - maxWidth)` using `easeInOutCubic`. Fires `Haptic.Tick` at the exact inverse-eased time each time one full card width (`170.dp`) passes (via 24-step binary search `inverseOf(::easeInOutCubic, ...)`).

---

### Card 12 — `DISCOVERY` (`reveal = 1_600 ms`, hue `100°`, Horizontal Sweep transition)
- **Copy:**
  - Setup: `"This year you explored"`
  - Up to 3 positive stats: `songs`, `artists`, `albums`.
- **Layout:**
  - `SetupLine` → `Spacer(weight = 0.5f)` → vertical rows (`Alignment.Bottom`):
    - `CountUp`: `huge(80.sp)`, `accent` for first row, `#FFFFFF` for rows 2–3.
    - `Spacer(10.dp)` + plural word (`huge(28.sp)`, `letterSpacing = -0.5.sp`, `padding(bottom = 12.dp)`).
  - `Spacer(weight = 1f)`.
- **Exact Animation Timeline:**
  - `120 ms`: `SetupLine` enters.
  - `1_600 / 2_150 / 2_700 ms` (`reveal + index * 550 ms`): Each row `.enter(fromX = -160.dp, fromY = 0.dp)` and starts `CountUp(duration = 1_300 ms)` (14 decelerating `Tick` beats + final `Tap`).

---

### Card 13 — `SUMMARY` (`reveal = 1_600 ms`, hue `180°`, Zoom transition)
- **Copy:**
  - Header: `"Your {year}"` (`huge(44.sp)`, `letterSpacing = -1.5.sp`)
  - Left column: `"Top artists"` (up to 5)
  - Right column: `"Top songs"` (up to 5)
  - Bottom left stat: `"Minutes listened"` + `{grouped(minutes)}` (`huge(30.sp)`, `letterSpacing = -0.8.sp`)
  - Bottom right stat (if genre exists): `"Top genre"` + `{titlecased genre}` (`huge(30.sp)`, `letterSpacing = -0.8.sp`)
- **Layout:**
  - Header `Row` (`Alignment.CenterVertically`): Top artist `Cover` (`112.dp`, `CircleShape`, or song `RoundedCornerShape(8.dp)`, `CARD_ART_PX = 480`, `elevated = true`) + `Spacer(16.dp)` + title.
  - `Spacer(26.dp)` → Two equal columns (`Spacer(14.dp)` between).
  - `Spacer(weight = 1f)` → Two bottom stats (`Spacer(14.dp)` between).
- **Exact Animation Timeline:**
  - `200 ms`: Hero cover `.slam(from = 1.8f)`.
  - `450 ms`: `"Your {year}"` title `.enter()`.
  - `700 ms`: Artists column header `.enter()`; items enter at `820 / 930 / 1_040 / 1_150 / 1_260 ms` (`fromY = 18.dp`, `110 ms` stagger).
  - `950 ms`: Songs column header `.enter()`; items enter at `1_070 / 1_180 / 1_290 / 1_400 / 1_510 ms` (`fromY = 18.dp`, `110 ms` stagger).
  - `1_900 ms`: Minutes stat `.enter(fromScale = 0.7f)`.
  - `2_100 ms`: Top genre stat `.enter(fromScale = 0.7f)`.

---

## 6. Chrome, Building Screen, Gestures & Audio Engine

### Story Chrome (`YearChrome`, `horizontal = 20.dp`)
- Top-right utility buttons (`padding(top = 10.dp)`): Mute (`30.dp`) + `8.dp` gap + Close (`30.dp`), each clipped to `CircleShape` with `4.dp` inner padding.
- `Spacer(6.dp)` → Segmented progress bar: `height = 2.5.dp`, `RoundedCornerShape(2.dp)`, `4.dp` gap, track `rgba(255,255,255,0.28)`, fill `#FFFFFF`.
- `Spacer(14.dp)` → Header row: `"Replay {year % 100}"` (`titleMedium`, `W700`, white) on left; logo (`26.dp × 17.dp`, white `0.90f`) + `7.dp` gap + `"MUZO"` (`titleMedium`, `W700`, white `0.90f`) on right.
- Floating Share Button: `Alignment.BottomEnd`, `padding(end = 20.dp, bottom = 18.dp)`, `44.dp` circle, `rgba(255,255,255,0.18)`, `Icons.Rounded.IosShare` `20.dp` white.

### Building / Loading Screen (`Building()`)
- `BUILD_MIN_MS = 1_200L`, `BUILD_MAX_MS = 2_500L`, `LOOKUPS_AT_ONCE = 3`, `PRIME_AFTER_MS = 1_200L`.
- Centered `OrbitRings(160.dp, #FFFFFF)` + `Spacer(20.dp)` + `"Building your year…"` (`titleLarge`, `W800`, breathing `amount = 0.04f`, `periodMs = 1_400f`).

### Gestures & Lifecycle
- Left `32%` tap → previous card; right `68%` tap → next card (or close on last).
- Press-and-hold anywhere freezes `SlideClock`, audio, and haptics simultaneously; empty `onLongPress = {}` prevents accidental skip on release.
- Horizontal drag `|dragged| > 120f px` steps cards.
- Lifecycle `< STARTED` or open share sheet (`paused = true`) pauses everything.

### Dual-Deck Audio Engine (`YearClipPlayer`)
- Two dedicated `ExoPlayer` instances reading straight from `AudioCache.opusShareSource` (no history/queue/scrobble/notification pollution, no audio focus stolen).
- Crossfade & volume ramps (stepped every `STEP_MS = 16L`):
  - `FADE_IN_MS = 500L` using `sqrt(t)` (rises fast)
  - `FADE_OUT_MS = 420L` using `t²` (falls late, preventing mid-crossfade dip)
  - `MUTE_FADE_MS = 200L`
- Chorus detection (`BestPart.kt`):
  1. **YouTube Heatmap (`MARKER_TYPE_HEATMAP`)**: Smooth window `±4.5 s`, trend median `±45 s`, floor `0.05f`, minimum rise `8%` & lift `0.03f`, skip first `5 s` / last `30 s`, minimum song `60 s`, backed down to half-peak rise.
  2. **Synced Lyrics Chorus**: Most repeated line (`>= 2` repeats, length `>= 4`).
  3. **Fallback**: `30%` into song (min `20_000 ms`), or `45_000 ms` if duration unknown.
- Card seek formula: `seek = max(0, best.startMs + 250L - slide.revealAtMs)` so the chorus hits right on `revealAtMs`.

---

## 7. Share Sheet (`ReplayYearShareSheet.kt`)

- Renders off-screen `YearCardStill`: exact same backdrop + `SlideClock(PAGE_MS)` (final settled state) + chrome (`still = true`, hides utility buttons/share FAB).
- Fixed logical capture dimensions: `405f × 720f` dp (`9:16`), exported as `ARGB_8888` PNG.
- Preview card width: `42%` of sheet width, `RoundedCornerShape(18.dp)`.
- Waits `SETTLE_MS = 1_200L` before reading the `GraphicsLayer` bitmap so covers/fonts finish drawing.
- Save filename: `"{year}-{slide.name.lowercase()}"` · Share filename: `"replay-year.png"`.

---

## 8. Home Entry Pill Button (`REPLAY'26`)

Source: `sharedUi/src/jvmSharedMain/kotlin/com/music/bitchord/ui/screens/ReplayYearButton.kt`.

- **Label:** `"REPLAY'" + (year % 100).padStart(2, '0')` + `Icons.Rounded.PlayArrow`.
- **Dimensions:** Caller height `h`, pill `RoundedCornerShape(h / 2)`, padding `start = h * 0.42f`, `end = h * 0.30f`, icon gap `h * 0.16f`, play icon `h * 0.62f`.
- **Typography:** `fontSize = (h * 0.5f).toSp()`, `lineHeight = fontSize`, `FontWeight.W900`, `#FFFFFF`.
- **Dynamic Color (`pillColor`):** Picks artwork color maximizing `S * (1 - |L - 0.5|)`, clamped to `HSL(h, clamp(S, 0.55f, 0.85f), 0.40f)`. Fallback: `#E5243B`.
- **Split-Flap Roll Loop (2 linear `Animatable`s, zero recomposition/frame):**
  - `GLYPH_STAGGER = 45f`, `GLYPH_MS = 380f`, `PLAY_MS = 300f`, `OUT_STAGGER = 30f`, `OUT_MS = 240f`, `LOOP_PAUSE_MS = 5_000L`.
  - Overshoot easing `backOut(x)`: `c1 = 1.9f`, `c3 = 2.9f`, `y = x - 1`, `1 + c3 * y³ + c1 * y²`.
  - Odd 1-based glyphs (`index % 2 == 0`) enter from above (`from = -1f`), even from below (`from = +1f`). `span = height + 4.dp`, `translationY = from * span * (1 - backOut(p)) - from * span * q²`.
  - Play icon starts at `glyphs.length * 45f + 190f` for `300f`: scale `(0.6 + 0.4 * backOut(p)) * (1 - q)`, alpha `min(1, p * 2) * (1 - q)`.
  - Press scale: `0.96f` via `tween(120 ms)`, haptic `TextHandleMove`.
  - Reduced motion: jumps straight to `inEnd`, no loop.

---

## 9. Replay Credit Card Component (`ReplayCard.kt`)

- **Dimensions:** Real ISO card aspect ratio `CARD_RATIO = 1.586f` (85.6 × 54 mm), `RoundedCornerShape(20.dp)`, `shadow(16.dp)`, padding `18.dp` horizontal / `16.dp` vertical.
- **Backdrop:** Static `MeshGradientBackground(blurRadius = 34.dp, animated = false)` + vertical scrim `0.0 → 0.18`, `0.55 → 0.30`, `1.0 → 0.55`.
- **Top bar:** Top-left uppercase `labelSmall` `W700` tracking `1.4.sp`, line-height `13.sp`, white `0.72f`; top-right logo `34.dp × 22.dp`.
- **Hero value:** `27.sp` / `30.sp` `W800`, `PolishedInk` vertical gradient (`#FFFFFF` → `#F3F4F8` → `#C9CCD6`), `EmbossShadow` (`#99000000`, offset `(0, 2.5f)`, blur `4f`).
- **Label:** Uppercase `labelSmall` `W700` tracking `1.8.sp`, white `0.65f`.
- **Footer:** Embossed monospace `W600` tracking `1.6.sp` holder name (`13.sp`) + optional detail (`0.60f`) + right-aligned `MEMBER SINCE` (`7.sp`/`8.sp`, tracking `0.8.sp`, white `0.55f`) above `12.sp` `MM/YY`.
- **Helpers:** `RankBadge` (`28.dp` wide; rank #1 `titleLarge` accent, rest `titleMedium` white `0.45f`); `InitialTile` (deterministic hue from `text.hashCode()`, `S = 0.55f`, `L = 0.45f`, gradient to `0.55f` alpha).

---

## 10. Web / CSS / Framer Motion Cheat Sheet

| Kotlin Primitive | CSS / Framer Motion Equivalent |
| --- | --- |
| `easeOutCubic(x)` | `cubic-bezier(0.33, 1, 0.68, 1)` |
| `easeInOutCubic(x)` | `cubic-bezier(0.65, 0, 0.35, 1)` |
| `easeOutBack(x, 1.70158)` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| `easeOutBack(x, 1.2)` (slam) | `cubic-bezier(0.34, 1.38, 0.64, 1)` |
| `backOut(x, c1=1.9)` (pill) | `cubic-bezier(0.34, 1.65, 0.64, 1)` |
| `enter(560ms, y=36)` | `initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, ease: [0.34, 1.56, 0.64, 1] }}` |
| `slam(480ms, from=2.6)` | `initial={{ opacity: 0, scale: 2.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.48, ease: [0.34, 1.38, 0.64, 1] }}` + `420 ms` damped sin shake |
| `breathe(0.025, 2600ms)` | `scale: [1, 1.025, 1, 0.975, 1]`, `duration: 2.6`, `repeat: Infinity`, `ease: "easeInOut"` |
| `StoryFrame` | `aspect-ratio: 9 / 16; max-height: 100%; max-width: 100%;` |
| `Card backdrop scrim` | `linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.10) 35%, rgba(0,0,0,0.34) 100%)` |
| `Opener cover wall mask` | `mask-image: linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)` |
| `Opener digits radial shade` | `radial-gradient(circle, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.30) 70%, transparent 100%)` |
| `PolishedInk` | `background: linear-gradient(to bottom, #FFFFFF, #F3F4F8, #C9CCD6); -webkit-background-clip: text; color: transparent;` |
