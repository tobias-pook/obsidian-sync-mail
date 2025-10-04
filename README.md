# Email Sync for Obsidian

Securely fetch emails from an IMAP server and convert them to Markdown files in your Obsidian vault.

## Features

### Core Functionality
- **Email Fetching**: Connect to any IMAP server and fetch emails from multiple folders
- **Folder Selection**: Process emails from Inbox, Sent, and custom folders
- **Time-Based Filtering**: Fetch emails from a configurable time period (default: 180 days)
- **Markdown Conversion**: Convert emails to clean, readable Markdown format
- **Smart File Naming**: Generate unique, sanitized filenames based on date and subject

### Authentication & Security
- **Dual Auth Methods**:
  - Username/Password authentication
  - OAuth2 authentication for Gmail and Outlook
- **Flexible Connection Security**:
  - SSL/TLS (recommended)
  - STARTTLS
  - Unencrypted (with warning)
- **Secure Storage**: Credentials stored securely within Obsidian's plugin data

### Syncing & Archival
- **Age-Based Cleanup**: Automatically delete email files older than a configurable age (default: 180 days)
- **Optional Auto-Delete**: Toggle to disable automatic deletion of old files
- **State Tracking**: Maintain a persistent map of processed emails to prevent duplicates

### User Interface
- **Settings Tab**: Comprehensive configuration interface
- **Ribbon Icon**: Quick access to manual sync
- **Command Palette**: Commands for sync and connection testing
- **Automatic Sync**: Optional background syncing at configurable intervals

## Installation

### From Source

1. Clone this repository into your Obsidian plugins folder:
   ```bash
   cd /path/to/vault/.obsidian/plugins/
   git clone https://github.com/yourusername/obsidian-email-sync.git email-sync
   ```

2. Install dependencies:
   ```bash
   cd email-sync
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run build
   ```

4. Reload Obsidian and enable "Email Sync" in Settings → Community plugins

### Quick Installation Script

Alternatively, you can use the provided installation script:

1. Edit `install-plugin.sh` and set `VAULT_PATH` to your Obsidian vault path
2. Run the script:
   ```bash
   ./install-plugin.sh
   ```
3. Follow the instructions to enable the plugin in Obsidian

## Configuration

### Basic IMAP Setup

1. Open **Settings → Email Sync**
2. Enter your IMAP server details:
   - **Host**: Your IMAP server hostname (e.g., `imap.gmail.com`)
   - **Port**: IMAP port (default: 993 for SSL/TLS)
   - **Connection Security**: Choose SSL/TLS (recommended)
   - **Username**: Your email address
   - **Password**: Your email password or app-specific password

### Gmail Setup

For Gmail, you need to:
1. Enable IMAP in Gmail settings
2. Create an app-specific password:
   - Go to https://myaccount.google.com/apppasswords
   - Generate a new app password for "Mail"
   - Use this password in the plugin settings

### OAuth2 Setup (Advanced)

For OAuth2 authentication with Gmail or Outlook:

1. Create OAuth2 credentials:
   - **Gmail**: Create credentials at https://console.cloud.google.com
   - **Outlook**: Register app at https://portal.azure.com

2. In plugin settings:
   - Select **Authentication Method**: OAuth2
   - Choose your **OAuth2 Provider**
   - Enter **Client ID** and **Client Secret**
   - Follow the authorization flow to obtain a **Refresh Token**

### Sync Configuration

- **Sync Folders**: Comma-separated list of folders to sync (e.g., `INBOX, Sent`)
- **Destination Folder**: Folder in your vault where emails will be stored
- **Days to Sync**: Number of days back to sync emails from
- **Maximum File Age**: Maximum age in days for email files (older files will be automatically deleted)
- **Auto Delete Old Files**: Toggle to automatically delete email files older than the maximum file age

### Automatic Sync

- **Auto Sync**: Enable background syncing
- **Auto Sync Interval**: Interval in minutes between automatic syncs

## Usage

### Manual Sync

1. Click the mail icon in the ribbon, or
2. Open Command Palette (Ctrl/Cmd+P) and run "Email Sync: Sync emails now"

### Test Connection

Run "Email Sync: Test connection" from the Command Palette to verify your IMAP settings.

### Viewing Emails

Synced emails are stored as Markdown files in your configured destination folder. Each email includes:
- Subject as title
- From, To, Date, Folder, and UID metadata
- Formatted email body
- Import timestamp

## Email Format

Each email is converted to the following Markdown format:

```markdown
# Subject Line

## Email Details
- **From:** sender@example.com
- **To:** recipient@example.com
- **Date:** 2023-10-04 at 10:30:00
- **Folder:** INBOX
- **UID:** 12345

---

Email body content...

---

*Imported on 2023-10-04T12:00:00.000Z*
```

## Development

### Build Commands

- **Development**: `npm run dev` - Watch mode with auto-rebuild
- **Production**: `npm run build` - Production build
- **Test**: `npm test` - Run unit tests
- **Test Watch**: `npm test:watch` - Run tests in watch mode

### Project Structure

```
src/
  main.ts              # Plugin entry point
  settings.ts          # Settings interface and validation
  types.ts             # TypeScript interfaces
  commands/            # Command implementations
    index.ts
  ui/                  # UI components
    settings-tab.ts
  utils/               # Utility modules
    imap-client.ts     # IMAP connection and email fetching
    oauth2.ts          # OAuth2 authentication
    email-parser.ts    # Email to Markdown conversion
    sync-manager.ts    # Sync logic and state management
  __tests__/           # Unit tests
```

### Testing

The plugin includes comprehensive unit tests for:
- Email parsing and Markdown conversion
- Settings validation
- OAuth2 URL generation
- Filename sanitization

Run tests with `npm test`.

## Security & Privacy

- **Local-First**: All emails are stored locally in your vault
- **No Telemetry**: No data is collected or transmitted to third parties
- **Secure Credentials**: Passwords and tokens are stored securely using Obsidian's data storage
- **Explicit Consent**: Network requests are only made when you initiate a sync

## Troubleshooting

### Connection Issues

- Verify your IMAP server settings
- Ensure IMAP is enabled in your email provider
- Check firewall settings
- For Gmail, use an app-specific password

### Build Errors

- Run `npm install` to ensure all dependencies are installed
- Delete `node_modules` and reinstall if issues persist
- Ensure you're using Node.js 18+ LTS

### Sync Issues

- Check plugin console for detailed error messages (Ctrl/Cmd+Shift+I)
- Verify folder names match your IMAP server's folder structure
- Test connection before syncing

## License

MIT

## Support

For bugs and feature requests, please open an issue on GitHub.

## Credits

Built with the Obsidian Plugin API.