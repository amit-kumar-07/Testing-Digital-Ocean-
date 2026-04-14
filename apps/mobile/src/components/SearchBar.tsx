// ════════════════════════════════════════════════════════════
//  SearchBar — Glass-style search input with filter button
// ════════════════════════════════════════════════════════════

import React, { useState, useMemo } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Pressable,
  ViewStyle,
} from 'react-native';
import { borderRadius, spacing, typography, glass } from '../theme/tokens';
import { SearchIcon, FilterIcon } from './Icons';
import { useTheme } from '../hooks/useTheme';

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmit?: (text: string) => void;
  onFilterPress?: () => void;
  showFilter?: boolean;
  autoFocus?: boolean;
  style?: ViewStyle;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = 'Find a salon, service, or barber...',
  value,
  onChangeText,
  onSubmit,
  onFilterPress,
  showFilter = true,
  autoFocus = false,
  style,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [isFocused, setIsFocused] = useState(false);
  const [internalValue, setInternalValue] = useState('');

  const displayValue = value !== undefined ? value : internalValue;

  const handleChangeText = (text: string) => {
    if (value === undefined) {
      setInternalValue(text);
    }
    onChangeText?.(text);
  };

  return (
    <View
      style={[
        styles.container,
        isFocused && styles.containerFocused,
        style,
      ]}
    >
      <SearchIcon 
        size={20} 
        color={isFocused ? colors.primary : colors.textMuted} 
      />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        value={displayValue}
        onChangeText={handleChangeText}
        onSubmitEditing={() => onSubmit?.(displayValue)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {showFilter && (
        <>
          <View style={styles.divider} />
          <Pressable 
            onPress={onFilterPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <FilterIcon size={20} color={colors.textMuted} />
          </Pressable>
        </>
      )}
    </View>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: glass.input.backgroundColor,
    borderWidth: glass.input.borderWidth,
    borderColor: glass.input.borderColor,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  containerFocused: {
    borderColor: `${colors.primary}50`,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    padding: 0,
    margin: 0,
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: colors.divider,
    marginHorizontal: spacing.xs,
  },
});

export default SearchBar;
