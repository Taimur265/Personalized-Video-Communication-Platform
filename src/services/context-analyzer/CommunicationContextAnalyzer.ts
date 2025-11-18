import {
  CommunicationContext,
  CommunicationTypeEnum,
  ToneType,
  UrgencyLevel,
  PersonalityStyle,
  ContentStructure,
  CallToAction,
  RecipientProfile,
} from '../../types';
import { logger } from '../../utils/logger';

interface ContextConfig {
  type: CommunicationTypeEnum;
  customizations?: Partial<CommunicationContext>;
}

export class CommunicationContextAnalyzer {
  // Default context configurations for each communication type
  private readonly contextConfigs: Record<CommunicationTypeEnum, Omit<CommunicationContext, 'type'>> = {
    SALES_PROSPECTING: {
      purpose: 'Generate interest and secure a meeting',
      tone: 'professional',
      urgency: 'medium',
      personalityStyle: 'enthusiastic',
      contentStructure: {
        openingStyle: 'attention_grabbing',
        bodyStructure: ['pain_point', 'solution_teaser', 'social_proof'],
        closingStyle: 'clear_cta',
        maxDuration: 60,
      },
      callToAction: {
        primary: 'Schedule a meeting',
        secondary: 'Learn more',
        urgency: 'This week',
      },
    },
    POST_DEMO_FOLLOWUP: {
      purpose: 'Reinforce demo value and advance deal',
      tone: 'friendly',
      urgency: 'high',
      personalityStyle: 'enthusiastic',
      contentStructure: {
        openingStyle: 'appreciation',
        bodyStructure: ['demo_recap', 'key_benefits', 'address_concerns', 'next_steps'],
        closingStyle: 'momentum_building',
        maxDuration: 90,
      },
      callToAction: {
        primary: 'Review proposal',
        secondary: 'Schedule follow-up',
        urgency: 'Within 48 hours',
      },
    },
    PROPOSAL_DELIVERY: {
      purpose: 'Present proposal and drive decision',
      tone: 'professional',
      urgency: 'high',
      personalityStyle: 'authoritative',
      contentStructure: {
        openingStyle: 'value_summary',
        bodyStructure: ['proposal_highlights', 'roi_summary', 'timeline', 'terms_overview'],
        closingStyle: 'decision_facilitation',
        maxDuration: 120,
      },
      callToAction: {
        primary: 'Approve proposal',
        secondary: 'Schedule discussion',
        urgency: 'Decision deadline',
      },
    },
    CUSTOMER_ONBOARDING: {
      purpose: 'Welcome and set up for success',
      tone: 'friendly',
      urgency: 'medium',
      personalityStyle: 'empathetic',
      contentStructure: {
        openingStyle: 'warm_welcome',
        bodyStructure: ['team_intro', 'next_steps', 'resources', 'support_info'],
        closingStyle: 'supportive',
        maxDuration: 90,
      },
      callToAction: {
        primary: 'Complete setup',
        secondary: 'Book kickoff call',
      },
    },
    HEALTH_CHECK: {
      purpose: 'Assess satisfaction and provide support',
      tone: 'friendly',
      urgency: 'medium',
      personalityStyle: 'empathetic',
      contentStructure: {
        openingStyle: 'check_in',
        bodyStructure: ['usage_acknowledgment', 'value_reminder', 'support_offer', 'feedback_request'],
        closingStyle: 'supportive',
        maxDuration: 60,
      },
      callToAction: {
        primary: 'Schedule review',
        secondary: 'Share feedback',
      },
    },
    RENEWAL: {
      purpose: 'Secure renewal and expand relationship',
      tone: 'professional',
      urgency: 'high',
      personalityStyle: 'authoritative',
      contentStructure: {
        openingStyle: 'appreciation',
        bodyStructure: ['value_delivered', 'usage_highlights', 'renewal_terms', 'expansion_opportunity'],
        closingStyle: 'momentum_building',
        maxDuration: 90,
      },
      callToAction: {
        primary: 'Confirm renewal',
        secondary: 'Discuss options',
        urgency: 'Before expiration',
      },
    },
    INTERNAL_ANNOUNCEMENT: {
      purpose: 'Inform and align team',
      tone: 'professional',
      urgency: 'medium',
      personalityStyle: 'authoritative',
      contentStructure: {
        openingStyle: 'direct',
        bodyStructure: ['announcement', 'context', 'impact', 'next_steps'],
        closingStyle: 'clear_direction',
        maxDuration: 120,
      },
      callToAction: {
        primary: 'Acknowledge',
        secondary: 'Ask questions',
      },
    },
    EVENT_INVITATION: {
      purpose: 'Drive event registration',
      tone: 'friendly',
      urgency: 'medium',
      personalityStyle: 'enthusiastic',
      contentStructure: {
        openingStyle: 'exciting_hook',
        bodyStructure: ['event_value', 'speakers_topics', 'logistics', 'fomo_element'],
        closingStyle: 'urgency_building',
        maxDuration: 60,
      },
      callToAction: {
        primary: 'Register now',
        secondary: 'Add to calendar',
        urgency: 'Limited spots',
      },
    },
    THANK_YOU: {
      purpose: 'Express gratitude and strengthen relationship',
      tone: 'friendly',
      urgency: 'low',
      personalityStyle: 'empathetic',
      contentStructure: {
        openingStyle: 'genuine_thanks',
        bodyStructure: ['specific_appreciation', 'impact_statement', 'future_commitment'],
        closingStyle: 'warm_close',
        maxDuration: 45,
      },
    },
    CUSTOM: {
      purpose: 'Custom communication',
      tone: 'professional',
      urgency: 'medium',
      personalityStyle: 'authoritative',
      contentStructure: {
        openingStyle: 'direct',
        bodyStructure: ['main_message'],
        closingStyle: 'clear_cta',
        maxDuration: 90,
      },
    },
  };

  /**
   * Analyze and generate communication context
   */
  analyzeContext(config: ContextConfig): CommunicationContext {
    const baseConfig = this.contextConfigs[config.type];

    if (!baseConfig) {
      logger.warn(`Unknown communication type: ${config.type}, using CUSTOM`);
      return {
        type: config.type,
        ...this.contextConfigs.CUSTOM,
        ...config.customizations,
      };
    }

    const context: CommunicationContext = {
      type: config.type,
      ...baseConfig,
      ...config.customizations,
    };

    // Merge nested objects properly
    if (config.customizations?.contentStructure) {
      context.contentStructure = {
        ...baseConfig.contentStructure,
        ...config.customizations.contentStructure,
      };
    }

    if (config.customizations?.callToAction && baseConfig.callToAction) {
      context.callToAction = {
        ...baseConfig.callToAction,
        ...config.customizations.callToAction,
      };
    }

    return context;
  }

  /**
   * Adapt context based on recipient profile
   */
  adaptContextForRecipient(
    context: CommunicationContext,
    profile: RecipientProfile
  ): CommunicationContext {
    const adaptedContext = { ...context };

    // Adapt tone based on industry
    if (profile.industry) {
      adaptedContext.tone = this.getIndustryTone(profile.industry, context.tone);
    }

    // Adapt personality style based on role
    if (profile.jobTitle) {
      adaptedContext.personalityStyle = this.getRolePersonality(
        profile.jobTitle,
        context.personalityStyle
      );
    }

    // Adjust urgency based on engagement
    if (profile.engagementScore !== undefined) {
      adaptedContext.urgency = this.adjustUrgencyForEngagement(
        profile.engagementScore,
        context.urgency
      );
    }

    // Adjust duration based on engagement patterns
    if (profile.interactionHistory && profile.interactionHistory.length > 0) {
      const avgWatchTime = this.calculateAvgWatchTime(profile.interactionHistory);
      if (avgWatchTime > 0) {
        adaptedContext.contentStructure = {
          ...adaptedContext.contentStructure,
          maxDuration: Math.min(
            adaptedContext.contentStructure.maxDuration,
            Math.ceil(avgWatchTime * 1.2)
          ),
        };
      }
    }

    return adaptedContext;
  }

  /**
   * Get appropriate tone for industry
   */
  private getIndustryTone(industry: string, defaultTone: ToneType): ToneType {
    const industryLower = industry.toLowerCase();

    // More formal industries
    if (
      industryLower.includes('finance') ||
      industryLower.includes('legal') ||
      industryLower.includes('government') ||
      industryLower.includes('healthcare')
    ) {
      return defaultTone === 'casual' ? 'professional' : defaultTone;
    }

    // More casual industries
    if (
      industryLower.includes('tech') ||
      industryLower.includes('startup') ||
      industryLower.includes('creative') ||
      industryLower.includes('media')
    ) {
      return defaultTone === 'formal' ? 'professional' : defaultTone;
    }

    return defaultTone;
  }

  /**
   * Get personality style based on role
   */
  private getRolePersonality(
    jobTitle: string,
    defaultStyle: PersonalityStyle
  ): PersonalityStyle {
    const titleLower = jobTitle.toLowerCase();

    // Executives prefer authoritative, data-driven communication
    if (
      titleLower.includes('ceo') ||
      titleLower.includes('cfo') ||
      titleLower.includes('cto') ||
      titleLower.includes('president')
    ) {
      return 'authoritative';
    }

    // Technical roles prefer analytical communication
    if (
      titleLower.includes('engineer') ||
      titleLower.includes('developer') ||
      titleLower.includes('architect') ||
      titleLower.includes('analyst')
    ) {
      return 'analytical';
    }

    // Customer-facing roles respond to empathetic communication
    if (
      titleLower.includes('success') ||
      titleLower.includes('support') ||
      titleLower.includes('service')
    ) {
      return 'empathetic';
    }

    return defaultStyle;
  }

  /**
   * Adjust urgency based on engagement score
   */
  private adjustUrgencyForEngagement(
    engagementScore: number,
    defaultUrgency: UrgencyLevel
  ): UrgencyLevel {
    // High engagement - can use higher urgency
    if (engagementScore > 80) {
      if (defaultUrgency === 'low') return 'medium';
      return defaultUrgency;
    }

    // Low engagement - reduce urgency to avoid overwhelming
    if (engagementScore < 30) {
      if (defaultUrgency === 'critical') return 'high';
      if (defaultUrgency === 'high') return 'medium';
      return defaultUrgency;
    }

    return defaultUrgency;
  }

  /**
   * Calculate average watch time from interaction history
   */
  private calculateAvgWatchTime(interactions: any[]): number {
    const watchEvents = interactions.filter(
      i => i.type === 'video_viewed' && i.details?.watchTime
    );

    if (watchEvents.length === 0) return 0;

    const totalTime = watchEvents.reduce(
      (sum, e) => sum + (e.details.watchTime || 0),
      0
    );

    return totalTime / watchEvents.length;
  }

  /**
   * Get content guidelines for context
   */
  getContentGuidelines(context: CommunicationContext): string[] {
    const guidelines: string[] = [];

    // Tone guidelines
    switch (context.tone) {
      case 'formal':
        guidelines.push('Use formal language and titles');
        guidelines.push('Avoid contractions and colloquialisms');
        break;
      case 'professional':
        guidelines.push('Balance professionalism with approachability');
        guidelines.push('Use clear, direct language');
        break;
      case 'friendly':
        guidelines.push('Use warm, conversational language');
        guidelines.push('Include personal touches where appropriate');
        break;
      case 'casual':
        guidelines.push('Use relaxed, conversational tone');
        guidelines.push('Feel free to use contractions');
        break;
      case 'urgent':
        guidelines.push('Get to the point quickly');
        guidelines.push('Emphasize time-sensitivity');
        break;
    }

    // Personality guidelines
    switch (context.personalityStyle) {
      case 'enthusiastic':
        guidelines.push('Show genuine excitement about value delivery');
        guidelines.push('Use energetic language');
        break;
      case 'authoritative':
        guidelines.push('Lead with expertise and credibility');
        guidelines.push('Use data and evidence to support points');
        break;
      case 'empathetic':
        guidelines.push('Acknowledge recipient\'s situation');
        guidelines.push('Focus on their needs and concerns');
        break;
      case 'analytical':
        guidelines.push('Provide detailed information and specifics');
        guidelines.push('Use logical structure and clear reasoning');
        break;
    }

    // Duration guideline
    guidelines.push(
      `Keep video under ${context.contentStructure.maxDuration} seconds`
    );

    return guidelines;
  }
}

export const communicationContextAnalyzer = new CommunicationContextAnalyzer();
