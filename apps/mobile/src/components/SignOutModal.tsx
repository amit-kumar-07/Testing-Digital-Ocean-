// ════════════════════════════════════════════════════════════
//  Sign Out Modal — Animated glass design, modern dark UI
//  Replaces native Alert.alert for sign-out confirmation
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
} from 'react-native';
import { spacing } from '../theme/tokens';
import { LogoutIcon, CloseIcon } from './Icons';
import { useTheme } from '../hooks/useTheme';

const { width } = Dimensions.get('window');

interface SignOutModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
}

export default function SignOutModal({
  visible,
  onCancel,
  onConfirm,
  loading,
}: SignOutModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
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

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <Pressable style={styles.backdropTouch} onPress={onCancel} />
      </Animated.View>

      <View style={styles.center}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Close Button */}
          <Pressable style={styles.closeBtn} onPress={onCancel} android_ripple={null}>
            <CloseIcon size={18} color={colors.textMuted} />
          </Pressable>

          {/* Icon */}
          <View style={styles.iconOuter}>
            <View style={styles.iconGlow} />
            <View style={styles.iconCircle}>
              <LogoutIcon size={28} color="#EF4444" />
            </View>
          </View>

          {/* Text */}
          <Text style={styles.title}>Sign Out</Text>
          <Text style={styles.subtitle}>
            Are you sure you want to sign out of your account?
          </Text>

          {/* Buttons */}
          <View style={styles.buttonRow}>
            <Pressable
              style={styles.cancelBtn}
              onPress={onCancel}
              android_ripple={null}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>

            <Pressable
              style={[styles.confirmBtn, loading && { opacity: 0.6 }]}
              onPress={onConfirm}
              disabled={loading}
              android_ripple={null}
            >
              <LogoutIcon size={16} color="#FFF" />
              <Text style={styles.confirmText}>Sign Out</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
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
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 28,
  },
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
    backgroundColor: '#EF4444',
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
});
