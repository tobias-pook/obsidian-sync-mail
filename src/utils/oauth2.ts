import { OAuth2TokenResponse, EmailSyncSettings } from '../types';

export class OAuth2Manager {
  private settings: EmailSyncSettings;

  constructor(settings: EmailSyncSettings) {
    this.settings = settings;
  }

  async startOAuth2Flow(): Promise<string> {
    if (!this.settings.oauth2ClientId || !this.settings.oauth2ClientSecret) {
      throw new Error('OAuth2 Client ID and Client Secret are required');
    }

    const authUrl = this.getAuthUrl();

    // Open the browser automatically
    if (typeof window !== 'undefined' && window.open) {
      window.open(authUrl, '_blank');
    }

    return authUrl;
  }

  getAuthUrl(): string {
    const baseUrls = {
      gmail: 'https://accounts.google.com/o/oauth2/v2/auth',
      outlook: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      custom: ''
    };

    const scopes = {
      gmail: 'https://www.googleapis.com/auth/gmail.readonly',
      outlook: 'https://graph.microsoft.com/Mail.Read',
      custom: ''
    };

    const baseUrl = baseUrls[this.settings.oauth2Provider];
    const scope = scopes[this.settings.oauth2Provider];

    if (!baseUrl || !scope) {
      throw new Error(`Unsupported OAuth2 provider: ${this.settings.oauth2Provider}`);
    }

    const params = new URLSearchParams({
      client_id: this.settings.oauth2ClientId,
      redirect_uri: 'urn:ietf:wg:oauth:2.0:oob',
      response_type: 'code',
      scope: scope,
      access_type: 'offline',
      prompt: 'consent'
    });

    return `${baseUrl}?${params.toString()}`;
  }

  async exchangeCodeForTokens(code: string): Promise<OAuth2TokenResponse> {
    const tokenUrls = {
      gmail: 'https://oauth2.googleapis.com/token',
      outlook: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      custom: ''
    };

    const tokenUrl = tokenUrls[this.settings.oauth2Provider];
    if (!tokenUrl) {
      throw new Error(`Unsupported OAuth2 provider: ${this.settings.oauth2Provider}`);
    }

    const body = new URLSearchParams({
      client_id: this.settings.oauth2ClientId,
      client_secret: this.settings.oauth2ClientSecret,
      code: code,
      grant_type: 'authorization_code',
      redirect_uri: 'urn:ietf:wg:oauth:2.0:oob'
    });

    try {
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OAuth2 token exchange failed: ${errorText}`);
      }

      const tokens = await response.json() as OAuth2TokenResponse;
      return tokens;
    } catch (error) {
      throw new Error(`Failed to exchange code for tokens: ${error}`);
    }
  }

  async refreshAccessToken(): Promise<string> {
    console.log('Refreshing OAuth2 access token...');

    const tokenUrls = {
      gmail: 'https://oauth2.googleapis.com/token',
      outlook: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      custom: ''
    };

    const tokenUrl = tokenUrls[this.settings.oauth2Provider];
    if (!tokenUrl) {
      throw new Error(`Unsupported OAuth2 provider: ${this.settings.oauth2Provider}`);
    }

    const body = new URLSearchParams({
      client_id: this.settings.oauth2ClientId,
      client_secret: this.settings.oauth2ClientSecret,
      refresh_token: this.settings.oauth2RefreshToken,
      grant_type: 'refresh_token'
    });

    console.log('Token refresh request:', {
      url: tokenUrl,
      clientId: this.settings.oauth2ClientId,
      hasRefreshToken: !!this.settings.oauth2RefreshToken
    });

    try {
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      });

      console.log('Token refresh response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Token refresh failed:', errorText);
        throw new Error(`OAuth2 token refresh failed: ${errorText}`);
      }

      const tokens = await response.json() as OAuth2TokenResponse;
      console.log('Token refresh successful, got access token');
      return tokens.access_token;
    } catch (error) {
      console.error('Token refresh error:', error);
      throw new Error(`Failed to refresh access token: ${error}`);
    }
  }

  async getAccessToken(): Promise<string> {
    try {
      return await this.refreshAccessToken();
    } catch (error) {
      throw new Error(`Failed to get access token: ${error}`);
    }
  }

  isTokenExpired(tokenTimestamp: number, expiresIn: number): boolean {
    const now = Date.now();
    const expirationTime = tokenTimestamp + (expiresIn * 1000);
    return now >= expirationTime;
  }
}
