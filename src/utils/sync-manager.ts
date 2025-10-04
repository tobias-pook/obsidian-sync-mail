import { App, Notice, TFile } from 'obsidian';
import { EmailSyncSettings, EmailUID, EmailData } from '../types';
import { IMAPClient } from './imap-client';
import { OAuth2Manager } from './oauth2';
import { EmailParser } from './email-parser';

export class SyncManager {
  private app: App;
  private settings: EmailSyncSettings;
  private imapClient: IMAPClient | null = null;
  private oauth2Manager: OAuth2Manager | null = null;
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
      
      await this.initializeIMAPClient();
      await this.imapClient!.connect();

      const allEmails: EmailData[] = [];
      
      for (const folder of this.settings.syncFolders) {
        try {
          const emails = await this.imapClient!.getEmailsFromFolder(folder, this.settings.daysToSync);
          allEmails.push(...emails);
        } catch (error) {
          console.error(`Error syncing folder ${folder}:`, error);
          new Notice(`Error syncing folder ${folder}: ${error}`);
        }
      }

      await this.processEmails(allEmails);
      await this.handleDeletedEmails();
      
      await this.imapClient!.disconnect();
      await this.saveEmailUIDs();
      
      new Notice(`Email sync completed. Processed ${allEmails.length} emails.`);
    } catch (error) {
      console.error('Email sync failed:', error);
      new Notice(`Email sync failed: ${error}`);
      throw error;
    }
  }

  private async initializeIMAPClient(): Promise<void> {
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

    this.imapClient = new IMAPClient(config);
  }

  private async processEmails(emails: EmailData[]): Promise<void> {
    const destinationFolder = this.settings.destinationFolder;
    await this.ensureFolderExists(destinationFolder);

    for (const email of emails) {
      try {
        if (this.emailUIDs.has(email.uid)) {
          continue;
        }

        const filename = EmailParser.generateFilename(email);
        const filePath = `${destinationFolder}/${filename}`;
        
        const markdown = EmailParser.emailToMarkdown(email);
        await this.app.vault.create(filePath, markdown);

        this.emailUIDs.set(email.uid, {
          uid: email.uid,
          filePath: filePath,
          lastModified: Date.now()
        });

      } catch (error) {
        console.error(`Error processing email ${email.uid}:`, error);
      }
    }
  }

  private async handleDeletedEmails(): Promise<void> {
    if (this.settings.archivalThreshold === 0) {
      return;
    }

    const currentUIDs = new Set<number>();
    
    for (const folder of this.settings.syncFolders) {
      try {
        const uids = await this.imapClient!.getEmailUIDs(folder);
        uids.forEach(uid => currentUIDs.add(uid));
      } catch (error) {
        console.error(`Error getting UIDs for folder ${folder}:`, error);
      }
    }

    const emailsToDelete: EmailUID[] = [];
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.settings.archivalThreshold);

    for (const [uid, emailUID] of this.emailUIDs) {
      if (!currentUIDs.has(uid)) {
        const emailDate = new Date(emailUID.lastModified);
        if (emailDate < cutoffDate) {
          emailsToDelete.push(emailUID);
        }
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
      new Notice(`Deleted ${emailsToDelete.length} archived emails.`);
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
      await this.initializeIMAPClient();
      await this.imapClient!.connect();
      const folders = await this.imapClient!.getFolders();
      await this.imapClient!.disconnect();
      
      new Notice(`Connection successful. Found ${folders.length} folders.`);
      return true;
    } catch (error) {
      new Notice(`Connection failed: ${error}`);
      return false;
    }
  }
}
