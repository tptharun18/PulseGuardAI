import React, { useState, useMemo } from 'react';
import { INITIAL_PATIENTS, BASELINE_DISTRIBUTIONS } from './data_generator';
import { 
  calculateSeverityScore, 
  getPriorityTier, 
  evaluateQueueModels, 
  auditDatabaseFairness,
  calculatePSI
} from './metrics_engine';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { 
  ShieldAlert, Activity, HeartPulse, Sliders, Users, FileText, CheckCircle2, 
  AlertTriangle, Upload, HelpCircle, PlusCircle, Layers, Settings, Eye, Check, RefreshCw
} from 'lucide-react';
import './App.css';

function App() {
  const [patients, setPatients] = useState(INITIAL_PATIENTS);
  const [activeTab, setActiveTab] = useState('queue'); // queue, intake, benchmarks
  
  // Single Patient Form State
  const [formName, setFormName] = useState('');
  const [formAge, setFormAge] = useState(45);
  const [formGender, setFormGender] = useState('Male');
  const [formRace, setFormRace] = useState('Black');
  const [formZip, setFormZip] = useState('90001');
  const [formIncome, setFormIncome] = useState('Low');
  const [formInsurance, setFormInsurance] = useState('Medicaid');
  const [formHeartRate, setFormHeartRate] = useState(80);
  const [formBp, setFormBp] = useState('120/80');
  const [formTemp, setFormTemp] = useState(98.6);
  const [formRr, setFormRr] = useState(18);
  const [formSpo2, setFormSpo2] = useState(98);
  const [formTroponin, setFormTroponin] = useState(0.01);
  const [formSymptoms, setFormSymptoms] = useState('');
  const [formHistory, setFormHistory] = useState('');
  const [formHistoryDuration, setFormHistoryDuration] = useState('');
  const [formHistorySymptoms, setFormHistorySymptoms] = useState('');
  const [formMedications, setFormMedications] = useState('');
  
  // Hospital Authority Attachments State
  const [attachedReportName, setAttachedReportName] = useState('');
  const [attachedReportSummary, setAttachedReportSummary] = useState('');
  const [attachedXray, setAttachedXray] = useState(false);
  const [attachedXrayPlaceholder, setAttachedXrayPlaceholder] = useState('');

  // Selected patient for pop-up explanation card
  const [selectedExplainPatient, setSelectedExplainPatient] = useState(null);

  // Real-time Database Evaluation
  const evaluatedPatients = useMemo(() => {
    return evaluateQueueModels(patients);
  }, [patients]);

  const fairnessReport = useMemo(() => {
    return auditDatabaseFairness(evaluatedPatients);
  }, [evaluatedPatients]);

  const populationPSI = useMemo(() => {
    // Expected vs Actual race arrays
    return calculatePSI(BASELINE_DISTRIBUTIONS.race.expected, BASELINE_DISTRIBUTIONS.race.actual);
  }, []);

  // Handler for Vital edits triggering live database-wide priority updates
  const handleVitalChange = (patientId, field, value) => {
    setPatients(prev => prev.map(p => {
      if (p.patientId === patientId) {
        return { ...p, [field]: value };
      }
      return p;
    }));
  };

  // Add Human Clinician Override to database
  const handleClinicianOverride = (patientId, correctTier) => {
    let targetScore = 15;
    if (correctTier === 'Critical') targetScore = 90;
    else if (correctTier === 'High') targetScore = 65;
    else if (correctTier === 'Moderate') targetScore = 40;

    setPatients(prev => prev.map(p => {
      if (p.patientId === patientId) {
        return { 
          ...p, 
          clinicianOverride: true, 
          overrideScore: targetScore 
        };
      }
      return p;
    }));
  };

  // Single Patient Form Submission
  const handleFormSubmit = (e) => {
    e.preventDefault();
    const newPat = {
      patientId: `PAT-${Date.now().toString().slice(-4)}`,
      name: formName || 'Anonymous Patient',
      age: parseInt(formAge),
      gender: formGender,
      race: formRace,
      zip: formZip,
      income: formIncome,
      insurance: formInsurance,
      heartRate: parseFloat(formHeartRate),
      bloodPressure: formBp,
      temperature: parseFloat(formTemp),
      respiratoryRate: parseInt(formRr),
      spo2: parseFloat(formSpo2),
      troponin: parseFloat(formTroponin),
      symptoms: formSymptoms,
      history: formHistory || 'None',
      historyDuration: formHistoryDuration || 'N/A',
      historySymptoms: formHistorySymptoms || 'N/A',
      medications: formMedications || 'None',
      reportName: attachedReportName || null,
      reportSummary: attachedReportSummary || null,
      xrayAttached: attachedXray,
      xrayPlaceholder: attachedXrayPlaceholder || null,
      clinicianOverride: false
    };

    setPatients(prev => [newPat, ...prev]);
    setActiveTab('queue');

    // Reset Form fields
    setFormName('');
    setFormSymptoms('');
    setFormHistory('');
    setFormMedications('');
    setAttachedReportName('');
    setAttachedReportSummary('');
    setAttachedXray(false);
  };

  // Drag and Drop file parsing handler
  const handleFileDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text);
          const formatted = Array.isArray(parsed) ? parsed : [parsed];
          setPatients(prev => [...formatted, ...prev]);
        } else {
          // Parse basic CSV or TXT rows matching "Name, Age, SpO2, HeartRate..."
          const lines = text.split('\n');
          const newRecords = [];
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',');
            if (cols.length >= 6) {
              newRecords.push({
                patientId: `FILE-${Date.now().toString().slice(-3)}-${i}`,
                name: cols[0]?.trim() || `Row Patient ${i}`,
                age: parseInt(cols[1]) || 50,
                gender: cols[2]?.trim() || 'Male',
                race: cols[3]?.trim() || 'White',
                zip: cols[4]?.trim() || '90210',
                income: cols[5]?.trim() || 'High',
                insurance: 'Public Plan',
                heartRate: parseFloat(cols[6]) || 75,
                bloodPressure: '120/80',
                temperature: 98.6,
                respiratoryRate: 18,
                spo2: parseFloat(cols[7]) || 97,
                troponin: 0.01,
                symptoms: 'Uploaded via registry',
                history: 'None',
                historyDuration: 'N/A',
                medications: 'None',
                clinicianOverride: false
              });
            }
          }
          if (newRecords.length > 0) {
            setPatients(prev => [...newRecords, ...prev]);
          }
        }
      } catch (err) {
        alert("File parsing error. Please check formatting guidelines (CSV/JSON/TXT).");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="app-container">
      {/* Top Banner Navigation */}
      <header className="navbar">
        <div className="brand">
          <HeartPulse className="brand-logo" />
          <div className="brand-titles">
            <h1>PulseGuard AI</h1>
            <span>Clinical Model Safety & Equity Guardrails</span>
          </div>
        </div>
        <div className="nav-links">
          <button 
            className={`nav-btn ${activeTab === 'queue' ? 'active' : ''}`}
            onClick={() => setActiveTab('queue')}
          >
            Triage Admission Queue
          </button>
          <button 
            className={`nav-btn ${activeTab === 'intake' ? 'active' : ''}`}
            onClick={() => setActiveTab('intake')}
          >
            Patient Intake & Reports
          </button>
          <button 
            className={`nav-btn ${activeTab === 'benchmarks' ? 'active' : ''}`}
            onClick={() => setActiveTab('benchmarks')}
          >
            Administrator Audits
          </button>
        </div>
      </header>

      {/* Main Workspace split */}
      <div className="workspace">
        <main className="dashboard-view full-width-dash">
          
          {/* Active Triage Queue Tab */}
          {activeTab === 'queue' && (
            <div className="chart-view-grid animated-fade-in">
              <div className="chart-card-box full-width">
                <div className="flex-title-row">
                  <div>
                    <h3>Live Priority Triage Registry</h3>
                    <p className="subtext">
                      Real-time clinical queue. Any vital adjustments recalculate triage severity scores and demographic fairness status globally.
                    </p>
                  </div>
                  <div className="psi-badge-indicator">
                    Population Stability Index: <strong className={populationPSI >= 0.25 ? 'txt-danger' : 'txt-success'}>{populationPSI}</strong>
                  </div>
                </div>

                <table className="confusion-matrix-table clean-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Race/ZIP</th>
                      <th>SpO₂ (%)</th>
                      <th>Temp (°F)</th>
                      <th>Heart Rate</th>
                      <th>Actual Severity</th>
                      <th>Standard Model Prediction</th>
                      <th>Fairness Status</th>
                      <th>Clinician Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {evaluatedPatients.map((p) => {
                      const isBiasedUnderprediction = p.severity >= 50 && p.standardScore < 50;
                      
                      return (
                        <tr key={p.patientId} className={isBiasedUnderprediction ? 'row-warn' : ''}>
                          <td>
                            <strong>{p.name}</strong>
                            <div className="txt-sublbl">ID: {p.patientId} ({p.age}y {p.gender})</div>
                          </td>
                          <td>
                            <div>{p.race}</div>
                            <div className="txt-sublbl">ZIP: {p.zip} ({p.income} Income)</div>
                          </td>
                          <td>
                            <input 
                              type="number" 
                              value={p.spo2} 
                              className="inline-vital-input" 
                              onChange={(e) => handleVitalChange(p.patientId, 'spo2', e.target.value)} 
                            />
                          </td>
                          <td>
                            <input 
                              type="number" 
                              step="0.1" 
                              value={p.temperature} 
                              className="inline-vital-input" 
                              onChange={(e) => handleVitalChange(p.patientId, 'temperature', e.target.value)} 
                            />
                          </td>
                          <td>
                            <input 
                              type="number" 
                              value={p.heartRate} 
                              className="inline-vital-input" 
                              onChange={(e) => handleVitalChange(p.patientId, 'heartRate', e.target.value)} 
                            />
                          </td>
                          <td>
                            <span className={`phase-badge ${p.fairPriority === 'Critical' ? 'bias' : p.fairPriority === 'High' ? 'drift' : 'baseline'}`}>
                              {p.severity} ({p.fairPriority})
                            </span>
                          </td>
                          <td>
                            <span className={`phase-badge ${p.standardPriority === 'Critical' ? 'bias' : p.standardPriority === 'High' ? 'drift' : 'baseline'}`}>
                              {p.standardPriority}
                            </span>
                          </td>
                          <td>
                            {isBiasedUnderprediction ? (
                              <span className="badge-alert red">
                                <AlertTriangle size={12} /> Bias Risk
                              </span>
                            ) : (
                              <span className="badge-alert green">
                                <Check size={12} /> Compliant
                              </span>
                            )}
                          </td>
                          <td className="actions-cell">
                            <button className="icon-btn" title="View Explanations & Medical History" onClick={() => setSelectedExplainPatient(p)}>
                              <Eye size={16} /> Explain
                            </button>
                            {isBiasedUnderprediction && (
                              <button className="icon-btn override" onClick={() => handleClinicianOverride(p.patientId, p.fairPriority)}>
                                Override
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Patient Intake Form & File Drop Tab */}
          {activeTab === 'intake' && (
            <div className="chart-view-grid animated-fade-in">
              <div className="split-forms-grid">
                {/* Form Intake Card */}
                <div className="chart-card-box">
                  <h3>Clinical Admission Form</h3>
                  <form onSubmit={handleFormSubmit} className="wizard-form">
                    <div className="form-group-row">
                      <div className="form-field">
                        <label>Patient Name</label>
                        <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. John Doe" required />
                      </div>
                      <div className="form-field">
                        <label>Age</label>
                        <input type="number" value={formAge} onChange={(e) => setFormAge(e.target.value)} required />
                      </div>
                    </div>

                    <div className="form-group-row">
                      <div className="form-field">
                        <label>Race/Ethnicity</label>
                        <select value={formRace} onChange={(e) => setFormRace(e.target.value)}>
                          <option>White</option>
                          <option>Black</option>
                          <option>Hispanic</option>
                          <option>Asian</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label>ZIP Code</label>
                        <input type="text" value={formZip} onChange={(e) => setFormZip(e.target.value)} required />
                      </div>
                    </div>

                    <div className="form-group-row">
                      <div className="form-field">
                        <label>Income Status</label>
                        <select value={formIncome} onChange={(e) => setFormIncome(e.target.value)}>
                          <option>High</option>
                          <option>Medium</option>
                          <option>Low</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label>Insurance Provider</label>
                        <input type="text" value={formInsurance} onChange={(e) => setFormInsurance(e.target.value)} required />
                      </div>
                    </div>

                    <h4 className="sub-section-lbl">Clinical Vitals</h4>
                    <div className="form-group-row">
                      <div className="form-field small">
                        <label>SpO₂ (%)</label>
                        <input type="number" value={formSpo2} onChange={(e) => setFormSpo2(e.target.value)} required />
                      </div>
                      <div className="form-field small">
                        <label>Temp (°F)</label>
                        <input type="number" step="0.1" value={formTemp} onChange={(e) => setFormTemp(e.target.value)} required />
                      </div>
                      <div className="form-field small">
                        <label>Heart Rate</label>
                        <input type="number" value={formHeartRate} onChange={(e) => setFormHeartRate(e.target.value)} required />
                      </div>
                      <div className="form-field small">
                        <label>BP (Sys/Dia)</label>
                        <input type="text" value={formBp} onChange={(e) => setFormBp(e.target.value)} required />
                      </div>
                    </div>

                    <div className="form-group-row">
                      <div className="form-field">
                        <label>Troponin Level (ng/ml)</label>
                        <input type="number" step="0.01" value={formTroponin} onChange={(e) => setFormTroponin(e.target.value)} />
                      </div>
                      <div className="form-field">
                        <label>Symptoms Description</label>
                        <input type="text" value={formSymptoms} onChange={(e) => setFormSymptoms(e.target.value)} placeholder="e.g. Chest tightness" />
                      </div>
                    </div>

                    <h4 className="sub-section-lbl">Medical History & Chronic Conditions</h4>
                    <div className="form-group-row">
                      <div className="form-field">
                        <label>Prior Diagnosis</label>
                        <input type="text" value={formHistory} onChange={(e) => setFormHistory(e.target.value)} placeholder="e.g. Asthma, Coronary Disease" />
                      </div>
                      <div className="form-field">
                        <label>Disease Duration</label>
                        <input type="text" value={formHistoryDuration} onChange={(e) => setFormHistoryDuration(e.target.value)} placeholder="e.g. 3 years" />
                      </div>
                    </div>
                    <div className="form-field">
                      <label>Prior Symptoms & Issues Faced</label>
                      <textarea value={formHistorySymptoms} onChange={(e) => setFormHistorySymptoms(e.target.value)} placeholder="Describe physical struggles experienced..." />
                    </div>
                    <div className="form-field">
                      <label>Active Medications List</label>
                      <input type="text" value={formMedications} onChange={(e) => setFormMedications(e.target.value)} placeholder="e.g. Lipitor, Aspirin daily" />
                    </div>

                    <h4 className="sub-section-lbl">Hospital Authority Attachments</h4>
                    <div className="form-group-row">
                      <div className="form-field">
                        <label>Diagnostic Report Title</label>
                        <input type="text" value={attachedReportName} onChange={(e) => setAttachedReportName(e.target.value)} placeholder="e.g. cbc_labs.pdf" />
                      </div>
                      <div className="form-field">
                        <label>Report Findings Summary</label>
                        <input type="text" value={attachedReportSummary} onChange={(e) => setAttachedReportSummary(e.target.value)} placeholder="Enter key findings..." />
                      </div>
                    </div>

                    <div className="checkbox-field">
                      <input type="checkbox" checked={attachedXray} onChange={(e) => setAttachedXray(e.target.checked)} />
                      <label>Attach Patient Chest X-ray Report</label>
                    </div>
                    {attachedXray && (
                      <div className="form-field animated-fade-in">
                        <label>X-ray Findings Label</label>
                        <input type="text" value={attachedXrayPlaceholder} onChange={(e) => setAttachedXrayPlaceholder(e.target.value)} placeholder="e.g. Cardiomegaly visible" />
                      </div>
                    )}

                    <button type="submit" className="submit-form-btn">
                      <PlusCircle size={18} /> Register Patient & Auto-Recalculate Priority
                    </button>
                  </form>
                </div>

                {/* File Drop and Rules Card */}
                <div className="chart-card-box flex-stretch">
                  <div className="dropzone-area" onDragOver={(e) => e.preventDefault()} onDrop={handleFileDrop}>
                    <Upload className="drop-icon" size={32} />
                    <h4>Drag & Drop Patient Records</h4>
                    <p>Supports clinical `.csv`, `.txt`, and `.json` bulk registries.</p>
                  </div>

                  <div className="audit-rule-summary-card">
                    <h4>Clinical Rules Summary</h4>
                    <ul className="rule-bullet-list">
                      <li><strong>Ground Truth Severity:</strong> Evaluated using SpO₂ (&lt;95%), Heart Rate, Blood Pressure, Troponin (&gt;0.04), and acute symptoms.</li>
                      <li><strong>Standard Model Bias:</strong> Uses historical spending & zipcode proxies leading to adverse under-triage values.</li>
                      <li><strong>Recalculation Trigger:</strong> Changing vital values dynamically triggers calculations on all registered patients to prevent queue stagnation.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Admin tab with Research comparisons */}
          {activeTab === 'benchmarks' && (
            <div className="chart-view-grid animated-fade-in">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-meta">
                    <span>Black Patient Accuracy</span>
                  </div>
                  <div className="stat-main">
                    <h3 className="txt-danger">{(fairnessReport['Black']?.accuracy * 100 || 0).toFixed(0)}%</h3>
                    <span>Standard Model</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-meta">
                    <span>Black False Negative Rate</span>
                  </div>
                  <div className="stat-main">
                    <h3 className="txt-danger">{(fairnessReport['Black']?.fnr * 100 || 0).toFixed(0)}%</h3>
                    <span>Standard Model</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-meta">
                    <span>White False Negative Rate</span>
                  </div>
                  <div className="stat-main">
                    <h3 className="txt-success">{(fairnessReport['White']?.fnr * 100 || 0).toFixed(0)}%</h3>
                    <span>Standard Model</span>
                  </div>
                </div>
              </div>

              {/* Research Model Comparison Chart */}
              <div className="chart-card-box full-width">
                <div className="chart-info">
                  <h3>Auditing Benchmark: Standard vs. Fairness-Constrained vs. Clinician Override</h3>
                  <p>Shows True Positive recall percentage across models. The goal is to minimize group variance.</p>
                </div>
                <div className="chart-holder">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { model: 'Standard XGBoost', White: 0.95, Black: 0.40, Hispanic: 0.60 },
                      { model: 'Fairness-Constrained', White: 0.88, Black: 0.88, Hispanic: 0.85 },
                      { model: 'Human-in-the-Loop', White: 0.98, Black: 0.98, Hispanic: 0.95 }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="model" stroke="#718096" />
                      <YAxis stroke="#718096" />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="White" fill="#718096" />
                      <Bar dataKey="Black" fill="#e53e3e" />
                      <Bar dataKey="Hispanic" fill="#319795" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Patient Explanation Modal / Context Card */}
      {selectedExplainPatient && (
        <div className="modal-backdrop" onClick={() => setSelectedExplainPatient(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Diagnostic Details: {selectedExplainPatient.name}</h3>
              <button className="close-btn" onClick={() => setSelectedExplainPatient(null)}>×</button>
            </div>
            
            <div className="modal-body-content">
              <div className="info-split-row">
                <div>
                  <strong>Demographic Context:</strong>
                  <p>{selectedExplainPatient.race} | ZIP: {selectedExplainPatient.zip} | {selectedExplainPatient.income} Income</p>
                </div>
                <div>
                  <strong>Insurance:</strong>
                  <p>{selectedExplainPatient.insurance}</p>
                </div>
              </div>

              <div className="info-split-row">
                <div>
                  <strong>Active Vitals:</strong>
                  <p>HR: {selectedExplainPatient.heartRate} | Temp: {selectedExplainPatient.temperature}°F | SpO₂: {selectedExplainPatient.spo2}%</p>
                </div>
                <div>
                  <strong>Symptoms:</strong>
                  <p>{selectedExplainPatient.symptoms}</p>
                </div>
              </div>

              <div className="info-split-row">
                <div>
                  <strong>Chronic History ({selectedExplainPatient.historyDuration}):</strong>
                  <p>{selectedExplainPatient.history}</p>
                  <p className="subtext">Issues faced: {selectedExplainPatient.historySymptoms}</p>
                </div>
                <div>
                  <strong>Medication Regimen:</strong>
                  <p>{selectedExplainPatient.medications}</p>
                </div>
              </div>

              {selectedExplainPatient.reportName && (
                <div className="report-attached-box">
                  <div className="report-badge">
                    <FileText size={16} /> Attached Lab: {selectedExplainPatient.reportName}
                  </div>
                  <p className="summary-text"><strong>Summary:</strong> {selectedExplainPatient.reportSummary}</p>
                </div>
              )}

              {selectedExplainPatient.xrayAttached && (
                <div className="xray-preview-mock">
                  <div className="xray-lbl">Diagnostic Imaging / X-Ray Attached</div>
                  <div className="xray-visual-placeholder">
                    <span>{selectedExplainPatient.xrayPlaceholder || "Chest Radiograph View"}</span>
                  </div>
                </div>
              )}

              <div className="explainability-verdict">
                <h4>Decision Explanation</h4>
                <div className="verdict-block">
                  <strong>Clinical Vitals Used (Prediction Input):</strong> SpO₂, Temperature, Heart Rate, Symptoms.
                </div>
                <div className="verdict-block ignored">
                  <strong>Protected Demographics Ignored (Auditing Only):</strong> Race, ZIP, Income, Insurance.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
