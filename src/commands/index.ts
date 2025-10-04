import { Plugin } from 'obsidian';
import { EmailSyncPlugin } from '../main';

export function registerCommands(plugin: EmailSyncPlugin) {
  plugin.addCommand({
    id: 'email-sync-sync-now',
    name: 'Email Sync: Sync emails now',
    callback: async () => {
      await plugin.syncEmails();
    }
  });

  plugin.addCommand({
    id: 'email-sync-test-connection',
    name: 'Email Sync: Test connection',
    callback: async () => {
      await plugin.testConnection();
    }
  });

  plugin.addCommand({
    id: 'email-sync-open-settings',
    name: 'Email Sync: Open settings',
    callback: () => {
      (plugin.app as any).setting.open();
      (plugin.app as any).setting.openTabById(plugin.manifest.id);
    }
  });
}
