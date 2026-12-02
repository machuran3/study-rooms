export const BUSINESS_RULES = {
  AUTHOR_NAME: "Mauricio David Aguilar Rios",
  STUDENT_ID: "8577622",
  OPENING_HOUR: 8,
  OPENING_MINUTES: 8 * 60, // 08:00 -> 480 minutes
  CLOSING_HOUR: 20, // 18 + (D2 mod 4), D2 = 2 -> 20:00
  CLOSING_MINUTES: 20 * 60, // 20:00 -> 1200 minutes
  MAX_DURATION_HOURS: 4, // (D1 mod 3) + 2, D1 = 2 -> 4 hours
  MAX_DURATION_MINUTES: 4 * 60, // 240 minutes
  DURATION_STEP_MINUTES: 30,
} as const;
