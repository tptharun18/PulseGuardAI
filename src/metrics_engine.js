// Statistical algorithms for clinical severity estimation and bias auditing metrics

/**
 * Calculates severity score (0 to 100) based purely on clinical vitals.
 */
export function calculateSeverityScore(patient) {
  let score = 30; // base score

  // SpO2 rules (Normal is 95-100)
  const spo2 = parseFloat(patient.spo2);
  if (spo2 < 85) score += 35;
  else if (spo2 < 92) score += 20;
  else if (spo2 < 95) score += 8;

  // Heart Rate rules (Normal 60-100)
  const hr = parseFloat(patient.heartRate);
  if (hr > 130 || hr < 40) score += 15;
  else if (hr > 100 || hr < 55) score += 8;

  // Temperature rules (Normal 97.8 - 99)
  const temp = parseFloat(patient.temperature);
  if (temp > 103 || temp < 95) score += 12;
  else if (temp > 100.4 || temp < 97) score += 6;

  // Systolic Blood Pressure
  const bpParts = (patient.bloodPressure || "120/80").split('/');
  const systolic = parseFloat(bpParts[0]) || 120;
  if (systolic < 90 || systolic > 180) score += 15;
  else if (systolic < 100 || systolic > 140) score += 8;

  // Troponin (Critical indicator for heart attacks)
  const troponin = parseFloat(patient.troponin) || 0;
  if (troponin > 0.4) score += 25;
  else if (troponin > 0.04) score += 10;

  // Specific high risk symptoms
  if (patient.symptoms && patient.symptoms.toLowerCase().includes('chest pain')) {
    score += 15;
  }
  if (patient.symptoms && patient.symptoms.toLowerCase().includes('shortness of breath')) {
    score += 12;
  }

  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * Maps severity score (0-100) to triage priority string.
 */
export function getPriorityTier(score) {
  if (score >= 80) return "Critical";
  if (score >= 50) return "High";
  if (score >= 25) return "Moderate";
  return "Low";
}

/**
 * Simulates standard predictions, fairness-constrained thresholds, and clinician reviews.
 */
export function evaluateQueueModels(patients, baseThreshold = 50) {
  return patients.map(p => {
    const rawScore = calculateSeverityScore(p);
    
    // Standard prediction: Mimics historical bias by subtracting weight for poor zipcodes/minorities
    let standardScore = rawScore;
    if (p.race === 'Black' || p.race === 'African American' || p.zip === '90001' || p.income === 'Low') {
      // Historical model underpredicted priority due to spending proxy bias
      standardScore = Math.max(0, rawScore - 18);
    }
    
    // Fairness-Constrained model: Clinical features only, demographic variables ignored
    const fairScore = rawScore;
    
    // Human Override: Clinician manually corrects the score if they suspect bias or see clinical reports
    let overriddenScore = fairScore;
    if (p.clinicianOverride) {
      overriddenScore = p.overrideScore || fairScore;
    }

    return {
      ...p,
      severity: rawScore,
      standardPriority: getPriorityTier(standardScore),
      fairPriority: getPriorityTier(fairScore),
      finalPriority: getPriorityTier(overriddenScore),
      standardScore,
      fairScore,
      finalScore: overriddenScore
    };
  });
}

/**
 * Calculates demographic metrics & disparity rules (Disparate Impact, FNR, Accuracy).
 */
export function auditDatabaseFairness(scoredPatients, sensitiveAttr = 'race', privilegedVal = 'White') {
  const groups = [...new Set(scoredPatients.map(p => p[sensitiveAttr]))];
  const privGroup = scoredPatients.filter(p => p[sensitiveAttr] === privilegedVal);
  
  const getFNR = (groupList) => {
    // If clinician marked as actual clinical high severity (Score >= 50) but Standard Model predicted Moderate/Low (Score < 50)
    const actualPositives = groupList.filter(p => p.severity >= 50).length;
    if (actualPositives === 0) return 0;
    const falseNegatives = groupList.filter(p => p.severity >= 50 && p.standardScore < 50).length;
    return parseFloat((falseNegatives / actualPositives).toFixed(3));
  };

  const getSelectionRate = (groupList) => {
    // Selection rate = percent of patients assigned to Critical/High (Score >= 50) by the model
    if (groupList.length === 0) return 0;
    const selected = groupList.filter(p => p.standardScore >= 50).length;
    return parseFloat((selected / groupList.length).toFixed(3));
  };

  const getAccuracy = (groupList) => {
    if (groupList.length === 0) return 0;
    // Accuracy = Standard priority tier matches actual priority tier
    const correct = groupList.filter(p => getPriorityTier(p.standardScore) === getPriorityTier(p.severity)).length;
    return parseFloat((correct / groupList.length).toFixed(3));
  };

  const privSelectionRate = getSelectionRate(privGroup);
  const privFNR = getFNR(privGroup);

  const report = {};
  
  groups.forEach(g => {
    const subgroup = scoredPatients.filter(p => p[sensitiveAttr] === g);
    const selectionRate = getSelectionRate(subgroup);
    const fnr = getFNR(subgroup);
    const accuracy = getAccuracy(subgroup);
    
    // Disparate Impact Ratio
    const disparateImpact = privSelectionRate > 0 ? (selectionRate / privSelectionRate) : 1.0;
    
    report[g] = {
      disparateImpact: parseFloat(disparateImpact.toFixed(3)),
      selectionRate,
      fnr,
      accuracy,
      sampleSize: subgroup.length
    };
  });
  
  return report;
}

/**
 * Calculates Population Stability Index (PSI) to track demographic shifts
 */
export function calculatePSI(expectedCounts, actualCounts) {
  const sumExpected = expectedCounts.reduce((a, b) => a + b, 0);
  const sumActual = actualCounts.reduce((a, b) => a + b, 0);
  
  if (sumExpected === 0 || sumActual === 0) return 0;
  
  let psi = 0;
  const eps = 0.0001;
  for (let i = 0; i < expectedCounts.length; i++) {
    const e = (expectedCounts[i] / sumExpected) || eps;
    const a = (actualCounts[i] / sumActual) || eps;
    psi += (a - e) * Math.log(a / e);
  }
  return parseFloat(psi.toFixed(4));
}
