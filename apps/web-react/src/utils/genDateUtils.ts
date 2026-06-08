/**
 * Utility functions for generating relative dates in fixtures
 * All dates are relative to today to ensure data appears in charts and queries
 */

/**
 * Get a date relative to today
 * @param daysOffset - Positive for future dates, negative for past dates
 */
export function getRelativeDate(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0]; // Return YYYY-MM-DD
}

/**
 * Get a datetime relative to today
 * @param daysOffset - Positive for future dates, negative for past dates
 * @param hours - Hour of day (0-23)
 */
export function getRelativeDateTime(daysOffset: number, hours: number = 8): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hours, 0, 0, 0);
  return date.toISOString();
}

/**
 * Get a date N months ago from today
 * @param monthsAgo - Number of months in the past
 */
export function getMonthsAgo(monthsAgo: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - monthsAgo);
  return date.toISOString().split('T')[0];
}

/**
 * Get a date N months forward from today
 * @param monthsForward - Number of months in the future
 */
export function getMonthsForward(monthsForward: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() + monthsForward);
  return date.toISOString().split('T')[0];
}

/**
 * Date constants for weight loss journey
 * Journey started 12 months ago (1 year), with future care plan end dates
 * All health records use past dates only
 */
export const JOURNEY_DATES = {
  // Weight loss program: started 12 months ago, ends 12 months from now (2-year plan)
  weightLossStart: getMonthsAgo(12),
  weightLossEnd: getMonthsForward(12),
  weightLossCreated: getMonthsAgo(12),

  // Hypertension plan: started 24 months ago, ends 12 months from now
  hypertensionStart: getMonthsAgo(24),
  hypertensionEnd: getMonthsForward(12),
  hypertensionCreated: getMonthsAgo(24),

  // Diabetes plan: started 18 months ago, no end date (ongoing)
  diabetesStart: getMonthsAgo(18),
  diabetesCreated: getMonthsAgo(18),

  // Condition onset dates (when conditions were first diagnosed)
  obesityOnset: getMonthsAgo(48), // ~4 years ago
  obesityRecorded: getMonthsAgo(18),
  hypertensionOnset: getMonthsAgo(42), // ~3.5 years ago
  hypertensionRecorded: getMonthsAgo(24),
  diabetesOnset: getMonthsAgo(18),
  diabetesRecorded: getMonthsAgo(18),
  hyperlipidemiaOnset: getMonthsAgo(36), // ~3 years ago
  hyperlipidemiaRecorded: getMonthsAgo(36),

  // Medication dates (recent prescriptions - all past dates)
  lisinoprilAuthored: getRelativeDate(-90), // ~3 months ago
  // Historical Rx: aligns with diabetes narrative where Metformin was later discontinued.
  metforminAuthored: getMonthsAgo(20),
  atorvastatinAuthored: getRelativeDate(-120), // ~4 months ago
  amoxicillinAuthored: getRelativeDate(-180), // ~6 months ago (completed)

  // Lab report dates (quarterly over the past 12 months)
  lab14MonthsAgo: getRelativeDateTime(-360, 8), // Start of journey (12 months ago)
  lab11MonthsAgo: getRelativeDateTime(-270, 8), // 9 months ago
  lab8MonthsAgo: getRelativeDateTime(-180, 8), // 6 months ago
  lab5MonthsAgo: getRelativeDateTime(-90, 8), // 3 months ago
  lab2MonthsAgo: getRelativeDateTime(-30, 8), // 1 month ago (most recent)
  labCBC: getRelativeDateTime(-90, 8), // ~3 months ago

  // Progress note dates
  progress14Months: getMonthsAgo(12), // Start of journey
  progress11Months: getMonthsAgo(9),
  progress8Months: getMonthsAgo(6),
  progress5Months: getMonthsAgo(3),
  progress2Months: getMonthsAgo(1),
  progressRecent: getRelativeDate(-15), // 2 weeks ago
};
