import { Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';

export const listTemplates = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const type = req.query.type as string;

    const where: any = {
      OR: [{ organizationId }, { isPublic: true }],
      isActive: true,
    };
    if (type) where.type = type;

    const [templates, total] = await Promise.all([
      prisma.template.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { usageCount: 'desc' },
      }),
      prisma.template.count({ where }),
    ]);

    res.json({
      success: true,
      data: templates,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const template = await prisma.template.findFirst({
      where: {
        id,
        OR: [{ organizationId }, { isPublic: true }],
      },
    });

    if (!template) throw new AppError('Template not found', 404);

    res.json({ success: true, data: template });
  } catch (error) {
    next(error);
  }
};

export const createTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;
    const data = req.body;

    const template = await prisma.template.create({
      data: { ...data, organizationId },
    });

    res.status(201).json({ success: true, data: template });
  } catch (error) {
    next(error);
  }
};

export const updateTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const template = await prisma.template.findFirst({ where: { id, organizationId } });
    if (!template) throw new AppError('Template not found', 404);

    const updated = await prisma.template.update({
      where: { id },
      data: req.body,
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const template = await prisma.template.findFirst({ where: { id, organizationId } });
    if (!template) throw new AppError('Template not found', 404);

    await prisma.template.update({
      where: { id },
      data: { isActive: false },
    });

    res.json({ success: true, message: 'Template deleted' });
  } catch (error) {
    next(error);
  }
};

export const duplicateTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId!;

    const template = await prisma.template.findFirst({
      where: { id, OR: [{ organizationId }, { isPublic: true }] },
    });

    if (!template) throw new AppError('Template not found', 404);

    const { id: _, createdAt, updatedAt, usageCount, ...templateData } = template;

    const duplicate = await prisma.template.create({
      data: {
        ...templateData,
        name: `${template.name} (Copy)`,
        organizationId,
        isPublic: false,
        usageCount: 0,
      },
    });

    res.status(201).json({ success: true, data: duplicate });
  } catch (error) {
    next(error);
  }
};
