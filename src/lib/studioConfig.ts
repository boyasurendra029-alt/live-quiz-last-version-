import type { TemplateId, ThemeId, Top3TemplateId } from './themes';

export type Top3Placement = 'bottom' | 'above-timer' | 'top';
export type ImageFitMode = 'auto' | 'cover' | 'contain';

export interface StudioSettings {
  themeId: ThemeId;
  templateId: TemplateId;
  top3Template: Top3TemplateId;
  top3Placement: Top3Placement;
  top3Scale: number; // 0.75..1.25
  top3AvatarSize: number; // 36..80
  imageFitMode: ImageFitMode;

  // Overlay pacing: fast crisp hold for static screens + adjustable scroll speed (advances after full scroll)
  overlayHoldSec: number; // 2..15s
  overlayScrollSpeed: number; // 60..500 px/s

  // Typography & geometry controls
  qFontSize: number;
  oFontSize: number;
  qHeight: number;
  optsHeight: number;
  qImageHeight: number;
  radius: number;

  // Section visibility toggles
  showQuestionImage: boolean;
  showBottomTop10: boolean;
  showWinnersScreen: boolean;
  showPrizeMoneyScreen: boolean;
  showTop10Screen: boolean;
  showHeader: boolean;
  showHeaderMeta: boolean;
  showPrizeBadge: boolean;
  showProgressBar: boolean;
  showTimerBar: boolean;
  showKeycaps: boolean;
  showVoteCount: boolean;
  showTop3: boolean;
  showRecent: boolean;
  showFooter: boolean;
  showRays: boolean;
  showDust: boolean;

  // Editable text labels (leave empty to hide)
  customShowName: string;
  customChatPrompt: string;
  customTop3Title: string;
  customFooterLeft: string;
  customFooterRight: string;
}

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  themeId: 'royal-gold',
  templateId: 'classic-kbc',
  top3Template: 'cards',
  top3Placement: 'bottom',
  top3Scale: 1,
  top3AvatarSize: 56,
  imageFitMode: 'auto',

  overlayHoldSec: 4,
  overlayScrollSpeed: 220,

  qFontSize: 78,
  oFontSize: 62,
  qHeight: 396,
  optsHeight: 532,
  qImageHeight: 560,
  radius: 28,

  showQuestionImage: true,
  showBottomTop10: true,
  showWinnersScreen: true,
  showPrizeMoneyScreen: true,
  showTop10Screen: false,

  showHeader: true,
  showHeaderMeta: true,
  showPrizeBadge: true,
  showProgressBar: true,
  showTimerBar: true,
  showKeycaps: true,
  showVoteCount: true,
  showTop3: false,
  showRecent: false,
  showFooter: true,
  showRays: true,
  showDust: true,

  customShowName: 'LIVE కోటీశ్వర QUIZ',
  customChatPrompt: 'COMMENT',
  customTop3Title: 'TOP 3',
  customFooterLeft: '* Game points only',
  customFooterRight: 'Like · Share · Subscribe',
};
