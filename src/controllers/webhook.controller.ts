import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';

export const emailDelivery = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, messageId, timestamp } = req.body;

    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          deliveryStatus: 'delivered',
          deliveredAt: new Date(timestamp || Date.now()),
        },
      });

      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'email_delivered',
          eventData: { messageId },
        },
      });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Email delivery webhook error:', error);
    res.status(200).json({ success: false }); // Return 200 to prevent retries
  }
};

export const emailBounce = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, reason, bounceType } = req.body;

    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: { deliveryStatus: 'bounced' },
      });

      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'email_bounced',
          eventData: { reason, bounceType },
        },
      });

      // Update campaign recipient status
      const campaignRecipient = await prisma.campaignRecipient.findFirst({
        where: { videoId },
      });

      if (campaignRecipient) {
        await prisma.campaignRecipient.update({
          where: { id: campaignRecipient.id },
          data: { status: 'BOUNCED' },
        });
      }
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Email bounce webhook error:', error);
    res.status(200).json({ success: false });
  }
};

export const emailOpen = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, timestamp, userAgent, ip } = req.body;

    if (videoId) {
      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'email_opened',
          eventData: { userAgent, ip },
        },
      });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Email open webhook error:', error);
    res.status(200).json({ success: false });
  }
};

export const emailClick = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, url, timestamp } = req.body;

    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: { clickCount: { increment: 1 } },
      });

      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'email_clicked',
          eventData: { url },
        },
      });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Email click webhook error:', error);
    res.status(200).json({ success: false });
  }
};

export const videoPlay = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, timestamp, userAgent, ip } = req.body;

    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          viewCount: { increment: 1 },
          uniqueViews: { increment: 1 }, // In production, track by IP/session
        },
      });

      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'video_play',
          eventData: { userAgent, ip },
        },
      });

      // Update campaign stats
      const video = await prisma.video.findUnique({
        where: { id: videoId },
        select: { campaignId: true },
      });

      if (video) {
        await prisma.campaign.update({
          where: { id: video.campaignId },
          data: { videosViewed: { increment: 1 } },
        });
      }
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Video play webhook error:', error);
    res.status(200).json({ success: false });
  }
};

export const videoProgress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, percentage, watchTime } = req.body;

    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          totalWatchTime: { increment: watchTime || 0 },
          avgWatchPercentage: percentage,
        },
      });

      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'video_progress',
          eventData: { percentage, watchTime },
        },
      });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Video progress webhook error:', error);
    res.status(200).json({ success: false });
  }
};

export const videoComplete = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { videoId, totalWatchTime } = req.body;

    if (videoId) {
      await prisma.video.update({
        where: { id: videoId },
        data: {
          avgWatchPercentage: 100,
          totalWatchTime: { increment: totalWatchTime || 0 },
        },
      });

      await prisma.videoEvent.create({
        data: {
          videoId,
          eventType: 'video_complete',
          eventData: { totalWatchTime },
        },
      });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Video complete webhook error:', error);
    res.status(200).json({ success: false });
  }
};

export const integrationWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type } = req.params;

    logger.info(`Received webhook from ${type}`, { body: req.body });

    // Handle integration-specific webhooks
    // In production, route to specific handlers

    res.json({ success: true });
  } catch (error) {
    logger.error(`Integration webhook error (${req.params.type}):`, error);
    res.status(200).json({ success: false });
  }
};
