import { Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { videoGenerationQueue } from '../utils/queue';
import { recipientIntelligenceEngine } from '../services/recipient-intelligence/RecipientIntelligenceEngine';
import { communicationContextAnalyzer } from '../services/context-analyzer/CommunicationContextAnalyzer';
import { personalizationStrategyGenerator } from '../services/personalization-strategy/PersonalizationStrategyGenerator';
import { scriptGenerationEngine } from '../services/script-generation/ScriptGenerationEngine';

export const listCampaigns = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = req.organizationId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;
    const type = req.query.type as string;

    const where: any = { organizationId };
    if (status) where.status = status;
    if (type) where.type = type;

    const [campaigns, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          template: { select: { name: true } },
          createdBy: { select: { firstName: true, lastName: true } },
          _count: { select: { recipients: true, videos: true } },
        },
      }),
      prisma.campaign.count({ where }),
    ]);

    res.json({
      success: true,
      data: campaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
      include: {
        template: true,
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        recipients: {
          include: {
            recipient: true,
            video: { select: { id: true, status: true, videoUrl: true } },
          },
        },
      },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    res.json({
      success: true,
      data: campaign,
    });
  } catch (error) {
    next(error);
  }
};

export const createCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = req.organizationId!;
    const userId = req.user!.id;
    const { name, type, description, templateId, personalizationConfig, deliveryConfig } = req.body;

    const campaign = await prisma.campaign.create({
      data: {
        name,
        type,
        description,
        templateId,
        personalizationConfig,
        deliveryConfig,
        organizationId,
        createdById: userId,
      },
      include: {
        template: { select: { name: true } },
      },
    });

    logger.info(`Campaign created: ${campaign.id}`, { userId, organizationId });

    res.status(201).json({
      success: true,
      data: campaign,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;
    const { name, description, personalizationConfig, deliveryConfig, scheduleConfig } = req.body;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    if (!['DRAFT', 'PAUSED'].includes(campaign.status)) {
      throw new AppError('Cannot update campaign in current status', 400);
    }

    const updated = await prisma.campaign.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(personalizationConfig && { personalizationConfig }),
        ...(deliveryConfig && { deliveryConfig }),
        ...(scheduleConfig && { scheduleConfig }),
      },
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    if (!['DRAFT', 'CANCELLED'].includes(campaign.status)) {
      throw new AppError('Cannot delete campaign in current status', 400);
    }

    await prisma.campaign.delete({ where: { id } });

    res.json({
      success: true,
      message: 'Campaign deleted',
    });
  } catch (error) {
    next(error);
  }
};

export const addRecipients = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;
    const { recipientIds } = req.body;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    // Create campaign recipients
    const data = recipientIds.map((recipientId: string) => ({
      campaignId: id,
      recipientId,
    }));

    await prisma.campaignRecipient.createMany({
      data,
      skipDuplicates: true,
    });

    // Update campaign recipient count
    const count = await prisma.campaignRecipient.count({
      where: { campaignId: id },
    });

    await prisma.campaign.update({
      where: { id },
      data: { totalRecipients: count },
    });

    res.json({
      success: true,
      message: `Added ${recipientIds.length} recipients`,
      totalRecipients: count,
    });
  } catch (error) {
    next(error);
  }
};

export const removeRecipient = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id, recipientId } = req.params;
    const organizationId = req.organizationId!;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    await prisma.campaignRecipient.delete({
      where: {
        campaignId_recipientId: {
          campaignId: id,
          recipientId,
        },
      },
    });

    res.json({
      success: true,
      message: 'Recipient removed',
    });
  } catch (error) {
    next(error);
  }
};

export const generateVideos = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;
    const userId = req.user!.id;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
      include: {
        recipients: {
          where: { status: 'PENDING' },
          include: { recipient: true },
        },
        template: true,
      },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    if (campaign.recipients.length === 0) {
      throw new AppError('No recipients to generate videos for', 400);
    }

    // Update campaign status
    await prisma.campaign.update({
      where: { id },
      data: { status: 'GENERATING', startedAt: new Date() },
    });

    // Queue video generation for each recipient
    for (const cr of campaign.recipients) {
      await videoGenerationQueue.add(
        {
          campaignId: id,
          recipientId: cr.recipientId,
          organizationId,
          userId,
        },
        {
          priority: 1,
          attempts: 3,
        }
      );

      // Update recipient status
      await prisma.campaignRecipient.update({
        where: { id: cr.id },
        data: { status: 'GENERATING' },
      });
    }

    logger.info(`Queued ${campaign.recipients.length} videos for generation`, {
      campaignId: id,
    });

    res.json({
      success: true,
      message: `Queued ${campaign.recipients.length} videos for generation`,
      queued: campaign.recipients.length,
    });
  } catch (error) {
    next(error);
  }
};

export const sendCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;
    const { scheduledTime } = req.body;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    if (campaign.status !== 'READY') {
      throw new AppError('Campaign must be in READY status to send', 400);
    }

    if (scheduledTime) {
      await prisma.campaign.update({
        where: { id },
        data: {
          status: 'SCHEDULED',
          scheduledAt: new Date(scheduledTime),
        },
      });

      res.json({
        success: true,
        message: `Campaign scheduled for ${scheduledTime}`,
      });
    } else {
      await prisma.campaign.update({
        where: { id },
        data: { status: 'SENDING' },
      });

      // In production, trigger delivery queue
      logger.info(`Campaign ${id} sending initiated`);

      res.json({
        success: true,
        message: 'Campaign sending initiated',
      });
    }
  } catch (error) {
    next(error);
  }
};

export const pauseCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    await prisma.campaign.update({
      where: { id },
      data: { status: 'PAUSED' },
    });

    res.json({
      success: true,
      message: 'Campaign paused',
    });
  } catch (error) {
    next(error);
  }
};

export const resumeCampaign = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId, status: 'PAUSED' },
    });

    if (!campaign) {
      throw new AppError('Campaign not found or not paused', 404);
    }

    await prisma.campaign.update({
      where: { id },
      data: { status: 'SENDING' },
    });

    res.json({
      success: true,
      message: 'Campaign resumed',
    });
  } catch (error) {
    next(error);
  }
};

export const getCampaignAnalytics = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
      include: {
        videos: {
          select: {
            viewCount: true,
            uniqueViews: true,
            totalWatchTime: true,
            clickCount: true,
            avgWatchPercentage: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    // Calculate aggregate analytics
    const analytics = {
      totalRecipients: campaign.totalRecipients,
      videosGenerated: campaign.videosGenerated,
      videosSent: campaign.videosSent,
      videosViewed: campaign.videosViewed,
      totalWatchTime: campaign.totalWatchTime,
      clickThroughs: campaign.clickThroughs,
      viewRate: campaign.videosSent > 0
        ? (campaign.videosViewed / campaign.videosSent) * 100
        : 0,
      clickRate: campaign.videosViewed > 0
        ? (campaign.clickThroughs / campaign.videosViewed) * 100
        : 0,
      avgWatchTime: campaign.videosViewed > 0
        ? campaign.totalWatchTime / campaign.videosViewed
        : 0,
    };

    res.json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
};

export const previewPersonalization = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;
    const { recipientId } = req.body;

    const campaign = await prisma.campaign.findFirst({
      where: { id, organizationId },
      include: { template: true },
    });

    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }

    // Build recipient profile
    const profile = await recipientIntelligenceEngine.buildRecipientProfile(recipientId);

    // Analyze context
    const context = communicationContextAnalyzer.analyzeContext({
      type: campaign.type as any,
      customizations: campaign.personalizationConfig as any,
    });

    // Generate strategy
    const strategy = await personalizationStrategyGenerator.generateStrategy(
      profile,
      context,
      organizationId
    );

    // Generate preview script
    const script = await scriptGenerationEngine.generateScript(
      profile,
      context,
      strategy,
      campaign.template?.scriptTemplate
    );

    res.json({
      success: true,
      data: {
        profile,
        context,
        strategy,
        script: {
          fullScript: script.fullScript,
          duration: script.totalDuration,
          metadata: script.metadata,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
