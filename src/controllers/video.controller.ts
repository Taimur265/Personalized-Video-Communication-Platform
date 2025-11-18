import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';
import { videoGenerationQueue } from '../utils/queue';

export const listVideos = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const campaignId = req.query.campaignId as string;
    const status = req.query.status as string;

    const where: any = { organizationId };
    if (campaignId) where.campaignId = campaignId;
    if (status) where.status = status;

    const [videos, total] = await Promise.all([
      prisma.video.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          recipient: { select: { email: true, firstName: true, lastName: true } },
          campaign: { select: { name: true } },
        },
      }),
      prisma.video.count({ where }),
    ]);

    res.json({
      success: true,
      data: videos,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getVideo = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const video = await prisma.video.findFirst({
      where: { id, organizationId },
      include: {
        recipient: true,
        campaign: { select: { id: true, name: true, type: true } },
        videoEvents: { orderBy: { timestamp: 'desc' }, take: 50 },
      },
    });

    if (!video) throw new AppError('Video not found', 404);

    res.json({ success: true, data: video });
  } catch (error) {
    next(error);
  }
};

export const getVideoAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const video = await prisma.video.findFirst({
      where: { id, organizationId },
      include: { videoEvents: true },
    });

    if (!video) throw new AppError('Video not found', 404);

    const analytics = {
      views: video.viewCount,
      uniqueViews: video.uniqueViews,
      totalWatchTime: video.totalWatchTime,
      avgWatchPercentage: video.avgWatchPercentage,
      clicks: video.clickCount,
      events: video.videoEvents.reduce((acc: any, e) => {
        acc[e.eventType] = (acc[e.eventType] || 0) + 1;
        return acc;
      }, {}),
    };

    res.json({ success: true, data: analytics });
  } catch (error) {
    next(error);
  }
};

export const retryGeneration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;
    const userId = req.user!.id;

    const video = await prisma.video.findFirst({
      where: { id, organizationId, status: 'FAILED' },
    });

    if (!video) throw new AppError('Video not found or not in failed status', 404);

    await prisma.video.update({
      where: { id },
      data: { status: 'PENDING', errorMessage: null },
    });

    await videoGenerationQueue.add({
      campaignId: video.campaignId,
      recipientId: video.recipientId,
      organizationId,
      userId,
      videoId: id,
    });

    res.json({ success: true, message: 'Video generation retry queued' });
  } catch (error) {
    next(error);
  }
};

export const deleteVideo = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const video = await prisma.video.findFirst({ where: { id, organizationId } });
    if (!video) throw new AppError('Video not found', 404);

    await prisma.video.delete({ where: { id } });

    res.json({ success: true, message: 'Video deleted' });
  } catch (error) {
    next(error);
  }
};

export const watchVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const video = await prisma.video.findUnique({
      where: { id },
      select: { videoUrl: true, thumbnailUrl: true, duration: true },
    });

    if (!video) throw new AppError('Video not found', 404);

    // Track view
    await prisma.video.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    await prisma.videoEvent.create({
      data: {
        videoId: id,
        eventType: 'view',
        eventData: {
          userAgent: req.get('user-agent'),
          ip: req.ip,
        },
      },
    });

    res.json({ success: true, data: video });
  } catch (error) {
    next(error);
  }
};

export const trackEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { eventType, eventData } = req.body;

    await prisma.videoEvent.create({
      data: {
        videoId: id,
        eventType,
        eventData: {
          ...eventData,
          userAgent: req.get('user-agent'),
          ip: req.ip,
        },
      },
    });

    // Update video stats based on event
    if (eventType === 'click') {
      await prisma.video.update({
        where: { id },
        data: { clickCount: { increment: 1 } },
      });
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
