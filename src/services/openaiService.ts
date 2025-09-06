import OpenAI from 'openai';
import dotenv from 'dotenv';
import { CourtDocumentType } from './documentClassifier';

dotenv.config();

interface LegalEntity {
  type: 'case_number' | 'badge_number' | 'license_plate' | 'address' | 'phone' | 'citation' | 'statute';
  value: string;
  context: string;
  confidence: number;
}

export class OpenAIService {
  private openai: OpenAI;
  private model: string;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.model = process.env.OPENAI_MODEL || 'gpt-4-turbo-preview';
  }

  private getCourtSpecificPrompt(documentType: CourtDocumentType): string {
    const prompts: Record<CourtDocumentType, string> = {
      'police-report': `Extract names from this police report, focusing on:
        - REPORTING OFFICERS: Include badge numbers, rank, and department
        - WITNESSES: Extract full names, addresses if available, relationship to incident
        - SUSPECTS: Include aliases, nicknames, physical descriptions
        - VICTIMS: Full names, ages, relationships
        - OTHER OFFICERS: Any assisting or supervising officers mentioned
        
        Pay special attention to:
        - Officer signatures and badge numbers
        - Witness contact information
        - Suspect identification details
        - Chain of command references`,

      'witness-statement': `Extract names from this witness statement, focusing on:
        - STATEMENT GIVER: The primary witness providing testimony
        - PEOPLE MENTIONED: Anyone referenced in the witness's account
        - INTERVIEWING OFFICERS: Officers conducting the interview
        - NOTARY/WITNESSES: Anyone witnessing the statement signing
        
        Pay special attention to:
        - Relationship of witness to events
        - Other witnesses they reference
        - Officer conducting interview`,

      'interview-transcript': `Extract names from this interview transcript, focusing on:
        - INTERVIEWEE: Person being questioned
        - INTERVIEWING OFFICERS: All officers present during questioning
        - PEOPLE MENTIONED: Anyone referenced during the interview
        - LEGAL COUNSEL: Any attorneys present
        
        Pay special attention to:
        - Q&A format participants
        - Miranda rights administration
        - Legal representation`,

      'evidence-log': `Extract names from this evidence log, focusing on:
        - COLLECTING OFFICERS: Who gathered the evidence
        - EVIDENCE CUSTODIANS: Chain of custody personnel
        - WITNESSES TO COLLECTION: Anyone present during evidence gathering
        - PROPERTY OWNERS: If applicable
        
        Pay special attention to:
        - Badge numbers and signatures
        - Chain of custody transfers
        - Evidence handling personnel`,

      'booking-sheet': `Extract names from this booking sheet, focusing on:
        - ARRESTEE: Full name, aliases, nicknames
        - ARRESTING OFFICERS: Primary and assisting officers
        - BOOKING OFFICERS: Processing personnel
        - EMERGENCY CONTACTS: Listed family or friends
        
        Pay special attention to:
        - Known aliases and street names
        - Officer badge numbers
        - Emergency contact relationships`,

      'court-filing': `Extract names from this court filing, focusing on:
        - PARTIES: Plaintiffs, defendants, petitioners
        - ATTORNEYS: Representing counsel with bar numbers
        - JUDGES: Presiding and mentioned judicial officers
        - WITNESSES: Listed for testimony
        
        Pay special attention to:
        - Attorney bar numbers and firms
        - Party representatives
        - Court personnel`,

      'incident-report': `Extract names from this incident report, focusing on:
        - REPORTING PARTIES: Who reported the incident
        - INVOLVED PARTIES: All people involved in the incident
        - RESPONDING OFFICERS: First responders and investigators
        - WITNESSES: Anyone who observed the incident
        
        Pay special attention to:
        - Contact information
        - Relationship to incident
        - Officer response details`,

      'property-receipt': `Extract names from this property receipt, focusing on:
        - PROPERTY OWNER: Whose property was seized
        - RECEIVING OFFICER: Who took custody
        - WITNESSES: Present during seizure
        - CUSTODIANS: Evidence handling personnel
        
        Pay special attention to:
        - Ownership documentation
        - Custody signatures
        - Witness attestations`,

      'arrest-report': `Extract names from this arrest report, focusing on:
        - ARRESTEE: Full identification including aliases
        - ARRESTING OFFICERS: Primary and backup officers
        - WITNESSES: To the arrest or incident
        - SUPERVISORS: Any supervising officers
        
        Pay special attention to:
        - Miranda rights administration
        - Witness identification
        - Officer badge numbers`,

      'search-warrant': `Extract names from this search warrant, focusing on:
        - AFFIANT: Officer swearing to the warrant
        - TARGET PERSONS: Those to be searched for
        - MAGISTRATE/JUDGE: Authorizing judicial officer
        - PROPERTY OWNERS: Of locations to be searched
        
        Pay special attention to:
        - Sworn affidavit signatories
        - Judicial authorization
        - Target identification`,

      'unknown': `Extract all person names from this legal document. Focus on:
        - Full names with titles/ranks
        - Professional relationships (attorney-client, officer-civilian)
        - Any identifying information (badge numbers, bar numbers)
        - Roles in legal proceedings`
    };

    return prompts[documentType] || prompts['unknown'];
  }

  async extractNamesFromText(text: string, pageNumber?: number, documentType: CourtDocumentType = 'unknown'): Promise<ExtractedNameResult[]> {
    try {
      const specificPrompt = this.getCourtSpecificPrompt(documentType);
      
      const prompt = `${specificPrompt}

Text to analyze:
${text}

For each name found, provide:
1. The full name exactly as it appears
2. The category (witness, suspect, victim, officer, attorney, judge, other)
3. A confidence score (0-1)
4. The relevant context (50 characters before and after the name)
5. Why you categorized them this way and their role in this ${documentType}

Return the results as a JSON array with the following structure:
[
  {
    "full_name": "John Doe",
    "category": "witness",
    "confidence": 0.95,
    "context": "...surrounding text...",
    "reasoning": "Mentioned as providing testimony in this ${documentType}"
  }
]

If no names are found, return an empty array.`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a specialized NER system for legal document analysis.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI');
      }

      const result = JSON.parse(content);
      const names = result.names || result.extracted_names || [];

      return names.map((name: any) => ({
        fullName: name.full_name,
        category: name.category || 'other',
        confidence: name.confidence || 0.7,
        context: name.context || '',
        reasoning: name.reasoning || '',
        pageNumber
      }));
    } catch (error) {
      console.error('Error extracting names with OpenAI:', error);
      throw error;
    }
  }

  async extractLegalEntities(text: string, documentType: CourtDocumentType = 'unknown'): Promise<LegalEntity[]> {
    try {
      const prompt = `Extract legal entities and identifiers from this ${documentType}:

${text}

Extract and categorize the following types of information:
- CASE NUMBERS: Case #, Report #, Docket #, File #
- BADGE NUMBERS: Officer badge numbers, ID numbers
- LICENSE PLATES: Vehicle license plate numbers
- ADDRESSES: Street addresses, locations
- PHONE NUMBERS: Contact phone numbers
- CITATIONS: Legal citations, statute references
- STATUTES: Law codes, penal codes, ordinances

Return as JSON array:
[
  {
    "type": "case_number",
    "value": "2024-001234",
    "context": "Case # 2024-001234 involving...",
    "confidence": 0.95
  }
]

If no entities found, return empty array.`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are extracting legal entities from court documents.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI');
      }

      const result = JSON.parse(content);
      return result.entities || result.legal_entities || [];

    } catch (error) {
      console.error('Error extracting legal entities:', error);
      throw error;
    }
  }

  async analyzeContext(name: string, contextText: string): Promise<ContextAnalysis> {
    try {
      const prompt = `Analyze the context around this person's name in a legal document:

Name: ${name}
Context: ${contextText}

Provide:
1. The person's role in the case
2. Key information about their involvement
3. Any relationships to other parties mentioned
4. Relevance to the investigation (high/medium/low)
5. A brief summary (2-3 sentences)

Return as JSON with these fields: role, involvement, relationships, relevance, summary`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are analyzing legal documents for criminal investigations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('Error analyzing context with OpenAI:', error);
      throw error;
    }
  }

  async generateSummary(documentText: string): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are summarizing legal documents for criminal investigations.'
          },
          {
            role: 'user',
            content: `Provide a concise summary of this legal document, focusing on:
- Key individuals mentioned
- Main events or incidents
- Relevant dates and locations
- Critical evidence or testimony

Document:
${documentText.substring(0, 4000)}`
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      });

      return response.choices[0]?.message?.content || 'Unable to generate summary';
    } catch (error) {
      console.error('Error generating summary with OpenAI:', error);
      throw error;
    }
  }

  async classifyDocument(documentText: string): Promise<DocumentClassification> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'Classify legal documents for criminal investigations.'
          },
          {
            role: 'user',
            content: `Classify this document. Return JSON with:
- type: (witness_statement, police_report, court_filing, evidence_log, interview_transcript, other)
- subtype: more specific classification
- confidence: 0-1
- key_elements: array of important elements found

Document excerpt:
${documentText.substring(0, 2000)}`
          }
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' }
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('Error classifying document with OpenAI:', error);
      throw error;
    }
  }
}

export interface ExtractedNameResult {
  fullName: string;
  category: string;
  confidence: number;
  context: string;
  reasoning: string;
  pageNumber?: number;
}

export interface ContextAnalysis {
  role: string;
  involvement: string;
  relationships: string[];
  relevance: 'high' | 'medium' | 'low';
  summary: string;
}

export interface DocumentClassification {
  type: string;
  subtype?: string;
  confidence: number;
  key_elements: string[];
}