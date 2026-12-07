import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import { MIN_TOUCH_TARGET, Radius, Spacing } from '@/constants/theme';
import { useAccessibility } from '@/hooks/use-accessibility';
import { useTheme } from '@/hooks/use-theme';

interface AccessibleInputProps extends TextInputProps {
  label: string;
  errorText?: string;
  isPassword?: boolean;
}

export function AccessibleInput({
  label,
  errorText,
  isPassword = false,
  ...rest
}: AccessibleInputProps) {
  const theme = useTheme();
  const { fontScale, highContrast } = useAccessibility();
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.text, fontSize: 14 * fontScale }]}>
        {label}
      </Text>
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.surface,
            borderColor: errorText
              ? '#DC2626'
              : highContrast
              ? theme.borderStrong
              : theme.border,
          },
        ]}>
        <TextInput
          placeholderTextColor={theme.textSecondary}
          secureTextEntry={isPassword && hidden}
          accessibilityLabel={label}
          style={[
            styles.input,
            { color: theme.text, fontSize: 15 * fontScale },
          ]}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? `Show ${label}` : `Hide ${label}`}
            style={styles.toggleBtn}>
            {hidden ? (
              <Eye size={20} color={theme.textSecondary} />
            ) : (
              <EyeOff size={20} color={theme.textSecondary} />
            )}
          </Pressable>
        )}
      </View>
      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 6,
  },
  label: {
    fontWeight: '700',
  },
  inputRow: {
    minHeight: MIN_TOUCH_TARGET + 4,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
  },
  toggleBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
});
