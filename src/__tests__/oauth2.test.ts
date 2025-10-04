import { OAuth2Manager } from '../utils/oauth2';
import { EmailSyncSettings } from '../types';

describe('OAuth2Manager', () => {
  const mockSettings: EmailSyncSettings = {
    imapHost: 'imap.gmail.com',
    imapPort: 993,
    username: 'test@example.com',
    password: '',
    authMethod: 'oauth2',
    oauth2Provider: 'gmail',
    oauth2ClientId: 'test-client-id',
    oauth2ClientSecret: 'test-client-secret',
    oauth2RefreshToken: 'test-refresh-token',
    connectionSecurity: 'ssl',
    syncFolders: ['INBOX'],
    destinationFolder: 'Emails',
    daysToSync: 180,
    maxFileAge: 180,
    autoDeleteOldFiles: true,
    autoSyncEnabled: false,
    autoSyncInterval: 30
  };

  let oauth2Manager: OAuth2Manager;

  beforeEach(() => {
    oauth2Manager = new OAuth2Manager(mockSettings);
  });

  describe('getAuthUrl', () => {
    it('should generate Gmail auth URL', () => {
      const authUrl = oauth2Manager.getAuthUrl();
      
      expect(authUrl).toContain('accounts.google.com');
      expect(authUrl).toContain('client_id=test-client-id');
      expect(decodeURIComponent(authUrl)).toContain('scope=https://www.googleapis.com/auth/gmail.readonly');
      expect(authUrl).toContain('response_type=code');
    });

    it('should generate Outlook auth URL', () => {
      const outlookSettings = { ...mockSettings, oauth2Provider: 'outlook' as const };
      const outlookManager = new OAuth2Manager(outlookSettings);
      const authUrl = outlookManager.getAuthUrl();
      
      expect(authUrl).toContain('login.microsoftonline.com');
      expect(authUrl).toContain('client_id=test-client-id');
      expect(decodeURIComponent(authUrl)).toContain('scope=https://graph.microsoft.com/Mail.Read');
    });

    it('should throw error for unsupported provider', () => {
      const customSettings = { ...mockSettings, oauth2Provider: 'custom' as const };
      const customManager = new OAuth2Manager(customSettings);
      
      expect(() => customManager.getAuthUrl()).toThrow('Unsupported OAuth2 provider: custom');
    });
  });

  describe('isTokenExpired', () => {
    it('should return true for expired token', () => {
      const tokenTimestamp = Date.now() - 3600000;
      const expiresIn = 1800;
      
      expect(oauth2Manager.isTokenExpired(tokenTimestamp, expiresIn)).toBe(true);
    });

    it('should return false for valid token', () => {
      const tokenTimestamp = Date.now();
      const expiresIn = 3600;
      
      expect(oauth2Manager.isTokenExpired(tokenTimestamp, expiresIn)).toBe(false);
    });
  });

  describe('exchangeCodeForTokens', () => {
    it('should throw error for unsupported provider', async () => {
      const customSettings = { ...mockSettings, oauth2Provider: 'custom' as const };
      const customManager = new OAuth2Manager(customSettings);
      
      await expect(customManager.exchangeCodeForTokens('test-code'))
        .rejects.toThrow('Unsupported OAuth2 provider: custom');
    });
  });

  describe('refreshAccessToken', () => {
    it('should throw error for unsupported provider', async () => {
      const customSettings = { ...mockSettings, oauth2Provider: 'custom' as const };
      const customManager = new OAuth2Manager(customSettings);
      
      await expect(customManager.refreshAccessToken())
        .rejects.toThrow('Unsupported OAuth2 provider: custom');
    });
  });
});
