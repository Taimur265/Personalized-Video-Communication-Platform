import { logger } from '../../utils/logger';
import { prisma } from '../../utils/database';
import { DeliveryConfig, DeliveryResult, RecipientProfile } from '../../types';
import nodemailer from 'nodemailer';
import { config } from '../../config';

interface SendTimeOptimization {
  recommendedTime: Date;
  confidence: number;
  reasoning: string;
  alternatives: Date[];
}

interface SubjectLineOptimization {
  recommended: string;
  alternatives: string[];
  predictedOpenRate: number;
}

interface DeliveryAnalytics {
  sent: number;
  delivered: number;
  bounced: number;
  opened: number;
  clicked: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
}

export class DeliveryOptimizationEngine {
  private emailTransporter: nodemailer.Transporter;

  constructor() {
    this.emailTransporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }

  /**
   * Optimize send time for recipient
   */
  async optimizeSendTime(
    profile: RecipientProfile,
    communicationType: string
  ): Promise<SendTimeOptimization> {
    // Get recipient's timezone
    const timezone = profile.preferences?.preferredContactTime ||
                     this.inferTimezone(profile);

    // Analyze past engagement patterns
    const engagementPatterns = await this.analyzeEngagementPatterns(profile.id);

    // Calculate optimal send time
    const optimalHour = this.calculateOptimalHour(
      engagementPatterns,
      communicationType
    );

    // Generate recommended time
    const now = new Date();
    const recommendedTime = this.getNextOccurrence(optimalHour, timezone);

    // Generate alternatives
    const alternatives = [
      this.getNextOccurrence(optimalHour - 2, timezone),
      this.getNextOccurrence(optimalHour + 2, timezone),
      this.getNextOccurrence(optimalHour, timezone, 1), // Next day
    ].filter(t => t > now);

    return {
      recommendedTime,
      confidence: engagementPatterns.confidence,
      reasoning: this.generateTimeReasoning(optimalHour, engagementPatterns),
      alternatives,
    };
  }

  /**
   * Optimize subject line for engagement
   */
  async optimizeSubjectLine(
    profile: RecipientProfile,
    communicationType: string,
    baseSubject: string
  ): Promise<SubjectLineOptimization> {
    const alternatives: string[] = [];

    // Generate personalized variations
    if (profile.firstName) {
      alternatives.push(`${profile.firstName}, ${baseSubject.toLowerCase()}`);
    }

    if (profile.company) {
      alternatives.push(`${baseSubject} for ${profile.company}`);
    }

    // Add urgency variation
    alternatives.push(`[Video] ${baseSubject}`);

    // Add question variation
    if (!baseSubject.includes('?')) {
      alternatives.push(`${baseSubject}?`);
    }

    // Select recommended based on communication type
    let recommended = baseSubject;
    let predictedOpenRate = 0.25;

    if (communicationType === 'SALES_PROSPECTING') {
      // Personalized subject lines perform better for prospecting
      if (profile.firstName) {
        recommended = `${profile.firstName}, quick video for you`;
        predictedOpenRate = 0.35;
      }
    } else if (communicationType === 'POST_DEMO_FOLLOWUP') {
      recommended = `Following up on our conversation [Video inside]`;
      predictedOpenRate = 0.45;
    } else if (communicationType === 'RENEWAL') {
      recommended = `Your renewal summary - personal video from your team`;
      predictedOpenRate = 0.40;
    }

    return {
      recommended,
      alternatives: alternatives.slice(0, 3),
      predictedOpenRate,
    };
  }

  /**
   * Send personalized video email
   */
  async sendVideoEmail(
    recipientEmail: string,
    deliveryConfig: DeliveryConfig,
    videoUrl: string,
    thumbnailUrl: string
  ): Promise<DeliveryResult> {
    try {
      const emailHtml = this.generateVideoEmailHtml(
        videoUrl,
        thumbnailUrl,
        deliveryConfig
      );

      const result = await this.emailTransporter.sendMail({
        from: config.email.from,
        to: recipientEmail,
        subject: deliveryConfig.subject || 'You have a personalized video message',
        html: emailHtml,
        headers: {
          'X-Video-Campaign': 'personalized-video',
        },
      });

      logger.info(`Email sent successfully to ${recipientEmail}`, {
        messageId: result.messageId,
      });

      return {
        success: true,
        deliveryId: result.messageId,
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error(`Failed to send email to ${recipientEmail}:`, error);

      return {
        success: false,
        timestamp: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Generate HTML email with video player
   */
  private generateVideoEmailHtml(
    videoUrl: string,
    thumbnailUrl: string,
    config: DeliveryConfig
  ): string {
    const ctaUrl = config.callToActionUrl || videoUrl;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Personalized Video Message</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <tr>
      <td style="padding: 20px;">
        <!-- Video Thumbnail with Play Button -->
        <a href="${videoUrl}" style="display: block; text-decoration: none;">
          <div style="position: relative; text-align: center;">
            <img src="${thumbnailUrl}" alt="Click to watch your personalized video"
                 style="width: 100%; max-width: 560px; border-radius: 8px; display: block;">
            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);">
              <div style="width: 80px; height: 80px; background-color: rgba(255,255,255,0.9);
                          border-radius: 50%; display: flex; align-items: center; justify-content: center;">
                <div style="width: 0; height: 0; border-top: 15px solid transparent;
                            border-bottom: 15px solid transparent; border-left: 25px solid #1a73e8; margin-left: 5px;">
                </div>
              </div>
            </div>
          </div>
        </a>

        <!-- CTA Button -->
        <div style="text-align: center; margin-top: 20px;">
          <a href="${ctaUrl}"
             style="display: inline-block; padding: 12px 24px; background-color: #1a73e8;
                    color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">
            Watch Your Video
          </a>
        </div>

        <!-- Preview Text -->
        ${config.previewText ? `
        <p style="color: #666666; font-size: 14px; text-align: center; margin-top: 20px;">
          ${config.previewText}
        </p>
        ` : ''}

        <!-- Footer -->
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eeeeee;
                    text-align: center; font-size: 12px; color: #999999;">
          <p>This personalized video was created just for you.</p>
          ${config.trackingEnabled ? `
          <img src="${videoUrl}/track/open" width="1" height="1" alt="" style="display: none;">
          ` : ''}
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();
  }

  /**
   * Analyze engagement patterns for recipient
   */
  private async analyzeEngagementPatterns(
    recipientId: string
  ): Promise<{
    bestHours: number[];
    bestDays: number[];
    confidence: number;
  }> {
    const recipient = await prisma.recipient.findUnique({
      where: { id: recipientId },
      include: {
        campaignRecipients: {
          where: {
            viewedAt: { not: null },
          },
          select: {
            viewedAt: true,
          },
        },
      },
    });

    if (!recipient || recipient.campaignRecipients.length < 3) {
      // Not enough data, return defaults
      return {
        bestHours: [10, 14], // 10 AM and 2 PM
        bestDays: [2, 3, 4], // Tue, Wed, Thu
        confidence: 0.3,
      };
    }

    // Analyze view times
    const hourCounts: Record<number, number> = {};
    const dayCounts: Record<number, number> = {};

    for (const cr of recipient.campaignRecipients) {
      if (cr.viewedAt) {
        const hour = cr.viewedAt.getHours();
        const day = cr.viewedAt.getDay();

        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        dayCounts[day] = (dayCounts[day] || 0) + 1;
      }
    }

    // Find best hours and days
    const sortedHours = Object.entries(hourCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hour]) => parseInt(hour));

    const sortedDays = Object.entries(dayCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([day]) => parseInt(day));

    return {
      bestHours: sortedHours.length > 0 ? sortedHours : [10, 14],
      bestDays: sortedDays.length > 0 ? sortedDays : [2, 3, 4],
      confidence: Math.min(0.9, 0.3 + recipient.campaignRecipients.length * 0.1),
    };
  }

  /**
   * Calculate optimal hour based on patterns and communication type
   */
  private calculateOptimalHour(
    patterns: { bestHours: number[]; bestDays: number[]; confidence: number },
    communicationType: string
  ): number {
    // Type-specific adjustments
    const typeAdjustments: Record<string, number> = {
      SALES_PROSPECTING: 9, // Morning for prospecting
      POST_DEMO_FOLLOWUP: 10, // Mid-morning after meetings
      CUSTOMER_ONBOARDING: 10, // Business hours start
      HEALTH_CHECK: 14, // Afternoon for check-ins
      RENEWAL: 10, // Important - morning focus
      INTERNAL_ANNOUNCEMENT: 9, // Start of day for announcements
    };

    if (patterns.confidence < 0.5) {
      // Use type-based default if low confidence
      return typeAdjustments[communicationType] || 10;
    }

    // Use best hour from patterns
    return patterns.bestHours[0] || 10;
  }

  /**
   * Get next occurrence of a specific hour
   */
  private getNextOccurrence(
    hour: number,
    timezone: string,
    daysToAdd: number = 0
  ): Date {
    const now = new Date();
    const target = new Date(now);

    target.setHours(hour, 0, 0, 0);
    target.setDate(target.getDate() + daysToAdd);

    // If time has passed today, move to next day
    if (target <= now && daysToAdd === 0) {
      target.setDate(target.getDate() + 1);
    }

    // Skip weekends for business communication
    while (target.getDay() === 0 || target.getDay() === 6) {
      target.setDate(target.getDate() + 1);
    }

    return target;
  }

  /**
   * Infer timezone from profile data
   */
  private inferTimezone(profile: RecipientProfile): string {
    // Check custom fields for timezone
    if (profile.customFields?.timezone) {
      return profile.customFields.timezone;
    }

    // Infer from company location if available
    if (profile.customFields?.location) {
      // Simplified timezone inference
      const location = profile.customFields.location.toLowerCase();
      if (location.includes('new york') || location.includes('east')) {
        return 'America/New_York';
      }
      if (location.includes('los angeles') || location.includes('pacific')) {
        return 'America/Los_Angeles';
      }
      if (location.includes('london') || location.includes('uk')) {
        return 'Europe/London';
      }
    }

    // Default to EST
    return 'America/New_York';
  }

  /**
   * Generate reasoning for recommended time
   */
  private generateTimeReasoning(
    hour: number,
    patterns: { confidence: number }
  ): string {
    if (patterns.confidence > 0.7) {
      return `Based on recipient's historical engagement patterns (${Math.round(patterns.confidence * 100)}% confidence)`;
    }

    if (hour < 12) {
      return 'Morning sends typically see higher open rates for business communication';
    }

    return 'Afternoon timing optimized for review and response';
  }

  /**
   * Track delivery event
   */
  async trackDeliveryEvent(
    videoId: string,
    eventType: 'sent' | 'delivered' | 'bounced' | 'opened' | 'clicked',
    metadata?: Record<string, any>
  ): Promise<void> {
    await prisma.videoEvent.create({
      data: {
        videoId,
        eventType: `delivery_${eventType}`,
        eventData: metadata,
      },
    });

    // Update video delivery status
    if (eventType === 'delivered') {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          deliveryStatus: 'delivered',
          deliveredAt: new Date(),
        },
      });
    }

    logger.debug(`Tracked delivery event: ${eventType} for video ${videoId}`);
  }

  /**
   * Get delivery analytics for campaign
   */
  async getDeliveryAnalytics(campaignId: string): Promise<DeliveryAnalytics> {
    const videos = await prisma.video.findMany({
      where: { campaignId },
      select: {
        deliveryStatus: true,
        viewCount: true,
        clickCount: true,
      },
    });

    const sent = videos.length;
    const delivered = videos.filter(v => v.deliveryStatus === 'delivered').length;
    const bounced = videos.filter(v => v.deliveryStatus === 'bounced').length;
    const opened = videos.filter(v => v.viewCount > 0).length;
    const clicked = videos.filter(v => v.clickCount > 0).length;

    return {
      sent,
      delivered,
      bounced,
      opened,
      clicked,
      deliveryRate: sent > 0 ? delivered / sent : 0,
      openRate: delivered > 0 ? opened / delivered : 0,
      clickRate: opened > 0 ? clicked / opened : 0,
    };
  }

  /**
   * Schedule video delivery
   */
  async scheduleDelivery(
    videoId: string,
    deliveryConfig: DeliveryConfig
  ): Promise<void> {
    // In production, this would add to a scheduled job queue
    logger.info(`Scheduled delivery for video ${videoId}`, {
      scheduledTime: deliveryConfig.scheduledTime,
      method: deliveryConfig.method,
    });
  }

  /**
   * Retry failed delivery
   */
  async retryDelivery(
    videoId: string,
    maxRetries: number = 3
  ): Promise<DeliveryResult> {
    const video = await prisma.video.findUnique({
      where: { id: videoId },
      include: { recipient: true },
    });

    if (!video) {
      return {
        success: false,
        timestamp: new Date(),
        error: 'Video not found',
      };
    }

    // Check retry count
    const retryCount = video.retryCount || 0;
    if (retryCount >= maxRetries) {
      return {
        success: false,
        timestamp: new Date(),
        error: `Max retries (${maxRetries}) exceeded`,
      };
    }

    // Update retry count
    await prisma.video.update({
      where: { id: videoId },
      data: { retryCount: retryCount + 1 },
    });

    // Attempt delivery again
    // In production, this would re-queue the delivery job
    logger.info(`Retrying delivery for video ${videoId}`, {
      attempt: retryCount + 1,
    });

    return {
      success: true,
      timestamp: new Date(),
    };
  }
}

export const deliveryOptimizationEngine = new DeliveryOptimizationEngine();
