export enum Emphasis {
  DEFAULT = 'default',
  FAINT = 'faint',
  SOFT = 'soft',
}

export enum Tone {
  ACCENT = 'accent',
  DANGER = 'danger',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
  WARNING = 'warning',
}

export type TextColor = Emphasis | Tone;
