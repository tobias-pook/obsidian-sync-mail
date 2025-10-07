import * as Imap from 'imap';
import { EmailData, IMAPConnectionConfig } from '../types';

// XOAUTH2 implementation for Gmail
function generateXOAuth2String(user: string, accessToken: string): string {
  const authString = `user=${user}\x01auth=Bearer ${accessToken}\x01\x01`;
  return Buffer.from(authString).toString('base64');
}

interface ImapBox {
  [key: string]: any;
  children?: ImapBox;
}

interface ImapMessage {
  on(event: string, callback: (...args: any[]) => void): void;
  once(event: string, callback: (...args: any[]) => void): void;
}

interface ImapFetch {
  on(event: string, callback: (...args: any[]) => void): void;
  once(event: string, callback: (...args: any[]) => void): void;
}

export class IMAPClient {
  private imap: any;
  private config: IMAPConnectionConfig;

  constructor(config: IMAPConnectionConfig) {
    this.config = config;

    const imapConfig: any = {
      user: config.auth.user,
      host: config.host,
      port: config.port,
      tls: config.secure,
      tlsOptions: { rejectUnauthorized: false }
    };

    // Handle different authentication methods
    if (config.auth.pass) {
      // Username/Password authentication (including App Passwords)
      imapConfig.password = config.auth.pass;
      console.log('Using password authentication');
    } else if (config.auth.oauth2) {
      // OAuth2 authentication - try XOAUTH2 as password
      const xoauth2String = generateXOAuth2String(config.auth.user, config.auth.oauth2.accessToken);
      console.log('XOAUTH2 string generated:', xoauth2String.substring(0, 50) + '...');

      // Try using XOAUTH2 string as password (some libraries support this)
      imapConfig.password = xoauth2String;
      imapConfig.xoauth2 = xoauth2String;

      console.log('Using XOAUTH2 string as password');
    }

    // Fix the constructor issue by using the default export
    this.imap = new (Imap as any).default(imapConfig);
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.imap.once('ready', () => {
        console.log('IMAP connection ready');
        resolve();
      });

      this.imap.once('error', (err: Error) => {
        console.error('IMAP connection error:', err);
        reject(err);
      });

      console.log('Attempting IMAP connection...');
      this.imap.connect();
    });
  }

  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      this.imap.end();
      this.imap.once('end', () => {
        resolve();
      });
    });
  }

  async getFolders(): Promise<string[]> {
    return new Promise((resolve, reject) => {
      this.imap.getBoxes((err: Error | null, boxes: ImapBox) => {
        if (err) {
          reject(err);
          return;
        }

        const folders: string[] = [];
        const extractFolders = (boxList: ImapBox, prefix = '') => {
          for (const [name, box] of Object.entries(boxList)) {
            const fullName = prefix + name;
            folders.push(fullName);
            if (box.children) {
              extractFolders(box.children, fullName + '/');
            }
          }
        };

        extractFolders(boxes);
        resolve(folders);
      });
    });
  }

  async getEmailsFromFolder(folderName: string, daysToSync: number): Promise<EmailData[]> {
    return new Promise((resolve, reject) => {
      this.imap.openBox(folderName, true, (err: Error | null, box: any) => {
        if (err) {
          reject(err);
          return;
        }

        const since = new Date();
        since.setDate(since.getDate() - daysToSync);

        const searchCriteria = ['SINCE', since];
        const fetchOptions = {
          bodies: '',
          struct: true
        };

        this.imap.search(searchCriteria, (err: Error | null, results: number[]) => {
          if (err) {
            reject(err);
            return;
          }

          if (results.length === 0) {
            resolve([]);
            return;
          }

          const emails: EmailData[] = [];
          const fetch = this.imap.fetch(results, fetchOptions) as ImapFetch;

          fetch.on('message', (msg: ImapMessage, seqno: number) => {
            let buffer = '';
            let uid: number | null = null;
            let subject = '';
            let from = '';
            let to = '';
            let date = new Date();
            let body = '';

            msg.on('body', (stream: any) => {
              stream.on('data', (chunk: Buffer) => {
                buffer += chunk.toString('utf8');
              });

              stream.once('end', () => {
                try {
                  const parsed = this.parseEmail(buffer);
                  emails.push({
                    uid: uid || seqno,
                    subject: parsed.subject || subject,
                    from: parsed.from || from,
                    to: parsed.to || to,
                    date: parsed.date || date,
                    body: parsed.body || body,
                    folder: folderName
                  });
                } catch (error) {
                  console.error('Error parsing email:', error);
                }
              });
            });

            msg.once('attributes', (attrs: any) => {
              uid = attrs.uid;
              subject = attrs.flags?.includes('\\Seen') ? 'Read' : 'Unread';
            });

            msg.once('end', () => {
              // Message processing complete
            });
          });

          fetch.once('error', (err: Error) => {
            reject(err);
          });

          fetch.once('end', () => {
            resolve(emails);
          });
        });
      });
    });
  }

  private parseEmail(rawEmail: string): Partial<EmailData> {
    const lines = rawEmail.split('\n');
    let subject = '';
    let from = '';
    let to = '';
    let date = new Date();
    let body = '';
    let inBody = false;

    for (const line of lines) {
      if (line.startsWith('Subject: ')) {
        subject = line.substring(9).trim();
      } else if (line.startsWith('From: ')) {
        from = line.substring(6).trim();
      } else if (line.startsWith('To: ')) {
        to = line.substring(4).trim();
      } else if (line.startsWith('Date: ')) {
        const dateStr = line.substring(6).trim();
        const parsedDate = new Date(dateStr);
        if (!isNaN(parsedDate.getTime())) {
          date = parsedDate;
        }
      } else if (line.trim() === '') {
        inBody = true;
      } else if (inBody) {
        body += line + '\n';
      }
    }

    return {
      subject,
      from,
      to,
      date,
      body: body.trim()
    };
  }

  async getEmailUIDs(folderName: string): Promise<number[]> {
    return new Promise((resolve, reject) => {
      this.imap.openBox(folderName, true, (err: Error | null, box: any) => {
        if (err) {
          reject(err);
          return;
        }

        const since = new Date();
        since.setDate(since.getDate() - 180);

        const searchCriteria = ['SINCE', since];

        this.imap.search(searchCriteria, (err: Error | null, results: number[]) => {
          if (err) {
            reject(err);
            return;
          }

          resolve(results);
        });
      });
    });
  }
}