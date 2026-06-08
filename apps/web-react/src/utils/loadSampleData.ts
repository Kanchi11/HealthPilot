import type { MedplumClient } from '@medplum/core';
import type { Resource } from '@medplum/fhirtypes';
import carePlansData from '../fixtures/care-plans.json';
import conditionsData from '../fixtures/conditions.json';
import diagnosticReportsData from '../fixtures/diagnostic-reports.json';
import medicationRequestsData from '../fixtures/medication-requests.json';
import { generateAllObservations } from './dataGenerator';
import { JOURNEY_DATES } from './genDateUtils';

/**
 * Map of date placeholders to actual dates
 */
const DATE_REPLACEMENTS: Record<string, string> = {
  // Weight loss program dates
  __WEIGHT_LOSS_START__: JOURNEY_DATES.weightLossStart,
  __WEIGHT_LOSS_END__: JOURNEY_DATES.weightLossEnd,
  __WEIGHT_LOSS_CREATED__: JOURNEY_DATES.weightLossCreated,

  // Hypertension plan dates
  __HYPERTENSION_START__: JOURNEY_DATES.hypertensionStart,
  __HYPERTENSION_END__: JOURNEY_DATES.hypertensionEnd,
  __HYPERTENSION_CREATED__: JOURNEY_DATES.hypertensionCreated,

  // Diabetes plan dates
  __DIABETES_START__: JOURNEY_DATES.diabetesStart,
  __DIABETES_CREATED__: JOURNEY_DATES.diabetesCreated,

  // Condition dates
  __OBESITY_ONSET__: JOURNEY_DATES.obesityOnset,
  __OBESITY_RECORDED__: JOURNEY_DATES.obesityRecorded,
  __HYPERTENSION_ONSET__: JOURNEY_DATES.hypertensionOnset,
  __HYPERTENSION_RECORDED__: JOURNEY_DATES.hypertensionRecorded,
  __DIABETES_ONSET__: JOURNEY_DATES.diabetesOnset,
  __DIABETES_RECORDED__: JOURNEY_DATES.diabetesRecorded,
  __HYPERLIPIDEMIA_ONSET__: JOURNEY_DATES.hyperlipidemiaOnset,
  __HYPERLIPIDEMIA_RECORDED__: JOURNEY_DATES.hyperlipidemiaRecorded,

  // Medication dates
  __LISINOPRIL_AUTHORED__: JOURNEY_DATES.lisinoprilAuthored,
  __METFORMIN_AUTHORED__: JOURNEY_DATES.metforminAuthored,
  __ATORVASTATIN_AUTHORED__: JOURNEY_DATES.atorvastatinAuthored,
  __AMOXICILLIN_AUTHORED__: JOURNEY_DATES.amoxicillinAuthored,

  // Lab dates
  __LAB_14_MONTHS_AGO__: JOURNEY_DATES.lab14MonthsAgo,
  __LAB_11_MONTHS_AGO__: JOURNEY_DATES.lab11MonthsAgo,
  __LAB_8_MONTHS_AGO__: JOURNEY_DATES.lab8MonthsAgo,
  __LAB_5_MONTHS_AGO__: JOURNEY_DATES.lab5MonthsAgo,
  __LAB_2_MONTHS_AGO__: JOURNEY_DATES.lab2MonthsAgo,
  __LAB_CBC__: JOURNEY_DATES.labCBC,

  // Progress dates
  __PROGRESS_2_MONTHS__: JOURNEY_DATES.progress2Months,
  __PROGRESS_5_MONTHS__: JOURNEY_DATES.progress5Months,
  __PROGRESS_8_MONTHS__: JOURNEY_DATES.progress8Months,
  __PROGRESS_11_MONTHS__: JOURNEY_DATES.progress11Months,
  __PROGRESS_RECENT__: JOURNEY_DATES.progressRecent,
};

/**
 * Recursively replaces patient references and date placeholders in a resource object
 * @param obj
 * @param patientId
 */
function replacePatientReferences(obj: any, patientId: string): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === 'string') {
    // Replace patient references
    let result = obj;
    if (result.includes('Patient/PLACEHOLDER')) {
      result = result.replace('Patient/PLACEHOLDER', `Patient/${patientId}`);
    }

    // Replace date placeholders
    for (const [placeholder, date] of Object.entries(DATE_REPLACEMENTS)) {
      if (result.includes(placeholder)) {
        result = result.replace(placeholder, date);
      }
    }

    return result;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => replacePatientReferences(item, patientId));
  }

  if (typeof obj === 'object') {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = replacePatientReferences(value, patientId);
    }
    return result;
  }

  return obj;
}

/**
 * Load sample FHIR data for a patient using dynamic generation for observations
 * Generates 12 months (1 year) of health journey data with past dates only
 * All observation dates are in the past - no future health records
 * Care plans may have future end dates (acceptable for treatment planning)
 * All dates are relative to today to ensure data appears in charts for queries like "last 3 months"
 * @param medplum - The Medplum client instance
 * @param patientId - The patient ID to associate data with
 */
export async function loadSampleData(medplum: MedplumClient, patientId: string): Promise<void> {
  try {
    console.log('Starting sample data load...');

    // Generate observations dynamically (12 months historical, past dates only)
    console.log('Generating 12 months of observations (past dates only)...');
    const observations = generateAllObservations(patientId);
    console.log(`Generated ${observations.length} observations`);

    // Create observations in batches for better performance
    const batchSize = 50;
    for (let i = 0; i < observations.length; i += batchSize) {
      const batch = observations.slice(i, i + batchSize);
      await medplum.executeBatch({
        resourceType: 'Bundle',
        type: 'batch',
        entry: batch.map((observation) => ({
          resource: observation,
          request: {
            method: 'POST',
            url: 'Observation',
          },
        })),
      });
      console.log(
        `Created observations batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(observations.length / batchSize)}`
      );
    }

    // Load other resources in parallel for better performance
    console.log('Creating other resources in parallel...');

    const medicationRequests = medicationRequestsData.map((med) => {
      return replacePatientReferences(med, patientId) as Resource;
    });

    const carePlans = carePlansData.map((plan) => {
      return replacePatientReferences(plan, patientId) as Resource;
    });

    const diagnosticReports = diagnosticReportsData.map((report) => {
      return replacePatientReferences(report, patientId) as Resource;
    });

    const conditions = conditionsData.map((condition) => {
      return replacePatientReferences(condition, patientId) as Resource;
    });

    // Create all resources in parallel
    await Promise.all([
      ...medicationRequests.map((med) => medplum.createResource(med)),
      ...carePlans.map((plan) => medplum.createResource(plan)),
      ...diagnosticReports.map((report) => medplum.createResource(report)),
      ...conditions.map((condition) => medplum.createResource(condition)),
    ]);

    console.log(
      `Sample data loaded successfully: ${observations.length} observations, ` +
        `${medicationRequests.length} medications, ${carePlans.length} care plans, ` +
        `${diagnosticReports.length} diagnostic reports, ${conditions.length} conditions`
    );
  } catch (error) {
    console.error('Error loading sample data:', error);
    throw error;
  }
}
