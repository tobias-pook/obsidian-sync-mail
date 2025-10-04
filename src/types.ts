export interface EmailSyncSettings {
  imapHost: string;
  imapPort: number;
  username: string;
  password: string;
  authMethod: 'password' | 'oauth2';
  oauth2Provider: 'gmail' | 'outlook' | 'custom';
  oauth2ClientId: string;
  oauth2ClientSecret: string;
  oauth2RefreshToken: string;
  connectionSecurity: 'ssl' | 'starttls' | 'none';
  syncFolders: string[];
  destinationFolder: string;
  daysToSync: number;
  maxFileAge: number;
  autoDeleteOldFiles: boolean;
  autoSyncEnabled: boolean;
  autoSyncInterval: number;
}

export interface EmailUID {
  uid: number;
  filePath: string;
  lastModified: number;
}

export interface EmailData {
  uid: number;
  subject: string;
  from: string;
  to: string;
  date: Date;
  body: string;
  folder: string;
}

export interface IMAPConnectionConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass?: string;
    oauth2?: {
      user: string;
      accessToken: string;
    };
  };
}

export interface OAuth2TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}
