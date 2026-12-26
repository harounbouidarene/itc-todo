import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import type { Todo } from '../types';

interface Props {
  todo: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

// One row in the list. It is "dumb": it just shows what it is given and reports taps upward.
export function TodoItem({ todo, onToggle, onDelete }: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onToggle(todo.id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: todo.done }}
        style={styles.main}
      >
        <View style={[styles.box, todo.done && styles.boxDone]}>{todo.done ? <Text style={styles.check}>✓</Text> : null}</View>
        <Text style={[styles.title, todo.done && styles.titleDone]} numberOfLines={3}>
          {todo.title}
        </Text>
      </Pressable>

      <Pressable onPress={() => onDelete(todo.id)} accessibilityRole="button" accessibilityLabel={`Delete ${todo.title}`} hitSlop={10} style={styles.delete}>
        <Text style={styles.deleteText}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, backgroundColor: colors.surface,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: colors.metallic, alignItems: 'center', justifyContent: 'center' },
  boxDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  check: { color: colors.text, fontSize: 14, fontWeight: '800' },
  title: { flex: 1, color: colors.text, fontSize: 16 },
  titleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  delete: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  deleteText: { color: colors.muted, fontSize: 16 },
});
