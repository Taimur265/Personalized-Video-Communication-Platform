import { Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { AuthRequest } from '../types';

export const getDashboard = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;

    const [
      totalCampaigns,
      activeCampaigns,
      totalVideos,
      totalRecipients,
      recentCampaigns,
      org,
    ] = await Promise.all([
      prisma.campaign.count({ where: { organizationId } }),
      prisma.campaign.count({ where: { organizationId, status: { in: ['GENERATING', 'SENDING'] } } }),
      prisma.video.count({ where: { organizationId } }),
      prisma.recipient.count({ where: { organizationId } }),
      prisma.campaign.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          status: true,
          type: true,
          videosGenerated: true,
          videosViewed: true,
          createdAt: true,
        },
      }),
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: { videoQuota: true, videosUsed: true },
      }),
    ]);

    // Calculate aggregate stats
    const videoStats = await prisma.video.aggregate({
      where: { organizationId },
      _sum: { viewCount: true, clickCount: true, totalWatchTime: true },
      _avg: { avgWatchPercentage: true },
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalCampaigns,
          activeCampaigns,
          totalVideos,
          totalRecipients,
          videosUsed: org?.videosUsed || 0,
          videoQuota: org?.videoQuota || 0,
        },
        engagement: {
          totalViews: videoStats._sum.viewCount || 0,
          totalClicks: videoStats._sum.clickCount || 0,
          totalWatchTime: videoStats._sum.totalWatchTime || 0,
          avgWatchPercentage: videoStats._avg.avgWatchPercentage || 0,
        },
        recentCampaigns,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCampaignAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : new Date();

    const campaigns = await prisma.campaign.findMany({
      where: {
        organizationId,
        createdAt: { gte: startDate, lte: endDate },
      },
      select: {
        id: true,
        name: true,
        type: true,
        status: true,
        totalRecipients: true,
        videosGenerated: true,
        videosSent: true,
        videosViewed: true,
        clickThroughs: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const analytics = campaigns.map(c => ({
      ...c,
      viewRate: c.videosSent > 0 ? ((c.videosViewed / c.videosSent) * 100).toFixed(1) : 0,
      clickRate: c.videosViewed > 0 ? ((c.clickThroughs / c.videosViewed) * 100).toFixed(1) : 0,
    }));

    res.json({ success: true, data: analytics });
  } catch (error) {
    next(error);
  }
};

export const getEngagementAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : new Date();

    const events = await prisma.videoEvent.groupBy({
      by: ['eventType'],
      where: {
        video: { organizationId },
        timestamp: { gte: startDate, lte: endDate },
      },
      _count: true,
    });

    res.json({
      success: true,
      data: events.map(e => ({ eventType: e.eventType, count: e._count })),
    });
  } catch (error) {
    next(error);
  }
};

export const getTopPerforming = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;

    const [topCampaigns, topVideos] = await Promise.all([
      prisma.campaign.findMany({
        where: { organizationId, videosViewed: { gt: 0 } },
        orderBy: { clickThroughs: 'desc' },
        take: 5,
        select: { id: true, name: true, type: true, videosViewed: true, clickThroughs: true },
      }),
      prisma.video.findMany({
        where: { organizationId, viewCount: { gt: 0 } },
        orderBy: { clickCount: 'desc' },
        take: 5,
        select: {
          id: true,
          viewCount: true,
          clickCount: true,
          recipient: { select: { email: true, company: true } },
          campaign: { select: { name: true } },
        },
      }),
    ]);

    res.json({ success: true, data: { topCampaigns, topVideos } });
  } catch (error) {
    next(error);
  }
};

export const exportAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const format = req.query.format as string;

    const data = await prisma.campaign.findMany({
      where: { organizationId },
      include: {
        videos: {
          select: {
            id: true,
            status: true,
            viewCount: true,
            clickCount: true,
            recipient: { select: { email: true } },
          },
        },
      },
    });

    if (format === 'json') {
      res.json({ success: true, data });
    } else {
      // CSV export
      const csv = data.map(c =>
        `${c.name},${c.type},${c.status},${c.totalRecipients},${c.videosViewed},${c.clickThroughs}`
      ).join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=analytics.csv');
      res.send(`Campaign,Type,Status,Recipients,Views,Clicks\n${csv}`);
    }
  } catch (error) {
    next(error);
  }
};
