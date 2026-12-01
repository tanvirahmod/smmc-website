import { Download, FileText } from 'lucide-react';
import { isPdfAttachment, type NoticeAttachment } from '@/lib/noticeAttachment';

/**
 * Renders a notice's attachment for readers: images as a thumbnail that opens
 * full size, PDFs as a download/open row.
 */
export default function NoticeAttachmentView({
  attachment,
  compact = false,
}: {
  attachment: NoticeAttachment;
  compact?: boolean;
}) {
  if (isPdfAttachment(attachment.type)) {
    return (
      <a
        href={attachment.url}
        download={attachment.name}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex max-w-full items-center gap-2.5 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
      >
        <FileText size={18} className="flex-shrink-0" />
        <span className="min-w-0 truncate">Open {attachment.name}</span>
        <Download size={15} className="flex-shrink-0" />
      </a>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 block max-w-sm group/attachment"
      title="Open full size"
    >
      <img
        src={attachment.url}
        alt={attachment.name}
        className={`w-full rounded-xl border border-gray-200 object-cover group-hover/attachment:border-green-300 transition-colors ${compact ? 'max-h-40' : 'max-h-72'}`}
      />
      <span className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-gray-500 group-hover/attachment:text-green-700 transition-colors">
        <FileText size={12} />
        {attachment.name}
      </span>
    </a>
  );
}
