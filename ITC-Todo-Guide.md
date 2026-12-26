# ITC Todo: Architecture & Code Guide

This guide explains how the **ITC Todo** template is built and why. Read it together with the code: every file is
small and commented. After reading you should be able to explain the app, change it, and extend it.

- Stack: **Expo (SDK 58) + React Native + TypeScript**
- Size: 1 screen, 4 components, 1 custom hook, ~500 lines of code
- Extra libraries: `@react-native-async-storage/async-storage` (save data), `react-native-safe-area-context` (notch / home bar). Everything else is built into React Native.

---

## 1. What the app does

A Todo list with the ITC Club look (dark, red accent) and an animated ITC logo intro.

| Feature | Where it lives |
|---|---|
| Add a task | `TodoInput.tsx` -> `addTodo` in `useTodos.ts` |
| Mark done / not done | `TodoItem.tsx` -> `toggleTodo` |
| Delete a task | `TodoItem.tsx` -> `deleteTodo` |
| Filter All / To do / Done | `FilterBar.tsx` + `filter` state in `useTodos.ts` |
| Progress bar and counters | calculated in `App.tsx` from the list |
| Clear all finished tasks | header button -> `clearDone` |
| Saved after closing the app | AsyncStorage inside `useTodos.ts` |
| ITC logo intro | `AnimatedSplash.tsx` |

---

## 2. The big picture

The app has three layers. Each layer only talks to the one below it.

```
┌───────────────────────────────────────────────────────────┐
│  UI (what you see)                                        │
│  App.tsx  ->  TodoInput · TodoItem · FilterBar · Splash    │
├───────────────────────────────────────────────────────────┤
│  Logic (what the app does)                                │
│  src/hooks/useTodos.ts   (state + add/toggle/delete/...)   │
├───────────────────────────────────────────────────────────┤
│  Storage (what survives a restart)                        │
│  AsyncStorage  (a key/value box on the phone)             │
└───────────────────────────────────────────────────────────┘
        shared by all:  src/theme.ts (colours)  ·  src/types.ts (data shapes)
```

**The rule that makes the code easy to read:** components never save data and never contain business rules.
They show what they are given and report what the user did (a tap, some typed text). All the decisions live in `useTodos`.

---

## 3. Folder map

```
index.ts                         entry point: registerRootComponent(App)
App.tsx                          App (root) + TodoScreen (the only screen)
app.json                         app name, icon, native splash colour
babel.config.js / tsconfig.json  build + TypeScript settings (rarely edited)
assets/
  icon.png, adaptive-icon.png    app icons
  logo/logo-small.png            small logo shown in the header
  logo/piece-i|t|c|accent.png    the 4 pieces used by the intro animation
src/
  theme.ts                       colours + spacing + radius (the ONLY place for them)
  types.ts                       Todo and Filter types
  hooks/useTodos.ts              all the logic and saving
  components/
    TodoInput.tsx                text box + add button
    TodoItem.tsx                 one row
    FilterBar.tsx                All / To do / Done tabs
    AnimatedSplash.tsx           the logo intro
```

---

## 4. How the app starts

1. `index.ts` calls `registerRootComponent(App)`. This tells Expo: "`App` is the root of the app".
2. `App` (in `App.tsx`) renders three things:
   - `<StatusBar>`: light icons on our dark background
   - `<TodoScreen />`: the real screen
   - `<AnimatedSplash />`: drawn **on top** of the screen until it finishes, then it is removed
3. `SafeAreaProvider` (wrapping everything) lets components ask "how much space do the notch and the home bar take?" through `useSafeAreaInsets()`.

Why is the splash drawn on top instead of before the app? Because the screen underneath loads (and reads saved tasks) **while** the
intro plays. When the intro fades out, the app is already ready.

---

## 5. The data model (`src/types.ts`)

```ts
interface Todo { id: string; title: string; done: boolean }
type Filter = 'all' | 'active' | 'done'
```

A task is just three fields. The `id` is a unique string (`Date.now()` + random letters) so React can tell rows apart.
TypeScript uses these types to warn you when you forget a field or misspell one.

---

## 6. The logic (`src/hooks/useTodos.ts`)

A **custom hook** is a normal function whose name starts with `use` and that can use React features (`useState`, `useEffect`...).
`useTodos` collects everything about tasks in one place and returns what the screen needs.

### State it owns

| State | Meaning |
|---|---|
| `todos` | the full list |
| `filter` | which tab is selected |
| `loaded` | `true` after the saved tasks were read from the phone |

### Loading and saving (two effects)

```
App starts ──► effect #1 reads AsyncStorage ──► setTodos(saved) ──► setLoaded(true)
any change to todos ──► effect #2 writes AsyncStorage        (only if loaded === true)
```

The `loaded` flag exists to prevent a classic bug. Without it, effect #2 would run on the very first render, when `todos` is still
`[]`, and **overwrite your saved tasks with an empty list** before they were read.

`parseTodos` also protects the app: data from storage is untrusted (old version, corrupted JSON), so it is parsed inside
`try/catch` and every item is checked. On any problem the app starts with an empty list instead of crashing.

### Updating state the React way (immutability)

React notices a change only when it receives a **new** array. So we never modify the old one:

```ts
// add:    new array with the new task first
setTodos(prev => [newTodo, ...prev])
// toggle: map() builds a new array; only the matching task is copied with done flipped
setTodos(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t))
// delete: filter() builds a new array without that task
setTodos(prev => prev.filter(t => t.id !== id))
```

`prev` is "the latest value of the state". Using it is safer than reading `todos` directly when several updates happen quickly.

### Derived data

```ts
const visible = useMemo(() => todos.filter(...by filter...), [todos, filter])
const doneCount = todos.filter(t => t.done).length
```

`visible` and `doneCount` are **calculated** from `todos`; they are never stored. Stored copies could get out of sync with the
real list. `useMemo` only recalculates when `todos` or `filter` change.

### What the hook returns

`todos, visible, filter, setFilter, loaded, addTodo, toggleTodo, deleteTodo, clearDone, doneCount`
(`loaded` is available if you want to show a spinner while loading; the template does not need one because the splash covers it.)

---

## 7. The screen (`App.tsx` -> `TodoScreen`)

```
KeyboardAvoidingView          pushes content up when the keyboard opens (iOS)
├─ Header                     logo, title, "N left · M done", "Clear done" button
├─ Body
│   ├─ Progress bar           width = doneCount / total  (a percentage string)
│   ├─ <FilterBar>
│   └─ <FlatList>             the visible tasks, or an empty-state message
└─ Footer
    └─ <TodoInput>
```

Things worth noticing:

- **`FlatList`** renders only the rows currently on screen. A list with 10,000 tasks stays fast.
- **`keyExtractor`** gives each row its `id` so React updates the right row when the list changes.
- **`ListEmptyComponent`** shows a different message depending on the situation (no tasks at all / nothing done yet / all done).
- **Insets**: padding at the top/bottom uses the safe-area values, so nothing hides behind the notch or the home bar.
- The screen contains **no storage code and no rules**. It calls `useTodos()` and passes functions down.

---

## 8. The components (small and "dumb" on purpose)

### `TodoInput`
Owns one piece of state: the text being typed. When the user presses **+** (or the keyboard's done key) it calls
`onAdd(text)`. The parent returns `true` if a task was added; only then does the box clear. Empty text is ignored in the hook.

### `TodoItem`
Receives a `todo` and two callbacks (`onToggle`, `onDelete`). It draws a checkbox, the title (struck through when done) and a delete button.
It does not know where data comes from. This is called a **presentational component**, and it is easy to reuse and test.

### `FilterBar`
Receives the current `value` and `onChange`. It loops over the three tabs and highlights the selected one in red.

**Pattern used everywhere ("props down, events up"):**
data flows **down** through props, user actions flow **up** through callback props. There is exactly one owner of each piece of data.

---

## 9. One complete journey: "the user taps a task"

```
1. User taps the row                       TodoItem   <Pressable onPress>
2. onPress calls onToggle(todo.id)         (a prop passed down from App)
3. onToggle is toggleTodo                  useTodos
4. setTodos(prev => prev.map(...))         React stores a NEW array
5. React re-renders TodoScreen             visible / doneCount recalculated
6. FlatList updates the row                (checkbox red, title struck through)
   progress bar and "N left" text change
7. The save effect sees todos changed      writes JSON to AsyncStorage
```

Every feature in the app follows this same loop: **event -> logic function -> new state -> re-render -> save**.

---

## 10. The intro animation (`AnimatedSplash.tsx`)

### The idea

The ITC logo was cut into **four transparent PNG pieces** (red "i", "T", "C", small top accent). All four have the **same canvas size**,
so when they are stacked at the same position they rebuild the exact logo. Then each piece is animated separately:
it starts high above the screen, slightly rotated and sideways, and falls into place.

### The tools

- `Animated.Value`: a number React Native can change every frame *without re-rendering* your components.
- `interpolate`: converts the 0→1 progress number into the real values (pixels, degrees, opacity).
- `Animated.sequence([...])`: runs steps one after another (wait → fall → snap).
- `useNativeDriver: true`: the animation runs on the phone's UI thread, so it stays smooth even if JavaScript is busy.
  Only `transform` and `opacity` can use it, and that is all this animation changes.

### Timeline (about 2.1 seconds)

| Time (ms) | What happens |
|---|---|
| 0 | red "i" starts falling |
| 150 | "T" starts falling |
| 300 | "C" starts falling |
| 450 | top accent starts falling |
| each piece | falls 430 ms (accelerating), overshoots 9 px, then **snaps** back in 110 ms |
| ~990 | last piece has landed, the **red ring pulses** once (650 ms) |
| 1650 | fade-out starts (420 ms) |
| ~2070 | `onDone()` is called and `App` removes the splash |

All these numbers are constants at the top of the file, so you can speed it up or slow it down.

### Details

- The overlay is `position: absolute` and fills the screen, with a solid black background (`#000000`).
- While it plays, `pointerEvents="auto"` swallows taps so nothing underneath can be pressed by accident.
- **Reduce Motion:** if the phone's accessibility setting is on, pieces appear already assembled and the intro just fades (about 0.6 s).
- The pieces use `require('../../assets/logo/piece-*.png')`, and the bundler packs them into the app.

---

## 11. Theme (`src/theme.ts`)

Every colour, spacing size and corner radius is defined once.

| Token | Value | Used for |
|---|---|---|
| `black` | `#000000` | splash, header, footer |
| `background` | `#0B0B0B` | screen background |
| `surface` | `#1A1A1A` | rows, input |
| `border` | `#2E2E2E` | outlines |
| `metallic` | `#5A5A5A` | empty checkbox, secondary outlines |
| `primary` | `#E62410` | ITC red: buttons, progress, selected tab, done checkbox |
| `text` / `muted` | `#FFFFFF` / `#A0A0A0` | main / secondary text |

Components use `colors.primary` instead of writing `#E62410`. To rebrand, change the values here and nothing else.

---

## 12. Key concepts, short glossary

| Term | Meaning in this project |
|---|---|
| **Component** | a function that returns UI (`TodoItem`) |
| **Props** | the inputs a component receives (`todo`, `onToggle`) |
| **State** (`useState`) | data that, when changed, redraws the screen (`todos`, `filter`) |
| **Effect** (`useEffect`) | code that runs after rendering: loading and saving |
| **Custom hook** | your own `useSomething` function that groups state + logic (`useTodos`) |
| **Immutability** | never edit the old array/object; create a new one |
| **Derived data** | a value calculated from state instead of stored (`visible`, `doneCount`) |
| **`useCallback` / `useMemo`** | keep a function / value the same between renders unless inputs change |
| **FlatList** | efficient scrolling list that only draws visible rows |
| **AsyncStorage** | key/value storage on the phone (`itc-todo:v1`), kept after closing the app |
| **Native driver** | runs animations on the UI thread |

---

## 13. How to change things

| I want to... | Do this |
|---|---|
| Change colours | edit `src/theme.ts` |
| Rename the app | `app.json` (`name`), title text in `App.tsx` |
| Change the app icon | replace `assets/icon.png` and `assets/adaptive-icon.png` (1024x1024) |
| Add a field to a task (e.g. due date) | add it to `Todo` in `types.ts`; TypeScript will list every place to update; then change `addTodo` and `TodoItem` |
| Edit an existing task | copy `toggleTodo`, return `{ ...t, title: newTitle }`, call it from `TodoItem` |
| Make the intro faster | lower `FALL_MS`, the piece `delay` values and `EXIT_AT_MS` in `AnimatedSplash.tsx` |
| Use another logo in the intro | export your logo as separate transparent PNGs on the **same canvas size**, put them in `assets/logo/`, update the `PIECES` list |
| Change the saved-data format | change the `STORAGE_KEY` version (`itc-todo:v2`) so old data is ignored |

---

## 14. Design decisions (and their limits)

- **One screen, no router.** The simplest thing that works for a first project. For several screens use Expo Router (see the advanced ITC shop template).
- **State in a custom hook, no state library.** Fine for one list. If many screens share data, use Zustand or Redux.
- **React Native's built-in `Animated`.** Easy to read, no extra setup. For gesture-driven or very complex animations, use Reanimated (the advanced template does).
- **AsyncStorage is not encrypted and not synced.** Good for a to-do list. Do not store passwords or tokens there. For accounts and multi-device sync you need a backend.
- **Dark theme only.** A light theme would add a second palette in `theme.ts` and a way to choose between them.
- **No automated tests.** A good next step: test `parseTodos` and the update functions, since they are pure logic.

---

## 15. Suggested reading order

1. `src/theme.ts`, `src/types.ts` (2 minutes)
2. `src/components/TodoItem.tsx`, `FilterBar.tsx`, `TodoInput.tsx`
3. `src/hooks/useTodos.ts` (the most important file)
4. `App.tsx` (see how the pieces connect)
5. `src/components/AnimatedSplash.tsx` (the fun part)

---

## 16. Troubleshooting

| Problem | Fix |
|---|---|
| A different old project opens | stop all `expo start` windows (Ctrl+C), then `npx expo start --clear` |
| "Port 8081 is being used" | another Expo project is running; close it or accept the new port |
| Expo Go says the project is incompatible | update Expo Go (this template is Expo SDK 58) or run `npx expo install --fix` |
| Phone cannot connect | same Wi-Fi as the computer; or `npx expo start --tunnel` |
| Tasks disappeared | you changed `STORAGE_KEY`, or you cleared the app data |
| Splash looks wrong after editing pieces | all four PNGs must have identical width and height |

Happy coding.
