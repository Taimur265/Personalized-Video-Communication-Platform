import { prisma } from '../../utils/database';
import { logger } from '../../utils/logger';
import {
  RecipientProfile,
  ContextualInsight,
  InteractionEvent,
} from '../../types';

export class RecipientIntelligenceEngine {
  /**
   * Build comprehensive profile for a recipient
   */
  async buildRecipientProfile(recipientId: string): Promise<RecipientProfile> {
    const recipient = await prisma.recipient.findUnique({
      where: { id: recipientId },
      include: {
        campaignRecipients: {
          include: {
            campaign: true,
            video: {
              include: {
                videoEvents: true,
              },
            },
          },
        },
      },
    });

    if (!recipient) {
      throw new Error(`Recipient not found: ${recipientId}`);
    }

    // Parse interaction history
    const interactionHistory = this.parseInteractionHistory(recipient);

    // Generate contextual insights
    const contextualInsights = await this.generateContextualInsights(recipient);

    // Calculate engagement score
    const engagementScore = this.calculateEngagementScore(recipient);

    return {
      id: recipient.id,
      email: recipient.email,
      firstName: recipient.firstName || undefined,
      lastName: recipient.lastName || undefined,
      company: recipient.company || undefined,
      jobTitle: recipient.jobTitle || undefined,
      industry: recipient.industry || undefined,
      customFields: recipient.customFields as Record<string, any> || undefined,
      interactionHistory,
      preferences: recipient.preferences as any || undefined,
      engagementScore,
      contextualInsights,
    };
  }

  /**
   * Parse interaction history from campaign data
   */
  private parseInteractionHistory(recipient: any): InteractionEvent[] {
    const events: InteractionEvent[] = [];

    // Add campaign interactions
    for (const cr of recipient.campaignRecipients || []) {
      if (cr.sentAt) {
        events.push({
          type: 'video_sent',
          date: cr.sentAt,
          details: {
            campaignId: cr.campaignId,
            campaignType: cr.campaign?.type,
          },
        });
      }

      if (cr.viewedAt) {
        events.push({
          type: 'video_viewed',
          date: cr.viewedAt,
          details: {
            campaignId: cr.campaignId,
            videoId: cr.videoId,
          },
        });
      }

      if (cr.clickedAt) {
        events.push({
          type: 'cta_clicked',
          date: cr.clickedAt,
          details: {
            campaignId: cr.campaignId,
            videoId: cr.videoId,
          },
        });
      }

      // Add video events
      if (cr.video?.videoEvents) {
        for (const event of cr.video.videoEvents) {
          events.push({
            type: event.eventType,
            date: event.timestamp,
            details: event.eventData as Record<string, any>,
          });
        }
      }
    }

    // Parse stored interaction history
    const storedHistory = recipient.interactionHistory as any[];
    if (Array.isArray(storedHistory)) {
      for (const event of storedHistory) {
        events.push({
          type: event.type,
          date: new Date(event.date),
          details: event.details,
          sentiment: event.sentiment,
        });
      }
    }

    // Sort by date descending
    return events.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  /**
   * Generate contextual insights based on recipient data
   */
  private async generateContextualInsights(recipient: any): Promise<ContextualInsight[]> {
    const insights: ContextualInsight[] = [];

    // Industry insight
    if (recipient.industry) {
      insights.push({
        type: 'industry',
        content: `Works in ${recipient.industry} industry`,
        relevance: 0.8,
        source: 'profile',
      });
    }

    // Role-based insight
    if (recipient.jobTitle) {
      const roleInsight = this.getRoleInsight(recipient.jobTitle);
      if (roleInsight) {
        insights.push(roleInsight);
      }
    }

    // Company size insight (if available in custom fields)
    const customFields = recipient.customFields as Record<string, any>;
    if (customFields?.companySize) {
      insights.push({
        type: 'company_size',
        content: `Company size: ${customFields.companySize}`,
        relevance: 0.7,
        source: 'custom_field',
      });
    }

    // Engagement pattern insight
    const engagementInsight = this.getEngagementPatternInsight(recipient);
    if (engagementInsight) {
      insights.push(engagementInsight);
    }

    // Recent activity insight
    if (recipient.lastContactedAt) {
      const daysSinceContact = Math.floor(
        (Date.now() - recipient.lastContactedAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      insights.push({
        type: 'recency',
        content: `Last contacted ${daysSinceContact} days ago`,
        relevance: daysSinceContact < 30 ? 0.9 : 0.5,
        source: 'activity',
      });
    }

    return insights.sort((a, b) => b.relevance - a.relevance);
  }

  /**
   * Get role-specific insight based on job title
   */
  private getRoleInsight(jobTitle: string): ContextualInsight | null {
    const title = jobTitle.toLowerCase();

    if (title.includes('ceo') || title.includes('founder') || title.includes('president')) {
      return {
        type: 'role',
        content: 'Executive-level decision maker focused on strategic outcomes',
        relevance: 0.9,
        source: 'role_analysis',
      };
    }

    if (title.includes('vp') || title.includes('director')) {
      return {
        type: 'role',
        content: 'Senior leader interested in ROI and team efficiency',
        relevance: 0.85,
        source: 'role_analysis',
      };
    }

    if (title.includes('manager')) {
      return {
        type: 'role',
        content: 'Manager focused on operational execution and team performance',
        relevance: 0.8,
        source: 'role_analysis',
      };
    }

    if (title.includes('engineer') || title.includes('developer')) {
      return {
        type: 'role',
        content: 'Technical role interested in implementation details and capabilities',
        relevance: 0.8,
        source: 'role_analysis',
      };
    }

    return null;
  }

  /**
   * Analyze engagement patterns
   */
  private getEngagementPatternInsight(recipient: any): ContextualInsight | null {
    const campaignRecipients = recipient.campaignRecipients || [];

    if (campaignRecipients.length === 0) {
      return {
        type: 'engagement',
        content: 'New contact - no previous video engagement',
        relevance: 0.6,
        source: 'engagement_analysis',
      };
    }

    const viewed = campaignRecipients.filter((cr: any) => cr.viewedAt).length;
    const clicked = campaignRecipients.filter((cr: any) => cr.clickedAt).length;
    const total = campaignRecipients.length;

    const viewRate = viewed / total;
    const clickRate = clicked / total;

    if (viewRate > 0.8 && clickRate > 0.5) {
      return {
        type: 'engagement',
        content: 'Highly engaged - consistently views and clicks on videos',
        relevance: 0.95,
        source: 'engagement_analysis',
      };
    }

    if (viewRate > 0.5) {
      return {
        type: 'engagement',
        content: 'Moderately engaged - opens most videos',
        relevance: 0.7,
        source: 'engagement_analysis',
      };
    }

    return {
      type: 'engagement',
      content: 'Low engagement - may need different approach',
      relevance: 0.6,
      source: 'engagement_analysis',
    };
  }

  /**
   * Calculate overall engagement score (0-100)
   */
  private calculateEngagementScore(recipient: any): number {
    let score = 50; // Base score

    const campaignRecipients = recipient.campaignRecipients || [];

    if (campaignRecipients.length === 0) {
      return score;
    }

    // View rate impact
    const viewed = campaignRecipients.filter((cr: any) => cr.viewedAt).length;
    const viewRate = viewed / campaignRecipients.length;
    score += viewRate * 20;

    // Click rate impact
    const clicked = campaignRecipients.filter((cr: any) => cr.clickedAt).length;
    const clickRate = clicked / campaignRecipients.length;
    score += clickRate * 20;

    // Recency impact
    if (recipient.lastContactedAt) {
      const daysSinceContact = Math.floor(
        (Date.now() - recipient.lastContactedAt.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceContact < 7) score += 10;
      else if (daysSinceContact < 30) score += 5;
      else if (daysSinceContact > 90) score -= 10;
    }

    return Math.min(100, Math.max(0, Math.round(score)));
  }

  /**
   * Enrich recipient data from external sources
   */
  async enrichRecipientData(recipientId: string, sources: string[]): Promise<void> {
    const recipient = await prisma.recipient.findUnique({
      where: { id: recipientId },
    });

    if (!recipient) {
      throw new Error(`Recipient not found: ${recipientId}`);
    }

    const enrichedData: Record<string, any> = {};

    for (const source of sources) {
      try {
        const data = await this.fetchFromSource(source, recipient);
        Object.assign(enrichedData, data);
      } catch (error) {
        logger.warn(`Failed to enrich from ${source}:`, error);
      }
    }

    // Update recipient with enriched data
    const currentCustomFields = (recipient.customFields as Record<string, any>) || {};
    await prisma.recipient.update({
      where: { id: recipientId },
      data: {
        customFields: {
          ...currentCustomFields,
          ...enrichedData,
          enrichedAt: new Date().toISOString(),
        },
      },
    });

    logger.info(`Enriched recipient ${recipientId} with data from ${sources.join(', ')}`);
  }

  /**
   * Fetch data from external source (placeholder for integrations)
   */
  private async fetchFromSource(source: string, recipient: any): Promise<Record<string, any>> {
    // This would integrate with various data enrichment services
    // For now, return empty object
    logger.debug(`Fetching data from ${source} for ${recipient.email}`);
    return {};
  }

  /**
   * Segment recipients based on criteria
   */
  async segmentRecipients(
    organizationId: string,
    criteria: Record<string, any>
  ): Promise<string[]> {
    const where: any = { organizationId };

    // Apply criteria filters
    if (criteria.industry) {
      where.industry = criteria.industry;
    }

    if (criteria.minEngagementScore) {
      where.engagementScore = { gte: criteria.minEngagementScore };
    }

    if (criteria.hasConsent !== undefined) {
      where.hasConsent = criteria.hasConsent;
    }

    if (criteria.notContactedInDays) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - criteria.notContactedInDays);
      where.OR = [
        { lastContactedAt: { lt: cutoffDate } },
        { lastContactedAt: null },
      ];
    }

    const recipients = await prisma.recipient.findMany({
      where,
      select: { id: true },
    });

    return recipients.map(r => r.id);
  }
}

export const recipientIntelligenceEngine = new RecipientIntelligenceEngine();
