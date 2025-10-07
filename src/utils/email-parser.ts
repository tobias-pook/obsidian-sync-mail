import { EmailData } from '../types';

export class EmailParser {
  static emailToMarkdown(email: EmailData): string {
    const dateStr = email.date.toISOString().split('T')[0];
    const timeStr = email.date.toLocaleTimeString();

    const title = email.subject || 'No Subject';

    // Determine email type based on folder or content
    const emailType = this.determineEmailType(email);

    // Escape YAML values to prevent syntax errors
    const escapedFrom = this.escapeYamlValue(email.from);
    const escapedTo = this.escapeYamlValue(email.to);

    const markdown = `---
type: ${emailType}
from: ${escapedFrom}
to: ${escapedTo}
date: ${dateStr} at ${timeStr}
folder: ${email.folder}
UID: "${email.uid}"
---

# ${title}

${this.formatEmailBody(email.body)}

---

*Imported on ${new Date().toISOString()}*`;

    return markdown;
  }

  static generateFilename(email: EmailData): string {
    const dateStr = email.date.toISOString().split('T')[0];
    const sanitizedSubject = this.sanitizeFilename(email.subject);
    const maxLength = 50;

    let filename = `${dateStr}_${sanitizedSubject}`;

    if (filename.length > maxLength) {
      filename = filename.substring(0, maxLength);
    }

    filename = filename.replace(/[^a-zA-Z0-9\-_]/g, '-');
    filename = filename.replace(/-+/g, '-');
    filename = filename.replace(/^-|-$/g, '');

    if (!filename || filename === dateStr + '_') {
      filename = `${dateStr}_email-${email.uid}`;
    }

    return `${filename}.md`;
  }

  private static escapeYamlValue(value: string): string {
    // If the value contains special YAML characters, wrap it in quotes
    if (value.includes('<') || value.includes('>') || value.includes(':') ||
        value.includes('"') || value.includes("'") || value.includes('\\') ||
        value.startsWith(' ') || value.endsWith(' ')) {
      // Escape quotes and backslashes, then wrap in double quotes
      const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return `"${escaped}"`;
    }
    return value;
  }

  private static determineEmailType(email: EmailData): string {
    // Check if it's from a sent folder
    if (email.folder.toLowerCase().includes('sent') ||
        email.folder.toLowerCase().includes('outbox') ||
        email.folder.toLowerCase().includes('drafts')) {
      return 'outgoing email';
    }

    // Check for automated emails based on common patterns (check this first)
    const automatedPatterns = [
      'noreply', 'no-reply', 'donotreply', 'do-not-reply',
      'automated', 'system', 'notification', 'alert',
      'newsletter', 'marketing', 'promotion'
    ];

    const fromLower = email.from.toLowerCase();
    const subjectLower = email.subject.toLowerCase();

    for (const pattern of automatedPatterns) {
      if (fromLower.includes(pattern) || subjectLower.includes(pattern)) {
        return 'automated email';
      }
    }

    // Check if it's from common incoming folders
    if (email.folder.toLowerCase().includes('inbox') ||
        email.folder.toLowerCase().includes('received')) {
      return 'incoming email';
    }

    // Default to incoming email
    return 'incoming email';
  }

  private static sanitizeFilename(str: string): string {
    return str
      .replace(/[<>:"/\\|?*]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 100);
  }

  private static formatEmailBody(body: string): string {
    if (!body) {
      return '*No content available*';
    }

    let formatted = body
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .trim();

    const lines = formatted.split('\n');
    const formattedLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed === '') {
        formattedLines.push('');
        continue;
      }

      if (trimmed.startsWith('>')) {
        formattedLines.push(`> ${trimmed.substring(1)}`);
      } else if (trimmed.match(/^[A-Z][A-Z\s]+:$/)) {
        formattedLines.push(`**${trimmed}**`);
      } else if (trimmed.match(/^https?:\/\/\S+$/)) {
        formattedLines.push(`[${trimmed}](${trimmed})`);
      } else {
        formattedLines.push(trimmed);
      }
    }

    return formattedLines.join('\n');
  }

  static extractPlainTextFromHtml(html: string): string {
    if (!html) return '';

    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  static parseEmailHeaders(headers: any): Partial<EmailData> {
    const result: Partial<EmailData> = {};

    if (headers.subject) {
      result.subject = Array.isArray(headers.subject) 
        ? headers.subject[0] 
        : headers.subject;
    }

    if (headers.from) {
      const from = Array.isArray(headers.from) ? headers.from[0] : headers.from;
      result.from = from.address || from;
    }

    if (headers.to) {
      const to = Array.isArray(headers.to) ? headers.to : [headers.to];
      result.to = to.map((t: any) => t.address || t).join(', ');
    }

    if (headers.date) {
      result.date = new Date(headers.date);
    }

    return result;
  }
}
