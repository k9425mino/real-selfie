import { Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  /** 켜고 끄는 버튼이면 현재 상태. 일반 버튼이면 생략한다. */
  checked?: boolean;
};

export function TextButton({ label, onPress, checked }: Props) {
  const isToggle = checked != null;
  return (
    <Pressable
      accessibilityRole={isToggle ? 'switch' : 'button'}
      accessibilityState={isToggle ? { checked } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.button, checked && styles.checked, pressed && styles.pressed]}
    >
      <Text style={[styles.label, checked && styles.checkedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: '#2A2A2A',
  },
  checked: { backgroundColor: '#FEEDA6' },
  pressed: { opacity: 0.6 },
  label: { color: '#FFFFFF', fontSize: 16 },
  checkedLabel: { color: '#1A1A1A' },
});
