# ITC Todo: beginner React Native template

A small Todo app for learning React Native with Expo. It uses the ITC Club colours and the ITC logo
"fall and assemble" intro. One screen, no navigation, no styling library: just React Native basics.

## Run it

You need Node.js 20+ and the **Expo Go** app on your phone (same Wi-Fi as your computer).

```bash
npm install
npx expo install --fix     # makes package versions match your Expo Go version
npx expo start --clear
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS). Press `a` for an Android emulator.
If the port is busy, say yes to the other port. Check types any time with `npm run typecheck`.

## What the app does

- Add a task (the **+** button or the keyboard's done key)
- Tap a task to mark it done; tap **✕** to delete it
- Filter: **All / To do / Done**, progress bar, **Clear done**
- Tasks are saved on the phone, so they are still there after closing the app

## Where things are

```
App.tsx                       the screen: header, progress, filters, list, input + the splash on top
index.ts                      starts the app (you almost never touch it)
src/theme.ts                  ALL colours and sizes (change the look here)
src/types.ts                  the shape of a Todo
src/hooks/useTodos.ts         the logic: add / toggle / delete / filter / save to the phone
src/components/TodoInput.tsx  the "add a task" bar
src/components/TodoItem.tsx   one row of the list
src/components/FilterBar.tsx  the All / To do / Done tabs
src/components/AnimatedSplash.tsx   the ITC logo intro
assets/logo/                  the 4 logo pieces used by the intro, plus the small logo
```

## Ideas that teach you the most (try them in this order)

1. **Change a colour.** Edit `primary` in `src/theme.ts` and watch every red thing change.
2. **Change the text.** Rename "ITC Todo" in `App.tsx`.
3. **Add a third filter** or rename "To do" in `FilterBar.tsx`.
4. **Edit a task.** Add an `editTodo(id, title)` function in `useTodos.ts` (copy `toggleTodo` and change what it returns) and call it from `TodoItem`.
5. **Add a due date.** Add `dueDate?: string` to `Todo` in `src/types.ts`; TypeScript will tell you everything that needs updating.
6. **Make the splash faster or slower.** The timing numbers are at the top of `AnimatedSplash.tsx`.

## Ideas explained

- **State** (`useState`): data that, when it changes, redraws the screen. `useTodos` keeps the list in state.
- **Never edit state directly.** We build a new array (`map`, `filter`, spread) so React notices the change.
- **Derived data.** `visible` and `doneCount` are calculated from `todos`. They are not stored, so they can't go out of sync.
- **Custom hook.** `useTodos` keeps logic out of the screen. The screen only shows things.
- **Props.** Components like `TodoItem` receive data and callbacks and don't know about storage.
- **FlatList** draws only the rows that are visible, so long lists stay fast.
- **AsyncStorage** is a small key/value box on the phone. We save after every change.
- **Animated + `useNativeDriver`** runs the splash on the phone's UI thread so it stays smooth.

## Common problems

- *Old project shows up:* stop every `expo start` window (Ctrl+C) and start again with `--clear`.
- *"Port 8081 is being used":* another Expo project is running. Close it or accept the other port.
- *Expo Go says the project is incompatible:* update Expo Go from the store; this template uses Expo SDK 58.

## Next step

When you are comfortable here, move on to the advanced ITC shop template (routing, stores, gestures, backend).
