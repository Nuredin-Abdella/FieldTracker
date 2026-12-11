-- Migration: 007_create_duplicate_candidates_table.sql
-- Description: Track detected duplicate report pairs with similarity scores
-- Created: 2024-01-15

CREATE TABLE IF NOT EXISTS duplicate_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  report_id_1 UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  report_id_2 UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  
  levenshtein_score NUMERIC(5, 2) CHECK (levenshtein_score IS NULL OR (levenshtein_score >= 0 AND levenshtein_score <= 100)),
  semantic_score NUMERIC(5, 2) CHECK (semantic_score IS NULL OR (semantic_score >= 0 AND semantic_score <= 100)),
  combined_score NUMERIC(5, 2) NOT NULL CHECK (combined_score >= 0 AND combined_score <= 100),
  
  detection_method VARCHAR(50) NOT NULL CHECK (detection_method IN ('levenshtein', 'semantic', 'both')),
  detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'consolidated')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  
  primary_report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  consolidated_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT report_order CHECK (report_id_1 < report_id_2),
  CONSTRAINT consolidation_requires_primary CHECK ((consolidated_at IS NULL AND primary_report_id IS NULL) OR (consolidated_at IS NOT NULL AND primary_report_id IS NOT NULL))
);

CREATE INDEX idx_duplicate_candidates_report_id_1 ON duplicate_candidates(report_id_1);
CREATE INDEX idx_duplicate_candidates_report_id_2 ON duplicate_candidates(report_id_2);
CREATE INDEX idx_duplicate_candidates_status ON duplicate_candidates(status);
CREATE INDEX idx_duplicate_candidates_combined_score ON duplicate_candidates(combined_score DESC);
CREATE INDEX idx_duplicate_candidates_detected_at ON duplicate_candidates(detected_at DESC);
