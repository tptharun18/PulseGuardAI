# PulseGuard AI - Clinical Model Safety & Equity Guardrails

PulseGuard AI is an enterprise-grade auditing dashboard targeting algorithmic drift and demographic bias in automated healthcare clinical models (e.g., patient readmission risk). 

It continuously audits model logs for performance decay and fairness violations using mathematical frameworks like Population Stability Index (PSI), Disparate Impact Ratio, and Equal Opportunity Difference.

## Features
- **Timeline Audit & Drift Simulator**: Explore model performance month-over-month alongside changing patient demographics.
- **Fairness & Bias Auditing**: Track Disparate Impact Ratio (80% Rule) and Equal Opportunity (Recall) disparities across cohorts (Ethnicity, Age, Gender).
- **Confusion Matrix**: Inspect classification reports, Sensitivity/Recall, Specificity, and F1 metrics for selected periods.
- **Triage Threshold Mitigation**: Adjust model decision cutoffs dynamically to observe and mitigate adverse group disparities.
- **Configurable Governance Rules**: Customize compliance alert thresholds for drift (PSI) and fairness indices.

## Tech Stack
- **Frontend**: React (Vite)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Styling**: Modern, Clean CSS

## Getting Started

### Prerequisites
Make sure you have Node.js installed.

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/tptharun18/PulseGuardAI.git
   cd PulseGuardAI
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the local development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` to view it in your browser.

### Building for Production
To create a production build:
```bash
npm run build
```
