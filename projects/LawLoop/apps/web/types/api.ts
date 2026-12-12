export interface UserPreferences {
  theme?: "light" | "dark" | "system";
  greeting?: "time_of_day" | "simple" | "off";
  timezone?: string;
  sidebar_collapsed?: boolean;
  density?: "comfortable" | "compact";
  show_retrieval_details?: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  display_name?: string | null;
  avatar_url?: string | null;
  preferences: UserPreferences;
  role: "analyst" | "reviewer" | "admin" | string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DocumentSummary {
  id: string;
  title: string;
  filename: string;
  mime_type: string;
  file_size_bytes: number;
  page_count: number;
  status: string;
  is_scanned: boolean;
  is_synthetic: boolean;
  processing_error?: string | null;
  quality_report: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DocumentDetail extends DocumentSummary {
  is_duplicate?: boolean;
  doc_metadata: Record<string, unknown>;
  processing_history: {
    stage: string;
    status: string;
    detail: string;
    timestamp: string;
  }[];
  chunk_count: number;
  clause_count: number;
  embedding_count: number;
}

export interface DocumentPage {
  id: string;
  page_number: number;
  width: number;
  height: number;
  extracted_text: string;
  char_count: number;
  detected_headings: string[];
  text_blocks: { bbox: number[]; text: string; font_size: number }[];
}

export interface ClauseItem {
  id: string;
  document_id: string;
  chunk_id: string;
  clause_id: string;
  category: string;
  section_heading?: string | null;
  page_number: number;
  excerpt: string;
  confidence: number;
  classification_method: string;
  matched_signals: string[];
}

export interface EvidenceCitation {
  id: string;
  quote: string;
  document_id?: string | null;
  clause_id?: string | null;
  page_number?: number | null;
  matched_in_source: boolean;
  match_score: number;
  actual_page_found?: number | null;
  source_offsets: Record<string, unknown>;
}

export interface ValidationResult {
  id: string;
  validation_status: string;
  quote_existence_passed: boolean;
  clause_id_passed: boolean;
  page_reference_passed: boolean;
  evidence_support_passed: boolean;
  overclaim_check_passed: boolean;
  abstention_check_passed: boolean;
  support_ratio: number;
  issues: string[];
  checks_detail: Record<string, unknown>;
}

export interface QAResponse {
  question_id: string;
  ai_response_id: string;
  document_id: string;
  question_text: string;
  answer: string;
  status: string;
  model_confidence: number;
  reasoning_summary: string;
  requires_human_review: boolean;
  model_name: string;
  prompt_version_id?: string | null;
  latency_ms: number;
  injection_detected: boolean;
  citations: EvidenceCitation[];
  validation?: ValidationResult | null;
  retrieved_chunks: {
    chunk_id: string;
    clause_id?: string | null;
    section_heading?: string | null;
    page_number: number;
    vector_score: number;
    lexical_score: number;
    combined_score: number;
    retrieval_backend: string;
    excerpt: string;
  }[];
  review_id?: string | null;
  created_at: string;
}

export interface HumanReviewItem {
  id: string;
  ai_response_id: string;
  document_id: string;
  document_title: string;
  question_text: string;
  original_answer: string;
  approved_answer?: string | null;
  decision: "pending" | "approved" | "rejected" | "corrected" | "escalated" | string;
  reviewer_id?: string | null;
  reviewer_name?: string | null;
  reviewer_comments?: string | null;
  escalation_reason?: string | null;
  validation_status?: string | null;
  validation_issues: string[];
  citations: EvidenceCitation[];
  reviewed_at?: string | null;
  created_at: string;
}

export interface PromptVersion {
  id: string;
  version: string;
  role: string;
  context: string;
  task: string;
  constraints: string[];
  examples: Record<string, unknown>[];
  output_format: string;
  is_locked: boolean;
  change_notes?: string | null;
  created_at: string;
}

export interface PromptTemplate {
  id: string;
  code: string;
  name: string;
  description: string;
  active_version: string;
  created_at: string;
  versions: PromptVersion[];
}

export interface EvaluationCase {
  id: string;
  case_code: string;
  category: string;
  question_text: string;
  expected_answer: string;
  expected_evidence: string;
  expected_clause_ids: string[];
  expected_pages: number[];
  expected_status: string;
  key_facts: string[];
}

export interface EvaluationDataset {
  id: string;
  name: string;
  description: string;
  document_id?: string | null;
  created_at: string;
  case_count: number;
  cases: EvaluationCase[];
}

export interface ExperimentSummary {
  experiment_group_id: string;
  experiment_type?: string;
  model_name?: string;
  prompt_version?: string;
  retrieval_top_k?: number;
  temperature?: number;
  total_runs: number;
  metrics: {
    answer_correctness_rate?: number;
    evidence_accuracy_rate?: number;
    citation_accuracy_rate?: number;
    semantic_consistency?: number;
    hallucination_rate?: number;
    correct_abstention_rate?: number | null;
    validation_success_rate?: number;
    human_review_rate?: number;
    avg_latency_ms?: number;
  };
  failure_categories: Record<string, number>;
  runs: {
    id: string;
    case_id: string;
    run_number: number;
    actual_answer: string;
    actual_status: string;
    validation_status: string;
    cited_clauses: string[];
    cited_pages: number[];
    latency_ms: number;
    answer_correct: boolean;
    evidence_accurate: boolean;
    citation_accurate: boolean;
    hallucination_detected: boolean;
    correct_abstention: boolean | null;
    validation_passed: boolean;
    requires_human_review: boolean;
    failure_category?: string | null;
    created_at?: string | null;
  }[];
}

export interface ToolComparisonData {
  aggregates: {
    tool_name: string;
    access_tier: string;
    sample_count: number;
    avg_accuracy: number;
    avg_evidence_quality: number;
    hallucination_rate: number;
    avg_latency_ms?: number | null;
  }[];
  records: {
    id: string;
    case_id?: string | null;
    tool_name: string;
    access_tier: string;
    question_text: string;
    observed_answer: string;
    evidence_provided: string;
    accuracy_score: number;
    evidence_quality_score: number;
    hallucination_observed: boolean;
    consistency_notes: string;
    latency_ms?: number | null;
    availability_notes: string;
    usability_notes: string;
    created_at: string;
  }[];
}

export interface DashboardOverview {
  scope: "personal" | "workspace";
  recent_reviews?: { id: string; decision: string; question_text: string; reviewed_at: string | null }[];
  processing_failures?: { id: string; title: string; status: string; error?: string | null; updated_at: string | null }[];
  counts: {
    total_conversations: number;
    total_documents: number;
    processed_documents: number;
    failed_documents: number;
    total_questions: number;
    verified_answers: number;
    answers_requiring_review: number;
    failed_validation_attempts: number;
  };
  ai_usage: {
    configured_model: string;
    embedding_model: string;
    gemini_configured: boolean;
    vector_backend: string;
    avg_latency_ms?: number | null;
    total_prompt_tokens: number;
    total_completion_tokens: number;
  };
  recent_documents: {
    id: string;
    title: string;
    filename: string;
    status: string;
    page_count: number;
    is_synthetic: boolean;
    mime_type: string;
    created_at: string;
  }[];
  recent_conversations: { id: string; title: string; pinned: boolean; updated_at: string }[];
  pending_reviews: { id: string; question_text: string; escalation_reason?: string | null; created_at: string }[];
  recent_activity: {
    id: string;
    action: string;
    entity_type: string;
    entity_id?: string | null;
    status: string;
    details: Record<string, unknown>;
    created_at: string;
  }[];
}

export interface FilteredAnalytics {
  total_questions: number;
  successful_answers: number;
  unsupported_answers: number;
  verified_evidence_percentage?: number | null;
  human_review_rate?: number | null;
  avg_response_time_ms?: number | null;
  document_processing_failures: number;
  status_breakdown: Record<string, number>;
  daily: { date: string; questions: number; verified: number; review: number }[];
  models: string[];
  evaluation: {
    total_recorded_runs: number;
    accuracy?: number | null;
    hallucination_rate?: number | null;
    validation_pass_rate?: number | null;
  };
}

export interface AuditLogItem {
  id: string;
  user_id?: string | null;
  user_name?: string | null;
  user_email?: string | null;
  document_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  status: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AuditLogResponse {
  items: AuditLogItem[];
  actions: string[];
}


// --- Conversations ---------------------------------------------------------------
export interface Attachment {
  id: string;
  document_id: string;
  message_id?: string | null;
  attachment_type: "upload" | "library" | string;
  title: string;
  filename: string;
  mime_type: string;
  file_size_bytes: number;
  page_count: number;
  status: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  title: string;
  status: "active" | "archived" | string;
  pinned: boolean;
  selected_model?: string | null;
  retrieval_scope: "attached" | "library";
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
  snippet?: string | null;
  attachments: Attachment[];
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  status: "sent" | "failed" | "pending" | "complete" | string;
  answer_mode?: "grounded" | "general" | null;
  feedback?: "up" | "down" | null;
  model_metadata: Record<string, unknown>;
  error_metadata: { code?: string; message?: string; at?: string };
  attachments: Attachment[];
  qa?: QAResponse | null;
  created_at: string;
  updated_at: string;
}

export interface MessagePage {
  messages: ChatMessage[];
  has_more: boolean;
  next_cursor?: string | null;
}

export interface TurnResult {
  conversation: Conversation;
  user_message: ChatMessage;
  assistant_message?: ChatMessage | null;
}

export interface ModelsInfo {
  default: string;
  available: string[];
  gemini_configured: boolean;
  general_chat_enabled: boolean;
}

export interface HealthInfo {
  status: string;
  database_ok?: boolean;
  gemini_key_present?: boolean;
  ai_calls_enabled?: boolean;
  environment: string;
  gemini_configured: boolean;
  gemini_model: string;
  available_models: string[];
  embedding_model: string;
  vector_backend: string;
  database: string;
  storage_writable: boolean;
  general_chat_enabled: boolean;
  registration_enabled: boolean;
}
