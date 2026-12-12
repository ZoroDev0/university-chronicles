/** Types mirroring the Spring Boot API (backend/src/main/java/com/chopper/dto). */

export const FEATURES = [
  'Pregnancies',
  'Glucose',
  'BloodPressure',
  'SkinThickness',
  'Insulin',
  'BMI',
  'DiabetesPedigreeFunction',
  'Age',
] as const;
export type FeatureName = (typeof FEATURES)[number];
export type PatientFeatures = Record<FeatureName, number>;

export interface FeatureSpec {
  name: FeatureName;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  integer: boolean;
  zeroMeansMissing: boolean;
}

/** Mirrors ml-service/config/chopper.yaml input_ranges (server re-validates). */
export const FEATURE_SPECS: FeatureSpec[] = [
  { name: 'Pregnancies', label: 'Pregnancies', unit: 'count', min: 0, max: 20, step: 1, integer: true, zeroMeansMissing: false },
  { name: 'Glucose', label: 'Plasma glucose (2-h OGTT)', unit: 'mg/dL', min: 0, max: 300, step: 1, integer: false, zeroMeansMissing: true },
  { name: 'BloodPressure', label: 'Diastolic blood pressure', unit: 'mm Hg', min: 0, max: 200, step: 1, integer: false, zeroMeansMissing: true },
  { name: 'SkinThickness', label: 'Triceps skinfold thickness', unit: 'mm', min: 0, max: 100, step: 1, integer: false, zeroMeansMissing: true },
  { name: 'Insulin', label: '2-h serum insulin', unit: 'µU/mL', min: 0, max: 1000, step: 1, integer: false, zeroMeansMissing: true },
  { name: 'BMI', label: 'Body mass index', unit: 'kg/m²', min: 0, max: 80, step: 0.1, integer: false, zeroMeansMissing: true },
  { name: 'DiabetesPedigreeFunction', label: 'Diabetes pedigree function', unit: 'score', min: 0, max: 3, step: 0.001, integer: false, zeroMeansMissing: false },
  { name: 'Age', label: 'Age', unit: 'years', min: 18, max: 120, step: 1, integer: true, zeroMeansMissing: false },
];

export interface Contribution {
  feature: string;
  value: number;
  shapValue: number;
  direction: string;
}

export interface Explanation {
  method: string;
  explainer: string;
  outputSpace: string;
  baseValue: number;
  explainedOutput: number;
  contributions: Contribution[];
  text: string;
  note: string;
}

export interface PredictionRequest {
  model: string | null;
  features: PatientFeatures;
  topK?: number;
}

export interface PredictionResponse {
  recordId?: number;
  timestamp: string;
  modelName: string;
  displayName: string;
  modelVersion: string;
  predictedClass: number;
  predictedLabel: string;
  probability: number;
  threshold: number;
  calibrationMethod: string;
  featuresTreatedAsMissing: string[];
  explanation?: Explanation;
  disclaimer?: string;
}

export interface MetricDto {
  split: string;
  metric: string;
  value: number;
  std: number | null;
}

export interface ModelSummary {
  name: string;
  displayName: string;
  mandatory: boolean;
  explainerKind: string;
  notebook: string;
  version: string;
  trainedAt: string;
  decisionThreshold: number;
  calibrationMethod: string;
  trainingDatasetId: string;
  randomSeed: number;
  defaultModel: boolean;
  hyperparameters: string;
  dependencies: string;
  syncedAt: string;
  metrics: MetricDto[];
}

export interface ExperimentSummary {
  key: string;
  title: string;
  available: boolean;
  findings: string[];
  syncedAt: string;
}

export interface SystemStatus {
  backend: string;
  mlService: string;
  database: string;
  modelsInDatabase: number;
  predictionsStored: number;
  predictionHistoryEnabled: boolean;
  storeInputs: boolean;
  predictionsByModel: Record<string, number>;
  disclaimer: string;
}

export interface HistoryItem {
  id: number;
  createdAt: string;
  modelName: string;
  modelVersion: string;
  predictedClass: number;
  probability: number;
  threshold: number;
  topFeatures: string;
}

export interface Page<T> {
  content: T[];
  page?: { totalElements: number; totalPages: number; number: number; size: number };
  totalElements?: number;
}

export interface GraphInfo {
  number?: number;
  title?: string;
  file: string;
  url: string;
  observations?: string[];
  caption?: string;
  path?: string;
}

export interface AiFactor { feature: string; value: string; direction: string; explanation: string }
export interface AiHabit { title: string; detail: string }
export interface AiInsight {
  source: 'gemini' | 'grok' | 'built-in';
  model: string | null;
  generatedAt: string;
  predictionModel: string;
  predictedClass: number;
  probability: number;
  threshold: number;
  summary: string;
  factors: AiFactor[];
  habits: AiHabit[];
  whenToSeeDoctor: string;
  note: string | null;
  disclaimer: string;
}
export interface AiStatus { provider: string; configured: boolean; model: string | null; requestsPerMinute: number }

/** Loosely typed JSON passed through from the ML service (comparison, explanations, dataset, experiments). */
export type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export const DISCLAIMER =
  'Notice: This predictive engine is designed strictly for educational and academic evaluation purposes. It does not provide medical advice, clinical diagnoses, or treatment recommendations. Predictions must not be utilized as professional medical guidance.';
