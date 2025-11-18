import { logger } from '../../utils/logger';
import { SyncResult, FieldMapping } from '../../types';

export interface IntegrationCredentials {
  [key: string]: string;
}

export interface IntegrationConfig {
  settings: Record<string, any>;
  fieldMappings: FieldMapping[];
}

export abstract class BaseIntegration {
  protected name: string;
  protected credentials: IntegrationCredentials;
  protected config: IntegrationConfig;

  constructor(
    name: string,
    credentials: IntegrationCredentials,
    config: IntegrationConfig
  ) {
    this.name = name;
    this.credentials = credentials;
    this.config = config;
  }

  abstract testConnection(): Promise<boolean>;

  abstract syncContacts(organizationId: string): Promise<SyncResult>;

  abstract pushActivity(
    contactId: string,
    activityType: string,
    data: Record<string, any>
  ): Promise<boolean>;

  protected mapFields(
    sourceData: Record<string, any>,
    direction: 'inbound' | 'outbound'
  ): Record<string, any> {
    const result: Record<string, any> = {};

    for (const mapping of this.config.fieldMappings) {
      const sourceField = direction === 'inbound' ? mapping.sourceField : mapping.targetField;
      const targetField = direction === 'inbound' ? mapping.targetField : mapping.sourceField;

      if (sourceData[sourceField] !== undefined) {
        let value = sourceData[sourceField];

        // Apply transformation if specified
        if (mapping.transform) {
          value = this.applyTransform(value, mapping.transform);
        }

        result[targetField] = value;
      }
    }

    return result;
  }

  protected applyTransform(value: any, transform: string): any {
    switch (transform) {
      case 'lowercase':
        return String(value).toLowerCase();
      case 'uppercase':
        return String(value).toUpperCase();
      case 'trim':
        return String(value).trim();
      case 'number':
        return Number(value);
      case 'boolean':
        return Boolean(value);
      case 'date':
        return new Date(value).toISOString();
      default:
        return value;
    }
  }

  protected log(message: string, data?: any): void {
    logger.info(`[${this.name}] ${message}`, data);
  }

  protected logError(message: string, error: any): void {
    logger.error(`[${this.name}] ${message}`, error);
  }
}
