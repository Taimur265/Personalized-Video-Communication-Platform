import { BaseIntegration, IntegrationConfig } from './BaseIntegration';
import { SalesforceIntegration, salesforceFieldMappings } from './SalesforceIntegration';
import { HubSpotIntegration, hubspotFieldMappings } from './HubSpotIntegration';
import { prisma } from '../../utils/database';
import { decrypt } from '../../utils/encryption';
import { logger } from '../../utils/logger';

export type IntegrationType = 'SALESFORCE' | 'HUBSPOT' | 'OUTREACH' | 'CUSTOM';

export async function getIntegrationInstance(
  organizationId: string,
  type: IntegrationType
): Promise<BaseIntegration | null> {
  const integration = await prisma.integration.findFirst({
    where: {
      organizationId,
      type: type as any,
      isActive: true,
    },
  });

  if (!integration) {
    return null;
  }

  // Decrypt credentials
  const credentialsData = integration.credentials as any;
  let credentials: Record<string, string>;

  try {
    if (credentialsData.encrypted) {
      credentials = JSON.parse(decrypt(credentialsData.encrypted));
    } else {
      credentials = credentialsData;
    }
  } catch (error) {
    logger.error(`Failed to decrypt credentials for ${type}:`, error);
    return null;
  }

  // Build config
  const config: IntegrationConfig = {
    settings: (integration.config as any) || {},
    fieldMappings: getDefaultFieldMappings(type),
  };

  // Create integration instance
  switch (type) {
    case 'SALESFORCE':
      return new SalesforceIntegration(credentials, config);
    case 'HUBSPOT':
      return new HubSpotIntegration(credentials, config);
    default:
      logger.warn(`Unknown integration type: ${type}`);
      return null;
  }
}

function getDefaultFieldMappings(type: IntegrationType) {
  switch (type) {
    case 'SALESFORCE':
      return salesforceFieldMappings;
    case 'HUBSPOT':
      return hubspotFieldMappings;
    default:
      return [];
  }
}

export { BaseIntegration, SalesforceIntegration, HubSpotIntegration };
