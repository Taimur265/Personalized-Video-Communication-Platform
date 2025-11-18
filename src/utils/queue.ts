import Bull from 'bull';
import { config } from '../config';
import { logger } from './logger';

// Create Bull queue for video generation
export const videoGenerationQueue = new Bull('video-generation', {
  redis: {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

// Create Bull queue for email delivery
export const emailDeliveryQueue = new Bull('email-delivery', {
  redis: {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
  },
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

// Create Bull queue for analytics processing
export const analyticsQueue = new Bull('analytics-processing', {
  redis: {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
  },
  defaultJobOptions: {
    attempts: 2,
    removeOnComplete: 50,
  },
});

// Queue event handlers
videoGenerationQueue.on('completed', (job) => {
  logger.info(`Video generation job ${job.id} completed`);
});

videoGenerationQueue.on('failed', (job, err) => {
  logger.error(`Video generation job ${job.id} failed:`, err);
});

videoGenerationQueue.on('stalled', (job) => {
  logger.warn(`Video generation job ${job.id} stalled`);
});

emailDeliveryQueue.on('completed', (job) => {
  logger.info(`Email delivery job ${job.id} completed`);
});

emailDeliveryQueue.on('failed', (job, err) => {
  logger.error(`Email delivery job ${job.id} failed:`, err);
});

// Queue utility functions
export async function getQueueStats(queue: Bull.Queue) {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    queue.getWaitingCount(),
    queue.getActiveCount(),
    queue.getCompletedCount(),
    queue.getFailedCount(),
    queue.getDelayedCount(),
  ]);

  return { waiting, active, completed, failed, delayed };
}

export async function clearQueue(queue: Bull.Queue) {
  await queue.empty();
  await queue.clean(0, 'completed');
  await queue.clean(0, 'failed');
}
