import type { Observation } from '@medplum/fhirtypes';
import observationTemplates from '../fixtures/templates/observation-templates.json';

/**
 * Weight loss journey parameters
 * Journey spans 12 months (1 year) of historical data only
 * Patient started journey 12 months ago, showing steady progress
 * Currently in active weight loss phase with good results
 */
const WEIGHT_LOSS_CONFIG = {
  startWeight: 130, // kg (12 months ago)
  currentWeight: 95, // kg (today - 35kg lost)
  targetWeight: 85, // kg (goal for future)
  height: 1.75, // meters
  journeyMonths: 12, // 1 year of historical data
};

/**
 * Calculate BMI from weight and height
 * @param weightKg
 * @param heightM
 */
function calculateBMI(weightKg: number, heightM: number): number {
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

/**
 * Generate realistic weight progression with plateaus and small rebounds
 * @param monthIndex - 0 = start (12 months ago), 12 = today
 */
function generateWeightValue(monthIndex: number): number {
  const { startWeight, currentWeight, journeyMonths } = WEIGHT_LOSS_CONFIG;
  const totalLoss = startWeight - currentWeight;
  const progress = monthIndex / journeyMonths;

  // Base linear progression
  let weight = startWeight - totalLoss * progress;

  // Add plateaus at months 3-4 (holiday season)
  if (monthIndex === 3 || monthIndex === 4) {
    weight += 0.5;
  }

  // Add plateau at months 7-8 (summer vacation)
  if (monthIndex === 7 || monthIndex === 8) {
    weight += 0.6;
  }

  // Add small rebounds
  if (monthIndex === 5) {
    weight += 2.0; // +2kg rebound
  } else if (monthIndex === 9) {
    weight += 1.5; // +1.5kg rebound
  }

  return Math.round(weight * 10) / 10;
}

/**
 * Generate blood pressure values showing improvement over 12 months
 * @param monthIndex
 */
function generateBloodPressure(monthIndex: number): { systolic: number; diastolic: number } {
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  const startSystolic = 145;
  const currentSystolic = 125;
  const startDiastolic = 95;
  const currentDiastolic = 80;

  const progress = monthIndex / journeyMonths;
  const systolic = Math.round(startSystolic - (startSystolic - currentSystolic) * progress);
  const diastolic = Math.round(startDiastolic - (startDiastolic - currentDiastolic) * progress);

  return { systolic, diastolic };
}

/**
 * Generate heart rate values showing improvement over 12 months
 * @param monthIndex
 */
function generateHeartRate(monthIndex: number): number {
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  const startHR = 85;
  const currentHR = 68;

  const progress = monthIndex / journeyMonths;
  return Math.round(startHR - (startHR - currentHR) * progress);
}

/**
 * Generate quarterly glucose values (12 months = 5 quarters)
 * Quarter 0 = start, Quarter 4 = today (12 months)
 * @param quarterIndex
 */
function generateGlucose(quarterIndex: number): number {
  const values = [125, 118, 108, 102, 95]; // steady improvement over 12 months
  return values[quarterIndex] || 95;
}

/**
 * Generate quarterly HbA1c values (12 months = 5 quarters)
 * @param quarterIndex
 */
function generateHbA1c(quarterIndex: number): number {
  const values = [6.2, 6.0, 5.7, 5.5, 5.4]; // steady improvement over 12 months
  return values[quarterIndex] || 5.4;
}

/**
 * Generate quarterly cholesterol values (12 months = 5 quarters)
 * @param quarterIndex
 */
function generateCholesterol(quarterIndex: number): {
  total: number;
  ldl: number;
  hdl: number;
  triglycerides: number;
} {
  const values = [
    { total: 240, ldl: 160, hdl: 35, triglycerides: 200 },
    { total: 220, ldl: 140, hdl: 40, triglycerides: 175 },
    { total: 200, ldl: 120, hdl: 45, triglycerides: 150 },
    { total: 190, ldl: 110, hdl: 48, triglycerides: 135 },
    { total: 180, ldl: 100, hdl: 50, triglycerides: 120 },
  ];
  return values[quarterIndex] || values[values.length - 1];
}

/**
 * Get date for a specific month in the weight loss journey
 * Month 0 = 12 months ago (start), month 12 = today
 * @param monthIndex
 */
function getMonthDate(monthIndex: number): Date {
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;
  const date = new Date(); // Compute fresh date each time
  // Calculate offset from today (month 12 is today, so offset = monthIndex - 12)
  const monthOffset = monthIndex - journeyMonths;
  date.setMonth(date.getMonth() + monthOffset);
  return date;
}

/**
 * Get date for a specific quarter in the weight loss journey
 * Quarter 0 = 12 months ago, quarter 4 = today (12 months / 3 = 4 quarters)
 * @param quarterIndex
 */
function getQuarterDate(quarterIndex: number): Date {
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;
  const date = new Date(); // Compute fresh date each time
  // Calculate month offset (each quarter is 3 months, starting from 12 months ago)
  const monthOffset = quarterIndex * 3 - journeyMonths;
  date.setMonth(date.getMonth() + monthOffset);
  return date;
}

/**
 * Generate monthly weight observations for 12-month journey (past dates only)
 * @param patientId
 */
export function generateWeightObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.weight;
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  for (let month = 0; month <= journeyMonths; month++) {
    const weight = generateWeightValue(month);
    const date = getMonthDate(month);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: weight,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate monthly BMI observations for 12-month journey (past dates only)
 * @param patientId
 */
export function generateBMIObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.bmi;
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  for (let month = 0; month <= journeyMonths; month++) {
    const weight = generateWeightValue(month);
    const bmi = calculateBMI(weight, WEIGHT_LOSS_CONFIG.height);
    const date = getMonthDate(month);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: bmi,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate monthly blood pressure observations for 12-month journey (past dates only)
 * @param patientId
 */
export function generateBloodPressureObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.bloodPressure;
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  for (let month = 0; month <= journeyMonths; month++) {
    const { systolic, diastolic } = generateBloodPressure(month);
    const date = getMonthDate(month);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      component: [
        {
          ...template.component[0],
          valueQuantity: {
            ...template.component[0].valueQuantity,
            value: systolic,
          },
        },
        {
          ...template.component[1],
          valueQuantity: {
            ...template.component[1].valueQuantity,
            value: diastolic,
          },
        },
      ],
    } as Observation);
  }

  return observations;
}

/**
 * Generate monthly heart rate observations for 12-month journey (past dates only)
 * @param patientId
 */
export function generateHeartRateObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.heartRate;
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  for (let month = 0; month <= journeyMonths; month++) {
    const heartRate = generateHeartRate(month);
    const date = getMonthDate(month);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: heartRate,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate quarterly glucose observations for 12-month journey (5 quarters, past dates only)
 * @param patientId
 */
export function generateGlucoseObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.glucose;
  const totalQuarters = 4; // 12 months / 3 = 4 quarters

  for (let quarter = 0; quarter <= totalQuarters; quarter++) {
    const glucose = generateGlucose(quarter);
    const date = getQuarterDate(quarter);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: glucose,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate quarterly HbA1c observations for 12-month journey (5 quarters, past dates only)
 * @param patientId
 */
export function generateHbA1cObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.hba1c;
  const totalQuarters = 4;

  for (let quarter = 0; quarter <= totalQuarters; quarter++) {
    const hba1c = generateHbA1c(quarter);
    const date = getQuarterDate(quarter);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: hba1c,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate quarterly cholesterol observations for 12-month journey (5 quarters, past dates only)
 * @param patientId
 */
export function generateCholesterolObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const totalQuarters = 4;

  for (let quarter = 0; quarter <= totalQuarters; quarter++) {
    const values = generateCholesterol(quarter);
    const date = getQuarterDate(quarter);

    // Total cholesterol
    observations.push({
      ...observationTemplates.totalCholesterol,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...observationTemplates.totalCholesterol.valueQuantity,
        value: values.total,
      },
    } as Observation);

    // LDL
    observations.push({
      ...observationTemplates.ldl,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...observationTemplates.ldl.valueQuantity,
        value: values.ldl,
      },
    } as Observation);

    // HDL
    observations.push({
      ...observationTemplates.hdl,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...observationTemplates.hdl.valueQuantity,
        value: values.hdl,
      },
    } as Observation);

    // Triglycerides
    observations.push({
      ...observationTemplates.triglycerides,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...observationTemplates.triglycerides.valueQuantity,
        value: values.triglycerides,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate monthly body temperature observations for 12-month journey (past dates only)
 * @param patientId
 */
export function generateTemperatureObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.temperature;
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  for (let month = 0; month <= journeyMonths; month++) {
    // Normal body temperature with slight variation (36.5-36.8°C)
    const temperature = Math.round((36.5 + Math.random() * 0.3) * 10) / 10;
    const date = getMonthDate(month);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: temperature,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate quarterly eGFR observations showing improved kidney function for 12-month journey (past dates only)
 * @param patientId
 */
export function generateEGFRObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.eGFR;
  const totalQuarters = 4;

  // eGFR improves with weight loss (85 to 90 mL/min over 12 months)
  const values = [85, 86, 87, 89, 90];

  for (let quarter = 0; quarter <= totalQuarters; quarter++) {
    const eGFR = values[quarter] || 90;
    const date = getQuarterDate(quarter);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: eGFR,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate quarterly fasting insulin observations showing improvement for 12-month journey (past dates only)
 * @param patientId
 */
export function generateFastingInsulinObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.fastingInsulin;
  const totalQuarters = 4;

  // Fasting insulin improves dramatically with weight loss (18 to 8 uIU/mL over 12 months)
  // Starting elevated (insulin resistance), improving to near-optimal
  const values = [18, 15, 12, 10, 8];

  for (let quarter = 0; quarter <= totalQuarters; quarter++) {
    const insulin = values[quarter] || 8;
    const date = getQuarterDate(quarter);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: insulin,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate monthly waist circumference observations showing reduction for 12-month journey (past dates only)
 * @param patientId
 */
export function generateWaistCircumferenceObservations(patientId: string): Observation[] {
  const observations: Observation[] = [];
  const template = observationTemplates.waistCircumference;
  const { journeyMonths } = WEIGHT_LOSS_CONFIG;

  const startWaist = 115; // cm
  const currentWaist = 95; // cm
  const totalReduction = startWaist - currentWaist;

  for (let month = 0; month <= journeyMonths; month++) {
    const progress = month / journeyMonths;
    let waist = startWaist - totalReduction * progress;

    // Add small plateaus similar to weight pattern
    if (month === 3 || month === 4) {
      waist += 0.5;
    }
    if (month === 7 || month === 8) {
      waist += 0.5;
    }

    waist = Math.round(waist * 10) / 10;
    const date = getMonthDate(month);

    observations.push({
      ...template,
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: date.toISOString(),
      valueQuantity: {
        ...template.valueQuantity,
        value: waist,
      },
    } as Observation);
  }

  return observations;
}

/**
 * Generate all observations for the complete health journey
 * 12-month journey with past dates only (no future observations)
 * All dates are relative to today for consistent chart visualization
 * @param patientId
 */
export function generateAllObservations(patientId: string): Observation[] {
  return [
    ...generateWeightObservations(patientId),
    ...generateBMIObservations(patientId),
    ...generateBloodPressureObservations(patientId),
    ...generateHeartRateObservations(patientId),
    ...generateGlucoseObservations(patientId),
    ...generateHbA1cObservations(patientId),
    ...generateCholesterolObservations(patientId),
    ...generateTemperatureObservations(patientId),
    ...generateEGFRObservations(patientId),
    ...generateFastingInsulinObservations(patientId),
    ...generateWaistCircumferenceObservations(patientId),
  ];
}
