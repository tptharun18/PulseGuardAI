// Statistical algorithms for drift (PSI) and fairness metrics calculation

/**
 * Calculates Population Stability Index (PSI) between a baseline distribution and an actual distribution.
 */
export function calculatePSI(expectedCounts, actualCounts) {
  const sumExpected = expectedCounts.reduce((a, b) => a + b, 0);
  const sumActual = actualCounts.reduce((a, b) => a + b, 0);
  
  if (sumExpected === 0 || sumActual === 0) return 0;
  
  let psi = 0;
  for (let i = 0; i < expectedCounts.length; i++) {
    // Normalize to percentages
    const expectedPerc = expectedCounts[i] / sumExpected;
    const actualPerc = actualCounts[i] / sumActual;
    
    // Add small epsilon to avoid divide-by-zero or log of zero
    const eps = 0.0001;
    const e = expectedPerc || eps;
    const a = actualPerc || eps;
    
    psi += (a - e) * Math.log(a / e);
  }
  return parseFloat(psi.toFixed(4));
}

/**
 * Calculates binary classification performance metrics.
 */
export function calculatePerformanceMetrics(data, threshold = 0.5) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  
  data.forEach(item => {
    const score = item.probability !== undefined ? item.probability : item.prediction;
    const predBinary = score >= threshold ? 1 : 0;
    const actual = item.label;
    
    if (actual === 1 && predBinary === 1) tp++;
    else if (actual === 0 && predBinary === 1) fp++;
    else if (actual === 0 && predBinary === 0) tn++;
    else if (actual === 1 && predBinary === 0) fn++;
  });
  
  const total = tp + fp + tn + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = (tp + fp) > 0 ? tp / (tp + fp) : 0;
  const recall = (tp + fn) > 0 ? tp / (tp + fn) : 0; // TPR
  const fpr = (fp + tn) > 0 ? fp / (fp + tn) : 0;
  const fnr = (fn + tp) > 0 ? fn / (fn + tp) : 0;
  const f1 = (precision + recall) > 0 ? 2 * (precision * recall) / (precision + recall) : 0;
  
  // Calculate clean, sorted AUC
  const sorted = [...data].sort((a, b) => b.probability - a.probability);
  let numPos = data.filter(x => x.label === 1).length;
  let numNeg = data.filter(x => x.label === 0).length;
  
  let auc = 0.5;
  if (numPos > 0 && numNeg > 0) {
    let tpCount = 0;
    let fpCount = 0;
    let prevFPR = 0;
    let prevTPR = 0;
    let areaSum = 0;
    
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].label === 1) {
        tpCount++;
      } else {
        fpCount++;
      }
      const currentFPR = fpCount / numNeg;
      const currentTPR = tpCount / numPos;
      areaSum += (currentFPR - prevFPR) * (currentTPR + prevTPR) / 2;
      prevFPR = currentFPR;
      prevTPR = currentTPR;
    }
    auc = areaSum;
  }
  
  return {
    accuracy: parseFloat(accuracy.toFixed(3)),
    precision: parseFloat(precision.toFixed(3)),
    recall: parseFloat(recall.toFixed(3)),
    fpr: parseFloat(fpr.toFixed(3)),
    fnr: parseFloat(fnr.toFixed(3)),
    f1: parseFloat(f1.toFixed(3)),
    auc: parseFloat(Math.min(1.0, Math.max(0.0, auc)).toFixed(3)),
    tp, fp, tn, fn
  };
}

/**
 * Audit subgroup fairness and bias metrics.
 */
export function calculateFairnessMetrics(data, sensitiveAttr, privilegedValue, threshold = 0.5) {
  const privilegedGroup = data.filter(item => item[sensitiveAttr] === privilegedValue);
  const groups = [...new Set(data.map(item => item[sensitiveAttr]))];
  
  // Calculate metrics for privileged group
  const privPerf = calculatePerformanceMetrics(privilegedGroup, threshold);
  const privPositiveRate = (privPerf.tp + privPerf.fp) / (privilegedGroup.length || 1);
  const privTPR = privPerf.recall;
  const privFPR = privPerf.fpr;
  
  const results = {};
  
  groups.forEach(g => {
    if (g === privilegedValue) {
      results[g] = {
        disparateImpact: 1.0,
        equalOpportunityDiff: 0.0,
        fprDifference: 0.0,
        selectionRate: parseFloat(privPositiveRate.toFixed(3)),
        tpr: parseFloat(privTPR.toFixed(3)),
        fpr: parseFloat(privFPR.toFixed(3)),
        sampleSize: privilegedGroup.length
      };
      return;
    }
    
    const unprivilegedGroup = data.filter(item => item[sensitiveAttr] === g);
    const unprivPerf = calculatePerformanceMetrics(unprivilegedGroup, threshold);
    
    const unprivPositiveRate = (unprivPerf.tp + unprivPerf.fp) / (unprivilegedGroup.length || 1);
    const unprivTPR = unprivPerf.recall;
    const unprivFPR = unprivPerf.fpr;
    
    // Disparate Impact Ratio
    const disparateImpact = privPositiveRate > 0 ? (unprivPositiveRate / privPositiveRate) : 1.0;
    
    // Equal Opportunity Difference (Recall difference)
    const equalOpportunityDiff = unprivTPR - privTPR;
    
    // FPR Difference (Equalized odds component)
    const fprDifference = unprivFPR - privFPR;
    
    results[g] = {
      disparateImpact: parseFloat(disparateImpact.toFixed(3)),
      equalOpportunityDiff: parseFloat(equalOpportunityDiff.toFixed(3)),
      fprDifference: parseFloat(fprDifference.toFixed(3)),
      selectionRate: parseFloat(unprivPositiveRate.toFixed(3)),
      tpr: parseFloat(unprivTPR.toFixed(3)),
      fpr: parseFloat(unprivFPR.toFixed(3)),
      sampleSize: unprivilegedGroup.length
    };
  });
  
  return results;
}
