import OpenAI from 'openai';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import {
  GeneratedScript,
  ScriptSegment,
  ScriptMetadata,
  PersonalizationStrategy,
  CommunicationContext,
  RecipientProfile,
} from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class ScriptGenerationEngine {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
    });
  }

  /**
   * Generate personalized video script
   */
  async generateScript(
    profile: RecipientProfile,
    context: CommunicationContext,
    strategy: PersonalizationStrategy,
    templateScript?: string
  ): Promise<GeneratedScript> {
    const scriptId = uuidv4();

    // Build prompt for script generation
    const prompt = this.buildScriptPrompt(profile, context, strategy, templateScript);

    // Generate script using AI
    const generatedContent = await this.callAI(prompt);

    // Parse generated content into segments
    const segments = this.parseSegments(generatedContent, context);

    // Calculate metadata
    const metadata = this.calculateMetadata(segments);

    return {
      id: scriptId,
      recipientId: profile.id,
      fullScript: segments.map(s => s.content).join('\n\n'),
      segments,
      totalDuration: segments.reduce((sum, s) => sum + s.duration, 0),
      personalizations: strategy.elements,
      metadata,
    };
  }

  /**
   * Build comprehensive prompt for AI script generation
   */
  private buildScriptPrompt(
    profile: RecipientProfile,
    context: CommunicationContext,
    strategy: PersonalizationStrategy,
    templateScript?: string
  ): string {
    let prompt = `Generate a personalized video script for the following context:\n\n`;

    // Communication context
    prompt += `## Communication Type\n`;
    prompt += `Type: ${context.type}\n`;
    prompt += `Purpose: ${context.purpose}\n`;
    prompt += `Tone: ${context.tone}\n`;
    prompt += `Style: ${context.personalityStyle}\n`;
    prompt += `Max Duration: ${context.contentStructure.maxDuration} seconds\n\n`;

    // Recipient information
    prompt += `## Recipient\n`;
    if (profile.firstName) prompt += `Name: ${profile.firstName}${profile.lastName ? ' ' + profile.lastName : ''}\n`;
    if (profile.company) prompt += `Company: ${profile.company}\n`;
    if (profile.jobTitle) prompt += `Title: ${profile.jobTitle}\n`;
    if (profile.industry) prompt += `Industry: ${profile.industry}\n\n`;

    // Personalization elements
    prompt += `## Personalization Elements to Include\n`;
    for (const element of strategy.elements) {
      prompt += `- ${element.type}: ${element.content} (placement: ${element.placement})\n`;
    }
    prompt += '\n';

    // Social proof
    if (strategy.socialProof && strategy.socialProof.length > 0) {
      prompt += `## Social Proof to Reference\n`;
      for (const proof of strategy.socialProof) {
        prompt += `- ${proof.type}: ${proof.content}\n`;
      }
      prompt += '\n';
    }

    // Content structure
    prompt += `## Content Structure\n`;
    prompt += `Opening: ${context.contentStructure.openingStyle}\n`;
    prompt += `Body sections: ${context.contentStructure.bodyStructure.join(', ')}\n`;
    prompt += `Closing: ${context.contentStructure.closingStyle}\n`;
    if (context.callToAction) {
      prompt += `Primary CTA: ${context.callToAction.primary}\n`;
      if (context.callToAction.secondary) {
        prompt += `Secondary CTA: ${context.callToAction.secondary}\n`;
      }
    }
    prompt += '\n';

    // Template reference
    if (templateScript) {
      prompt += `## Base Template\n`;
      prompt += `Use this as a base and personalize it:\n${templateScript}\n\n`;
    }

    // Output format
    prompt += `## Output Format\n`;
    prompt += `Generate the script with clear section markers:\n`;
    prompt += `[INTRO] - Opening/greeting section\n`;
    prompt += `[BODY] - Main content sections\n`;
    prompt += `[SOCIAL_PROOF] - Credibility/evidence section\n`;
    prompt += `[CTA] - Call to action section\n`;
    prompt += `[OUTRO] - Closing section\n\n`;

    prompt += `Requirements:\n`;
    prompt += `- Write for spoken delivery (natural, conversational)\n`;
    prompt += `- Include all personalization elements naturally\n`;
    prompt += `- Keep sentences short and clear\n`;
    prompt += `- Aim for ${Math.round(context.contentStructure.maxDuration * 2.5)} words (roughly 150 words per minute)\n`;
    prompt += `- Include brief pauses marked with [pause]\n`;

    return prompt;
  }

  /**
   * Call OpenAI API for script generation
   */
  private async callAI(prompt: string): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: `You are an expert video script writer specializing in personalized business communications.
You write scripts that are natural, engaging, and highly personalized.
Your scripts are optimized for video delivery with clear pacing and natural speech patterns.
Always integrate personalization elements smoothly without making them feel forced.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      return response.choices[0]?.message?.content || '';
    } catch (error) {
      logger.error('AI script generation failed:', error);
      throw new Error('Failed to generate script');
    }
  }

  /**
   * Parse AI-generated content into structured segments
   */
  private parseSegments(content: string, context: CommunicationContext): ScriptSegment[] {
    const segments: ScriptSegment[] = [];
    const sectionPattern = /\[(INTRO|BODY|SOCIAL_PROOF|CTA|OUTRO)\]\s*([\s\S]*?)(?=\[(?:INTRO|BODY|SOCIAL_PROOF|CTA|OUTRO)\]|$)/gi;

    let match;
    while ((match = sectionPattern.exec(content)) !== null) {
      const [, sectionType, sectionContent] = match;
      const cleanContent = sectionContent.trim();

      if (cleanContent) {
        const segmentType = this.mapSectionToSegmentType(sectionType);
        const duration = this.estimateDuration(cleanContent);

        segments.push({
          id: uuidv4(),
          type: segmentType,
          content: cleanContent,
          duration,
          visualCues: this.extractVisualCues(cleanContent),
          transitions: this.suggestTransition(segmentType),
        });
      }
    }

    // If no sections found, treat entire content as body
    if (segments.length === 0 && content.trim()) {
      segments.push({
        id: uuidv4(),
        type: 'body',
        content: content.trim(),
        duration: this.estimateDuration(content),
      });
    }

    return segments;
  }

  /**
   * Map section marker to segment type
   */
  private mapSectionToSegmentType(section: string): ScriptSegment['type'] {
    const mapping: Record<string, ScriptSegment['type']> = {
      'INTRO': 'intro',
      'BODY': 'body',
      'SOCIAL_PROOF': 'social_proof',
      'CTA': 'cta',
      'OUTRO': 'outro',
    };
    return mapping[section.toUpperCase()] || 'body';
  }

  /**
   * Estimate speaking duration for text
   */
  private estimateDuration(text: string): number {
    // Average speaking rate: 150 words per minute
    const words = text.split(/\s+/).length;
    const pauseCount = (text.match(/\[pause\]/gi) || []).length;

    const speakingTime = (words / 150) * 60;
    const pauseTime = pauseCount * 1; // 1 second per pause

    return Math.round(speakingTime + pauseTime);
  }

  /**
   * Extract visual cues from script content
   */
  private extractVisualCues(content: string): string[] {
    const cues: string[] = [];

    // Extract bracketed cues
    const cuePattern = /\[(?!pause)([^\]]+)\]/gi;
    let match;
    while ((match = cuePattern.exec(content)) !== null) {
      cues.push(match[1]);
    }

    // Suggest cues based on content
    if (content.toLowerCase().includes('data') || content.toLowerCase().includes('percent')) {
      cues.push('show_chart');
    }
    if (content.toLowerCase().includes('team') || content.toLowerCase().includes('we')) {
      cues.push('show_team');
    }

    return cues;
  }

  /**
   * Suggest transition for segment type
   */
  private suggestTransition(segmentType: ScriptSegment['type']): string {
    const transitions: Record<string, string> = {
      intro: 'fade_in',
      body: 'smooth',
      social_proof: 'slide_left',
      cta: 'emphasize',
      outro: 'fade_out',
    };
    return transitions[segmentType] || 'smooth';
  }

  /**
   * Calculate script metadata
   */
  private calculateMetadata(segments: ScriptSegment[]): ScriptMetadata {
    const fullText = segments.map(s => s.content).join(' ');
    const words = fullText.split(/\s+/);

    return {
      wordCount: words.length,
      readingLevel: this.calculateReadingLevel(fullText),
      sentiment: this.analyzeSentiment(fullText),
      keyPhrases: this.extractKeyPhrases(fullText),
      complianceFlags: this.checkComplianceFlags(fullText),
    };
  }

  /**
   * Calculate Flesch-Kincaid reading level
   */
  private calculateReadingLevel(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = text.split(/\s+/);
    const syllables = words.reduce((sum, word) => sum + this.countSyllables(word), 0);

    if (sentences.length === 0 || words.length === 0) return 'N/A';

    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    const score = 206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

    if (score >= 90) return 'Very Easy';
    if (score >= 80) return 'Easy';
    if (score >= 70) return 'Fairly Easy';
    if (score >= 60) return 'Standard';
    if (score >= 50) return 'Fairly Difficult';
    if (score >= 30) return 'Difficult';
    return 'Very Difficult';
  }

  /**
   * Count syllables in a word
   */
  private countSyllables(word: string): number {
    word = word.toLowerCase().replace(/[^a-z]/g, '');
    if (word.length <= 3) return 1;

    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');

    const matches = word.match(/[aeiouy]{1,2}/g);
    return matches ? matches.length : 1;
  }

  /**
   * Analyze overall sentiment
   */
  private analyzeSentiment(text: string): string {
    const positiveWords = ['great', 'excellent', 'amazing', 'excited', 'happy', 'success', 'opportunity', 'benefit', 'value', 'improve'];
    const negativeWords = ['problem', 'issue', 'concern', 'difficult', 'challenge', 'risk', 'fail', 'lose', 'miss'];

    const textLower = text.toLowerCase();
    let positiveCount = 0;
    let negativeCount = 0;

    for (const word of positiveWords) {
      const matches = textLower.match(new RegExp(word, 'g'));
      if (matches) positiveCount += matches.length;
    }

    for (const word of negativeWords) {
      const matches = textLower.match(new RegExp(word, 'g'));
      if (matches) negativeCount += matches.length;
    }

    const ratio = positiveCount / (positiveCount + negativeCount + 1);

    if (ratio > 0.7) return 'Very Positive';
    if (ratio > 0.5) return 'Positive';
    if (ratio > 0.3) return 'Neutral';
    return 'Needs Review';
  }

  /**
   * Extract key phrases from text
   */
  private extractKeyPhrases(text: string): string[] {
    // Simple key phrase extraction based on common patterns
    const phrases: string[] = [];

    // Extract noun phrases (simplified)
    const nounPhrasePattern = /(?:the |a |an )?(?:\w+\s+){0,2}(?:solution|platform|tool|benefit|value|result|outcome|success|opportunity)/gi;
    let match;
    while ((match = nounPhrasePattern.exec(text)) !== null) {
      const phrase = match[0].trim().toLowerCase();
      if (!phrases.includes(phrase)) {
        phrases.push(phrase);
      }
    }

    return phrases.slice(0, 5);
  }

  /**
   * Check for compliance flags
   */
  private checkComplianceFlags(text: string): string[] {
    const flags: string[] = [];
    const textLower = text.toLowerCase();

    // Check for claims that might need substantiation
    if (textLower.includes('guarantee') || textLower.includes('guaranteed')) {
      flags.push('Contains guarantee claim - verify compliance');
    }

    if (textLower.match(/\d+%/) && textLower.includes('increase')) {
      flags.push('Contains percentage claim - verify source');
    }

    if (textLower.includes('best') || textLower.includes('#1') || textLower.includes('leading')) {
      flags.push('Contains superlative claim - verify substantiation');
    }

    return flags;
  }

  /**
   * Refine script based on feedback
   */
  async refineScript(
    script: GeneratedScript,
    feedback: string
  ): Promise<GeneratedScript> {
    const prompt = `
Refine the following video script based on the feedback provided:

## Current Script
${script.fullScript}

## Feedback
${feedback}

## Requirements
- Maintain all personalization elements
- Keep the same structure and sections
- Address all feedback points
- Maintain natural, spoken delivery style

Generate the refined script with the same section markers.
`;

    const refinedContent = await this.callAI(prompt);
    const segments = this.parseSegments(refinedContent, {
      contentStructure: {
        maxDuration: script.totalDuration,
        openingStyle: '',
        bodyStructure: [],
        closingStyle: '',
      },
    } as CommunicationContext);

    return {
      ...script,
      fullScript: segments.map(s => s.content).join('\n\n'),
      segments,
      totalDuration: segments.reduce((sum, s) => sum + s.duration, 0),
      metadata: this.calculateMetadata(segments),
    };
  }
}

export const scriptGenerationEngine = new ScriptGenerationEngine();
