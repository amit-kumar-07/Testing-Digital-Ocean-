// ════════════════════════════════════════════════════════════
//  Rate & Review Screen — Premium animated design
//  Dynamic data from route params, star rating, quick tags,
//  feedback textarea, animated submit & success
// ════════════════════════════════════════════════════════════

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { useDialog } from '../../contexts/DialogContext';
import { StarIcon, PersonIcon, ArrowBackIcon, CheckIcon } from '../../components/Icons';
import { submitReview } from '../../services/customer.api';
import { resolveImageUrl } from '../../utils/resolveImageUrl';
import { Routes } from '../../navigation/routes';

const { width: SW } = Dimensions.get('window');

// ─── Palette ──────────────────────────────────────────────
const C = {
  bg: '#0a0e1a',
  card: 'rgba(26, 39, 41, 0.8)',
  primary: '#13c8ec',
  gold: '#FBBF24',
  white: '#ffffff',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  green500: '#22c55e',
  red400: '#f87171',
  white5: 'rgba(255,255,255,0.05)',
  white8: 'rgba(255,255,255,0.08)',
  white10: 'rgba(255,255,255,0.1)',
};

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];
const RATING_EMOJIS = ['', '😞', '😐', '🙂', '😃', '🤩'];

const QUICK_TAGS = [
  'Clean Cut', 'Professional', 'On Time', 'Friendly',
  'Great Style', 'Good Hygiene', 'Fast Service', 'Recommend',
];

// ─── SVG Icons (inline for this screen) ───────────────────
const ContentCutIcon = ({ size = 16, color = C.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z" />
  </Svg>
);

const StorefrontIcon = ({ size = 16, color = C.white }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z" />
  </Svg>
);

const CalendarIcon = ({ size = 14, color = C.gray400 }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z" />
  </Svg>
);

const ThumbUpIcon = ({ size = 16, color = C.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
  </Svg>
);

export default function RateReviewScreen({ navigation, route }: any) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const dialog = useDialog();
  const s = useMemo(() => createStyles(colors), [colors]);

  const barberName = route?.params?.barberName || 'Your Barber';
  const barberAvatar = route?.params?.barberAvatar || null;
  const serviceName = route?.params?.serviceName || 'Haircut';
  const serviceDate = route?.params?.serviceDate || 'Today';
  const salonName = route?.params?.salonName || '';
  const bookingId = route?.params?.bookingId;
  const barberId = route?.params?.barberId;
  const salonId = route?.params?.salonId;

  const resolvedAvatar = resolveImageUrl(barberAvatar);

  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Entrance animations
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const cardScale = useRef(new Animated.Value(0.9)).current;
  const starsSlide = useRef(new Animated.Value(30)).current;
  const starsFade = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  // Per-star scale animations
  const starScales = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.parallel([
        Animated.timing(fadeIn, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(slideUp, { toValue: 0, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(cardScale, { toValue: 1, friction: 8, tension: 50, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(starsFade, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(starsSlide, { toValue: 0, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const handleStarPress = (star: number) => {
    setRating(star);
    // Bounce animation for the selected star
    Animated.sequence([
      Animated.timing(starScales[star - 1], { toValue: 1.4, duration: 120, useNativeDriver: true }),
      Animated.spring(starScales[star - 1], { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
    ]).start();
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      dialog.alert({ title: 'Rating Required', message: 'Please select a star rating before submitting.', variant: 'warning' });
      return;
    }
    setSubmitting(true);
    try {
      const tagText = selectedTags.length > 0 ? `[${selectedTags.join(', ')}] ` : '';
      await submitReview({
        bookingId: bookingId || '',
        barberId: barberId || '',
        salonId: salonId || '',
        rating,
        comment: tagText + review,
      });
      // Show success animation
      setSubmitted(true);
      Animated.parallel([
        Animated.spring(successScale, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
        Animated.timing(successOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
      setTimeout(() => {
        navigation.reset({ index: 0, routes: [{ name: Routes.CUSTOMER.TABS as never }] });
      }, 2200);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      dialog.alert({ title: 'Error', message: (Array.isArray(msg) ? msg.join('\n') : msg) || 'Failed to submit review.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Success overlay ───────────────────────────────────
  if (submitted) {
    return (
      <View style={[s.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
        <View style={s.bgGlow1} />
        <View style={s.bgGlow2} />
        <Animated.View style={[s.successWrap, {
          opacity: successOpacity,
          transform: [{ scale: successScale }],
        }]}>
          <View style={s.successCircle}>
            <CheckIcon size={48} color={C.green500} />
          </View>
          <Text style={s.successTitle}>Thank You!</Text>
          <Text style={s.successSub}>
            Your review for {barberName} has been{'\n'}submitted successfully.
          </Text>
          <View style={s.successStars}>
            {[1, 2, 3, 4, 5].map(star => (
              <StarIcon key={star} size={28} color={star <= rating ? C.gold : C.gray500} />
            ))}
          </View>
          <Text style={s.successNote}>Redirecting...</Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <View style={s.bgGlow1} />
      <View style={s.bgGlow2} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={s.scrollView}
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={s.header}>
            <Pressable style={s.backBtn} onPress={() => navigation.reset({ index: 0, routes: [{ name: Routes.CUSTOMER.TABS as never }] })} android_ripple={null}>
              <ArrowBackIcon size={24} color="#FFF" />
            </Pressable>
            <Text style={s.headerTitle}>{t('reviews.title')}</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Title */}
          <Animated.View style={{ opacity: fadeIn, transform: [{ translateY: slideUp }] }}>
            <Text style={s.title}>Share Your{'\n'}Experience</Text>
          </Animated.View>

          {/* Service Summary Card */}
          <Animated.View style={[s.summaryCard, {
            opacity: fadeIn,
            transform: [{ translateY: slideUp }, { scale: cardScale }],
          }]}>
            <View style={s.summaryTop}>
              <View style={s.barberAvatarWrap}>
                {resolvedAvatar ? (
                  <Image source={{ uri: resolvedAvatar }} style={s.barberAvatarImg} />
                ) : (
                  <View style={s.barberAvatarPlaceholder}>
                    <PersonIcon size={28} color={C.primary} />
                  </View>
                )}
                <View style={s.verifiedDot} />
              </View>
              <View style={s.summaryInfo}>
                <Text style={s.barberName}>{barberName}</Text>
                {salonName ? (
                  <View style={s.infoRow}>
                    <StorefrontIcon size={13} color={C.gray400} />
                    <Text style={s.infoText}>{salonName}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={s.summaryDivider} />

            <View style={s.summaryBottom}>
              <View style={s.summaryDetail}>
                <ContentCutIcon size={14} color={C.primary} />
                <Text style={s.summaryDetailText}>{serviceName}</Text>
              </View>
              <View style={s.summaryDot} />
              <View style={s.summaryDetail}>
                <CalendarIcon size={14} color={C.primary} />
                <Text style={s.summaryDetailText}>{serviceDate}</Text>
              </View>
            </View>
          </Animated.View>

          {/* Star Rating */}
          <Animated.View style={[s.ratingSection, {
            opacity: starsFade,
            transform: [{ translateY: starsSlide }],
          }]}>
            <Text style={s.ratingLabel}>HOW WAS YOUR CUT?</Text>
            <View style={s.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => handleStarPress(star)}
                  style={s.starBtn}
                  android_ripple={null}
                >
                  <Animated.View style={{ transform: [{ scale: starScales[star - 1] }] }}>
                    <StarIcon
                      size={44}
                      color={star <= rating ? C.gold : '#4B5563'}
                    />
                  </Animated.View>
                </Pressable>
              ))}
            </View>
            {rating > 0 && (
              <View style={s.ratingFeedbackWrap}>
                <Text style={s.ratingEmoji}>{RATING_EMOJIS[rating]}</Text>
                <Text style={s.ratingFeedback}>{RATING_LABELS[rating]}</Text>
              </View>
            )}
          </Animated.View>

          {/* Quick Tags */}
          {rating > 0 && (
            <Animated.View style={[s.tagsSection, { opacity: fadeIn }]}>
              <View style={s.tagsSectionHeader}>
                <ThumbUpIcon size={16} color={C.primary} />
                <Text style={s.tagsTitle}>WHAT STOOD OUT?</Text>
              </View>
              <View style={s.tagsGrid}>
                {QUICK_TAGS.map(tag => {
                  const active = selectedTags.includes(tag);
                  return (
                    <Pressable
                      key={tag}
                      style={[s.tagChip, active && s.tagChipActive]}
                      onPress={() => toggleTag(tag)}
                      android_ripple={null}
                    >
                      <Text style={[s.tagText, active && s.tagTextActive]}>{tag}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          )}

          {/* Feedback Input */}
          <View style={s.inputSection}>
            <Text style={s.inputLabel}>ADDITIONAL COMMENTS</Text>
            <TextInput
              style={s.textArea}
              placeholder={t('reviews.reviewPlaceholder')}
              placeholderTextColor="#6B7280"
              value={review}
              onChangeText={setReview}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
            <Text style={s.charCount}>{review.length}/300</Text>
          </View>

          {/* Submit Button */}
          <Pressable
            style={[s.submitBtn, (submitting || rating === 0) && s.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={submitting || rating === 0}
            android_ripple={null}
          >
            {submitting ? (
              <Text style={s.submitText}>Submitting...</Text>
            ) : (
              <>
                <StarIcon size={18} color={C.bg} />
                <Text style={s.submitText}>{t('reviews.submit')}</Text>
              </>
            )}
          </Pressable>

          <View style={{ height: 80 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 24 },

  bgGlow1: {
    position: 'absolute',
    top: -100,
    left: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(19,200,236,0.06)',
  },
  bgGlow2: {
    position: 'absolute',
    bottom: -60,
    right: -60,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(251,191,36,0.05)',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.white5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: C.gray400,
    letterSpacing: 0.5,
  },

  title: {
    fontSize: 30,
    fontWeight: '800',
    color: C.white,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 24,
    letterSpacing: -0.5,
    lineHeight: 38,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: C.white8,
    marginBottom: 28,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  barberAvatarWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    position: 'relative',
  },
  barberAvatarImg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: C.primary,
  },
  barberAvatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(19, 200, 236, 0.1)',
    borderWidth: 2,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.green500,
    borderWidth: 3,
    borderColor: C.bg,
  },
  summaryInfo: {
    flex: 1,
    gap: 6,
  },
  barberName: {
    fontSize: 19,
    fontWeight: '800',
    color: C.white,
    letterSpacing: -0.3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '500',
    color: C.gray400,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: C.white8,
    marginVertical: 16,
  },
  summaryBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  summaryDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryDetailText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.white,
  },
  summaryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.gray500,
  },

  // Star Rating
  ratingSection: {
    alignItems: 'center',
    marginBottom: 24,
    gap: 14,
  },
  ratingLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: C.gray400,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  starBtn: {
    padding: 4,
  },
  ratingFeedbackWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(251,191,36,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.15)',
  },
  ratingEmoji: {
    fontSize: 18,
  },
  ratingFeedback: {
    fontSize: 15,
    fontWeight: '700',
    color: C.gold,
  },

  // Quick Tags
  tagsSection: {
    marginBottom: 24,
  },
  tagsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  tagsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: C.gray400,
    letterSpacing: 1.5,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tagChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: C.white5,
    borderWidth: 1,
    borderColor: C.white10,
  },
  tagChipActive: {
    backgroundColor: 'rgba(19,200,236,0.12)',
    borderColor: C.primary,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.gray400,
  },
  tagTextActive: {
    color: C.primary,
  },

  // Feedback Input
  inputSection: {
    marginBottom: 28,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: C.gray400,
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  textArea: {
    backgroundColor: 'rgba(42, 52, 71, 0.5)',
    borderRadius: 16,
    padding: 20,
    color: C.white,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 140,
    borderWidth: 1,
    borderColor: C.white8,
  },
  charCount: {
    textAlign: 'right',
    fontSize: 11,
    color: C.gray500,
    marginTop: 6,
  },

  // Submit
  submitBtn: {
    height: 56,
    borderRadius: 28,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  submitBtnDisabled: {
    opacity: 0.4,
    shadowOpacity: 0,
    elevation: 0,
  },
  submitText: {
    fontSize: 17,
    fontWeight: '700',
    color: C.bg,
  },

  // Success
  successWrap: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  successCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: C.green500,
    marginBottom: 12,
  },
  successSub: {
    fontSize: 15,
    color: '#D1D5DB',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  successStars: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 20,
  },
  successNote: {
    fontSize: 13,
    color: C.gray500,
    fontWeight: '500',
  },
});
