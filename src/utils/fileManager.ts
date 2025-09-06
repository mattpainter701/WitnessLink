import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { pipeline } from 'stream/promises';
import { createReadStream, createWriteStream } from 'fs';

export class FileManager {
  private baseUploadPath = './uploads';
  private pendingPath = './uploads/pending';
  private processingPath = './uploads/processing';
  private completedPath = './uploads/completed';
  private failedPath = './uploads/failed';

  async initializeFolders(): Promise<void> {
    const folders = [
      this.baseUploadPath,
      this.pendingPath,
      this.processingPath,
      this.completedPath,
      this.failedPath
    ];

    for (const folder of folders) {
      await fs.mkdir(folder, { recursive: true });
    }
  }

  async calculateFileHash(filePath: string): Promise<string> {
    const hash = crypto.createHash('sha256');
    const stream = createReadStream(filePath);
    
    await pipeline(stream, hash);
    return hash.digest('hex');
  }

  async moveFile(sourcePath: string, targetFolder: 'pending' | 'processing' | 'completed' | 'failed'): Promise<string> {
    const fileName = path.basename(sourcePath);
    let targetPath: string;

    switch (targetFolder) {
      case 'pending':
        targetPath = path.join(this.pendingPath, fileName);
        break;
      case 'processing':
        targetPath = path.join(this.processingPath, fileName);
        break;
      case 'completed':
        targetPath = path.join(this.completedPath, fileName);
        break;
      case 'failed':
        targetPath = path.join(this.failedPath, fileName);
        break;
    }

    await fs.rename(sourcePath, targetPath);
    return targetPath;
  }

  async copyFile(sourcePath: string, targetFolder: string): Promise<string> {
    const fileName = path.basename(sourcePath);
    const targetPath = path.join(targetFolder, fileName);
    
    await fs.copyFile(sourcePath, targetPath);
    return targetPath;
  }

  async getFileInfo(filePath: string): Promise<{
    size: number;
    created: Date;
    modified: Date;
    hash: string;
  }> {
    const stats = await fs.stat(filePath);
    const hash = await this.calculateFileHash(filePath);

    return {
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime,
      hash
    };
  }

  async checkDuplicate(fileHash: string): Promise<boolean> {
    const { pool } = await import('../models/database');
    const result = await pool.query(
      'SELECT id FROM documents WHERE file_hash = $1',
      [fileHash]
    );
    
    return result.rows.length > 0;
  }

  async compressData(data: string): Promise<Buffer> {
    const { gzip } = await import('zlib');
    const { promisify } = await import('util');
    const compress = promisify(gzip);
    
    return compress(Buffer.from(data, 'utf-8'));
  }

  async decompressData(data: Buffer): Promise<string> {
    const { gunzip } = await import('zlib');
    const { promisify } = await import('util');
    const decompress = promisify(gunzip);
    
    const decompressed = await decompress(data);
    return decompressed.toString('utf-8');
  }

  async assessDocumentQuality(extractedText: string, metadata?: any): Promise<{
    quality: 'excellent' | 'good' | 'fair' | 'poor';
    score: number;
    issues: string[];
  }> {
    const issues: string[] = [];
    let score = 100;

    const textLength = extractedText.length;
    if (textLength < 100) {
      issues.push('Very short document');
      score -= 30;
    }

    const redactionPattern = /\[REDACTED\]|\[?\*{3,}\]?|█{3,}/gi;
    const redactionMatches = extractedText.match(redactionPattern) || [];
    const redactionPercentage = (redactionMatches.join('').length / textLength) * 100;
    
    if (redactionPercentage > 30) {
      issues.push(`Heavily redacted (${redactionPercentage.toFixed(1)}%)`);
      score -= 40;
    } else if (redactionPercentage > 10) {
      issues.push(`Partially redacted (${redactionPercentage.toFixed(1)}%)`);
      score -= 20;
    }

    const garbledPattern = /[^\x00-\x7F]{5,}/g;
    const garbledMatches = extractedText.match(garbledPattern) || [];
    if (garbledMatches.length > 10) {
      issues.push('Contains garbled/unreadable text');
      score -= 25;
    }

    const wordsPerLine = extractedText.split('\n').map(line => 
      line.trim().split(/\s+/).filter(w => w.length > 0).length
    );
    const avgWordsPerLine = wordsPerLine.reduce((a, b) => a + b, 0) / wordsPerLine.length;
    
    if (avgWordsPerLine < 2) {
      issues.push('Poor text structure');
      score -= 15;
    }

    if (metadata?.ocrConfidence && metadata.ocrConfidence < 60) {
      issues.push(`Low OCR confidence (${metadata.ocrConfidence}%)`);
      score -= 30;
    }

    let quality: 'excellent' | 'good' | 'fair' | 'poor';
    if (score >= 80) quality = 'excellent';
    else if (score >= 60) quality = 'good';
    else if (score >= 40) quality = 'fair';
    else quality = 'poor';

    return {
      quality,
      score: Math.max(0, score) / 100,
      issues
    };
  }
}

export const fileManager = new FileManager();