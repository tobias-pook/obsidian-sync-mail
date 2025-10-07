import { Plugin, Notice } from 'obsidian';
import { EmailSyncSettings, DEFAULT_SETTINGS, validateSettings } from './settings';
import { SyncManager } from './utils/sync-manager';
import { EmailSyncSettingTab } from './ui/settings-tab';
import { registerCommands } from './commands';

export class EmailSyncPlugin extends Plugin {
  settings: EmailSyncSettings;
  syncManager: SyncManager | null = null;
  autoSyncInterval: number | null = null;

  async onload() {
    await this.loadSettings();

    this.syncManager = new SyncManager(this.app, this.settings);
    await this.syncManager.initialize();

    this.addRibbonIcon('mail', 'Email Sync', async () => {
      await this.syncEmails();
    });

    registerCommands(this);

    this.addSettingTab(new EmailSyncSettingTab(this.app, this));

    if (this.settings.autoSyncEnabled && this.settings.autoSyncInterval > 0) {
      this.startAutoSync();
    }
  }

  onunload() {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
    }
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    const errors = validateSettings(this.settings);
    if (errors.length > 0) {
      new Notice(`Settings validation failed: ${errors.join(', ')}`);
      return;
    }

    await this.saveData(this.settings);

    if (this.syncManager) {
      this.syncManager = new SyncManager(this.app, this.settings);
      await this.syncManager.initialize();
    }

    if (this.settings.autoSyncEnabled && this.settings.autoSyncInterval > 0) {
      this.startAutoSync();
    } else {
      this.stopAutoSync();
    }
  }

  async syncEmails() {
    if (!this.syncManager) {
      new Notice('Sync manager not initialized');
      return;
    }

    try {
      await this.syncManager.syncEmails();
    } catch (error) {
      console.error('Email sync failed:', error);
      new Notice(`Email sync failed: ${error}`);
    }
  }

  async testConnection() {
    if (!this.syncManager) {
      new Notice('Sync manager not initialized');
      return;
    }

    try {
      await this.syncManager.testConnection();
    } catch (error) {
      console.error('Connection test failed:', error);
      new Notice(`Connection test failed: ${error}`);
    }
  }

  async resetSyncIndex() {
    if (!this.syncManager) {
      new Notice('Sync manager not initialized');
      return;
    }

    try {
      await this.syncManager.resetSyncIndex();
    } catch (error) {
      console.error('Reset sync index failed:', error);
      throw error;
    }
  }

  async updateSyncIndex() {
    if (!this.syncManager) {
      new Notice('Sync manager not initialized');
      return;
    }

    try {
      return await this.syncManager.updateSyncIndex();
    } catch (error) {
      console.error('Update sync index failed:', error);
      throw error;
    }
  }

  private startAutoSync() {
    this.stopAutoSync();

    if (this.settings.autoSyncInterval > 0) {
      const intervalMs = this.settings.autoSyncInterval * 60 * 1000;
      this.autoSyncInterval = window.setInterval(async () => {
        try {
          await this.syncEmails();
        } catch (error) {
          console.error('Auto sync failed:', error);
        }
      }, intervalMs);
    }
  }

  private stopAutoSync() {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
    }
  }
}

export default EmailSyncPlugin;
