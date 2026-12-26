import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

// The "add a task" bar. It owns the text being typed, and tells its parent when the user presses Add.
export function TodoInput({ onAdd }: { onAdd: (title: string) => boolean }) {
  const [text, setText] = useState('');

  const submit = () => {
    if (onAdd(text)) setText(''); // clear the box only if something was really added
  };

  return (
    <View style={styles.row}>
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit} // the keyboard's "done" button
        placeholder="Add a new task..."
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        style={styles.input}
      />
      <Pressable
        onPress={submit}
        accessibilityRole="button"
        accessibilityLabel="Add task"
        style={({ pressed }) => [styles.button, pressed && styles.pressed, !text.trim() && styles.disabled]}
      >
        <Text style={styles.plus}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  input: {
    flex: 1, height: 52, paddingHorizontal: spacing.lg, color: colors.text, fontSize: 16,
    backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  button: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  plus: { color: colors.text, fontSize: 28, lineHeight: 30, fontWeight: '600' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  disabled: { opacity: 0.5 },
});
