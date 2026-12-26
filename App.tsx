import { useCallback, useState } from 'react';
import { FlatList, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedSplash } from './src/components/AnimatedSplash';
import { FilterBar } from './src/components/FilterBar';
import { TodoInput } from './src/components/TodoInput';
import { TodoItem } from './src/components/TodoItem';
import { useTodos } from './src/hooks/useTodos';
import { colors, radius, spacing } from './src/theme';

// The one and only screen. Read it top to bottom: header -> progress -> filters -> list -> input.
function TodoScreen() {
  const insets = useSafeAreaInsets(); // keeps content away from the notch and the home bar
  const { todos, visible, filter, setFilter, addTodo, toggleTodo, deleteTodo, clearDone, doneCount } = useTodos();

  const total = todos.length;
  const progress = total === 0 ? 0 : doneCount / total; // 0..1

  const emptyText =
    total === 0 ? 'No tasks yet.\nAdd your first one below.' : filter === 'done' ? 'Nothing finished yet.' : 'All done. Nice work!';

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Image source={require('./assets/logo/logo-small.png')} style={styles.logo} />
        <View style={styles.headerText}>
          <Text style={styles.title}>ITC Todo</Text>
          <Text style={styles.subtitle}>
            {total === 0 ? 'Nothing planned' : `${total - doneCount} left · ${doneCount} done`}
          </Text>
        </View>
        {doneCount > 0 ? (
          <Pressable onPress={clearDone} accessibilityRole="button" style={styles.clear}>
            <Text style={styles.clearText}>Clear done</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.body}>
        {/* PROGRESS BAR: its width is just a percentage of the track */}
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>

        <FilterBar value={filter} onChange={setFilter} />

        {/* THE LIST: FlatList only draws the rows that are on screen, so it stays fast with thousands of items */}
        <FlatList
          data={visible}
          keyExtractor={(todo) => todo.id}
          renderItem={({ item }) => <TodoItem todo={item} onToggle={toggleTodo} onDelete={deleteTodo} />}
          ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* INPUT */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <TodoInput onAdd={addTodo} />
      </View>
    </KeyboardAvoidingView>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  // useCallback keeps the same function between renders so the splash effect doesn't restart.
  const finishSplash = useCallback(() => setSplashDone(true), []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <TodoScreen />
      {/* Drawn on top of everything until the animation ends, then removed from the screen. */}
      {splashDone ? null : <AnimatedSplash onDone={finishSplash} />}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg,
    backgroundColor: colors.black, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  logo: { width: 44, height: 44 },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  clear: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.metallic },
  clearText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  body: { flex: 1, padding: spacing.lg, gap: spacing.lg },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.pill },
  list: { paddingBottom: spacing.xl, flexGrow: 1 },
  empty: { color: colors.muted, fontSize: 16, textAlign: 'center', marginTop: 64, lineHeight: 24 },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.black, borderTopWidth: 1, borderTopColor: colors.border },
});
