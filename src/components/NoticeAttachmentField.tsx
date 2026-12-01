import { useRef } from 'react';
import { FileText, Image as ImageIcon, Paperclip, X } from 'lucide-react';
import {
  NOTICE_ATTACHMENT_ACCEPT,
  isPdfAttachment,
  readNoticeAttachment,
  type NoticeAttachment,
} from '@/lib/noticeAttachment';

/**
 * Optional attachment picker for the notice forms (teacher and principal).
 * Accepts one image or PDF, shows a small preview, and reports any problem
 * through `onError` so the form can reuse its existing error banner.
 */
export default function NoticeAttachmentField({
  attachment,
  onChange,
  onError,
  disabled = false,
}: {
  attachment: NoticeAttachment | null;
  onChange: (attachment: NoticeAttachment | null) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so picking the same file again still fires a change event.
    event.target.value = '';
    if (!file) return;
    try {
      onChange(await readNoticeAttachment(file));
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Could not read that file.');
    }
  };

  return (
    <div>
      <span className="label">Attachment (optional)</span>
      <p className="text-xs text-gray-500 mb-2">Attach one image or PDF — parents and students can open it from the notice.</p>

      {attachment ? (
        <div className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-200 bg-gray-50">
          {isPdfAttachment(attachment.type) ? (
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-red-50 text-red-600 flex-shrink-0">
              <FileText size={20} />
            </span>
          ) : (
            <img
              src={attachment.url}
              alt={attachment.name}
              className="w-11 h-11 rounded-lg object-cover border border-gray-200 flex-shrink-0"
            />
          )}
          <span className="flex-1 min-w-0 text-sm font-medium text-gray-800 truncate">{attachment.name}</span>
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:bg-white hover:text-red-600 border border-transparent hover:border-red-100 transition-colors disabled:opacity-50"
            aria-label="Remove attachment"
          >
            <X size={14} /> Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/60 text-left hover:border-green-300 hover:bg-green-50/40 transition-colors disabled:opacity-50"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-gray-200 text-gray-500 flex-shrink-0">
            <Paperclip size={17} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-gray-700">Choose a file</span>
            <span className="block text-xs text-gray-500 flex items-center gap-1">
              <ImageIcon size={11} /> Image or <FileText size={11} /> PDF, up to 6 MB
            </span>
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={NOTICE_ATTACHMENT_ACCEPT}
        onChange={handleFile}
        className="hidden"
        aria-label="Notice attachment"
      />
    </div>
  );
}
