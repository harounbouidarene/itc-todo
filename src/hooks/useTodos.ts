import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Filter, Todo } from '../types';

// AsyncStorage is a tiny key/value box on the phone. It survives closing the app.
const STORAGE_KEY = 'itc-todo:v1';

// Data from storage is "unknown": it could be old or broken. Check it before trusting it.
function parseTodos(raw: string | null): Todo[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (t): t is Todo => typeof t?.id === 'string' && typeof t?.title === 'string' && typeof t?.done === 'boolean',
    );
  } catch {
    return []; // corrupted JSON -> start fresh instead of crashing
  }
}

/**
 * A "custom hook" = a function that bundles state + logic so screens stay small.
 * App.tsx only calls the functions below and never touches AsyncStorage itself.
 */
export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loaded, setLoaded] = useState(false);

  // 1) Load saved todos once, when the app starts.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setTodos(parseTodos(raw)))
      .catch(() => setTodos([]))
      .finally(() => setLoaded(true));
  }, []);

  // 2) Save every time the list changes (but only after the first load, or we'd erase saved data with []).
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(todos)).catch(() => undefined);
  }, [todos, loaded]);

  const addTodo = useCallback((title: string) => {
    const clean = title.trim();
    if (!clean) return false; // ignore empty input
    // New items go on top. `Date.now()` + random is a simple unique id.
    setTodos((prev) => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title: clean, done: false }, ...prev]);
    return true;
  }, []);

  // We never change the old array. We build a NEW one (React needs a new array to notice the change).
  const toggleTodo = useCallback((id: string) => {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }, []);

  const deleteTodo = useCallback((id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearDone = useCallback(() => {
    setTodos((prev) => prev.filter((t) => !t.done));
  }, []);

  // "Derived" data: computed from `todos`, never stored separately (so it can't get out of sync).
  const visible = useMemo(
    () => todos.filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done)),
    [todos, filter],
  );
  const doneCount = todos.filter((t) => t.done).length;

  return { todos, visible, filter, setFilter, loaded, addTodo, toggleTodo, deleteTodo, clearDone, doneCount };
}
