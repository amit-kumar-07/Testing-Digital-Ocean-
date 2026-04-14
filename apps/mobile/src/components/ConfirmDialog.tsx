// ════════════════════════════════════════════════════════════
//  ConfirmDialog — Premium animated glass dialog
//  Replaces ALL native Alert.alert across the app
//  Supports: destructive, warning, success, info, error variants
//  + action-sheet mode with multiple buttons
// ════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { spacing } from '../theme/tokens';
import { CloseIcon, CheckIcon } from './Icons';
import { useTheme } from '../hooks/useTheme';

const { width } = Dimensions.get('window');

// ─── Variant colour map ────────────────────────────────────
const VARIANT_COLORS: Record<DialogVariant, { bg: string; border: string; glow: string; accent: string }> = {
  destructive: {
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.25)',
    glow: 'rgba(239, 68, 68, 0.15)',
    accent: '#EF4444',
  },
  warning: {
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.25)',
    glow: 'rgba(245, 158, 11, 0.15)',
    accent: '#F59E0B',
  },
  success: {
    bg: 'rgba(34, 197, 94, 0.12)',
    border: 'rgba(34, 197, 94, 0.25)',
    glow: 'rgba(34, 197, 94, 0.15)',
    accent: '#22C55E',
  },
  info: {
    bg: 'rgba(60, 188, 176, 0.12)',
    border: 'rgba(60, 188, 176, 0.25)',
    glow: 'rgba(60, 188, 176, 0.15)',
    accent: '#3CBCB0',
  },
  error: {
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.25)',
    glow: 'rgba(239, 68, 68, 0.15)',
    accent: '#EF4444',
  },
};

// ─── Types ─────────────────────────────────────────────────
export type DialogVariant = 'destructive' | 'warning' | 'success' | 'info' | 'error';

export interface DialogButton {
  text: string;
  icon?: React.ReactNode;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface ConfirmDialogProps {
  visible: boolean;
  variant?: DialogVariant;
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel: () => void;
  loading?: boolean;
  /** Custom icon element — pass null to hide icon */
  icon?: React.ReactNode | null;
  /** Action sheet mode: renders a list of buttons instead of confirm/cancel */
  buttons?: DialogButton[];
  /** Hide the close (X) button in the corner */
  hideClose?: boolean;
  /** Show only a single OK / dismiss button (info/error alerts) */
  singleButton?: boolean;
}

// ─── Default icon per variant (inline SVG circles) ─────────
function DefaultIcon({ variant, size = 28 }: { variant: DialogVariant; size?: number }) {
  const vc = VARIANT_COLORS[variant];

  if (variant === 'success') {
    return <CheckIcon size={size} color={vc.accent} />;
  }
  if (variant === 'warning') {
    // Exclamation mark
    return (
      <Text style={{ fontSize: size, fontWeight: '800', color: vc.accent, lineHeight: size + 4 }}>!</Text>
    );
  }
  if (variant === 'info') {
    return (
      <Text style={{ fontSize: size - 2, fontWeight: '800', color: vc.accent, lineHeight: size + 2 }}>i</Text>
    );
  }
  // destructive / error — X mark
  return <CloseIcon size={size - 4} color={vc.accent} />;
}

// ═══════════════════════════════════════════════════════════
//  Component
// ═══════════════════════════════════════════════════════════
export default function ConfirmDialog({
  visible,
  variant = 'info',
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
  icon,
  buttons,
  hideClose = false,
  singleButton = false,
}: ConfirmDialogProps) {
  const { colors } = useTheme();
  const vc = VARIANT_COLORS[variant];
  const styles = useMemo(() => createStyles(colors), [colors]);

  // ── Animations ───────────────────────────────────────────
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          damping: 18,
          stiffness: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.85);
      opacityAnim.setValue(0);
      backdropAnim.setValue(0);
    }
  }, [visible]);

  // ── Derived confirm label ────────────────────────────────
  const resolvedConfirmText =
    confirmText ??
    (variant === 'destructive'
      ? 'Delete'
      : variant === 'success'
        ? 'Done'
        : 'OK');

  // ── Icon element ─────────────────────────────────────────
  const iconElement =
    icon === null
      ? null
      : icon ?? <DefaultIcon variant={variant} />;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      {/* Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <Pressable style={styles.backdropTouch} onPress={onCancel} />
      </Animated.View>

      {/* Card */}
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.card,
            { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          {/* Close X */}
          {!hideClose && (
            <Pressable style={styles.closeBtn} onPress={onCancel} android_ripple={null}>
              <CloseIcon size={18} color={colors.textMuted} />
            </Pressable>
          )}

          {/* Icon */}
          {iconElement !== null && (
            <View style={styles.iconOuter}>
              <View style={[styles.iconGlow, { backgroundColor: vc.glow }]} />
              <View style={[styles.iconCircle, { backgroundColor: vc.bg, borderColor: vc.border }]}>
                {iconElement}
              </View>
            </View>
          )}

          {/* Title */}
          <Text style={styles.title}>{title}</Text>

          {/* Message */}
          {!!message && <Text style={styles.subtitle}>{message}</Text>}

          {/* ── Action-sheet mode ─────────────────────── */}
          {buttons && buttons.length > 0 ? (
            <ScrollView style={styles.actionSheet} bounces={false}>
              {buttons.map((btn, i) => {
                const isCancel = btn.style === 'cancel';
                const isDestructive = btn.style === 'destructive';
                return (
                  <Pressable
                    key={i}
                    style={[
                      styles.actionBtn,
                      isCancel && styles.actionBtnCancel,
                      isDestructive && styles.actionBtnDestructive,
                      i === 0 && { marginTop: 0 },
                    ]}
                    onPress={() => {
                      btn.onPress?.();
                      onCancel();
                    }}
                    android_ripple={null}
                  >
                    {btn.icon && btn.icon}
                    <Text
                      style={[
                        styles.actionBtnText,
                        isCancel && styles.actionBtnTextCancel,
                        isDestructive && { color: '#EF4444' },
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : singleButton ? (
            /* ── Single-button mode (info / error toasts) ── */
            <View style={styles.buttonRow}>
              <Pressable
                style={[styles.singleBtn, { backgroundColor: vc.accent }]}
                onPress={onConfirm ?? onCancel}
                android_ripple={null}
              >
                <Text style={styles.confirmText}>{resolvedConfirmText}</Text>
              </Pressable>
            </View>
          ) : (
            /* ── Default confirm / cancel ────────────── */
            <View style={styles.buttonRow}>
              <Pressable style={styles.cancelBtn} onPress={onCancel} android_ripple={null}>
                <Text style={styles.cancelText}>{cancelText}</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.confirmBtn,
                  { backgroundColor: vc.accent },
                  loading && { opacity: 0.6 },
                ]}
                onPress={onConfirm}
                disabled={loading}
                android_ripple={null}
              >
                <Text style={styles.confirmText}>{resolvedConfirmText}</Text>
              </Pressable>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════
//  Styles — mirrors SignOutModal design language
// ═══════════════════════════════════════════════════════════
const createStyles = (colors: any) =>
  StyleSheet.create({
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    backdropTouch: {
      flex: 1,
    },
    center: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
    },
    card: {
      width: width - 64,
      backgroundColor: colors.modalCardBg,
      borderRadius: 28,
      padding: 28,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.subtleBorder,
    },
    closeBtn: {
      position: 'absolute',
      top: 16,
      right: 16,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.subtleBg,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    iconOuter: {
      position: 'relative',
      marginBottom: 16,
      marginTop: 8,
    },
    iconGlow: {
      position: 'absolute',
      top: -8,
      left: -8,
      right: -8,
      bottom: -8,
      borderRadius: 40,
    },
    iconCircle: {
      width: 64,
      height: 64,
      borderRadius: 32,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.textPrimary,
      marginBottom: 8,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 21,
      marginBottom: 28,
    },

    // ── Buttons — confirm / cancel ─────────────────────────
    buttonRow: {
      flexDirection: 'row',
      gap: 12,
      width: '100%',
    },
    cancelBtn: {
      flex: 1,
      height: 50,
      borderRadius: 16,
      backgroundColor: colors.subtleBg,
      borderWidth: 1,
      borderColor: colors.subtleFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    confirmBtn: {
      flex: 1,
      height: 50,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    confirmText: {
      fontSize: 15,
      fontWeight: '700',
      color: '#FFF',
    },
    singleBtn: {
      width: '100%',
      height: 50,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },

    // ── Action sheet buttons ───────────────────────────────
    actionSheet: {
      width: '100%',
      maxHeight: 280,
    },
    actionBtn: {
      height: 50,
      borderRadius: 16,
      backgroundColor: colors.subtleBg,
      borderWidth: 1,
      borderColor: colors.subtleFill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      marginTop: 10,
    },
    actionBtnCancel: {
      marginTop: 16,
      backgroundColor: 'transparent',
      borderColor: colors.subtleBorder,
    },
    actionBtnDestructive: {
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      borderColor: 'rgba(239, 68, 68, 0.2)',
    },
    actionBtnText: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    actionBtnTextCancel: {
      color: colors.textMuted,
    },
  });
