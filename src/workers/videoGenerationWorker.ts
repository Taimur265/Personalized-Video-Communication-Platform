import { videoGenerationQueue } from '../utils/queue';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { recipientIntelligenceEngine } from '../services/recipient-intelligence/RecipientIntelligenceEngine';
import { communicationContextAnalyzer } from '../services/context-analyzer/CommunicationContextAnalyzer';
import { personalizationStrategyGenerator } from '../services/personalization-strategy/PersonalizationStrategyGenerator';
import { scriptGenerationEngine } from '../services/script-generation/ScriptGenerationEngine';
import { visualPersonalizationController } from '../services/visual-personalization/VisualPersonalizationController';
import { avatarPresenterSystem } from '../services/avatar-presenter/AvatarPresenterSystem';
import { brandComplianceSystem } from '../services/brand-compliance/BrandComplianceSystem';
import { deliveryOptimizationEngine } from '../services/delivery-optimization/DeliveryOptimizationEngine';

interface VideoGenerationJob {
  campaignId: string;
  recipientId: string;
  organizationId: string;
  userId: string;
  videoId?: string;
}

// Process video generation jobs
videoGenerationQueue.process(async (job) => {
  const { campaignId, recipientId, organizationId, userId, videoId } = job.data as VideoGenerationJob;

  logger.info(`Processing video generation job ${job.id}`, { campaignId, recipientId });

  try {
    // Get campaign and template
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: { template: true },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    // Create or update video record
    let video;
    if (videoId) {
      video = await prisma.video.update({
        where: { id: videoId },
        data: {
          status: 'GENERATING_SCRIPT',
          processingStartedAt: new Date(),
          errorMessage: null,
        },
      });
    } else {
      video = await prisma.video.create({
        data: {
          organizationId,
          campaignId,
          recipientId,
          createdById: userId,
          status: 'GENERATING_SCRIPT',
          processingStartedAt: new Date(),
        },
      });

      // Link video to campaign recipient
      await prisma.campaignRecipient.updateMany({
        where: { campaignId, recipientId },
        data: { videoId: video.id, status: 'GENERATING' },
      });
    }

    // Step 1: Build recipient profile
    job.progress(10);
    const profile = await recipientIntelligenceEngine.buildRecipientProfile(recipientId);

    // Step 2: Analyze communication context
    job.progress(20);
    const context = communicationContextAnalyzer.analyzeContext({
      type: campaign.type as any,
      customizations: campaign.personalizationConfig as any,
    });

    // Adapt context for recipient
    const adaptedContext = communicationContextAnalyzer.adaptContextForRecipient(context, profile);

    // Step 3: Generate personalization strategy
    job.progress(30);
    const strategy = await personalizationStrategyGenerator.generateStrategy(
      profile,
      adaptedContext,
      organizationId
    );

    // Validate strategy
    const strategyValidation = personalizationStrategyGenerator.validateStrategy(strategy);
    if (!strategyValidation.isValid) {
      logger.warn(`Strategy validation warnings for video ${video.id}:`, strategyValidation.warnings);
    }

    // Step 4: Generate script
    job.progress(40);
    await prisma.video.update({
      where: { id: video.id },
      data: { status: 'GENERATING_SCRIPT' },
    });

    const script = await scriptGenerationEngine.generateScript(
      profile,
      adaptedContext,
      strategy,
      campaign.template?.scriptTemplate
    );

    // Step 5: Check compliance
    job.progress(50);
    const complianceResult = await brandComplianceSystem.checkCompliance(
      script,
      organizationId,
      campaign.type
    );

    if (!complianceResult.passed) {
      await prisma.video.update({
        where: { id: video.id },
        data: {
          complianceStatus: 'FLAGGED',
          complianceNotes: complianceResult.violations.map(v => v.message).join('; '),
        },
      });
      logger.warn(`Compliance issues for video ${video.id}:`, complianceResult.violations);
    }

    // Step 6: Generate brand config and visual config
    job.progress(60);
    const brandConfig = await brandComplianceSystem.generateBrandConfig(organizationId);
    const visualConfig = visualPersonalizationController.generateVisualConfig(
      script,
      strategy.visualCustomizations,
      brandConfig
    );

    // Step 7: Select presenter and generate audio
    job.progress(70);
    await prisma.video.update({
      where: { id: video.id },
      data: { status: 'GENERATING_AUDIO' },
    });

    const avatar = avatarPresenterSystem.selectOptimalAvatar(campaign.type, adaptedContext.tone);
    const voice = avatarPresenterSystem.selectOptimalVoice(avatar.id, adaptedContext.personalityStyle);

    const audioResult = await avatarPresenterSystem.generateAudio(
      script.fullScript,
      voice.id
    );

    // Step 8: Build visual timeline
    job.progress(80);
    await prisma.video.update({
      where: { id: video.id },
      data: { status: 'GENERATING_VIDEO' },
    });

    const visualTimeline = visualPersonalizationController.buildVisualTimeline(
      script,
      visualConfig,
      brandConfig
    );

    // Step 9: Generate video (placeholder - in production would call video rendering service)
    job.progress(90);
    await prisma.video.update({
      where: { id: video.id },
      data: { status: 'PROCESSING' },
    });

    // Simulate video generation
    const videoUrl = `/generated-videos/${video.id}.mp4`;
    const thumbnailConfig = visualPersonalizationController.generateThumbnailConfig(
      script,
      visualConfig,
      profile
    );
    const thumbnailUrl = `/thumbnails/${video.id}.jpg`;

    // Step 10: Update video record with results
    job.progress(100);
    await prisma.video.update({
      where: { id: video.id },
      data: {
        status: 'COMPLETED',
        personalizedScript: script.fullScript,
        audioUrl: audioResult.audioUrl,
        videoUrl,
        thumbnailUrl,
        duration: script.totalDuration,
        presenterType: 'AI_AVATAR',
        presenterId: avatar.id,
        personalizationData: strategy as any,
        visualCustomizations: visualConfig as any,
        qualityScore: complianceResult.score,
        complianceStatus: complianceResult.passed ? 'APPROVED' : 'FLAGGED',
        processingCompletedAt: new Date(),
      },
    });

    // Update campaign recipient status
    await prisma.campaignRecipient.updateMany({
      where: { videoId: video.id },
      data: { status: 'GENERATED' },
    });

    // Update campaign stats
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { videosGenerated: { increment: 1 } },
    });

    // Update organization video usage
    await prisma.organization.update({
      where: { id: organizationId },
      data: { videosUsed: { increment: 1 } },
    });

    logger.info(`Video generation completed for ${video.id}`);

    return { videoId: video.id, status: 'completed' };
  } catch (error) {
    logger.error(`Video generation failed for job ${job.id}:`, error);

    // Update video status to failed
    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }

    // Update campaign recipient status
    await prisma.campaignRecipient.updateMany({
      where: { campaignId, recipientId },
      data: { status: 'FAILED', errorMessage: error instanceof Error ? error.message : 'Unknown error' },
    });

    throw error;
  }
});

// Handle completed jobs
videoGenerationQueue.on('completed', async (job, result) => {
  logger.info(`Job ${job.id} completed`, result);

  // Check if all videos for campaign are generated
  const { campaignId } = job.data as VideoGenerationJob;

  const pendingCount = await prisma.campaignRecipient.count({
    where: {
      campaignId,
      status: { in: ['PENDING', 'GENERATING'] },
    },
  });

  if (pendingCount === 0) {
    // All videos generated, update campaign status
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'READY' },
    });

    logger.info(`Campaign ${campaignId} ready for sending`);
  }
});

// Handle failed jobs
videoGenerationQueue.on('failed', (job, err) => {
  logger.error(`Job ${job.id} failed:`, err);
});

logger.info('Video generation worker started');

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Shutting down video generation worker');
  await videoGenerationQueue.close();
  process.exit(0);
});
