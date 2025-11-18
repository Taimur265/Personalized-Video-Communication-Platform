import { Response, NextFunction } from 'express';
import { prisma } from '../utils/database';
import { AuthRequest } from '../types';
import { AppError } from '../middleware/errorHandler';
import { encrypt, decrypt } from '../utils/encryption';
import { logger } from '../utils/logger';

export const listIntegrations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const organizationId = req.organizationId!;

    const integrations = await prisma.integration.findMany({
      where: { organizationId },
      select: {
        id: true,
        type: true,
        name: true,
        isActive: true,
        lastSyncAt: true,
        syncStatus: true,
        createdAt: true,
      },
    });

    res.json({ success: true, data: integrations });
  } catch (error) {
    next(error);
  }
};

export const getIntegration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { type } = req.params;
    const organizationId = req.organizationId!;

    const integration = await prisma.integration.findFirst({
      where: { organizationId, type: type as any },
      select: {
        id: true,
        type: true,
        name: true,
        isActive: true,
        config: true,
        lastSyncAt: true,
        syncStatus: true,
        errorMessage: true,
      },
    });

    if (!integration) throw new AppError('Integration not found', 404);

    res.json({ success: true, data: integration });
  } catch (error) {
    next(error);
  }
};

export const connectIntegration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { type } = req.params;
    const organizationId = req.organizationId!;
    const { credentials, config, name } = req.body;

    // Encrypt credentials
    const encryptedCredentials = encrypt(JSON.stringify(credentials));

    const integration = await prisma.integration.upsert({
      where: { organizationId_type: { organizationId, type: type as any } },
      create: {
        type: type as any,
        name: name || type,
        organizationId,
        credentials: { encrypted: encryptedCredentials },
        config,
        isActive: true,
      },
      update: {
        credentials: { encrypted: encryptedCredentials },
        config,
        isActive: true,
        errorMessage: null,
      },
    });

    logger.info(`Integration ${type} connected for org ${organizationId}`);

    res.json({
      success: true,
      message: `${type} integration connected`,
      data: { id: integration.id, type: integration.type },
    });
  } catch (error) {
    next(error);
  }
};

export const disconnectIntegration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { type } = req.params;
    const organizationId = req.organizationId!;

    const integration = await prisma.integration.findFirst({
      where: { organizationId, type: type as any },
    });

    if (!integration) throw new AppError('Integration not found', 404);

    await prisma.integration.delete({ where: { id: integration.id } });

    logger.info(`Integration ${type} disconnected for org ${organizationId}`);

    res.json({ success: true, message: `${type} integration disconnected` });
  } catch (error) {
    next(error);
  }
};

export const syncIntegration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { type } = req.params;
    const organizationId = req.organizationId!;

    const integration = await prisma.integration.findFirst({
      where: { organizationId, type: type as any, isActive: true },
    });

    if (!integration) throw new AppError('Integration not found or inactive', 404);

    // Update sync status
    await prisma.integration.update({
      where: { id: integration.id },
      data: { syncStatus: 'syncing' },
    });

    // In production, trigger actual sync job
    logger.info(`Sync initiated for ${type} integration`);

    // Simulate sync completion
    await prisma.integration.update({
      where: { id: integration.id },
      data: {
        syncStatus: 'completed',
        lastSyncAt: new Date(),
      },
    });

    res.json({ success: true, message: `${type} sync initiated` });
  } catch (error) {
    next(error);
  }
};

export const testConnection = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { type } = req.params;
    const organizationId = req.organizationId!;

    const integration = await prisma.integration.findFirst({
      where: { organizationId, type: type as any },
    });

    if (!integration) throw new AppError('Integration not found', 404);

    // In production, test actual connection
    // For now, return success
    res.json({
      success: true,
      data: { connected: true, message: 'Connection successful' },
    });
  } catch (error) {
    next(error);
  }
};
