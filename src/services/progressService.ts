import { Server } from 'socket.io';
import { pool } from '../models/database';

export class ProgressService {
  private io: Server | null = null;

  setSocketServer(io: Server): void {
    this.io = io;
  }

  async emitProgress(documentId: number, stage: string, progress: number, details?: any): Promise<void> {
    if (this.io) {
      this.io.emit('processing-progress', {
        documentId,
        stage,
        progress,
        details,
        timestamp: new Date().toISOString()
      });
    }

    await pool.query(
      `INSERT INTO processing_logs (document_id, processing_stage, status, details)
       VALUES ($1, $2, $3, $4)`,
      [documentId, stage, 'in_progress', JSON.stringify({ progress, ...details })]
    );
  }

  async getDocumentProgress(documentId: number): Promise<any> {
    const document = await pool.query(
      'SELECT * FROM documents WHERE id = $1',
      [documentId]
    );

    const logs = await pool.query(
      'SELECT * FROM processing_logs WHERE document_id = $1 ORDER BY timestamp DESC LIMIT 10',
      [documentId]
    );

    const namesCount = await pool.query(
      'SELECT COUNT(*) FROM extracted_names WHERE document_id = $1',
      [documentId]
    );

    return {
      document: document.rows[0],
      logs: logs.rows,
      extractedNamesCount: parseInt(namesCount.rows[0].count),
      currentStatus: document.rows[0]?.processing_status
    };
  }

  async getAllProgress(): Promise<any[]> {
    const query = `
      SELECT 
        d.*,
        COUNT(DISTINCT en.id) as extracted_names_count,
        MAX(pl.timestamp) as last_activity
      FROM documents d
      LEFT JOIN extracted_names en ON d.id = en.document_id
      LEFT JOIN processing_logs pl ON d.id = pl.document_id
      GROUP BY d.id
      ORDER BY d.upload_date DESC
    `;

    const result = await pool.query(query);
    return result.rows;
  }

  async emitRankings(): Promise<void> {
    const rankings = await this.getWitnessRankings();
    
    if (this.io) {
      this.io.emit('witness-rankings', rankings);
    }
  }

  async getWitnessRankings(): Promise<any[]> {
    const query = `
      SELECT 
        full_name,
        COUNT(*) as occurrence_count,
        COUNT(DISTINCT document_id) as document_count,
        ARRAY_AGG(DISTINCT name_category) as categories,
        AVG(confidence_score) as avg_confidence,
        ARRAY_AGG(DISTINCT extraction_reason) FILTER (WHERE extraction_reason IS NOT NULL) as reasons,
        MAX(verified) as is_verified
      FROM extracted_names
      GROUP BY full_name
      ORDER BY occurrence_count DESC, avg_confidence DESC
      LIMIT 50
    `;

    const result = await pool.query(query);
    return result.rows.map((row, index) => ({
      rank: index + 1,
      name: row.full_name,
      occurrences: parseInt(row.occurrence_count),
      documents: parseInt(row.document_count),
      categories: row.categories,
      confidence: parseFloat(row.avg_confidence).toFixed(2),
      reasons: row.reasons || [],
      verified: row.is_verified
    }));
  }
}

export const progressService = new ProgressService();