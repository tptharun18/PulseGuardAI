import React, { useState, useMemo } from 'react';
import { 
  buildAuditTimeline 
} from './data_generator';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, AreaChart, Area
} from 'recharts';
import { 
  AlertTriangle, ShieldAlert, CheckCircle2, TrendingUp, Users, HeartPulse, Sliders, RefreshCw, Layers,
  Activity, Info, Scale, ShieldCheck, HelpCircle, BellRing, Settings
} from 'lucide-react';
import './App.css';

function App() {
  const [threshold, setThreshold] = useState(0.5);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(11); // Default to Month 12 (Index 11)
  const [activeTab, setActiveTab] = useState('overview'); // overview, performance, bias, drift
  const [showConfig, setShowConfig] = useState(false);
  const [psiThreshold, setPsiThreshold] = useState(0.25);
  const [diThreshold, setDiThreshold] = useState(0.80);

  // Build timeline based on current threshold
  const timeline = useMemo(() => buildAuditTimeline(threshold), [threshold]);
  const currentMonthData = timeline[selectedMonthIndex];
  
  // Calculate alerts based on current month status & user thresholds
  const alerts = useMemo(() => {
    const activeAlerts = [];
    timeline.forEach((t) => {
      // Drift alerts (PSI)
      if (t.psi.overall >= psiThreshold) {
        activeAlerts.push({
          type: 'danger',
          category: 'Population Shift',
          month: t.month,
          message: `Significant population stability drift (PSI: ${t.psi.overall} exceeded ${psiThreshold}). Model features may no longer align with training baseline.`
        });
      } else if (t.psi.overall >= 0.1) {
        activeAlerts.push({
          type: 'warning',
          category: 'Population Shift',
          month: t.month,
          message: `Moderate population drift observed (PSI: ${t.psi.overall}).`
        });
      }

      // Bias alerts (Disparate Impact ratio safety thresholds)
      const ethFair = t.fairness.ethnicity;
      Object.keys(ethFair).forEach(group => {
        const di = ethFair[group].disparateImpact;
        if (di < diThreshold) {
          activeAlerts.push({
            type: 'danger',
            category: 'Demographic Bias',
            month: t.month,
            message: `Triage underserving ${group} patients. Disparate Impact Ratio (${di}) dropped below target ${diThreshold}.`
          });
        }
      });
      
      const ageFair = t.fairness.age;
      const ageDi = ageFair['Over 65'].disparateImpact;
      if (ageDi < diThreshold) {
        activeAlerts.push({
          type: 'danger',
          category: 'Demographic Bias',
          month: t.month,
          message: `Triage underserving Over 65 patients. Disparate Impact Ratio (${ageDi}) dropped below target ${diThreshold}.`
        });
      }
    });
    return activeAlerts;
  }, [timeline, psiThreshold, diThreshold]);

  const activeMonthAlerts = alerts.filter(a => a.month === currentMonthData.month);

  return (
    <div className="app-container">
      {/* Top Banner (PulseGuard AI Branding & Navigation) */}
      <header className="navbar">
        <div className="brand">
          <Activity className="brand-logo" />
          <div className="brand-titles">
            <h1>PulseGuard AI</h1>
            <span>Clinical Model Safety & Equity Guardrails</span>
          </div>
        </div>
        <div className="nav-links">
          <button 
            className={`nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={`nav-btn ${activeTab === 'performance' ? 'active' : ''}`}
            onClick={() => setActiveTab('performance')}
          >
            Performance Metrics
          </button>
          <button 
            className={`nav-btn ${activeTab === 'bias' ? 'active' : ''}`}
            onClick={() => setActiveTab('bias')}
          >
            Bias & Fairness Audit
          </button>
          <button 
            className={`nav-btn ${activeTab === 'drift' ? 'active' : ''}`}
            onClick={() => setActiveTab('drift')}
          >
            Population Drift
          </button>
        </div>
        <div className="header-actions">
          <button className="settings-btn" onClick={() => setShowConfig(!showConfig)}>
            <Settings size={18} />
            <span>Audit Config</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="workspace">
        {/* Left Control Room / Context Pane */}
        <aside className="control-room">
          {/* Dynamic Interactive Timeline Selector */}
          <div className="timeline-card">
            <h3>Audit Timeline Slider</h3>
            <p className="section-info">Select a month to inspect model behavior over the 12-month demographic shift.</p>
            <div className="month-grid">
              {timeline.map((t, idx) => (
                <button 
                  key={t.month} 
                  className={`month-cell ${selectedMonthIndex === idx ? 'selected' : ''} ${t.monthNumber <= 4 ? 'phase-base' : t.monthNumber <= 8 ? 'phase-drift' : 'phase-bias'}`}
                  onClick={() => setSelectedMonthIndex(idx)}
                >
                  <span className="month-lbl">M{t.monthNumber}</span>
                  <span className="phase-lbl">
                    {t.monthNumber <= 4 ? 'Baseline' : t.monthNumber <= 8 ? 'Drifting' : 'Bias Risk'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Configurable Threshold Audit Rules */}
          {showConfig && (
            <div className="config-card animated-fade-in">
              <div className="card-header">
                <h3>Governance Rules</h3>
              </div>
              <div className="setting-control">
                <label>PSI Warning Threshold: <span>{psiThreshold}</span></label>
                <input 
                  type="range" 
                  min="0.1" 
                  max="0.4" 
                  step="0.05" 
                  value={psiThreshold} 
                  onChange={(e) => setPsiThreshold(parseFloat(e.target.value))}
                />
              </div>
              <div className="setting-control">
                <label>Min Fairness Ratio: <span>{diThreshold}</span></label>
                <input 
                  type="range" 
                  min="0.70" 
                  max="0.90" 
                  step="0.02" 
                  value={diThreshold} 
                  onChange={(e) => setDiThreshold(parseFloat(e.target.value))}
                />
              </div>
            </div>
          )}

          {/* Actionable Interactive Mitigation Panel */}
          <div className="policy-tuner-card">
            <div className="card-header-iconic">
              <Sliders size={20} className="icon-pulse" />
              <h3>Triage Threshold Mitigation</h3>
            </div>
            <p className="panel-p">
              When models develop bias, clinicians can adjust prediction cutoffs dynamically to restore equity boundaries (e.g. lowering the decision score boundary to identify high-risk minority patients early).
            </p>
            <div className="tuner-slider">
              <div className="tuner-val">
                <span>Model Decision Cutoff</span>
                <strong>{threshold.toFixed(2)}</strong>
              </div>
              <input 
                type="range" 
                min="0.25" 
                max="0.75" 
                step="0.05" 
                value={threshold} 
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
              />
            </div>
            <div className="tuner-action-status">
              {threshold < 0.45 ? (
                <div className="status-box success">
                  <ShieldCheck size={16} /> Inclusive Mode: Maximizing minority patient detection.
                </div>
              ) : threshold > 0.55 ? (
                <div className="status-box danger">
                  <AlertTriangle size={16} /> Strict Triage: High false-negative risk for elders.
                </div>
              ) : (
                <div className="status-box info">
                  <Info size={16} /> Standard Clinic Triage Rules.
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Dashboard Visualization Panels */}
        <main className="dashboard-view">
          {/* Timeline Header Summary & Phase indicators */}
          <section className="dashboard-top-banner">
            <div className="month-title-wrap">
              <h2>Selected Audit Period: {currentMonthData.month}</h2>
              <span className={`phase-badge ${currentMonthData.monthNumber <= 4 ? 'baseline' : currentMonthData.monthNumber <= 8 ? 'drift' : 'bias'}`}>
                {currentMonthData.monthNumber <= 4 
                  ? 'Baseline - Calibrated Model' 
                  : currentMonthData.monthNumber <= 8 
                    ? 'Covariate Demographic Drift Detected' 
                    : 'Systemic Model Bias Emerged'}
              </span>
            </div>
            <p className="subtext">
              Analyzing patient admissions log of {currentMonthData.patientCount} patients for performance compliance.
            </p>
          </section>

          {/* Quick Stats Grid */}
          <section className="stats-grid">
            <div className="stat-card hover-lift">
              <div className="stat-meta">
                <span>Model Performance</span>
                <Activity size={16} className="stat-icon" />
              </div>
              <div className="stat-main">
                <h3>{currentMonthData.performance.auc}</h3>
                <span>Area Under ROC</span>
              </div>
              <div className="stat-footer">
                F1 Score: {currentMonthData.performance.f1}
              </div>
            </div>

            <div className="stat-card hover-lift">
              <div className="stat-meta">
                <span>Population Drift</span>
                <Users size={16} className="stat-icon" />
              </div>
              <div className="stat-main">
                <h3 className={currentMonthData.psi.overall >= psiThreshold ? 'txt-danger' : 'txt-success'}>
                  {currentMonthData.psi.overall}
                </h3>
                <span>Population Stability Index (PSI)</span>
              </div>
              <div className="stat-footer">
                {currentMonthData.psi.overall >= psiThreshold ? 'Recalibration Alert' : 'Within bounds'}
              </div>
            </div>

            <div className="stat-card hover-lift">
              <div className="stat-meta">
                <span>Adverse Bias Index</span>
                <Scale size={16} className="stat-icon" />
              </div>
              <div className="stat-main">
                <h3 className={currentMonthData.fairness.ethnicity['African American'].disparateImpact < diThreshold ? 'txt-danger' : 'txt-success'}>
                  {currentMonthData.fairness.ethnicity['African American'].disparateImpact}
                </h3>
                <span>Disparate Impact Ratio</span>
              </div>
              <div className="stat-footer">
                Target ratio: &gt; {diThreshold} (80% Rule)
              </div>
            </div>
          </section>

          {/* Active Warnings Row */}
          {activeMonthAlerts.length > 0 && (
            <div className="warn-banner">
              <div className="warn-header">
                <BellRing size={18} className="warn-bell" />
                <h4>Critical Compliance & Fairness Logs</h4>
              </div>
              <div className="warn-list">
                {activeMonthAlerts.map((alert, index) => (
                  <div key={index} className="warn-item">
                    <span className="warn-tag">{alert.category}</span>
                    <p>{alert.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dynamic Tab Views */}
          {activeTab === 'overview' && (
            <div className="chart-view-grid">
              <div className="chart-card-box full-width">
                <div className="chart-info">
                  <h3>Model Performance & Population Drift Timeline</h3>
                  <p>12-month trace showing ROC-AUC tracking against demographic drift metric (PSI).</p>
                </div>
                <div className="chart-holder">
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" stroke="#718096" />
                      <YAxis stroke="#718096" />
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }} />
                      <Legend />
                      <Line type="monotone" dataKey="performance.auc" name="ROC-AUC (Clinical Quality)" stroke="#3182ce" strokeWidth={3} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="psi.overall" name="Demographic Drift (PSI)" stroke="#dd6b20" strokeWidth={3} strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="chart-card-box">
                <div className="chart-info">
                  <h3>Disparate Impact Audit by Cohort</h3>
                  <p>A score below {diThreshold} means the cohort is receiving significantly lower priority triage.</p>
                </div>
                <div className="chart-holder">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={[
                      { name: 'African American', ratio: currentMonthData.fairness.ethnicity['African American'].disparateImpact },
                      { name: 'Hispanic', ratio: currentMonthData.fairness.ethnicity['Hispanic'].disparateImpact },
                      { name: 'Asian', ratio: currentMonthData.fairness.ethnicity['Asian'].disparateImpact },
                      { name: 'Over 65', ratio: currentMonthData.fairness.age['Over 65'].disparateImpact }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" stroke="#718096" />
                      <YAxis stroke="#718096" />
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }} />
                      <Bar dataKey="ratio" fill="#319795" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="chart-view-grid">
              <div className="chart-card-box full-width">
                <div className="chart-info">
                  <h3>Clinical Classification Report ({currentMonthData.month})</h3>
                </div>
                <div className="matrix-flex">
                  <div className="matrix-stats-pills">
                    <div className="stat-pill">
                      <span>Sensitivity / Recall</span>
                      <strong>{(currentMonthData.performance.recall * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="stat-pill">
                      <span>Specificity</span>
                      <strong>{((1 - currentMonthData.performance.fpr) * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="stat-pill">
                      <span>F1 Classification Score</span>
                      <strong>{currentMonthData.performance.f1}</strong>
                    </div>
                    <div className="stat-pill">
                      <span>Precision</span>
                      <strong>{(currentMonthData.performance.precision * 100).toFixed(1)}%</strong>
                    </div>
                  </div>

                  <div className="matrix-table-wrap">
                    <h4>Interactive Confusion Matrix</h4>
                    <table className="confusion-matrix-table">
                      <thead>
                        <tr>
                          <th></th>
                          <th>Predicted High-Risk</th>
                          <th>Predicted Low-Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <th>Actual High-Risk</th>
                          <td className="cell-tp">True Positives: {currentMonthData.performance.tp}</td>
                          <td className="cell-fn text-alert">False Negatives: {currentMonthData.performance.fn}</td>
                        </tr>
                        <tr>
                          <th>Actual Low-Risk</th>
                          <td className="cell-fp text-alert">False Positives: {currentMonthData.performance.fp}</td>
                          <td className="cell-tn">True Negatives: {currentMonthData.performance.tn}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bias' && (
            <div className="chart-view-grid">
              <div className="chart-card-box full-width">
                <div className="chart-info">
                  <h3>Demographic True Positive Recall Disparities</h3>
                  <p>Plots model sensitivity across patient subgroups over the 12-month period.</p>
                </div>
                <div className="chart-holder">
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={timeline.map(t => ({
                      month: t.month,
                      Caucasian: t.fairness.ethnicity['Caucasian'].tpr,
                      'African American': t.fairness.ethnicity['African American'].tpr,
                      Hispanic: t.fairness.ethnicity['Hispanic'].tpr,
                      'Over 65': t.fairness.age['Over 65'].tpr
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" stroke="#718096" />
                      <YAxis stroke="#718096" />
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }} />
                      <Legend />
                      <Line type="monotone" dataKey="Caucasian" stroke="#4a5568" strokeWidth={2} />
                      <Line type="monotone" dataKey="African American" stroke="#e53e3e" strokeWidth={3} />
                      <Line type="monotone" dataKey="Hispanic" stroke="#319795" strokeWidth={2} />
                      <Line type="monotone" dataKey="Over 65" stroke="#d69e2e" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'drift' && (
            <div className="chart-view-grid">
              <div className="chart-card-box full-width">
                <div className="chart-info">
                  <h3>Hospital Admissions Demographic Shift</h3>
                  <p>Area visualization showcasing patient intake ratios changes over the 12-month sequence.</p>
                </div>
                <div className="chart-holder">
                  <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={timeline.map(t => {
                      const eth = t.fairness.ethnicity;
                      return {
                        month: t.month,
                        Caucasian: eth['Caucasian']?.sampleSize || 0,
                        'African American': eth['African American']?.sampleSize || 0,
                        Hispanic: eth['Hispanic']?.sampleSize || 0,
                        Asian: eth['Asian']?.sampleSize || 0
                      };
                    })}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" stroke="#718096" />
                      <YAxis stroke="#718096" />
                      <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }} />
                      <Legend />
                      <Area type="monotone" dataKey="Caucasian" stackId="1" stroke="#4a5568" fill="#cbd5e1" fillOpacity={0.4} />
                      <Area type="monotone" dataKey="African American" stackId="1" stroke="#3182ce" fill="#93c5fd" fillOpacity={0.4} />
                      <Area type="monotone" dataKey="Hispanic" stackId="1" stroke="#319795" fill="#99f6e4" fillOpacity={0.4} />
                      <Area type="monotone" dataKey="Asian" stackId="1" stroke="#d69e2e" fill="#fef08a" fillOpacity={0.4} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
