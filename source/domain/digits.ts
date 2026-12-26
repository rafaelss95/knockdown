const DIGIT_GAP_PATTERN = /\D/gu;

export function digitsOf(text: string): string {
  return text.replaceAll(DIGIT_GAP_PATTERN, '');
}
