import { BaseIntegration, IntegrationCredentials, IntegrationConfig } from './BaseIntegration';
import { SyncResult } from '../../types';
import { prisma } from '../../utils/database';

export class HubSpotIntegration extends BaseIntegration {
  private apiKey: string;
  private baseUrl = 'https://api.hubapi.com';

  constructor(credentials: IntegrationCredentials, config: IntegrationConfig) {
    super('HubSpot', credentials, config);
    this.apiKey = credentials.apiKey;
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/crm/v3/objects/contacts?limit=1`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error('Connection failed');
      }

      this.log('Connection test successful');
      return true;
    } catch (error) {
      this.logError('Connection test failed', error);
      return false;
    }
  }

  async syncContacts(organizationId: string): Promise<SyncResult> {
    const result: SyncResult = {
      success: false,
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      errors: [],
    };

    try {
      // Fetch contacts from HubSpot
      let after: string | undefined;
      let allContacts: any[] = [];

      do {
        const url = new URL(`${this.baseUrl}/crm/v3/objects/contacts`);
        url.searchParams.set('limit', '100');
        url.searchParams.set('properties', 'email,firstname,lastname,company,jobtitle,phone,industry');
        if (after) {
          url.searchParams.set('after', after);
        }

        const response = await fetch(url.toString(), {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch contacts');
        }

        const data = await response.json();
        allContacts = allContacts.concat(data.results);
        after = data.paging?.next?.after;
      } while (after && allContacts.length < 1000);

      result.recordsProcessed = allContacts.length;

      for (const contact of allContacts) {
        try {
          const properties = contact.properties;
          if (!properties.email) continue;

          const mappedData = this.mapFields(properties, 'inbound');

          const existing = await prisma.recipient.findFirst({
            where: {
              email: mappedData.email,
              organizationId,
            },
          });

          if (existing) {
            await prisma.recipient.update({
              where: { id: existing.id },
              data: {
                firstName: mappedData.firstName || existing.firstName,
                lastName: mappedData.lastName || existing.lastName,
                company: mappedData.company || existing.company,
                jobTitle: mappedData.jobTitle || existing.jobTitle,
                phone: mappedData.phone || existing.phone,
                industry: mappedData.industry || existing.industry,
                customFields: {
                  ...(existing.customFields as any || {}),
                  hubspotId: contact.id,
                },
              },
            });
            result.recordsUpdated++;
          } else {
            await prisma.recipient.create({
              data: {
                email: mappedData.email,
                firstName: mappedData.firstName,
                lastName: mappedData.lastName,
                company: mappedData.company,
                jobTitle: mappedData.jobTitle,
                phone: mappedData.phone,
                industry: mappedData.industry,
                organizationId,
                customFields: {
                  hubspotId: contact.id,
                },
              },
            });
            result.recordsCreated++;
          }
        } catch (error: any) {
          result.errors?.push(`Failed to sync contact: ${error.message}`);
        }
      }

      result.success = true;
      this.log('Sync completed', result);
    } catch (error) {
      this.logError('Sync failed', error);
      result.errors?.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return result;
  }

  async pushActivity(
    contactId: string,
    activityType: string,
    data: Record<string, any>
  ): Promise<boolean> {
    try {
      // Create engagement in HubSpot
      const engagement = {
        engagement: {
          active: true,
          type: 'NOTE',
          timestamp: Date.now(),
        },
        associations: {
          contactIds: [contactId],
        },
        metadata: {
          body: `Video ${activityType}: ${JSON.stringify(data)}`,
        },
      };

      const response = await fetch(`${this.baseUrl}/engagements/v1/engagements`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(engagement),
      });

      if (!response.ok) {
        throw new Error('Failed to create engagement');
      }

      this.log(`Activity pushed for contact ${contactId}`);
      return true;
    } catch (error) {
      this.logError('Failed to push activity', error);
      return false;
    }
  }
}

// Default field mappings for HubSpot
export const hubspotFieldMappings = [
  { sourceField: 'email', targetField: 'email' },
  { sourceField: 'firstname', targetField: 'firstName' },
  { sourceField: 'lastname', targetField: 'lastName' },
  { sourceField: 'company', targetField: 'company' },
  { sourceField: 'jobtitle', targetField: 'jobTitle' },
  { sourceField: 'phone', targetField: 'phone' },
  { sourceField: 'industry', targetField: 'industry' },
];
