import {
  PersonalizationStrategy,
  PersonalizationElement,
  PersonalizationElementType,
  DataPoint,
  SocialProofElement,
  VisualCustomization,
  RecipientProfile,
  CommunicationContext,
} from '../../types';
import { logger } from '../../utils/logger';
import { prisma } from '../../utils/database';

interface SocialProofData {
  caseStudies: any[];
  testimonials: any[];
  stats: any[];
  logos: any[];
}

export class PersonalizationStrategyGenerator {
  /**
   * Generate comprehensive personalization strategy
   */
  async generateStrategy(
    profile: RecipientProfile,
    context: CommunicationContext,
    organizationId: string
  ): Promise<PersonalizationStrategy> {
    // Collect data points
    const dataPoints = this.collectDataPoints(profile);

    // Generate personalization elements
    const elements = this.generatePersonalizationElements(profile, context, dataPoints);

    // Find relevant social proof
    const socialProof = await this.findRelevantSocialProof(profile, organizationId);

    // Generate visual customizations
    const visualCustomizations = this.generateVisualCustomizations(profile, context);

    return {
      recipientId: profile.id,
      elements: elements.sort((a, b) => b.priority - a.priority),
      dataPoints,
      socialProof,
      visualCustomizations,
    };
  }

  /**
   * Collect all available data points for personalization
   */
  private collectDataPoints(profile: RecipientProfile): DataPoint[] {
    const dataPoints: DataPoint[] = [];

    // Basic profile data
    if (profile.firstName) {
      dataPoints.push({
        field: 'firstName',
        value: profile.firstName,
        source: 'profile',
        confidence: 1.0,
      });
    }

    if (profile.lastName) {
      dataPoints.push({
        field: 'lastName',
        value: profile.lastName,
        source: 'profile',
        confidence: 1.0,
      });
    }

    if (profile.company) {
      dataPoints.push({
        field: 'company',
        value: profile.company,
        source: 'profile',
        confidence: 1.0,
      });
    }

    if (profile.jobTitle) {
      dataPoints.push({
        field: 'jobTitle',
        value: profile.jobTitle,
        source: 'profile',
        confidence: 1.0,
      });
    }

    if (profile.industry) {
      dataPoints.push({
        field: 'industry',
        value: profile.industry,
        source: 'profile',
        confidence: 1.0,
      });
    }

    // Custom fields
    if (profile.customFields) {
      for (const [key, value] of Object.entries(profile.customFields)) {
        if (value !== null && value !== undefined && value !== '') {
          dataPoints.push({
            field: key,
            value,
            source: 'custom',
            confidence: 0.9,
          });
        }
      }
    }

    // Derived data points
    if (profile.engagementScore !== undefined) {
      dataPoints.push({
        field: 'engagementScore',
        value: profile.engagementScore,
        source: 'calculated',
        confidence: 0.8,
      });
    }

    // Interaction-based data points
    if (profile.interactionHistory && profile.interactionHistory.length > 0) {
      const lastInteraction = profile.interactionHistory[0];
      dataPoints.push({
        field: 'lastInteractionType',
        value: lastInteraction.type,
        source: 'history',
        confidence: 1.0,
      });

      dataPoints.push({
        field: 'lastInteractionDate',
        value: lastInteraction.date,
        source: 'history',
        confidence: 1.0,
      });
    }

    return dataPoints;
  }

  /**
   * Generate personalization elements based on available data
   */
  private generatePersonalizationElements(
    profile: RecipientProfile,
    context: CommunicationContext,
    dataPoints: DataPoint[]
  ): PersonalizationElement[] {
    const elements: PersonalizationElement[] = [];

    // Name personalization (highest priority)
    if (profile.firstName) {
      elements.push({
        type: 'name_mention',
        content: profile.firstName,
        placement: 'opening',
        priority: 100,
      });
    }

    // Company reference
    if (profile.company) {
      elements.push({
        type: 'company_reference',
        content: this.generateCompanyReference(profile.company, context),
        placement: 'opening',
        priority: 90,
      });
    }

    // Industry insight
    if (profile.industry) {
      const insight = this.generateIndustryInsight(profile.industry, context);
      if (insight) {
        elements.push({
          type: 'industry_insight',
          content: insight,
          placement: 'body',
          priority: 75,
        });
      }
    }

    // Role-specific content
    if (profile.jobTitle) {
      const roleContent = this.generateRoleSpecificContent(profile.jobTitle, context);
      if (roleContent) {
        elements.push({
          type: 'role_specific',
          content: roleContent,
          placement: 'body',
          priority: 70,
        });
      }
    }

    // Interaction reference
    if (profile.interactionHistory && profile.interactionHistory.length > 0) {
      const interactionRef = this.generateInteractionReference(
        profile.interactionHistory,
        context
      );
      if (interactionRef) {
        elements.push({
          type: 'interaction_reference',
          content: interactionRef,
          placement: 'opening',
          priority: 85,
        });
      }
    }

    // Custom field personalizations
    if (profile.customFields) {
      const customElements = this.generateCustomFieldElements(
        profile.customFields,
        context
      );
      elements.push(...customElements);
    }

    // Pain point personalization based on industry/role
    const painPoint = this.identifyPainPoint(profile, context);
    if (painPoint) {
      elements.push({
        type: 'pain_point',
        content: painPoint,
        placement: 'body',
        priority: 80,
      });
    }

    return elements;
  }

  /**
   * Generate company reference based on context
   */
  private generateCompanyReference(company: string, context: CommunicationContext): string {
    switch (context.type) {
      case 'SALES_PROSPECTING':
        return `I've been following ${company}'s growth`;
      case 'POST_DEMO_FOLLOWUP':
        return `for ${company}`;
      case 'CUSTOMER_ONBOARDING':
        return `Welcome to our ${company} partnership`;
      case 'RENEWAL':
        return `${company}'s continued partnership`;
      default:
        return company;
    }
  }

  /**
   * Generate industry-specific insight
   */
  private generateIndustryInsight(
    industry: string,
    context: CommunicationContext
  ): string | null {
    const industryInsights: Record<string, string> = {
      'technology': 'staying ahead in a rapidly evolving tech landscape',
      'healthcare': 'improving patient outcomes while managing compliance',
      'finance': 'balancing growth with regulatory requirements',
      'retail': 'creating seamless omnichannel customer experiences',
      'manufacturing': 'optimizing operations and supply chain efficiency',
      'education': 'enhancing learning outcomes and engagement',
      'real estate': 'standing out in a competitive property market',
    };

    const industryLower = industry.toLowerCase();
    for (const [key, insight] of Object.entries(industryInsights)) {
      if (industryLower.includes(key)) {
        return insight;
      }
    }

    return null;
  }

  /**
   * Generate role-specific content
   */
  private generateRoleSpecificContent(
    jobTitle: string,
    context: CommunicationContext
  ): string | null {
    const titleLower = jobTitle.toLowerCase();

    if (titleLower.includes('ceo') || titleLower.includes('founder')) {
      return 'strategic impact and ROI';
    }

    if (titleLower.includes('vp') || titleLower.includes('director')) {
      return 'team efficiency and measurable outcomes';
    }

    if (titleLower.includes('manager')) {
      return 'streamlining workflows and empowering your team';
    }

    if (titleLower.includes('engineer') || titleLower.includes('developer')) {
      return 'technical capabilities and integration options';
    }

    if (titleLower.includes('marketing')) {
      return 'driving engagement and conversion metrics';
    }

    if (titleLower.includes('sales')) {
      return 'accelerating pipeline and improving close rates';
    }

    return null;
  }

  /**
   * Generate reference to previous interactions
   */
  private generateInteractionReference(
    history: any[],
    context: CommunicationContext
  ): string | null {
    if (history.length === 0) return null;

    const recent = history[0];
    const daysSince = Math.floor(
      (Date.now() - new Date(recent.date).getTime()) / (1000 * 60 * 60 * 24)
    );

    switch (recent.type) {
      case 'video_viewed':
        if (daysSince < 7) {
          return 'following up on the video I shared';
        }
        break;
      case 'cta_clicked':
        return 'I noticed you were interested in learning more';
      case 'meeting':
        if (daysSince < 30) {
          return `since our conversation ${daysSince === 0 ? 'today' : `${daysSince} days ago`}`;
        }
        break;
      case 'demo':
        return 'following our recent demonstration';
    }

    return null;
  }

  /**
   * Generate elements from custom fields
   */
  private generateCustomFieldElements(
    customFields: Record<string, any>,
    context: CommunicationContext
  ): PersonalizationElement[] {
    const elements: PersonalizationElement[] = [];

    // Handle common custom fields
    if (customFields.recentNews) {
      elements.push({
        type: 'custom_field',
        content: `I saw the news about ${customFields.recentNews}`,
        placement: 'opening',
        priority: 85,
      });
    }

    if (customFields.mutualConnection) {
      elements.push({
        type: 'custom_field',
        content: `${customFields.mutualConnection} suggested I reach out`,
        placement: 'opening',
        priority: 95,
      });
    }

    if (customFields.specificChallenge) {
      elements.push({
        type: 'pain_point',
        content: customFields.specificChallenge,
        placement: 'body',
        priority: 88,
      });
    }

    return elements;
  }

  /**
   * Identify relevant pain point
   */
  private identifyPainPoint(
    profile: RecipientProfile,
    context: CommunicationContext
  ): string | null {
    // Check custom fields first
    if (profile.customFields?.painPoint) {
      return profile.customFields.painPoint;
    }

    // Industry-based pain points
    if (profile.industry) {
      const industryPains: Record<string, string> = {
        'technology': 'scaling personalized communication as you grow',
        'healthcare': 'maintaining personal touch with compliance requirements',
        'finance': 'differentiating in a commoditized market',
        'retail': 'creating memorable customer experiences at scale',
        'saas': 'reducing churn and improving customer activation',
      };

      const industryLower = profile.industry.toLowerCase();
      for (const [key, pain] of Object.entries(industryPains)) {
        if (industryLower.includes(key)) {
          return pain;
        }
      }
    }

    return null;
  }

  /**
   * Find relevant social proof for recipient
   */
  private async findRelevantSocialProof(
    profile: RecipientProfile,
    organizationId: string
  ): Promise<SocialProofElement[]> {
    const socialProof: SocialProofElement[] = [];

    // In a real implementation, this would query a social proof database
    // For now, we'll return industry-relevant examples

    if (profile.industry) {
      socialProof.push({
        type: 'case_study',
        content: `Similar ${profile.industry} companies have seen 3x improvement`,
        relevance: 0.9,
      });
    }

    if (profile.company) {
      // Check for similar company size/type
      socialProof.push({
        type: 'stat',
        content: '87% of teams report improved response rates',
        relevance: 0.8,
      });
    }

    return socialProof;
  }

  /**
   * Generate visual customizations
   */
  private generateVisualCustomizations(
    profile: RecipientProfile,
    context: CommunicationContext
  ): VisualCustomization[] {
    const customizations: VisualCustomization[] = [];

    // Company logo
    if (profile.customFields?.companyLogoUrl) {
      customizations.push({
        type: 'logo',
        content: profile.customFields.companyLogoUrl,
        position: 'top-right',
        timing: { start: 0, end: 10 },
      });
    }

    // Industry-relevant background
    if (profile.industry) {
      customizations.push({
        type: 'background',
        content: `industry_${profile.industry.toLowerCase().replace(/\s+/g, '_')}`,
        position: 'full',
      });
    }

    // Name overlay
    if (profile.firstName && profile.company) {
      customizations.push({
        type: 'text_overlay',
        content: `For ${profile.firstName} at ${profile.company}`,
        position: 'bottom-center',
        timing: { start: 0, end: 5 },
      });
    }

    return customizations;
  }

  /**
   * Validate strategy completeness
   */
  validateStrategy(strategy: PersonalizationStrategy): {
    isValid: boolean;
    warnings: string[];
    score: number;
  } {
    const warnings: string[] = [];
    let score = 0;

    // Check for minimum personalization
    if (strategy.elements.length === 0) {
      warnings.push('No personalization elements - video will be generic');
    } else {
      score += Math.min(strategy.elements.length * 10, 40);
    }

    // Check for name personalization
    const hasName = strategy.elements.some(e => e.type === 'name_mention');
    if (!hasName) {
      warnings.push('Missing recipient name - consider adding for better engagement');
    } else {
      score += 20;
    }

    // Check for company reference
    const hasCompany = strategy.elements.some(e => e.type === 'company_reference');
    if (!hasCompany) {
      warnings.push('No company reference - video may feel less personalized');
    } else {
      score += 15;
    }

    // Check data point confidence
    const lowConfidencePoints = strategy.dataPoints.filter(dp => dp.confidence < 0.7);
    if (lowConfidencePoints.length > 0) {
      warnings.push(
        `${lowConfidencePoints.length} data points have low confidence - verify accuracy`
      );
    } else {
      score += 15;
    }

    // Check for social proof
    if (strategy.socialProof && strategy.socialProof.length > 0) {
      score += 10;
    } else {
      warnings.push('No social proof included - consider adding for credibility');
    }

    return {
      isValid: warnings.length < 3 && score >= 30,
      warnings,
      score: Math.min(100, score),
    };
  }
}

export const personalizationStrategyGenerator = new PersonalizationStrategyGenerator();
