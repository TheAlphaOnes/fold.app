/**
 * Analytics — the one place Fold talks to PostHog.
 *
 * Every event is declared in `AnalyticsEvents` below, so names and
 * properties are typed at each call site and the whole catalogue reads in
 * one screen. The client is created here, outside React, so stores and
 * services (the journal, ink) can report too; the provider in
 * the root layout reuses this same instance.
 *
 * Privacy rules, enforced by what the catalogue allows:
 *   - Never the content of a memory: no text, no media, no place names,
 *     no story titles. Only shapes: counts, types, length buckets, times.
 *   - Never the user's name or date of birth; age only as a bracket.
 *   - The person is anonymous. Fold has no accounts and never identifies.
 */

import PostHog from 'posthog-react-native';
import type { MomentId } from '@/constants/progression';

const POSTHOG_KEY = 'phc_AKV5YBb3G838EHFrSUyauGYK6CZYZpNNFsdCdrssx9Uy';
const POSTHOG_HOST = 'https://us.i.posthog.com';

export const posthog = new PostHog(POSTHOG_KEY, {
  host: POSTHOG_HOST,
  // Application Installed / Updated / Opened / Backgrounded: retention and
  // session length come from these without any code of ours.
  captureAppLifecycleEvents: true,
  errorTracking: {
    autocapture: { uncaughtExceptions: true, unhandledRejections: true, console: false },
  },
  // Session replay stays off: it would record private memories on screen.
  enableSessionReplay: false,
});

// ---------------------------------------------------------------------------
// Event catalogue
// ---------------------------------------------------------------------------

/** Where a new memory came from. */
export type CaptureSource = 'compose' | 'camera' | 'voice_hold' | 'share_extension';

export type TextLengthBucket = '0' | '1-40' | '41-200' | '201-1000' | '1000+';


export interface MemoryShape {
  content_type: 'text' | 'media' | 'text_media';
  text_length: TextLengthBucket;
  media_count: number;
  photos: number;
  videos: number;
  voice_notes: number;
  songs: number;
  gifs: number;
  has_location: boolean;
  story_count: number;
  font_family: string;
  has_custom_color: boolean;
  /** Canvas template ('story', 'text', 'stickers', 'grid:…'); 'legacy' before templates. */
  template: string;
  /** Text layers, stickers, songs etc. placed on the canvas. */
  layer_count: number;
}

export interface AnalyticsEvents {
  // Onboarding funnel
  onboarding_started: Record<string, never>;
  onboarding_name_entered: Record<string, never>;
  onboarding_birthday_entered: Record<string, never>;
  /** Tapped the waiting doodle on the last step. */
  onboarding_doodle_revealed: Record<string, never>;
  onboarding_completed: { age_range: string | null };

  // Memories
  memory_created: MemoryShape & {
    source: CaptureSource;
    backdated: boolean;
    moment: MomentId;
    hour_of_day: number;
    weekday: number;
    is_first_memory: boolean;
    is_first_today: boolean;
  };
  memory_edited: MemoryShape;
  memory_create_failed: { source: CaptureSource; error: string };
  memory_opened: { age_days: number };
  memory_deleted: { age_days: number };
  memory_restored: { from: 'single' | 'all' };
  all_memories_cleared: { count: number };
  memory_shared: { method: 'card' | 'card_gif' | 'raw_media' | 'raw_text' };
  audio_played: { surface: 'card' | 'canvas'; auto_play: boolean };

  // Progress
  ink_earned: { points: number; month_total: number; record: number; is_record_month: boolean; streak: number };
  streak_extended: { streak: number; is_best: boolean };
  /** Any use of home's orange key. */
  key_used: { gesture: 'tap' | 'hold' | 'swipe' };

  /** Tapped a sheet on home's paper pile. */
  pile_used: { action: 'memory' | 'today' };

  // Doodles and the almanac
  doodle_earned: { first: boolean };
  doodle_opened: { surface: 'card' | 'year' };
  /** The share sheet was opened and closed; the system doesn't say whether it was sent. */
  doodle_shared: { surface: 'spotlight' | 'reveal' };
  almanac_opened: { from: 'card' | 'reveal' };
  year_shared: { kept: number; surface: 'card' | 'year' };

  gallery_opened: Record<string, never>;
  calendar_opened: Record<string, never>;

  // Songs: where a choice came from, never the song or the search
  music_picker_opened: Record<string, never>;
  song_chosen: { from: 'for_you' | 'search' | 'saved'; position: number };

  // Stamps — places only as counts and a yes/no; never a place name.
  stamp_made: { source: 'camera' | 'gallery'; new_place: boolean; serial: number; place_count: number };
  stamp_saved: Record<string, never>;
  stamp_removed: { remaining: number };
  stamp_map_opened: { stamp_count: number; place_count: number; focus: 'journey' | 'stamp' };
  stamp_used_on_memory: Record<string, never>;

  // Profile & looking back
  /** One per profile open, next to the screen view: how the open felt. */
  profile_opened: { warm_visit: boolean };
  wall_shuffled: { pool_size: number };

  // Stories
  story_created: { has_cover: boolean };
  story_deleted: Record<string, never>;
  story_memory_toggled: { added: boolean };

  // Permissions
  startup_permissions: { microphone: boolean; photos: boolean; location: boolean };


  // Settings & support
  setting_changed: { setting: string; value: string | number | boolean };
  feedback_submitted: { text: string; length: TextLengthBucket };
  haptics_test_played: {
    haptics_enabled: boolean;
    /** Android only; null on iOS or builds without the native module. */
    has_vibrator: boolean | null;
    touch_feedback: boolean | null;
    predefined_clicks: boolean | null;
    amplitude_control: boolean | null;
    power_save: boolean | null;
    ringer_mode: string | null;
    android_sdk: number | null;
    manufacturer: string | null;
  };
}

export type AnalyticsEvent = keyof AnalyticsEvents;

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

/** Sends one event. Never throws: analytics must not break the app. */
export function track<E extends AnalyticsEvent>(event: E, properties: AnalyticsEvents[E]): void {
  try {
    posthog.capture(event, properties as Record<string, string | number | boolean | null>);
  } catch (error) {
    console.error(`Failed to track ${event}`, error);
  }
}

/** A screen view, named by route template ("/memory/[id]") so ids never split a screen. */
export function trackScreen(route: string): void {
  try {
    void posthog.screen(route);
  } catch (error) {
    console.error('Failed to track screen', error);
  }
}

/** Reports a handled error with where it happened. */
export function trackError(error: unknown, context: string): void {
  try {
    posthog.captureException(error, { context });
  } catch (trackingError) {
    console.error('Failed to track error', trackingError);
  }
}

export type PersonProperties = Record<string, string | number | boolean | null>;

/** Describes the anonymous person, for cohorts and retention breakdowns. */
export function setPersonProperties(properties: PersonProperties, once?: PersonProperties): void {
  try {
    // Feature flags are unused; skip their reload on every update.
    posthog.setPersonProperties(properties, once, false);
  } catch (error) {
    console.error('Failed to set person properties', error);
  }
}

/** Attached to every event from now on (device locale and the like). */
export function registerSuperProperties(properties: PersonProperties): void {
  void posthog.register(properties).catch((error) => console.error('Failed to register properties', error));
}

/** Undoes an opt-out an earlier build may have stored on the device. */
export function optInAnalytics(): void {
  void posthog.optIn();
}

// ---------------------------------------------------------------------------
// Shaping helpers — turn content into anonymous shapes
// ---------------------------------------------------------------------------

export function textLengthBucket(length: number): TextLengthBucket {
  if (length === 0) return '0';
  if (length <= 40) return '1-40';
  if (length <= 200) return '41-200';
  if (length <= 1000) return '201-1000';
  return '1000+';
}

/** Whole days between a memory's creation and now. */
export function ageInDays(createdAt: number): number {
  return Math.max(0, Math.floor((Date.now() - createdAt) / 86_400_000));
}
