import { CourtDocumentType } from './documentClassifier';

export interface DocumentSection {
  name: string;
  content: string;
  startLine: number;
  endLine: number;
  confidence: number;
}

export interface ParsedDocument {
  documentType: CourtDocumentType;
  sections: DocumentSection[];
  metadata: {
    totalLines: number;
    estimatedQuality: 'high' | 'medium' | 'low';
    parsingMethod: 'template' | 'ai' | 'fallback';
  };
}

export class DocumentParser {
  private readonly sectionPatterns: Record<CourtDocumentType, {
    patterns: { name: string; regex: RegExp; priority: number }[];
    fallbackSections: string[];
  }> = {
    'police-report': {
      patterns: [
        { name: 'header', regex: /^(POLICE\s+REPORT|INCIDENT\s+REPORT|CASE\s*#?)/im, priority: 1 },
        { name: 'case_info', regex: /^(CASE\s*#|REPORT\s*#|INCIDENT\s*#)/im, priority: 2 },
        { name: 'synopsis', regex: /^(SYNOPSIS|SUMMARY|BRIEF\s+DESCRIPTION)/im, priority: 3 },
        { name: 'narrative', regex: /^(NARRATIVE|DETAILS|DESCRIPTION\s+OF\s+INCIDENT)/im, priority: 4 },
        { name: 'suspect_info', regex: /^(SUSPECT|SUBJECT|PERPETRATOR)/im, priority: 5 },
        { name: 'witness_info', regex: /^(WITNESS|COMPLAINANT|VICTIM)/im, priority: 6 },
        { name: 'evidence', regex: /^(EVIDENCE|PROPERTY|SEIZED)/im, priority: 7 },
        { name: 'officer_signature', regex: /^(REPORTING\s+OFFICER|SIGNATURE|BADGE)/im, priority: 8 }
      ],
      fallbackSections: ['header', 'case_info', 'narrative', 'witness_info', 'officer_signature']
    },
    'witness-statement': {
      patterns: [
        { name: 'header', regex: /^(WITNESS\s+STATEMENT|STATEMENT\s+OF|SWORN\s+STATEMENT)/im, priority: 1 },
        { name: 'witness_info', regex: /^(NAME|ADDRESS|PHONE|DOB|DATE\s+OF\s+BIRTH)/im, priority: 2 },
        { name: 'oath', regex: /^(OATH|SWORN|UNDER\s+PENALTY)/im, priority: 3 },
        { name: 'statement_narrative', regex: /^(STATEMENT|I\s+HEREBY\s+STATE|TESTIMONY)/im, priority: 4 },
        { name: 'signature', regex: /^(SIGNATURE|WITNESSED\s+BY|NOTARY)/im, priority: 5 }
      ],
      fallbackSections: ['header', 'witness_info', 'statement_narrative', 'signature']
    },
    'interview-transcript': {
      patterns: [
        { name: 'header', regex: /^(INTERVIEW|TRANSCRIPT|RECORDED\s+STATEMENT)/im, priority: 1 },
        { name: 'participants', regex: /^(PRESENT|PARTICIPANTS|INTERVIEWER)/im, priority: 2 },
        { name: 'miranda', regex: /^(MIRANDA|RIGHTS|ADVISEMENT)/im, priority: 3 },
        { name: 'transcript_body', regex: /^(Q:|QUESTION:|DETECTIVE:|OFFICER:)/im, priority: 4 },
        { name: 'conclusion', regex: /^(END\s+OF\s+INTERVIEW|CONCLUDED|STATEMENT\s+ENDS)/im, priority: 5 }
      ],
      fallbackSections: ['header', 'participants', 'transcript_body', 'conclusion']
    },
    'evidence-log': {
      patterns: [
        { name: 'header', regex: /^(EVIDENCE\s+LOG|PROPERTY\s+LOG|CHAIN\s+OF\s+CUSTODY)/im, priority: 1 },
        { name: 'case_reference', regex: /^(CASE\s*#|REPORT\s*#|INCIDENT)/im, priority: 2 },
        { name: 'evidence_items', regex: /^(ITEM\s*#|EVIDENCE\s*#|DESCRIPTION)/im, priority: 3 },
        { name: 'collection_info', regex: /^(COLLECTED\s+BY|FOUND\s+AT|LOCATION)/im, priority: 4 },
        { name: 'chain_of_custody', regex: /^(CHAIN\s+OF\s+CUSTODY|CUSTODY\s+LOG|TRANSFERRED)/im, priority: 5 },
        { name: 'signatures', regex: /^(SIGNATURE|OFFICER|CUSTODIAN)/im, priority: 6 }
      ],
      fallbackSections: ['header', 'case_reference', 'evidence_items', 'chain_of_custody']
    },
    'booking-sheet': {
      patterns: [
        { name: 'header', regex: /^(BOOKING|ARREST|CUSTODY\s+RECORD)/im, priority: 1 },
        { name: 'arrestee_info', regex: /^(NAME|ADDRESS|DOB|SSN|HEIGHT|WEIGHT)/im, priority: 2 },
        { name: 'arrest_info', regex: /^(DATE\s+OF\s+ARREST|ARRESTING\s+OFFICER|LOCATION)/im, priority: 3 },
        { name: 'charges', regex: /^(CHARGES|OFFENSE|VIOLATION|PENAL\s+CODE)/im, priority: 4 },
        { name: 'physical_description', regex: /^(DESCRIPTION|SCARS|TATTOOS|IDENTIFYING)/im, priority: 5 },
        { name: 'processing', regex: /^(FINGERPRINTS|PHOTO|PROPERTY|PERSONAL\s+EFFECTS)/im, priority: 6 }
      ],
      fallbackSections: ['header', 'arrestee_info', 'charges', 'processing']
    },
    'court-filing': {
      patterns: [
        { name: 'case_caption', regex: /^(IN\s+THE|SUPERIOR\s+COURT|DISTRICT\s+COURT|VS\.|V\.)/im, priority: 1 },
        { name: 'case_number', regex: /^(CASE\s+NO|DOCKET\s+NO|FILE\s+NO)/im, priority: 2 },
        { name: 'motion_title', regex: /^(MOTION\s+TO|PETITION\s+FOR|COMPLAINT)/im, priority: 3 },
        { name: 'parties', regex: /^(PLAINTIFF|DEFENDANT|PETITIONER|RESPONDENT)/im, priority: 4 },
        { name: 'legal_argument', regex: /^(WHEREFORE|PREMISES\s+CONSIDERED|LEGAL\s+STANDARD)/im, priority: 5 },
        { name: 'signature_block', regex: /^(RESPECTFULLY\s+SUBMITTED|ATTORNEY\s+FOR|BAR\s+NO)/im, priority: 6 }
      ],
      fallbackSections: ['case_caption', 'motion_title', 'legal_argument', 'signature_block']
    },
    'incident-report': {
      patterns: [
        { name: 'header', regex: /^(INCIDENT\s+REPORT|OCCURRENCE\s+REPORT)/im, priority: 1 },
        { name: 'incident_details', regex: /^(DATE\s+OF\s+OCCURRENCE|LOCATION|TIME)/im, priority: 2 },
        { name: 'nature', regex: /^(NATURE\s+OF\s+INCIDENT|TYPE\s+OF\s+CALL)/im, priority: 3 },
        { name: 'narrative', regex: /^(NARRATIVE|DESCRIPTION|DETAILS)/im, priority: 4 },
        { name: 'involved_parties', regex: /^(INVOLVED\s+PARTIES|WITNESSES|COMPLAINANT)/im, priority: 5 }
      ],
      fallbackSections: ['header', 'incident_details', 'narrative', 'involved_parties']
    },
    'property-receipt': {
      patterns: [
        { name: 'header', regex: /^(PROPERTY\s+RECEIPT|EVIDENCE\s+RECEIPT)/im, priority: 1 },
        { name: 'receipt_info', regex: /^(RECEIPT\s*#|DATE|CASE\s*#)/im, priority: 2 },
        { name: 'property_description', regex: /^(DESCRIPTION|ITEM|PROPERTY)/im, priority: 3 },
        { name: 'custody_info', regex: /^(RECEIVED\s+FROM|CUSTODIAN|OFFICER)/im, priority: 4 },
        { name: 'signatures', regex: /^(SIGNATURE|WITNESSED|ACKNOWLEDGED)/im, priority: 5 }
      ],
      fallbackSections: ['header', 'receipt_info', 'property_description', 'custody_info']
    },
    'arrest-report': {
      patterns: [
        { name: 'header', regex: /^(ARREST\s+REPORT|APPREHENSION)/im, priority: 1 },
        { name: 'arrest_details', regex: /^(DATE\s+OF\s+ARREST|TIME|LOCATION)/im, priority: 2 },
        { name: 'arrestee_info', regex: /^(ARRESTEE|NAME|ADDRESS|DOB)/im, priority: 3 },
        { name: 'charges', regex: /^(CHARGES|OFFENSE|VIOLATION)/im, priority: 4 },
        { name: 'miranda_rights', regex: /^(MIRANDA|RIGHTS|ADVISEMENT)/im, priority: 5 },
        { name: 'narrative', regex: /^(NARRATIVE|CIRCUMSTANCES|DETAILS)/im, priority: 6 }
      ],
      fallbackSections: ['header', 'arrest_details', 'charges', 'narrative']
    },
    'search-warrant': {
      patterns: [
        { name: 'warrant_header', regex: /^(SEARCH\s+WARRANT|WARRANT\s+TO\s+SEARCH)/im, priority: 1 },
        { name: 'case_info', regex: /^(CASE\s*#|IN\s+THE\s+MATTER)/im, priority: 2 },
        { name: 'affidavit', regex: /^(AFFIDAVIT|SWORN\s+STATEMENT)/im, priority: 3 },
        { name: 'probable_cause', regex: /^(PROBABLE\s+CAUSE|BASIS\s+FOR)/im, priority: 4 },
        { name: 'items_to_search', regex: /^(ITEMS\s+TO\s+BE\s+SEIZED|SEARCH\s+FOR)/im, priority: 5 },
        { name: 'authorization', regex: /^(MAGISTRATE|JUDGE|AUTHORIZATION)/im, priority: 6 }
      ],
      fallbackSections: ['warrant_header', 'affidavit', 'probable_cause', 'authorization']
    },
    'unknown': {
      patterns: [
        { name: 'header', regex: /^(.{0,100})/im, priority: 1 },
        { name: 'body', regex: /^(.+)/ims, priority: 2 }
      ],
      fallbackSections: ['header', 'body']
    }
  };

  async parseDocument(text: string, documentType: CourtDocumentType): Promise<ParsedDocument> {
    const lines = text.split('\n');
    const sections: DocumentSection[] = [];
    
    try {
      // Try template-based parsing first
      const templateSections = await this.parseWithTemplate(text, documentType, lines);
      if (templateSections.length > 2) {
        return {
          documentType,
          sections: templateSections,
          metadata: {
            totalLines: lines.length,
            estimatedQuality: this.estimateQuality(templateSections, lines.length),
            parsingMethod: 'template'
          }
        };
      }
    } catch (error) {
      console.log('Template parsing failed, using fallback method');
    }

    // Fallback to simple heuristic parsing
    const fallbackSections = await this.parseWithFallback(text, documentType, lines);
    
    return {
      documentType,
      sections: fallbackSections,
      metadata: {
        totalLines: lines.length,
        estimatedQuality: this.estimateQuality(fallbackSections, lines.length),
        parsingMethod: 'fallback'
      }
    };
  }

  private async parseWithTemplate(text: string, documentType: CourtDocumentType, lines: string[]): Promise<DocumentSection[]> {
    const patterns = this.sectionPatterns[documentType]?.patterns || [];
    const sections: DocumentSection[] = [];
    const foundSections: { name: string; startLine: number; pattern: RegExp }[] = [];

    // Find all section headers
    lines.forEach((line, index) => {
      patterns.forEach(pattern => {
        if (pattern.regex.test(line.trim())) {
          foundSections.push({
            name: pattern.name,
            startLine: index,
            pattern: pattern.regex
          });
        }
      });
    });

    // Sort by line number to create sections
    foundSections.sort((a, b) => a.startLine - b.startLine);

    // Create sections with content
    for (let i = 0; i < foundSections.length; i++) {
      const current = foundSections[i];
      const next = foundSections[i + 1];
      const endLine = next ? next.startLine - 1 : lines.length - 1;
      
      const content = lines
        .slice(current.startLine, endLine + 1)
        .join('\n')
        .trim();

      if (content.length > 10) { // Only include substantial sections
        sections.push({
          name: current.name,
          content,
          startLine: current.startLine,
          endLine,
          confidence: this.calculateSectionConfidence(content, current.pattern)
        });
      }
    }

    return sections;
  }

  private async parseWithFallback(text: string, documentType: CourtDocumentType, lines: string[]): Promise<DocumentSection[]> {
    const sections: DocumentSection[] = [];
    const fallbackSectionNames = this.sectionPatterns[documentType]?.fallbackSections || ['header', 'body'];
    
    const linesPerSection = Math.max(5, Math.floor(lines.length / fallbackSectionNames.length));
    
    fallbackSectionNames.forEach((sectionName, index) => {
      const startLine = index * linesPerSection;
      const endLine = index === fallbackSectionNames.length - 1 
        ? lines.length - 1 
        : (index + 1) * linesPerSection - 1;
      
      const content = lines
        .slice(startLine, endLine + 1)
        .join('\n')
        .trim();

      if (content.length > 10) {
        sections.push({
          name: sectionName,
          content,
          startLine,
          endLine,
          confidence: 0.6 // Lower confidence for fallback parsing
        });
      }
    });

    return sections;
  }

  private calculateSectionConfidence(content: string, pattern: RegExp): number {
    let confidence = 0.7; // Base confidence for pattern match
    
    // Increase confidence for longer, more structured content
    if (content.length > 200) confidence += 0.1;
    if (content.includes(':')) confidence += 0.05;
    if (content.match(/\b(NAME|DATE|ADDRESS|OFFICER|BADGE)\b/gi)) confidence += 0.1;
    
    // Decrease confidence for very short or garbled content
    if (content.length < 50) confidence -= 0.2;
    if (content.match(/[^\x00-\x7F]{10,}/)) confidence -= 0.3; // Non-ASCII garbled text
    
    return Math.max(0.1, Math.min(1.0, confidence));
  }

  private estimateQuality(sections: DocumentSection[], totalLines: number): 'high' | 'medium' | 'low' {
    const avgConfidence = sections.reduce((sum, s) => sum + s.confidence, 0) / sections.length;
    const contentRatio = sections.reduce((sum, s) => sum + s.content.length, 0) / (totalLines * 50); // Assume ~50 chars per line
    
    if (avgConfidence > 0.8 && contentRatio > 0.7) return 'high';
    if (avgConfidence > 0.6 && contentRatio > 0.5) return 'medium';
    return 'low';
  }

  getSectionByName(parsedDoc: ParsedDocument, sectionName: string): DocumentSection | null {
    return parsedDoc.sections.find(section => section.name === sectionName) || null;
  }

  getSectionsOfType(parsedDoc: ParsedDocument, sectionTypes: string[]): DocumentSection[] {
    return parsedDoc.sections.filter(section => sectionTypes.includes(section.name));
  }
}

export const documentParser = new DocumentParser();