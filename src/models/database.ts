import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

export async function initializeDatabase(): Promise<void> {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        file_name VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_hash VARCHAR(64) UNIQUE NOT NULL,
        original_path VARCHAR(500),
        processed_path VARCHAR(500),
        document_type VARCHAR(50),
        total_pages INTEGER,
        file_size INTEGER,
        upload_date TIMESTAMP DEFAULT NOW(),
        processing_status VARCHAR(50) DEFAULT 'pending',
        processing_quality VARCHAR(50),
        quality_score DECIMAL(3,2),
        processing_started_at TIMESTAMP,
        processing_completed_at TIMESTAMP,
        error_message TEXT,
        metadata JSONB,
        document_classification JSONB,
        parsing_metadata JSONB
      );
    `);

    await pool.query(`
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
        extraction_reason TEXT,
        extraction_date TIMESTAMP DEFAULT NOW(),
        verified BOOLEAN DEFAULT FALSE,
        verified_by VARCHAR(255),
        verified_at TIMESTAMP,
        metadata JSONB
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS name_contexts (
        id SERIAL PRIMARY KEY,
        name_id INTEGER REFERENCES extracted_names(id) ON DELETE CASCADE,
        context_text TEXT,
        context_type VARCHAR(100),
        relevance_score DECIMAL(3,2),
        analysis TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS document_sections (
        id SERIAL PRIMARY KEY,
        document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
        section_name VARCHAR(100) NOT NULL,
        section_content TEXT,
        start_line INTEGER,
        end_line INTEGER,
        confidence_score DECIMAL(3,2),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(document_id, section_name, start_line)
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS legal_entities (
        id SERIAL PRIMARY KEY,
        document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
        entity_type VARCHAR(50) NOT NULL,
        entity_value TEXT NOT NULL,
        context_text TEXT,
        confidence_score DECIMAL(3,2),
        verified BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(document_id, entity_type, entity_value)
      );
    `);

    await pool.query(`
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
    `);

    await pool.query(`CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(processing_status);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_documents_hash ON documents(file_hash);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_documents_quality ON documents(processing_quality);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_extracted_names_document ON extracted_names(document_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_extracted_names_full_name ON extracted_names(full_name);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_extracted_names_category ON extracted_names(name_category);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_name_contexts_name ON name_contexts(name_id);`);
    
    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

export interface Document {
  id?: number;
  file_name: string;
  file_path: string;
  file_hash: string;
  original_path?: string;
  processed_path?: string;
  document_type?: string;
  total_pages?: number;
  file_size?: number;
  upload_date?: Date;
  processing_status?: string;
  processing_quality?: string;
  quality_score?: number;
  processing_started_at?: Date;
  processing_completed_at?: Date;
  error_message?: string;
  metadata?: any;
}

export interface ExtractedName {
  id?: number;
  document_id: number;
  full_name: string;
  page_number?: number;
  line_number?: number;
  start_position?: number;
  end_position?: number;
  confidence_score?: number;
  context_text?: string;
  name_category?: string;
  extraction_reason?: string;
  extraction_date?: Date;
  verified?: boolean;
  verified_by?: string;
  verified_at?: Date;
  metadata?: any;
}

export interface NameContext {
  id?: number;
  name_id: number;
  context_text?: string;
  context_type?: string;
  relevance_score?: number;
  analysis?: string;
  created_at?: Date;
}

export interface ProcessingLog {
  id?: number;
  document_id: number;
  processing_stage: string;
  timestamp?: Date;
  duration?: number;
  status: string;
  details?: string;
  error_stack?: string;
}