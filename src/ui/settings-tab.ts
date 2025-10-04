import { App, PluginSettingTab, Setting } from 'obsidian';
import { EmailSyncPlugin } from '../main';
import { EmailSyncSettings } from '../types';

export class EmailSyncSettingTab extends PluginSettingTab {
  plugin: EmailSyncPlugin;

  constructor(app: App, plugin: EmailSyncPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Email Sync Settings' });

    new Setting(containerEl)
      .setName('IMAP Host')
      .setDesc('IMAP server hostname (e.g., imap.gmail.com)')
      .addText(text => text
        .setPlaceholder('imap.gmail.com')
        .setValue(this.plugin.settings.imapHost)
        .onChange(async (value) => {
          this.plugin.settings.imapHost = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('IMAP Port')
      .setDesc('IMAP server port')
      .addText(text => text
        .setPlaceholder('993')
        .setValue(this.plugin.settings.imapPort.toString())
        .onChange(async (value) => {
          const port = parseInt(value);
          if (!isNaN(port)) {
            this.plugin.settings.imapPort = port;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName('Connection Security')
      .setDesc('Choose your connection security method')
      .addDropdown(dropdown => dropdown
        .addOption('ssl', 'SSL/TLS (Recommended)')
        .addOption('starttls', 'STARTTLS')
        .addOption('none', 'Unencrypted (Not Recommended)')
        .setValue(this.plugin.settings.connectionSecurity)
        .onChange(async (value: 'ssl' | 'starttls' | 'none') => {
          this.plugin.settings.connectionSecurity = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Username')
      .setDesc('Your email username')
      .addText(text => text
        .setPlaceholder('user@example.com')
        .setValue(this.plugin.settings.username)
        .onChange(async (value) => {
          this.plugin.settings.username = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Authentication Method')
      .setDesc('Choose your authentication method')
      .addDropdown(dropdown => dropdown
        .addOption('password', 'Username/Password')
        .addOption('oauth2', 'OAuth2')
        .setValue(this.plugin.settings.authMethod)
        .onChange(async (value: 'password' | 'oauth2') => {
          this.plugin.settings.authMethod = value;
          await this.plugin.saveSettings();
          this.display();
        }));

    if (this.plugin.settings.authMethod === 'password') {
      new Setting(containerEl)
        .setName('Password')
        .setDesc('Your email password or app-specific password')
        .addText(text => text
          .setPlaceholder('Enter your password')
          .setValue(this.plugin.settings.password)
          .inputEl.type = 'password')
        .addText(text => text
          .onChange(async (value) => {
            this.plugin.settings.password = value;
            await this.plugin.saveSettings();
          }));
    }

    if (this.plugin.settings.authMethod === 'oauth2') {
      new Setting(containerEl)
        .setName('OAuth2 Provider')
        .setDesc('Choose your OAuth2 provider')
        .addDropdown(dropdown => dropdown
          .addOption('gmail', 'Gmail')
          .addOption('outlook', 'Outlook')
          .addOption('custom', 'Custom')
          .setValue(this.plugin.settings.oauth2Provider)
          .onChange(async (value: 'gmail' | 'outlook' | 'custom') => {
            this.plugin.settings.oauth2Provider = value;
            await this.plugin.saveSettings();
          }));

      new Setting(containerEl)
        .setName('OAuth2 Client ID')
        .setDesc('Your OAuth2 client ID')
        .addText(text => text
          .setPlaceholder('Enter your client ID')
          .setValue(this.plugin.settings.oauth2ClientId)
          .onChange(async (value) => {
            this.plugin.settings.oauth2ClientId = value;
            await this.plugin.saveSettings();
          }));

      new Setting(containerEl)
        .setName('OAuth2 Client Secret')
        .setDesc('Your OAuth2 client secret')
        .addText(text => text
          .setPlaceholder('Enter your client secret')
          .setValue(this.plugin.settings.oauth2ClientSecret)
          .inputEl.type = 'password')
        .addText(text => text
          .onChange(async (value) => {
            this.plugin.settings.oauth2ClientSecret = value;
            await this.plugin.saveSettings();
          }));

      new Setting(containerEl)
        .setName('OAuth2 Refresh Token')
        .setDesc('Your OAuth2 refresh token')
        .addText(text => text
          .setPlaceholder('Enter your refresh token')
          .setValue(this.plugin.settings.oauth2RefreshToken)
          .inputEl.type = 'password')
        .addText(text => text
          .onChange(async (value) => {
            this.plugin.settings.oauth2RefreshToken = value;
            await this.plugin.saveSettings();
          }));
    }

    new Setting(containerEl)
      .setName('Sync Folders')
      .setDesc('Comma-separated list of folders to sync (e.g., INBOX, Sent)')
      .addText(text => text
        .setPlaceholder('INBOX, Sent')
        .setValue(this.plugin.settings.syncFolders.join(', '))
        .onChange(async (value) => {
          this.plugin.settings.syncFolders = value.split(',').map(f => f.trim()).filter(f => f);
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Destination Folder')
      .setDesc('Folder in your vault where emails will be stored')
      .addText(text => text
        .setPlaceholder('Emails')
        .setValue(this.plugin.settings.destinationFolder)
        .onChange(async (value) => {
          this.plugin.settings.destinationFolder = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Days to Sync')
      .setDesc('Number of days back to sync emails from')
      .addText(text => text
        .setPlaceholder('180')
        .setValue(this.plugin.settings.daysToSync.toString())
        .onChange(async (value) => {
          const days = parseInt(value);
          if (!isNaN(days)) {
            this.plugin.settings.daysToSync = days;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName('Maximum File Age')
      .setDesc('Maximum age in days for email files (older files will be automatically deleted)')
      .addText(text => text
        .setPlaceholder('180')
        .setValue(this.plugin.settings.maxFileAge.toString())
        .onChange(async (value) => {
          const days = parseInt(value);
          if (!isNaN(days)) {
            this.plugin.settings.maxFileAge = days;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName('Auto Delete Old Files')
      .setDesc('Automatically delete email files older than the maximum file age')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.autoDeleteOldFiles)
        .onChange(async (value) => {
          this.plugin.settings.autoDeleteOldFiles = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName('Auto Sync')
      .setDesc('Enable automatic syncing in the background')
      .addToggle(toggle => toggle
        .setValue(this.plugin.settings.autoSyncEnabled)
        .onChange(async (value) => {
          this.plugin.settings.autoSyncEnabled = value;
          await this.plugin.saveSettings();
          this.display();
        }));

    if (this.plugin.settings.autoSyncEnabled) {
      new Setting(containerEl)
        .setName('Auto Sync Interval')
        .setDesc('Interval in minutes for automatic sync (0 = disabled)')
        .addText(text => text
          .setPlaceholder('30')
          .setValue(this.plugin.settings.autoSyncInterval.toString())
          .onChange(async (value) => {
            const minutes = parseInt(value);
            if (!isNaN(minutes)) {
              this.plugin.settings.autoSyncInterval = minutes;
              await this.plugin.saveSettings();
            }
          }));
    }

    new Setting(containerEl)
      .setName('Test Connection')
      .setDesc('Test your IMAP connection settings')
      .addButton(button => button
        .setButtonText('Test Connection')
        .onClick(async () => {
          await this.plugin.testConnection();
        }));

    new Setting(containerEl)
      .setName('Sync Now')
      .setDesc('Manually trigger email synchronization')
      .addButton(button => button
        .setButtonText('Sync Emails')
        .onClick(async () => {
          await this.plugin.syncEmails();
        }));
  }
}
