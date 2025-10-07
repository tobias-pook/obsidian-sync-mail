import { App, Notice, TFile } from 'obsidian';
import { EmailSyncSettings, EmailUID, EmailData } from '../types';
import { IMAPClient } from './imap-client';
import { OAuth2Manager } from './oauth2';
import { ApiOAuth2Manager } from './api-oauth2';
import { GmailClient } from './gmail-client';
import { OutlookClient } from './outlook-client';
import { EmailParser } from './email-parser';

export class SyncManager {
  private app: App;
  private settings: EmailSyncSettings;
  private imapClient: IMAPClient | null = null;
  private oauth2Manager: OAuth2Manager | null = null;
  private apiOAuth2Manager: ApiOAuth2Manager | null = null;
  private gmailClient: GmailClient | null = null;
  private outlookClient: OutlookClient | null = null;
  private emailUIDs: Map<number, EmailUID> = new Map();

  constructor(app: App, settings: EmailSyncSettings) {
    this.app = app;
    this.settings = settings;
  }

  async initialize(): Promise<void> {
    await this.loadEmailUIDs();

    if (this.settings.authMethod === 'oauth2') {
      this.oauth2Manager = new OAuth2Manager(this.settings);
    }
  }

  async syncEmails(): Promise<void> {
    try {
      new Notice('Starting email sync...');

      console.log('Sync method - authMethod:', this.settings.authMethod);
      console.log('Sync method - hasOAuth2Settings:', {
        clientId: !!this.settings.oauth2ClientId,
        clientSecret: !!this.settings.oauth2ClientSecret,
        refreshToken: !!this.settings.oauth2RefreshToken
      });

      // Initialize appropriate client based on auth method
      if (this.settings.authMethod === 'gmail_api' || this.settings.authMethod === 'outlook_api') {
        console.log('Using API clients for authentication');
        await this.initializeAPIClients();
      } else {
        console.log('Using IMAP client for authentication');
        await this.initializeIMAPClient();
        await this.imapClient!.connect();
      }

      const allEmails: EmailData[] = [];

      for (const folder of this.settings.syncFolders) {
        try {
          let emails: EmailData[] = [];

          if (this.settings.authMethod === 'gmail_api' && this.gmailClient) {
            emails = await this.gmailClient.getEmailsFromFolder(folder, this.settings.daysToSync);
          } else if (this.settings.authMethod === 'outlook_api' && this.outlookClient) {
            emails = await this.outlookClient.getEmailsFromFolder(folder, this.settings.daysToSync);
          } else if (this.imapClient) {
            emails = await this.imapClient.getEmailsFromFolder(folder, this.settings.daysToSync);
          }

          allEmails.push(...emails);
        } catch (error) {
          console.error(`Error syncing folder ${folder}:`, error);
          new Notice(`Error syncing folder ${folder}: ${error}`);
        }
      }

      await this.processEmails(allEmails);
      await this.handleDeletedEmails();

      // Disconnect IMAP client if used
      if (this.imapClient) {
        await this.imapClient.disconnect();
      }

      await this.saveEmailUIDs();

      new Notice(`Email sync completed. Processed ${allEmails.length} emails.`);
    } catch (error) {
      console.error('Email sync failed:', error);
      new Notice(`Email sync failed: ${error}`);
      throw error;
    }
  }

  private async initializeIMAPClient(): Promise<void> {
    // Ensure OAuth2Manager is initialized if using OAuth2
    if (this.settings.authMethod === 'oauth2' && !this.oauth2Manager) {
      this.oauth2Manager = new OAuth2Manager(this.settings);
    }

    // Validate OAuth2 settings if using OAuth2
    if (this.settings.authMethod === 'oauth2') {
      if (!this.settings.oauth2ClientId || !this.settings.oauth2ClientSecret) {
        throw new Error('OAuth2 Client ID and Client Secret are required. Please complete the OAuth2 setup first.');
      }

      if (!this.settings.oauth2RefreshToken) {
        throw new Error('OAuth2 setup incomplete. Please use the "Get Authorization URL" button to complete the OAuth2 flow and get your refresh token.');
      }
    }

    const config = {
      host: this.settings.imapHost,
      port: this.settings.imapPort,
      secure: this.settings.connectionSecurity === 'ssl',
      auth: {
        user: this.settings.username,
        pass: this.settings.authMethod === 'password' ? this.settings.password : undefined,
        oauth2: this.settings.authMethod === 'oauth2' ? {
          user: this.settings.username,
          accessToken: await this.oauth2Manager!.getAccessToken()
        } : undefined
      }
    };

    console.log('IMAP Config:', {
      host: config.host,
      port: config.port,
      secure: config.secure,
      authMethod: this.settings.authMethod,
      hasOAuth2: !!config.auth.oauth2,
      username: config.auth.user
    });

    this.imapClient = new IMAPClient(config);
  }

  private async initializeAPIClients(): Promise<void> {
    console.log('initializeAPIClients called for authMethod:', this.settings.authMethod);

    if (this.settings.authMethod === 'gmail_api') {
      console.log('Initializing Gmail API client...');

      // Initialize Gmail API OAuth2 manager
      if (!this.apiOAuth2Manager) {
        console.log('Creating new ApiOAuth2Manager...');
        this.apiOAuth2Manager = new ApiOAuth2Manager(this.settings);
      }

      // Validate OAuth2 settings
      console.log('Validating OAuth2 settings...', {
        clientId: !!this.settings.oauth2ClientId,
        clientSecret: !!this.settings.oauth2ClientSecret,
        refreshToken: !!this.settings.oauth2RefreshToken
      });

      if (!this.settings.oauth2ClientId || !this.settings.oauth2ClientSecret || !this.settings.oauth2RefreshToken) {
        throw new Error('Gmail API OAuth2 configuration is incomplete. Please complete the OAuth2 setup first.');
      }

      // Get access token and initialize Gmail client
      console.log('Getting access token...');
      const accessToken = await this.apiOAuth2Manager.getAccessToken();
      console.log('Access token obtained, length:', accessToken.length);

      const googleOAuth2Client = this.apiOAuth2Manager.getGoogleOAuth2Client();
      console.log('Google OAuth2 client obtained:', !!googleOAuth2Client);

      if (googleOAuth2Client) {
        console.log('Creating Gmail client...');
        this.gmailClient = new GmailClient(googleOAuth2Client);
        console.log('Gmail client created successfully');
      }
    } else if (this.settings.authMethod === 'outlook_api') {
      // Initialize Outlook API OAuth2 manager
      if (!this.apiOAuth2Manager) {
        this.apiOAuth2Manager = new ApiOAuth2Manager(this.settings);
      }

      // Validate OAuth2 settings
      if (!this.settings.oauth2ClientId || !this.settings.oauth2ClientSecret || !this.settings.oauth2RefreshToken) {
        throw new Error('Outlook API OAuth2 configuration is incomplete. Please complete the OAuth2 setup first.');
      }

      // Get access token and initialize Outlook client
      const accessToken = await this.apiOAuth2Manager.getAccessToken();
      this.outlookClient = new OutlookClient(accessToken);
    }
  }

  private async processEmails(emails: EmailData[]): Promise<void> {
    const destinationFolder = this.settings.destinationFolder;
    await this.ensureFolderExists(destinationFolder);

    console.log(`Processing ${emails.length} emails...`);
    console.log(`Current emailUIDs map size: ${this.emailUIDs.size}`);

    let processedCount = 0;
    let skippedCount = 0;
    let createdCount = 0;

    for (const email of emails) {
      try {
        if (this.emailUIDs.has(email.uid)) {
          skippedCount++;
          continue;
        }

        const filename = EmailParser.generateFilename(email);
        const filePath = `${destinationFolder}/${filename}`;

        // Check if file already exists in vault
        const existingFile = this.app.vault.getAbstractFileByPath(filePath);
        if (existingFile) {
          console.log(`File already exists, skipping: ${filePath}`);
          // Still add to emailUIDs to track it
          this.emailUIDs.set(email.uid, {
            uid: email.uid,
            filePath: filePath,
            lastModified: email.date.getTime()
          });
          skippedCount++;
          continue;
        }

        const markdown = EmailParser.emailToMarkdown(email);
        await this.app.vault.create(filePath, markdown);
        createdCount++;

        this.emailUIDs.set(email.uid, {
          uid: email.uid,
          filePath: filePath,
          lastModified: email.date.getTime()
        });

      } catch (error) {
        console.error(`Error processing email ${email.uid}:`, error);
      }
      processedCount++;
    }

    console.log(`Email processing complete: ${processedCount} processed, ${createdCount} created, ${skippedCount} skipped`);
  }

  private async handleDeletedEmails(): Promise<void> {
    if (!this.settings.autoDeleteOldFiles) {
      return;
    }

    const currentUIDs = new Set<number>();

    for (const folder of this.settings.syncFolders) {
      try {
        let uids: number[] = [];

        if (this.settings.authMethod === 'gmail_api' && this.gmailClient) {
          uids = await this.gmailClient.getEmailUIDs(folder);
        } else if (this.settings.authMethod === 'outlook_api' && this.outlookClient) {
          uids = await this.outlookClient.getEmailUIDs(folder);
        } else if (this.imapClient) {
          uids = await this.imapClient.getEmailUIDs(folder);
        }

        uids.forEach(uid => currentUIDs.add(uid));
      } catch (error) {
        console.error(`Error getting UIDs for folder ${folder}:`, error);
      }
    }

    const emailsToDelete: EmailUID[] = [];
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.settings.maxFileAge);

    for (const [uid, emailUID] of this.emailUIDs) {
      const emailDate = new Date(emailUID.lastModified);
      if (emailDate < cutoffDate) {
        emailsToDelete.push(emailUID);
      }
    }

    for (const emailUID of emailsToDelete) {
      try {
        const file = this.app.vault.getAbstractFileByPath(emailUID.filePath) as TFile;
        if (file) {
          await this.app.vault.delete(file);
          this.emailUIDs.delete(emailUID.uid);
        }
      } catch (error) {
        console.error(`Error deleting file ${emailUID.filePath}:`, error);
      }
    }

    if (emailsToDelete.length > 0) {
      new Notice(`Deleted ${emailsToDelete.length} old emails (older than ${this.settings.maxFileAge} days).`);
    }
  }

  private async ensureFolderExists(folderPath: string): Promise<void> {
    const folder = this.app.vault.getAbstractFileByPath(folderPath);
    if (!folder) {
      await this.app.vault.createFolder(folderPath);
    }
  }

  private async loadEmailUIDs(): Promise<void> {
    try {
      const data = await this.app.vault.adapter.read('.obsidian/plugins/email-sync/email-uids.json');
      const uids = JSON.parse(data) as EmailUID[];
      this.emailUIDs = new Map(uids.map(uid => [uid.uid, uid]));
    } catch (error) {
      this.emailUIDs = new Map();
    }
  }

  private async saveEmailUIDs(): Promise<void> {
    try {
      const uids = Array.from(this.emailUIDs.values());
      const data = JSON.stringify(uids, null, 2);
      await this.app.vault.adapter.write('.obsidian/plugins/email-sync/email-uids.json', data);
    } catch (error) {
      console.error('Error saving email UIDs:', error);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      console.log('Test connection - authMethod:', this.settings.authMethod);

      if (this.settings.authMethod === 'gmail_api' || this.settings.authMethod === 'outlook_api') {
        console.log('Testing API connection...');

        // Validate OAuth2 settings first
        if (!this.settings.oauth2ClientId || !this.settings.oauth2ClientSecret || !this.settings.oauth2RefreshToken) {
          throw new Error('OAuth2 configuration is incomplete. Please complete the OAuth2 setup first.');
        }

        await this.initializeAPIClients();

        let folders: string[] = [];
        if (this.settings.authMethod === 'gmail_api' && this.gmailClient) {
          console.log('Testing Gmail API connection...');
          folders = await this.gmailClient.getFolders();
          console.log('Gmail API test successful, found folders:', folders);
        } else if (this.settings.authMethod === 'outlook_api' && this.outlookClient) {
          console.log('Testing Outlook API connection...');
          folders = await this.outlookClient.getFolders();
          console.log('Outlook API test successful, found folders:', folders);
        } else {
          throw new Error('API client not properly initialized');
        }

        new Notice(`API connection successful. Found ${folders.length} folders: ${folders.join(', ')}`);
        return true;
      } else {
        console.log('Testing IMAP connection...');
        await this.initializeIMAPClient();
        await this.imapClient!.connect();
        const folders = await this.imapClient!.getFolders();
        await this.imapClient!.disconnect();

        new Notice(`IMAP connection successful. Found ${folders.length} folders.`);
        return true;
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      new Notice(`Connection test failed: ${error}`);
      return false;
    }
  }

  async resetSyncIndex(): Promise<void> {
    try {
      // Clear the in-memory map
      this.emailUIDs.clear();

      // Delete the persistent file
      const filePath = '.obsidian/plugins/email-sync/email-uids.json';
      const file = this.app.vault.getAbstractFileByPath(filePath);
      if (file) {
        await this.app.vault.delete(file);
      }

      console.log('Sync index reset successfully');
    } catch (error) {
      console.error('Error resetting sync index:', error);
      throw error;
    }
  }

  async updateSyncIndex(): Promise<{ removed: number; kept: number }> {
    try {
      let removed = 0;
      let kept = 0;

      // Check each entry in the emailUIDs map
      for (const [uid, emailUID] of this.emailUIDs) {
        const file = this.app.vault.getAbstractFileByPath(emailUID.filePath);
        if (file) {
          // File exists, keep the entry
          kept++;
        } else {
          // File doesn't exist, remove the entry
          this.emailUIDs.delete(uid);
          removed++;
        }
      }

      // Save the updated map
      await this.saveEmailUIDs();

      console.log(`Sync index updated: ${removed} entries removed, ${kept} entries kept`);
      return { removed, kept };
    } catch (error) {
      console.error('Error updating sync index:', error);
      throw error;
    }
  }
}
