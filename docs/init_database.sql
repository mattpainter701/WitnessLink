-- Witness Collector Database Schema
-- PostgreSQL initialization script

-- Create database (run as superuser)
-- CREATE DATABASE witness_collector;

-- Connect to the database
-- \c witness_collector;

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  document_type VARCHAR(50),
  total_pages INTEGER,
  file_size INTEGER,
  upload_date TIMESTAMP DEFAULT NOW(),
  processing_status VARCHAR(50) DEFAULT 'pending',
  processing_started_at TIMESTAMP,
  processing_completed_at TIMESTAMP,
  error_message TEXT,
  metadata JSONB
);

-- Extracted names table
CREATE TABLE IF NOT EXISTS extracted_names (
  id SERIAL PRIMARY KEY,
  document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  page_number INTEGER,
  line_number INTEGER,
  start_position INTEGER,
  end_position INTEGER,
  confidence_score DECIMAL(3,2),
  context_text TEXT,
  name_category VARCHAR(100),
  extraction_date TIMESTAMP DEFAULT NOW(),
  verified BOOLEAN DEFAULT FALSE,
  verified_by VARCHAR(255),
  verified_at TIMESTAMP,
  metadata JSONB
);

-- Name contexts table
CREATE TABLE IF NOT EXISTS name_contexts (
  id SERIAL PRIMARY KEY,
  name_id INTEGER REFERENCES extracted_names(id) ON DELETE CASCADE,
  context_text TEXT,
  context_type VARCHAR(100),
  relevance_score DECIMAL(3,2),
  analysis TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Processing logs table
CREATE TABLE IF NOT EXISTS processing_logs (
  id SERIAL PRIMARY KEY,
  document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
  processing_stage VARCHAR(100),
  timestamp TIMESTAMP DEFAULT NOW(),
  duration INTEGER,
  status VARCHAR(50),
  details TEXT,
  error_stack TEXT
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(processing_status);
CREATE INDEX IF NOT EXISTS idx_documents_upload_date ON documents(upload_date);
CREATE INDEX IF NOT EXISTS idx_extracted_names_document ON extracted_names(document_id);
CREATE INDEX IF NOT EXISTS idx_extracted_names_full_name ON extracted_names(full_name);
CREATE INDEX IF NOT EXISTS idx_extracted_names_category ON extracted_names(name_category);
CREATE INDEX IF NOT EXISTS idx_extracted_names_confidence ON extracted_names(confidence_score);
CREATE INDEX IF NOT EXISTS idx_name_contexts_name ON name_contexts(name_id);
CREATE INDEX IF NOT EXISTS idx_processing_logs_document ON processing_logs(document_id);
CREATE INDEX IF NOT EXISTS idx_processing_logs_timestamp ON processing_logs(timestamp);

-- Full-text search indexes
CREATE INDEX IF NOT EXISTS idx_extracted_names_fulltext ON extracted_names USING gin(to_tsvector('english', full_name));
CREATE INDEX IF NOT EXISTS idx_context_fulltext ON extracted_names USING gin(to_tsvector('english', context_text));

-- Grant permissions (adjust user as needed)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO witness_collector_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO witness_collector_user;