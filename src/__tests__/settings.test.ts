import { DEFAULT_SETTINGS, validateSettings } from '../settings';
import { EmailSyncSettings } from '../types';

describe('Settings', () => {
  describe('DEFAULT_SETTINGS', () => {
    it('should have all required properties', () => {
      expect(DEFAULT_SETTINGS).toHaveProperty('imapHost');
      expect(DEFAULT_SETTINGS).toHaveProperty('imapPort');
      expect(DEFAULT_SETTINGS).toHaveProperty('username');
      expect(DEFAULT_SETTINGS).toHaveProperty('password');
      expect(DEFAULT_SETTINGS).toHaveProperty('authMethod');
      expect(DEFAULT_SETTINGS).toHaveProperty('connectionSecurity');
      expect(DEFAULT_SETTINGS).toHaveProperty('syncFolders');
      expect(DEFAULT_SETTINGS).toHaveProperty('destinationFolder');
      expect(DEFAULT_SETTINGS).toHaveProperty('daysToSync');
      expect(DEFAULT_SETTINGS).toHaveProperty('maxFileAge');
      expect(DEFAULT_SETTINGS).toHaveProperty('autoDeleteOldFiles');
      expect(DEFAULT_SETTINGS).toHaveProperty('autoSyncEnabled');
      expect(DEFAULT_SETTINGS).toHaveProperty('autoSyncInterval');
    });

    it('should have sensible default values', () => {
      expect(DEFAULT_SETTINGS.imapPort).toBe(993);
      expect(DEFAULT_SETTINGS.authMethod).toBe('outlook_api');
      expect(DEFAULT_SETTINGS.connectionSecurity).toBe('ssl');
      expect(DEFAULT_SETTINGS.syncFolders).toEqual(['INBOX', 'Sent']);
      expect(DEFAULT_SETTINGS.destinationFolder).toBe('Emails');
      expect(DEFAULT_SETTINGS.daysToSync).toBe(180);
      expect(DEFAULT_SETTINGS.maxFileAge).toBe(180);
      expect(DEFAULT_SETTINGS.autoDeleteOldFiles).toBe(true);
      expect(DEFAULT_SETTINGS.autoSyncEnabled).toBe(false);
      expect(DEFAULT_SETTINGS.autoSyncInterval).toBe(30);
    });
  });

  describe('validateSettings', () => {
    it('should return no errors for valid settings', () => {
      const validSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        password: 'password123'
      };

      const errors = validateSettings(validSettings);
      expect(errors).toHaveLength(0);
    });

    it('should return error for missing IMAP host', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: '',
        username: 'test@example.com',
        password: 'password123'
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('IMAP host is required');
    });

    it('should return error for invalid port', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        imapPort: 0,
        username: 'test@example.com',
        password: 'password123'
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('IMAP port must be between 1 and 65535');
    });

    it('should return error for missing username', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: '',
        password: 'password123'
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('Username is required');
    });

    it('should return error for missing password when auth method is password', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        authMethod: 'password',
        password: ''
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('Password is required for password authentication');
    });

    it('should return error for missing OAuth2 credentials when auth method is oauth2', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        authMethod: 'oauth2',
        oauth2ClientId: '',
        oauth2ClientSecret: '',
        oauth2RefreshToken: ''
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('OAuth2 Client ID is required');
      expect(errors).toContain('OAuth2 Client Secret is required');
      expect(errors).toContain('OAuth2 Refresh Token is required');
    });

    it('should return error for invalid days to sync', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        password: 'password123',
        daysToSync: 0
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('Days to sync must be at least 1');
    });

    it('should return error for invalid maximum file age', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        password: 'password123',
        maxFileAge: 0
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('Maximum file age must be at least 1 day');
    });

    it('should return error for empty sync folders', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        password: 'password123',
        syncFolders: []
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('At least one folder must be selected for syncing');
    });

    it('should return error for missing destination folder', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        password: 'password123',
        destinationFolder: ''
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('Destination folder is required');
    });

    it('should return error for invalid auto sync interval when enabled', () => {
      const invalidSettings: EmailSyncSettings = {
        ...DEFAULT_SETTINGS,
        imapHost: 'imap.gmail.com',
        username: 'test@example.com',
        password: 'password123',
        autoSyncEnabled: true,
        autoSyncInterval: 0
      };

      const errors = validateSettings(invalidSettings);
      expect(errors).toContain('Auto sync interval must be at least 1 minute');
    });
  });
});
