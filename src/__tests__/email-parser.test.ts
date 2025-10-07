import { EmailParser } from '../utils/email-parser';
import { EmailData } from '../types';

describe('EmailParser', () => {
  const sampleEmail: EmailData = {
    uid: 123,
    subject: 'Test Email Subject',
    from: 'sender@example.com',
    to: 'recipient@example.com',
    date: new Date('2023-10-04T10:30:00Z'),
    body: 'This is a test email body.\n\nIt has multiple lines.',
    folder: 'INBOX'
  };

  describe('emailToMarkdown', () => {
    it('should convert email to markdown format with YAML frontmatter', () => {
      const markdown = EmailParser.emailToMarkdown(sampleEmail);

      expect(markdown).toContain('---');
      expect(markdown).toContain('type: incoming email');
      expect(markdown).toContain('from: sender@example.com');
      expect(markdown).toContain('to: recipient@example.com');
      expect(markdown).toContain('folder: INBOX');
      expect(markdown).toContain('UID: "123"');
      expect(markdown).toContain('# Test Email Subject');
      expect(markdown).toContain('This is a test email body.');
    });

    it('should properly escape YAML values with special characters', () => {
      const emailWithSpecialChars = {
        ...sampleEmail,
        from: '"service@paypal.de" <service@paypal.de>',
        to: 'Tobias Pook <tobi.p.planet@gmail.com>'
      };
      const markdown = EmailParser.emailToMarkdown(emailWithSpecialChars);

      expect(markdown).toContain('from: "\\"service@paypal.de\\" <service@paypal.de>"');
      expect(markdown).toContain('to: "Tobias Pook <tobi.p.planet@gmail.com>"');
    });

    it('should handle empty subject', () => {
      const emailWithEmptySubject = { ...sampleEmail, subject: '' };
      const markdown = EmailParser.emailToMarkdown(emailWithEmptySubject);

      expect(markdown).toContain('# No Subject');
    });

    it('should handle empty body', () => {
      const emailWithEmptyBody = { ...sampleEmail, body: '' };
      const markdown = EmailParser.emailToMarkdown(emailWithEmptyBody);

      expect(markdown).toContain('*No content available*');
    });

    it('should classify sent emails as outgoing', () => {
      const sentEmail = { ...sampleEmail, folder: 'Sent' };
      const markdown = EmailParser.emailToMarkdown(sentEmail);

      expect(markdown).toContain('type: outgoing email');
    });

    it('should classify automated emails correctly', () => {
      const automatedEmail = {
        ...sampleEmail,
        from: 'noreply@example.com',
        subject: 'Automated Notification'
      };
      const markdown = EmailParser.emailToMarkdown(automatedEmail);

      expect(markdown).toContain('type: automated email');
    });
  });

  describe('generateFilename', () => {
    it('should generate filename from date and subject', () => {
      const filename = EmailParser.generateFilename(sampleEmail);

      expect(filename).toBe('2023-10-04_Test-Email-Subject.md');
    });

    it('should sanitize special characters in filename', () => {
      const emailWithSpecialChars = {
        ...sampleEmail,
        subject: 'Test/Email:Subject*With?Special<Chars>'
      };
      const filename = EmailParser.generateFilename(emailWithSpecialChars);

      expect(filename).toBe('2023-10-04_TestEmailSubjectWithSpecialChars.md');
    });

    it('should handle empty subject', () => {
      const emailWithEmptySubject = { ...sampleEmail, subject: '' };
      const filename = EmailParser.generateFilename(emailWithEmptySubject);

      expect(filename).toBe('2023-10-04_email-123.md');
    });

    it('should limit filename length', () => {
      const longSubject = 'A'.repeat(100);
      const emailWithLongSubject = { ...sampleEmail, subject: longSubject };
      const filename = EmailParser.generateFilename(emailWithLongSubject);

      expect(filename.length).toBeLessThanOrEqual(55);
    });
  });

  describe('extractPlainTextFromHtml', () => {
    it('should extract plain text from HTML', () => {
      const html = '<p>This is <strong>bold</strong> text.</p><script>alert("test");</script>';
      const plainText = EmailParser.extractPlainTextFromHtml(html);

      expect(plainText).toBe('This is bold text.');
    });

    it('should handle empty HTML', () => {
      const plainText = EmailParser.extractPlainTextFromHtml('');
      expect(plainText).toBe('');
    });

    it('should decode HTML entities', () => {
      const html = '&lt;test&gt; &amp; &quot;quotes&quot;';
      const plainText = EmailParser.extractPlainTextFromHtml(html);

      expect(plainText).toBe('<test> & "quotes"');
    });
  });
});
