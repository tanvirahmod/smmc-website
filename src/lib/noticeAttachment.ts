/**
 * Notice attachments: one optional PNG/JPG/WebP/GIF image or PDF per notice.
 *
 * The file is stored as a data URL in the notice row (the same way teacher
 * profile photos are stored), so no separate file server or bucket is needed.
 * The API enforces the same type list and size cap that the picker checks here.
 */

/** Largest attachment the API accepts (6 MB of raw file, ~8 MB once base64). */
export const MAX_NOTICE_ATTACHMENT_BYTES = 6 * 1024 * 1024;

/** `accept` attribute for the file picker. */
export const NOTICE_ATTACHMENT_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,application/pdf';

export interface NoticeAttachment {
  /** `data:` URL holding the file. */
  url: string;
  /** Original file name, shown to readers and used for PDF downloads. */
  name: string;
  /** MIME type, e.g. `application/pdf` or `image/jpeg`. */
  type: string;
}

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];

/** Human-readable reason a file cannot be attached, or '' when it can. */
export function attachmentError(file: File): string {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Only PNG, JPG, WebP, GIF images or PDF files can be attached.';
  }
  if (file.size > MAX_NOTICE_ATTACHMENT_BYTES) {
    return 'That file is too large — attachments can be at most 6 MB.';
  }
  return '';
}

/** Reads a picked file into a data URL, rejecting unsupported or oversized files. */
export function readNoticeAttachment(file: File): Promise<NoticeAttachment> {
  return new Promise((resolve, reject) => {
    const problem = attachmentError(file);
    if (problem) {
      reject(new Error(problem));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () =>
      resolve({
        url: String(reader.result || ''),
        name: file.name || (file.type === 'application/pdf' ? 'notice.pdf' : 'notice-image'),
        type: file.type,
      });
    reader.readAsDataURL(file);
  });
}

export function isPdfAttachment(type: string | null | undefined): boolean {
  return type === 'application/pdf';
}

/** The attachment of a stored notice, or null when it has none. */
export function noticeAttachmentOf(notice: {
  attachment_url?: string | null;
  attachment_name?: string | null;
  attachment_type?: string | null;
}): NoticeAttachment | null {
  if (!notice.attachment_url) return null;
  return {
    url: notice.attachment_url,
    name: notice.attachment_name || 'Attachment',
    type: notice.attachment_type || '',
  };
}
