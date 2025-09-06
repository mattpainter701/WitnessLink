import { pool, ExtractedName, NameContext } from '../models/database';
import { OpenAIService } from './openaiService';
import * as fs from 'fs/promises';
import * as path from 'path';
import { fileManager } from '../utils/fileManager';

export class ExtractionService {
  private openaiService: OpenAIService;

  constructor() {
    this.openaiService = new OpenAIService();
  }

  async extractNamesFromDocument(documentId: string, forceReprocess: boolean = false): Promise<any> {
    const document = await pool.query('SELECT * FROM documents WHERE id = $1', [documentId]);
    
    if (!document.rows[0]) {
      throw new Error('Document not found');
    }

    const doc = document.rows[0];

    if (!forceReprocess && doc.processing_status === 'completed') {
      return { message: 'Document already processed', documentId };
    }

    const textFilePath = path.join('data_repo', `${documentId}_extracted.txt`);
    
    let documentText: string;
    try {
      documentText = await fs.readFile(textFilePath, 'utf-8');
    } catch (error) {
      throw new Error('Extracted text not found. Please ensure document processing is complete.');
    }

    await pool.query(
      'UPDATE documents SET processing_status = $1 WHERE id = $2',
      ['extracting_names', documentId]
    );

    try {
      const chunks = this.splitTextIntoChunks(documentText, 3000);
      const allExtractedNames: any[] = [];

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const pageEstimate = Math.floor((i / chunks.length) * (doc.total_pages || 1)) + 1;
        
        const compressedChunk = await fileManager.compressData(chunk);
        const compressedSize = compressedChunk.length;
        const originalSize = Buffer.byteLength(chunk, 'utf-8');
        console.log(`Compression ratio: ${((1 - compressedSize/originalSize) * 100).toFixed(1)}%`);
        
        const extractedNames = await this.openaiService.extractNamesFromText(chunk, pageEstimate);
        
        for (const name of extractedNames) {
          const insertResult = await pool.query(
            `INSERT INTO extracted_names 
             (document_id, full_name, page_number, confidence_score, context_text, name_category, extraction_reason, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
              documentId,
              name.fullName,
              name.pageNumber || pageEstimate,
              name.confidence,
              name.context,
              name.category,
              name.reasoning,
              { compression_used: true, original_size: originalSize, compressed_size: compressedSize }
            ]
          );
          
          allExtractedNames.push(insertResult.rows[0]);
        }
      }

      await pool.query(
        'UPDATE documents SET processing_status = $1, processing_completed_at = $2 WHERE id = $3',
        ['completed', new Date(), documentId]
      );

      return {
        documentId,
        extractedNames: allExtractedNames,
        totalNames: allExtractedNames.length,
        status: 'completed'
      };

    } catch (error) {
      await pool.query(
        'UPDATE documents SET processing_status = $1, error_message = $2 WHERE id = $3',
        ['error', error instanceof Error ? error.message : 'Unknown error', documentId]
      );
      throw error;
    }
  }

  async getExtractedNames(documentId: string): Promise<ExtractedName[]> {
    const result = await pool.query(
      `SELECT * FROM extracted_names 
       WHERE document_id = $1 
       ORDER BY page_number, line_number`,
      [documentId]
    );
    
    return result.rows;
  }

  async updateExtractedName(nameId: string, updates: Partial<ExtractedName>): Promise<ExtractedName> {
    const allowedUpdates = ['name_category', 'confidence_score', 'verified', 'verified_by'];
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (allowedUpdates.includes(key)) {
        updateFields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updates.verified) {
      updateFields.push(`verified_at = $${paramCount}`);
      values.push(new Date());
    }

    values.push(nameId);

    const result = await pool.query(
      `UPDATE extracted_names 
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    return result.rows[0];
  }

  async getNameContext(nameId: string): Promise<NameContext[]> {
    const result = await pool.query(
      'SELECT * FROM name_contexts WHERE name_id = $1 ORDER BY created_at DESC',
      [nameId]
    );
    
    return result.rows;
  }

  async analyzeNameContext(nameId: string): Promise<NameContext> {
    const nameResult = await pool.query(
      'SELECT * FROM extracted_names WHERE id = $1',
      [nameId]
    );
    
    if (!nameResult.rows[0]) {
      throw new Error('Name not found');
    }

    const name = nameResult.rows[0];
    const analysis = await this.openaiService.analyzeContext(
      name.full_name,
      name.context_text || ''
    );

    const insertResult = await pool.query(
      `INSERT INTO name_contexts 
       (name_id, context_text, context_type, relevance_score, analysis)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        nameId,
        name.context_text,
        analysis.role,
        analysis.relevance === 'high' ? 0.9 : analysis.relevance === 'medium' ? 0.6 : 0.3,
        JSON.stringify(analysis)
      ]
    );

    return insertResult.rows[0];
  }

  private splitTextIntoChunks(text: string, chunkSize: number): string[] {
    const chunks: string[] = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    
    let currentChunk = '';
    
    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > chunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += ' ' + sentence;
      }
    }
    
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks;
  }
}