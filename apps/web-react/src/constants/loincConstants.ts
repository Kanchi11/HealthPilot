export const VITAL_TYPES = {
  blood_pressure: {
    codes: ['85354-9', '8480-6', '8462-4'],
    display: 'Blood Pressure',
    unit: 'mmHg',
  },
  heart_rate: {
    codes: ['8867-4'],
    display: 'Heart Rate',
    unit: 'bpm',
  },
  weight: {
    codes: ['29463-7'],
    display: 'Weight',
    unit: 'kg',
  },
  bmi: {
    codes: ['39156-5'],
    display: 'BMI',
    unit: 'kg/m²',
  },
  waist_circumference: {
    codes: ['8675-3'],
    display: 'Waist Circumference',
    unit: 'cm',
  },
  temperature: {
    codes: ['8310-5'],
    display: 'Body Temperature',
    unit: '°C',
  },
} as const;

export const LAB_CODES = {
  glucose: '2339-0',
  hba1c: '4548-4',
  totalCholesterol: '2093-3',
  ldl: '18262-6',
  hdl: '18263-4',
  triglycerides: '2571-8',
  eGFR: '33914-3',
  fastingInsulin: '20448-7',
} as const;

export const LAB_TYPES = {
  glucose: {
    code: '2339-0',
    display: 'Glucose',
    unit: 'mg/dL',
    normalRange: { min: 70, max: 100 },
  },
  hba1c: {
    code: '4548-4',
    display: 'HbA1c',
    unit: '%',
    normalRange: { min: 4.0, max: 5.6 },
  },
  cholesterol: {
    codes: ['2093-3', '18262-6'], // Total Cholesterol and LDL
    display: 'Cholesterol',
    units: { total: 'mg/dL', ldl: 'mg/dL' },
    normalRanges: {
      total: { min: 0, max: 200 },
      ldl: { min: 0, max: 100 },
    },
  },
  hdl: {
    code: '18263-4',
    display: 'HDL',
    unit: 'mg/dL',
    normalRange: { min: 40, max: 999 }, // Higher is better
  },
  triglycerides: {
    code: '2571-8',
    display: 'Triglycerides',
    unit: 'mg/dL',
    normalRange: { min: 0, max: 150 },
  },
  egfr: {
    code: '33914-3',
    display: 'eGFR',
    unit: 'mL/min/1.73m²',
    normalRange: { min: 60, max: 999 }, // Higher is better
  },
  fastingInsulin: {
    code: '20448-7',
    display: 'Fasting Insulin',
    unit: 'uIU/mL',
    normalRange: { min: 2, max: 25 }, // Typical normal range
  },
} as const;
