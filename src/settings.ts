import { EmailSyncSettings } from './types';

export type { EmailSyncSettings };

export const DEFAULT_SETTINGS: EmailSyncSettings = {
  imapHost: '',
  imapPort: 993,
  username: '',
  password: '',
  authMethod: 'outlook_api',
  oauth2Provider: 'outlook',
  oauth2ClientId: '',
  oauth2ClientSecret: '',
  oauth2RefreshToken: '',
  connectionSecurity: 'ssl',
  syncFolders: ['INBOX', 'Sent'],
  destinationFolder: 'Emails',
  daysToSync: 180,
  maxFileAge: 180,
  autoDeleteOldFiles: true,
  autoSyncEnabled: false,
  autoSyncInterval: 30
};

export function validateSettings(settings: EmailSyncSettings): string[] {
  const errors: string[] = [];

  if (!settings.imapHost.trim()) {
    errors.push('IMAP host is required');
  }

  if (settings.imapPort < 1 || settings.imapPort > 65535) {
    errors.push('IMAP port must be between 1 and 65535');
  }

  if (!settings.username.trim()) {
    errors.push('Username is required');
  }

  if (settings.authMethod === 'password' && !settings.password.trim()) {
    errors.push('Password is required for password authentication');
  }

  if (settings.authMethod === 'oauth2') {
    if (!settings.oauth2ClientId.trim()) {
      errors.push('OAuth2 Client ID is required');
    }
    if (!settings.oauth2ClientSecret.trim()) {
      errors.push('OAuth2 Client Secret is required');
    }
    if (!settings.oauth2RefreshToken.trim()) {
      errors.push('OAuth2 Refresh Token is required');
    }
  }

  if (settings.daysToSync < 1) {
    errors.push('Days to sync must be at least 1');
  }

  if (settings.maxFileAge < 1) {
    errors.push('Maximum file age must be at least 1 day');
  }

  if (settings.autoSyncEnabled && settings.autoSyncInterval < 1) {
    errors.push('Auto sync interval must be at least 1 minute');
  }

  if (settings.syncFolders.length === 0) {
    errors.push('At least one folder must be selected for syncing');
  }

  if (!settings.destinationFolder.trim()) {
    errors.push('Destination folder is required');
  }

  return errors;
}
