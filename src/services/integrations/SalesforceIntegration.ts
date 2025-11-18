import { BaseIntegration, IntegrationCredentials, IntegrationConfig } from './BaseIntegration';
import { SyncResult } from '../../types';
import { prisma } from '../../utils/database';

export class SalesforceIntegration extends BaseIntegration {
  private instanceUrl: string = '';
  private accessToken: string = '';

  constructor(credentials: IntegrationCredentials, config: IntegrationConfig) {
    super('Salesforce', credentials, config);
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.authenticate();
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
      await this.authenticate();

      // Fetch contacts from Salesforce
      const contacts = await this.fetchContacts();
      result.recordsProcessed = contacts.length;

      for (const contact of contacts) {
        try {
          // Map Salesforce fields to our schema
          const mappedData = this.mapFields(contact, 'inbound');

          // Upsert recipient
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
                firstName: mappedData.firstName,
                lastName: mappedData.lastName,
                company: mappedData.company,
                jobTitle: mappedData.jobTitle,
                phone: mappedData.phone,
                customFields: {
                  ...(existing.customFields as any || {}),
                  salesforceId: contact.Id,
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
                organizationId,
                customFields: {
                  salesforceId: contact.Id,
                },
              },
            });
            result.recordsCreated++;
          }
        } catch (error: any) {
          result.errors?.push(`Failed to sync contact ${contact.Email}: ${error.message}`);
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
      await this.authenticate();

      // Create Task in Salesforce
      const task = {
        WhoId: contactId,
        Subject: `Video ${activityType}`,
        Description: JSON.stringify(data),
        Status: 'Completed',
        Type: 'Other',
      };

      await this.createRecord('Task', task);
      this.log(`Activity pushed for contact ${contactId}`);
      return true;
    } catch (error) {
      this.logError('Failed to push activity', error);
      return false;
    }
  }

  private async authenticate(): Promise<void> {
    // OAuth2 authentication with Salesforce
    // In production, implement proper OAuth flow
    const response = await fetch('https://login.salesforce.com/services/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        username: this.credentials.username,
        password: this.credentials.password,
      }),
    });

    if (!response.ok) {
      throw new Error('Salesforce authentication failed');
    }

    const data = await response.json();
    this.accessToken = data.access_token;
    this.instanceUrl = data.instance_url;
  }

  private async fetchContacts(): Promise<any[]> {
    const query = `SELECT Id, Email, FirstName, LastName, Account.Name, Title, Phone
                   FROM Contact
                   WHERE Email != null
                   ORDER BY LastModifiedDate DESC
                   LIMIT 1000`;

    const response = await fetch(
      `${this.instanceUrl}/services/data/v58.0/query?q=${encodeURIComponent(query)}`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch contacts from Salesforce');
    }

    const data = await response.json();
    return data.records;
  }

  private async createRecord(objectType: string, data: any): Promise<any> {
    const response = await fetch(
      `${this.instanceUrl}/services/data/v58.0/sobjects/${objectType}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to create ${objectType} in Salesforce`);
    }

    return response.json();
  }
}

// Default field mappings for Salesforce
export const salesforceFieldMappings = [
  { sourceField: 'Email', targetField: 'email' },
  { sourceField: 'FirstName', targetField: 'firstName' },
  { sourceField: 'LastName', targetField: 'lastName' },
  { sourceField: 'Account.Name', targetField: 'company' },
  { sourceField: 'Title', targetField: 'jobTitle' },
  { sourceField: 'Phone', targetField: 'phone' },
];
