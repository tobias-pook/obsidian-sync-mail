import { App, PluginSettingTab, Setting, Modal, Notice } from 'obsidian';
import { EmailSyncPlugin } from '../main';
import { EmailSyncSettings } from '../types';
import { GmailOAuth2Modal } from './gmail-oauth2-modal';
import { OAuth2Manager } from '../utils/oauth2';

// Debounce utility function
function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
  let timeout: NodeJS.Timeout;
  return ((...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  }) as T;
}

class OAuth2Modal extends Modal {
  private plugin: EmailSyncPlugin;
  private oauth2Manager: OAuth2Manager;

  constructor(app: App, plugin: EmailSyncPlugin, oauth2Manager: OAuth2Manager) {
    super(app);
    this.plugin = plugin;
    this.oauth2Manager = oauth2Manager;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();

    this.titleEl.setText('OAuth2 Setup');

    contentEl.createEl('p', {
      text: 'Complete OAuth2 setup in 3 easy steps:',
      attr: { style: 'font-weight: bold; margin-bottom: 15px;' }
    });

    // Step 1
    const step1 = contentEl.createDiv();
    step1.style.cssText = 'margin: 10px 0; padding: 10px; background: var(--background-secondary); border-radius: 5px;';
    step1.createEl('p', { text: '1. Click "Start OAuth2 Flow" to open your browser', attr: { style: 'margin: 0 0 5px 0; font-weight: bold;' } });

    const startButton = step1.createEl('button', { text: 'Start OAuth2 Flow' });
    startButton.style.cssText = 'margin: 5px 0; padding: 8px 16px; background: var(--interactive-accent); color: var(--text-on-accent); border: none; border-radius: 4px; cursor: pointer;';
    startButton.onclick = async () => {
      try {
        const authUrl = await this.oauth2Manager.startOAuth2Flow();
        new Notice('Browser opened! Complete the authorization and copy the code.');
      } catch (error) {
        new Notice(`Error: ${error}`);
      }
    };

    // Step 2
    const step2 = contentEl.createDiv();
    step2.style.cssText = 'margin: 10px 0; padding: 10px; background: var(--background-secondary); border-radius: 5px;';
    step2.createEl('p', { text: '2. Copy the authorization code from the browser', attr: { style: 'margin: 0 0 5px 0; font-weight: bold;' } });
    step2.createEl('p', { text: 'After authorization, you\'ll see a code on the page. Copy it.', attr: { style: 'margin: 0; font-size: 0.9em; color: var(--text-muted);' } });

    // Step 3
    const step3 = contentEl.createDiv();
    step3.style.cssText = 'margin: 10px 0; padding: 10px; background: var(--background-secondary); border-radius: 5px;';
    step3.createEl('p', { text: '3. Paste the code below and click "Complete Setup"', attr: { style: 'margin: 0 0 5px 0; font-weight: bold;' } });

    const codeInput = step3.createEl('input', {
      attr: {
        type: 'text',
        placeholder: 'Paste authorization code here...',
        style: 'width: 100%; padding: 8px; margin: 5px 0; border: 1px solid var(--background-modifier-border); border-radius: 4px;'
      }
    });

    const completeButton = step3.createEl('button', { text: 'Complete Setup' });
    completeButton.style.cssText = 'margin: 5px 0; padding: 8px 16px; background: var(--interactive-accent); color: var(--text-on-accent); border: none; border-radius: 4px; cursor: pointer;';
    completeButton.onclick = async () => {
      const code = codeInput.value.trim();
      if (!code) {
        new Notice('Please enter the authorization code');
        return;
      }

      try {
        const tokens = await this.oauth2Manager.exchangeCodeForTokens(code);
        this.plugin.settings.oauth2RefreshToken = tokens.refresh_token;
        await this.plugin.saveSettings();

        new Notice('OAuth2 setup completed successfully!');
        this.close();
      } catch (error) {
        new Notice(`Error: ${error}`);
      }
    };
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}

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
        .onChange(debounce(async (value) => {
          this.plugin.settings.imapHost = value;
          await this.plugin.saveSettings();
        }, 5000)));

    new Setting(containerEl)
      .setName('IMAP Port')
      .setDesc('IMAP server port')
      .addText(text => text
        .setPlaceholder('993')
        .setValue(this.plugin.settings.imapPort.toString())
        .onChange(debounce(async (value) => {
          const port = parseInt(value);
          if (!isNaN(port)) {
            this.plugin.settings.imapPort = port;
            await this.plugin.saveSettings();
          }
        }, 5000)));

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
        .onChange(debounce(async (value) => {
          this.plugin.settings.username = value;
          await this.plugin.saveSettings();
        }, 5000)));

    new Setting(containerEl)
      .setName('Authentication Method')
      .setDesc('Choose your authentication method')
      .addDropdown(dropdown => dropdown
        .addOption('password', 'Username/Password (IMAP)')
        .addOption('app_password', 'App Password (Gmail IMAP)')
        .addOption('oauth2', 'OAuth2 (IMAP)')
        .addOption('gmail_api', 'Gmail API (Recommended)')
        .addOption('outlook_api', 'Outlook API (Primary Use Case)')
        .setValue(this.plugin.settings.authMethod)
        .onChange(async (value: 'password' | 'app_password' | 'oauth2' | 'gmail_api' | 'outlook_api') => {
          this.plugin.settings.authMethod = value;
          await this.plugin.saveSettings();
          this.display();
        }));

    if (this.plugin.settings.authMethod === 'password' || this.plugin.settings.authMethod === 'app_password') {
      const settingName = this.plugin.settings.authMethod === 'app_password' ? 'App Password' : 'Password';
      const settingDesc = this.plugin.settings.authMethod === 'app_password'
        ? 'Your Gmail App Password (16 characters, no spaces)'
        : 'Your email password or app-specific password';

      new Setting(containerEl)
        .setName(settingName)
        .setDesc(settingDesc)
        .addText(text => {
          text.setPlaceholder('Enter your password')
            .setValue(this.plugin.settings.password)
            .onChange(debounce(async (value: string) => {
              this.plugin.settings.password = value;
              await this.plugin.saveSettings();
            }, 5000));
          text.inputEl.type = 'password';
        });

      if (this.plugin.settings.authMethod === 'app_password') {
        containerEl.createEl('p', {
          text: 'To get a Gmail App Password: 1. Enable 2-Factor Authentication 2. Go to Google Account Settings 3. Security → App passwords 4. Generate password for "Mail"',
          attr: { style: 'font-size: 0.9em; color: var(--text-muted); margin-top: 5px;' }
        });
      }
    }

    if (this.plugin.settings.authMethod === 'gmail_api' || this.plugin.settings.authMethod === 'outlook_api') {
      const providerName = this.plugin.settings.authMethod === 'gmail_api' ? 'Gmail' : 'Outlook';
      const isPrimary = this.plugin.settings.authMethod === 'outlook_api';

      new Setting(containerEl)
        .setName(`${providerName} API Setup`)
        .setDesc(`Configure OAuth2 for ${providerName} API access${isPrimary ? ' (Primary Use Case)' : ''}`)
        .addButton(button => button
          .setButtonText(`Setup ${providerName} OAuth2`)
          .setCta()
          .onClick(async () => {
            try {
              if (this.plugin.settings.authMethod === 'gmail_api') {
                new GmailOAuth2Modal(this.plugin.settings, async (settings) => {
                  this.plugin.settings = settings;
                  await this.plugin.saveSettings();
                }).open();
              } else if (this.plugin.settings.authMethod === 'outlook_api') {
                // TODO: Implement Outlook API OAuth2 flow
                new Notice('Outlook API OAuth2 setup not yet implemented');
              }
            } catch (error) {
              new Notice(`Error setting up ${providerName} OAuth2: ${error}`);
            }
          }));

      containerEl.createEl('p', {
        text: `${providerName} API provides better reliability and features compared to IMAP.${isPrimary ? ' This is the recommended method for Outlook users.' : ''}`,
        attr: { style: 'font-size: 0.9em; color: var(--text-muted); margin-top: 5px;' }
      });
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
          .onChange(debounce(async (value) => {
            this.plugin.settings.oauth2ClientId = value;
            await this.plugin.saveSettings();
          }, 5000)));

      new Setting(containerEl)
        .setName('OAuth2 Client Secret')
        .setDesc('Your OAuth2 client secret')
        .addText(text => {
          text.setPlaceholder('Enter your client secret')
            .setValue(this.plugin.settings.oauth2ClientSecret)
            .onChange(debounce(async (value: string) => {
              this.plugin.settings.oauth2ClientSecret = value;
              await this.plugin.saveSettings();
            }, 5000));
          text.inputEl.type = 'password';
        });

      // Show current status
      if (this.plugin.settings.oauth2RefreshToken) {
        new Setting(containerEl)
          .setName('OAuth2 Status')
          .setDesc('✅ OAuth2 is configured and ready to use')
          .addButton(button => button
            .setButtonText('Reconfigure OAuth2')
            .onClick(() => {
              this.plugin.settings.oauth2RefreshToken = '';
              this.plugin.saveSettings();
              this.display();
            }));
      } else {
        new Setting(containerEl)
          .setName('OAuth2 Setup')
          .setDesc('Complete OAuth2 setup to enable email sync')
          .addButton(button => button
            .setButtonText('Setup OAuth2')
            .onClick(async () => {
              if (!this.plugin.settings.oauth2ClientId || !this.plugin.settings.oauth2ClientSecret) {
                new Notice('Please enter your Client ID and Client Secret first');
                return;
              }

              try {
                const oauth2Manager = new OAuth2Manager(this.plugin.settings);
                const modal = new OAuth2Modal(this.app, this.plugin, oauth2Manager);
                modal.open();
              } catch (error) {
                console.error('Error opening OAuth2 modal:', error);
                new Notice(`Error: ${error.message}`);
              }
            }));
      }
    }

    new Setting(containerEl)
      .setName('Sync Folders')
      .setDesc('Comma-separated list of folders to sync (e.g., INBOX, Sent)')
      .addText(text => text
        .setPlaceholder('INBOX, Sent')
        .setValue(this.plugin.settings.syncFolders.join(', '))
        .onChange(debounce(async (value) => {
          this.plugin.settings.syncFolders = value.split(',').map(f => f.trim()).filter(f => f);
          await this.plugin.saveSettings();
        }, 5000)));

    new Setting(containerEl)
      .setName('Destination Folder')
      .setDesc('Folder in your vault where emails will be stored')
      .addText(text => text
        .setPlaceholder('Emails')
        .setValue(this.plugin.settings.destinationFolder)
        .onChange(debounce(async (value) => {
          this.plugin.settings.destinationFolder = value;
          await this.plugin.saveSettings();
        }, 5000)));

    new Setting(containerEl)
      .setName('Days to Sync')
      .setDesc('Number of days back to sync emails from')
      .addText(text => text
        .setPlaceholder('180')
        .setValue(this.plugin.settings.daysToSync.toString())
        .onChange(debounce(async (value) => {
          const days = parseInt(value);
          if (!isNaN(days)) {
            this.plugin.settings.daysToSync = days;
            await this.plugin.saveSettings();
          }
        }, 5000)));

    new Setting(containerEl)
      .setName('Maximum File Age')
      .setDesc('Maximum age in days for email files (older files will be automatically deleted)')
      .addText(text => text
        .setPlaceholder('180')
        .setValue(this.plugin.settings.maxFileAge.toString())
        .onChange(debounce(async (value) => {
          const days = parseInt(value);
          if (!isNaN(days)) {
            this.plugin.settings.maxFileAge = days;
            await this.plugin.saveSettings();
          }
        }, 5000)));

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
          .onChange(debounce(async (value) => {
            const minutes = parseInt(value);
            if (!isNaN(minutes)) {
              this.plugin.settings.autoSyncInterval = minutes;
              await this.plugin.saveSettings();
            }
          }, 5000)));
    }

    // Sync Management Section
    containerEl.createEl('h3', { text: 'Sync Management' });

    new Setting(containerEl)
      .setName('Reset Sync Index')
      .setDesc('Clears the complete list of synced UIDs. This will cause all emails to be re-synced on the next sync.')
      .addButton(button => button
        .setButtonText('Reset Sync Index')
        .setWarning()
        .onClick(async () => {
          const confirmed = confirm('Are you sure you want to reset the sync index? This will cause all emails to be re-synced on the next sync.');
          if (confirmed) {
            try {
              await this.plugin.resetSyncIndex();
              new Notice('Sync index reset successfully!');
            } catch (error) {
              new Notice(`Error resetting sync index: ${error}`);
            }
          }
        }));

    new Setting(containerEl)
      .setName('Update Sync Index')
      .setDesc('Compares the sync index with available files and removes entries for files that no longer exist.')
      .addButton(button => button
        .setButtonText('Update Sync Index')
        .onClick(async () => {
          try {
            const result = await this.plugin.updateSyncIndex();
            if (result) {
              new Notice(`Sync index updated: ${result.removed} entries removed, ${result.kept} entries kept.`);
            } else {
              new Notice('Sync index update completed.');
            }
          } catch (error) {
            new Notice(`Error updating sync index: ${error}`);
          }
        }));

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
