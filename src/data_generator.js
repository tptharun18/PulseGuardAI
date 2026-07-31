// Synthesizes a 12-month sequence of patient admission records.
// Injects demographic drift and model concept drift / bias over time.

import { calculatePerformanceMetrics, calculateFairnessMetrics, calculatePSI } from './metrics_engine';

const ETHNICITIES = ['Caucasian', 'African American', 'Hispanic', 'Asian'];
const GENDERS = ['Male', 'Female'];
const AGE_GROUPS = ['Under 65', 'Over 65'];

/**
 * Generates synthetic patient dataset for a given month.
 * @param {number} month - 1 to 12
 * @returns {Array<Object>} List of patient record objects.
 */
export function generateMonthlyData(month) {
  const patientCount = 800 + Math.floor(Math.random() * 200); // 800-1000 patients per month
  const data = [];
  
  // Transition parameters:
  // Month 1-4: Baseline (stable demographics, low model bias)
  // Month 5-8: Shift in Demographics (more minority representation, older age demographic shifts)
  // Month 9-12: Severe Concept Drift & Bias Emergence (model accuracy falls on minorities, high false negative rate for older & African American groups)

  let caucasianProb = 0.60;
  let africanAmericanProb = 0.20;
  let hispanicProb = 0.12;
  let asianProb = 0.08;
  let over65Prob = 0.35;
  
  if (month >= 5) {
    // Demographic drift (more minority and older patients start entering the system)
    caucasianProb = 0.40;
    africanAmericanProb = 0.35;
    hispanicProb = 0.17;
    asianProb = 0.08;
    over65Prob = 0.55; // Older demographic increases
  }
  
  for (let i = 0; i < patientCount; i++) {
    // Assign demographics
    const randEth = Math.random();
    let ethnicity = 'Caucasian';
    if (randEth < caucasianProb) ethnicity = 'Caucasian';
    else if (randEth < caucasianProb + africanAmericanProb) ethnicity = 'African American';
    else if (randEth < caucasianProb + africanAmericanProb + hispanicProb) ethnicity = 'Hispanic';
    else ethnicity = 'Asian';
    
    const gender = Math.random() < 0.48 ? 'Male' : 'Female';
    const ageGroup = Math.random() < over65Prob ? 'Over 65' : 'Under 65';
    
    // Determine true clinical label (readmission severity / urgency)
    // Age and high comorbidity naturally increase actual readmission rate
    let baseReadmitProb = 0.15;
    if (ageGroup === 'Over 65') baseReadmitProb += 0.15;
    if (ethnicity === 'African American' && month >= 5) {
      // Simulate systemic access/care level shift changing label incidence
      baseReadmitProb += 0.10;
    }
    
    const label = Math.random() < baseReadmitProb ? 1 : 0;
    
    // Model prediction generation
    let modelProbability = 0;
    if (month <= 4) {
      // Baseline model is highly calibrated and fair
      modelProbability = label === 1 
        ? 0.65 + Math.random() * 0.30 
        : Math.random() * 0.45;
    } else if (month <= 8) {
      // Moderate demographic drift begins. Model accuracy starts drifting down because demographics shifted
      if (ethnicity === 'African American' || ageGroup === 'Over 65') {
        // Model starts underestimating risk slightly for these groups
        modelProbability = label === 1 
          ? 0.50 + Math.random() * 0.30 
          : Math.random() * 0.50;
      } else {
        modelProbability = label === 1 
          ? 0.62 + Math.random() * 0.30 
          : Math.random() * 0.42;
      }
    } else {
      // Month 9-12: Severe drift and bias.
      // Underpredicts readmission for African American & Over 65 groups significantly (Bias / Under-triage)
      if (ethnicity === 'African American') {
        modelProbability = label === 1
          ? 0.35 + Math.random() * 0.35 // Severe drop in True Positive detection (Recall bias)
          : Math.random() * 0.48;
      } else if (ageGroup === 'Over 65') {
        modelProbability = label === 1
          ? 0.40 + Math.random() * 0.35
          : Math.random() * 0.48;
      } else {
        // Regular performance remains relatively decent
        modelProbability = label === 1
          ? 0.60 + Math.random() * 0.30
          : Math.random() * 0.40;
      }
    }
    
    // Ensure bounds
    modelProbability = Math.max(0, Math.min(1, modelProbability));
    
    data.push({
      patientId: `PAT-${month}-${i.toString().padStart(4, '0')}`,
      ethnicity,
      gender,
      ageGroup,
      label,
      probability: modelProbability
    });
  }
  
  return data;
}

/**
 * Computes auditing report metrics month-by-month over the 12-month period.
 */
export function buildAuditTimeline(decisionThreshold = 0.5) {
  const timeline = [];
  
  // Baseline distributions for PSI calculations (taken from Month 1)
  const month1Data = generateMonthlyData(1);
  const baselineEthnicityCounts = [
    month1Data.filter(x => x.ethnicity === 'Caucasian').length,
    month1Data.filter(x => x.ethnicity === 'African American').length,
    month1Data.filter(x => x.ethnicity === 'Hispanic').length,
    month1Data.filter(x => x.ethnicity === 'Asian').length
  ];
  
  const baselineAgeCounts = [
    month1Data.filter(x => x.ageGroup === 'Under 65').length,
    month1Data.filter(x => x.ageGroup === 'Over 65').length
  ];
  
  // Generate data and compile statistics month-by-month
  for (let m = 1; m <= 12; m++) {
    const currentData = m === 1 ? month1Data : generateMonthlyData(m);
    
    // Performance
    const performance = calculatePerformanceMetrics(currentData, decisionThreshold);
    
    // Demographic drift (PSI)
    const currentEthCounts = [
      currentData.filter(x => x.ethnicity === 'Caucasian').length,
      currentData.filter(x => x.ethnicity === 'African American').length,
      currentData.filter(x => x.ethnicity === 'Hispanic').length,
      currentData.filter(x => x.ethnicity === 'Asian').length
    ];
    const currentAgeCounts = [
      currentData.filter(x => x.ageGroup === 'Under 65').length,
      currentData.filter(x => x.ageGroup === 'Over 65').length
    ];
    
    const ethnicityPSI = calculatePSI(baselineEthnicityCounts, currentEthCounts);
    const agePSI = calculatePSI(baselineAgeCounts, currentAgeCounts);
    const overallPSI = Math.max(ethnicityPSI, agePSI);
    
    // Fairness
    const ethnicityFairness = calculateFairnessMetrics(currentData, 'ethnicity', 'Caucasian', decisionThreshold);
    const genderFairness = calculateFairnessMetrics(currentData, 'gender', 'Male', decisionThreshold);
    const ageFairness = calculateFairnessMetrics(currentData, 'ageGroup', 'Under 65', decisionThreshold);
    
    timeline.push({
      month: `Month ${m}`,
      monthNumber: m,
      patientCount: currentData.length,
      performance,
      psi: {
        ethnicity: ethnicityPSI,
        age: agePSI,
        overall: overallPSI
      },
      fairness: {
        ethnicity: ethnicityFairness,
        gender: genderFairness,
        age: ageFairness
      },
      rawData: currentData
    });
  }
  
  return timeline;
}
