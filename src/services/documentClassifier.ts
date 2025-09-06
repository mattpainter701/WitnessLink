export type CourtDocumentType = 
  | 'police-report' 
  | 'witness-statement' 
  | 'interview-transcript' 
  | 'evidence-log' 
  | 'booking-sheet' 
  | 'court-filing' 
  | 'incident-report'
  | 'property-receipt'
  | 'arrest-report'
  | 'search-warrant'
  | 'unknown';

export interface DocumentClassification {
  type: CourtDocumentType;
  confidence: number;
  indicators: string[];
  suggestedSections?: string[];
}

export class DocumentClassifier {
  private readonly patterns: Record<CourtDocumentType, {
    keywords: string[];
    headerPatterns: RegExp[];
    structureIndicators: string[];
    weight: number;
  }> = {
    'police-report': {
      keywords: ['police report', 'incident report', 'offense report', 'case report', 'report number', 'reporting officer'],
      headerPatterns: [
        /POLICE\s+REPORT/i,
        /INCIDENT\s+REPORT/i,
        /CASE\s*#?\s*\d+/i,
        /REPORT\s*#?\s*\d+/i
      ],
      structureIndicators: ['narrative', 'synopsis', 'complainant', 'suspect', 'witness'],
      weight: 1.0
    },
    'witness-statement': {
      keywords: ['witness statement', 'statement of', 'sworn statement', 'affidavit', 'testimony'],
      headerPatterns: [
        /WITNESS\s+STATEMENT/i,
        /STATEMENT\s+OF/i,
        /SWORN\s+STATEMENT/i,
        /AFFIDAVIT/i
      ],
      structureIndicators: ['i hereby state', 'under oath', 'sworn to', 'subscribed'],
      weight: 1.0
    },
    'interview-transcript': {
      keywords: ['interview', 'transcript', 'interrogation', 'questioning', 'recorded statement'],
      headerPatterns: [
        /INTERVIEW\s+TRANSCRIPT/i,
        /RECORDED\s+STATEMENT/i,
        /INTERROGATION/i
      ],
      structureIndicators: ['q:', 'a:', 'question:', 'answer:', 'detective:', 'officer:'],
      weight: 1.0
    },
    'evidence-log': {
      keywords: ['evidence', 'property', 'chain of custody', 'exhibit', 'item log'],
      headerPatterns: [
        /EVIDENCE\s+LOG/i,
        /PROPERTY\s+LOG/i,
        /CHAIN\s+OF\s+CUSTODY/i,
        /EXHIBIT\s+LOG/i
      ],
      structureIndicators: ['collected by', 'evidence tag', 'custody', 'seized', 'recovered'],
      weight: 1.0
    },
    'booking-sheet': {
      keywords: ['booking', 'arrest', 'custody', 'detention', 'jail intake'],
      headerPatterns: [
        /BOOKING\s+SHEET/i,
        /ARREST\s+RECORD/i,
        /CUSTODY\s+RECORD/i,
        /DETENTION/i
      ],
      structureIndicators: ['arrestee', 'charges', 'miranda', 'fingerprints', 'mugshot'],
      weight: 1.0
    },
    'court-filing': {
      keywords: ['motion', 'petition', 'complaint', 'docket', 'filing', 'pleading'],
      headerPatterns: [
        /MOTION\s+TO/i,
        /PETITION\s+FOR/i,
        /COMPLAINT/i,
        /DOCKET\s+#/i,
        /CASE\s+NO\./i
      ],
      structureIndicators: ['plaintiff', 'defendant', 'wherefore', 'respectfully submitted', 'attorney for'],
      weight: 1.0
    },
    'incident-report': {
      keywords: ['incident', 'occurrence', 'event report', 'initial report'],
      headerPatterns: [
        /INCIDENT\s+REPORT/i,
        /OCCURRENCE\s+REPORT/i,
        /EVENT\s+REPORT/i
      ],
      structureIndicators: ['date of occurrence', 'location', 'nature of incident', 'parties involved'],
      weight: 0.8
    },
    'property-receipt': {
      keywords: ['property receipt', 'evidence receipt', 'seized property', 'confiscated'],
      headerPatterns: [
        /PROPERTY\s+RECEIPT/i,
        /EVIDENCE\s+RECEIPT/i,
        /SEIZED\s+PROPERTY/i
      ],
      structureIndicators: ['received from', 'property description', 'receipt number', 'custodian'],
      weight: 1.0
    },
    'arrest-report': {
      keywords: ['arrest report', 'apprehension', 'custody report', 'taken into custody'],
      headerPatterns: [
        /ARREST\s+REPORT/i,
        /APPREHENSION\s+REPORT/i,
        /CUSTODY\s+REPORT/i
      ],
      structureIndicators: ['arrested', 'miranda rights', 'charges', 'warrant', 'probable cause'],
      weight: 1.0
    },
    'search-warrant': {
      keywords: ['search warrant', 'warrant', 'authorization to search', 'search and seizure'],
      headerPatterns: [
        /SEARCH\s+WARRANT/i,
        /WARRANT\s+TO\s+SEARCH/i,
        /AUTHORIZATION\s+TO\s+SEARCH/i
      ],
      structureIndicators: ['probable cause', 'search premises', 'magistrate', 'sworn affidavit'],
      weight: 1.0
    },
    'unknown': {
      keywords: [],
      headerPatterns: [],
      structureIndicators: [],
      weight: 0.0
    }
  };

  async classifyDocument(text: string, fileName?: string): Promise<DocumentClassification> {
    const normalizedText = text.toLowerCase();
    const scores: Record<CourtDocumentType, { score: number; indicators: string[] }> = {} as any;
    
    // Initialize scores
    Object.keys(this.patterns).forEach(type => {
      scores[type as CourtDocumentType] = { score: 0, indicators: [] };
    });

    // Analyze filename if provided
    if (fileName) {
      this.analyzeFileName(fileName, scores);
    }

    // Check document header (first 500 characters)
    const header = text.substring(0, 500);
    this.analyzeHeader(header, scores);

    // Analyze full document content
    this.analyzeContent(normalizedText, scores);

    // Calculate final scores and find best match
    let bestType: CourtDocumentType = 'unknown';
    let maxScore = 0;
    const allIndicators: string[] = [];

    Object.entries(scores).forEach(([type, data]) => {
      const pattern = this.patterns[type as CourtDocumentType];
      const weightedScore = data.score * pattern.weight;
      
      if (weightedScore > maxScore) {
        maxScore = weightedScore;
        bestType = type as CourtDocumentType;
        allIndicators.push(...data.indicators);
      }
    });

    // Calculate confidence based on score and document length
    const confidence = Math.min(maxScore / 100, 1.0);
    
    // If confidence is too low, classify as unknown
    if (confidence < 0.3) {
      bestType = 'unknown';
    }

    return {
      type: bestType,
      confidence,
      indicators: allIndicators,
      suggestedSections: this.getSuggestedSections(bestType)
    };
  }

  private analyzeFileName(fileName: string, scores: Record<CourtDocumentType, { score: number; indicators: string[] }>): void {
    const normalizedName = fileName.toLowerCase();
    
    Object.entries(this.patterns).forEach(([type, pattern]) => {
      pattern.keywords.forEach(keyword => {
        if (normalizedName.includes(keyword.toLowerCase())) {
          scores[type as CourtDocumentType].score += 15;
          scores[type as CourtDocumentType].indicators.push(`Filename contains: ${keyword}`);
        }
      });
    });
  }

  private analyzeHeader(header: string, scores: Record<CourtDocumentType, { score: number; indicators: string[] }>): void {
    Object.entries(this.patterns).forEach(([type, pattern]) => {
      pattern.headerPatterns.forEach(regex => {
        if (regex.test(header)) {
          scores[type as CourtDocumentType].score += 25;
          scores[type as CourtDocumentType].indicators.push(`Header pattern match: ${regex.source}`);
        }
      });
    });
  }

  private analyzeContent(normalizedText: string, scores: Record<CourtDocumentType, { score: number; indicators: string[] }>): void {
    Object.entries(this.patterns).forEach(([type, pattern]) => {
      // Keyword analysis
      pattern.keywords.forEach(keyword => {
        const occurrences = (normalizedText.match(new RegExp(keyword.toLowerCase(), 'g')) || []).length;
        if (occurrences > 0) {
          scores[type as CourtDocumentType].score += occurrences * 5;
          scores[type as CourtDocumentType].indicators.push(`Keyword "${keyword}": ${occurrences} occurrences`);
        }
      });

      // Structure indicator analysis
      pattern.structureIndicators.forEach(indicator => {
        if (normalizedText.includes(indicator.toLowerCase())) {
          scores[type as CourtDocumentType].score += 10;
          scores[type as CourtDocumentType].indicators.push(`Structure indicator: ${indicator}`);
        }
      });
    });
  }

  private getSuggestedSections(docType: CourtDocumentType): string[] {
    const sectionMap: Record<CourtDocumentType, string[]> = {
      'police-report': ['header', 'synopsis', 'narrative', 'suspect_info', 'witness_info', 'evidence', 'officer_signature'],
      'witness-statement': ['header', 'witness_info', 'statement_narrative', 'oath_certification', 'signature'],
      'interview-transcript': ['header', 'participants', 'transcript_body', 'conclusion'],
      'evidence-log': ['header', 'evidence_items', 'chain_of_custody', 'officer_signatures'],
      'booking-sheet': ['header', 'arrestee_info', 'charges', 'physical_description', 'processing_info'],
      'court-filing': ['case_caption', 'introduction', 'statement_of_facts', 'legal_argument', 'conclusion', 'signature_block'],
      'incident-report': ['header', 'incident_details', 'narrative', 'involved_parties', 'officer_info'],
      'property-receipt': ['header', 'property_description', 'custody_info', 'signatures'],
      'arrest-report': ['header', 'arrest_details', 'charges', 'miranda_rights', 'narrative', 'officer_info'],
      'search-warrant': ['case_info', 'affidavit', 'probable_cause', 'items_to_search', 'authorization', 'return'],
      'unknown': ['header', 'body', 'footer']
    };

    return sectionMap[docType] || ['header', 'body', 'footer'];
  }
}

export const documentClassifier = new DocumentClassifier();