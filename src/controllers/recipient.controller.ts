import { Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';
import { recipientIntelligenceEngine } from '../services/recipient-intelligence/RecipientIntelligenceEngine';

export const listRecipients = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;

    const where: any = { organizationId };
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [recipients, total] = await Promise.all([
      prisma.recipient.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.recipient.count({ where }),
    ]);

    res.json({
      success: true,
      data: recipients,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getRecipient = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const recipient = await prisma.recipient.findFirst({
      where: { id, organizationId },
      include: {
        campaignRecipients: {
          include: { campaign: { select: { id: true, name: true, type: true } } },
          orderBy: { campaign: { createdAt: 'desc' } },
          take: 10,
        },
      },
    });

    if (!recipient) throw new AppError('Recipient not found', 404);

    res.json({ success: true, data: recipient });
  } catch (error) {
    next(error);
  }
};

export const createRecipient = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const data = req.body;

    const recipient = await prisma.recipient.create({
      data: { ...data, organizationId },
    });

    res.status(201).json({ success: true, data: recipient });
  } catch (error) {
    next(error);
  }
};

export const bulkCreateRecipients = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const { recipients } = req.body;

    const data = recipients.map((r: any) => ({ ...r, organizationId }));

    const result = await prisma.recipient.createMany({
      data,
      skipDuplicates: true,
    });

    res.status(201).json({
      success: true,
      message: `Created ${result.count} recipients`,
      count: result.count,
    });
  } catch (error) {
    next(error);
  }
};

export const updateRecipient = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const recipient = await prisma.recipient.findFirst({ where: { id, organizationId } });
    if (!recipient) throw new AppError('Recipient not found', 404);

    const updated = await prisma.recipient.update({
      where: { id },
      data: req.body,
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteRecipient = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const recipient = await prisma.recipient.findFirst({ where: { id, organizationId } });
    if (!recipient) throw new AppError('Recipient not found', 404);

    await prisma.recipient.delete({ where: { id } });

    res.json({ success: true, message: 'Recipient deleted' });
  } catch (error) {
    next(error);
  }
};

export const getRecipientProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const profile = await recipientIntelligenceEngine.buildRecipientProfile(id);
    res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
};

export const enrichRecipient = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { sources } = req.body;

    await recipientIntelligenceEngine.enrichRecipientData(id, sources || ['default']);

    res.json({ success: true, message: 'Recipient data enriched' });
  } catch (error) {
    next(error);
  }
};

export const segmentRecipients = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const { criteria } = req.body;

    const recipientIds = await recipientIntelligenceEngine.segmentRecipients(
      organizationId,
      criteria
    );

    res.json({
      success: true,
      data: { recipientIds, count: recipientIds.length },
    });
  } catch (error) {
    next(error);
  }
};

export const unsubscribeRecipient = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const recipient = await prisma.recipient.findFirst({ where: { id, organizationId } });
    if (!recipient) throw new AppError('Recipient not found', 404);

    await prisma.recipient.update({
      where: { id },
      data: { unsubscribed: true },
    });

    res.json({ success: true, message: 'Recipient unsubscribed' });
  } catch (error) {
    next(error);
  }
};
