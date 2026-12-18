import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileText,
  HelpCircle,
  Link,
  Mail,
  FileUp,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BriefRecord } from '../hooks/useBriefStore';
import { exportBriefDocx, exportBriefPdf } from '../lib/documentExports';
import { serializeBriefBackup, validateBriefBackup } from '../lib/restore';
import {
  encodeConfirmationPayload,
  encodeSharePayload,
  MAX_SHARE_LENGTH,
} from '../lib/shareLinks';
import {
  copyToClipboard,
  downloadFile,
  toClientEmail,
  toJson,
  toMarkdown,
  toPlainText,
  toQuestionsOnly,
} from '../lib/exporters';

type CopyMenuProps = {
  brief: BriefRecord;
  onCopied: (message: string) => void;
  onRestore: (brief: BriefRecord) => void;
};

function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'project-brief';
}

export function CopyMenu({ brief, onCopied, onRestore }: CopyMenuProps) {
  const [open, setOpen] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateViewport = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        !containerRef.current?.contains(e.target as Node) &&
        !menuRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleCopy = async (text: string, label = 'Copied ✓') => {
    const ok = await copyToClipboard(text);
    setOpen(false);
    if (ok) {
      setJustCopied(true);
      window.setTimeout(() => setJustCopied(false), 1600);
      onCopied(label);
    } else {
      onCopied('Clipboard blocked — try Download .md');
    }
  };

  const slug = slugifyFilename(brief.title);

  const menu = open ? (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Copy and export options"
      className="app-ui copy-menu-sheet border shadow-xl"
      style={{
        background: 'var(--bg-glass-strong)',
        borderColor: 'var(--border-glass)',
      }}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => handleCopy(toMarkdown(brief), 'Copied ✓')}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
        <span>Copy as Markdown</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => handleCopy(toPlainText(brief), 'Copied ✓')}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <FileText className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
        <span>Copy as plain text</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => handleCopy(toClientEmail(brief), 'Copied client email ✓')}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Mail className="w-3.5 h-3.5 text-[var(--green-fg)]" aria-hidden="true" />
        <span>Copy as client email</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => handleCopy(toQuestionsOnly(brief), 'Copied questions ✓')}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5 text-[var(--amber-fg)]" aria-hidden="true" />
        <span>Copy questions only</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          const questions = brief.questions.map((question) => ({
            id: question.id,
            text: question.text,
            priority: question.priority,
          }));
          const encoded = encodeSharePayload(brief.title, questions);
          const url = `${window.location.origin}${window.location.pathname}#/answer?d=${encoded}`;
          setOpen(false);
          if (url.length > MAX_SHARE_LENGTH) {
            await handleCopy(
              toQuestionsOnly(brief),
              'Answer link too long — copied questions as plain text'
            );
          } else {
            await handleCopy(url, 'Copied client answer link ✓');
          }
        }}
        data-tour="share-questions"
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Link className="w-3.5 h-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
        <span>Share questions</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          setOpen(false);
          try {
            const items = brief.confirmed.map((item) => ({
              id: item.id,
              text: item.text,
            }));
            const encoded = encodeConfirmationPayload(brief.title, items);
            const url = `${window.location.origin}${window.location.pathname}#/confirm?d=${encoded}`;
            if (url.length > MAX_SHARE_LENGTH) {
              onCopied('Confirmation link is too long to share safely.');
              return;
            }
            await handleCopy(url, 'Copied client confirmation link ✓');
          } catch (error) {
            onCopied(
              error instanceof Error
                ? error.message
                : 'Could not create the client confirmation link.'
            );
          }
        }}
        data-tour="share-confirmation"
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Check className="w-3.5 h-3.5 text-[var(--green-fg)]" aria-hidden="true" />
        <span>Share for confirmation</span>
      </button>

      <div className="my-1 border-t" style={{ borderColor: 'var(--border-glass)' }} />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          downloadFile(`${slug}.md`, toMarkdown(brief), 'text/markdown;charset=utf-8');
          setOpen(false);
          onCopied('Downloaded .md ✓');
        }}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
        <span>Download .md</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          downloadFile(`${slug}.json`, toJson(brief), 'application/json;charset=utf-8');
          setOpen(false);
          onCopied('Downloaded .json ✓');
        }}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <FileCode2 className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
        <span>Download .json</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          setOpen(false);
          onCopied('Preparing PDF…');
          try {
            await exportBriefPdf(brief);
            onCopied('Downloaded PDF ✓');
          } catch {
            onCopied('PDF export could not be completed.');
          }
        }}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[var(--rose-fg)]" aria-hidden="true" />
        <span>Export PDF</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={async () => {
          setOpen(false);
          onCopied('Preparing DOCX…');
          try {
            await exportBriefDocx(brief);
            onCopied('Downloaded DOCX ✓');
          } catch {
            onCopied('DOCX export could not be completed.');
          }
        }}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[var(--green-fg)]" aria-hidden="true" />
        <span>Export DOCX</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          downloadFile(
            `${slug}-backup.json`,
            serializeBriefBackup(brief),
            'application/json;charset=utf-8'
          );
          setOpen(false);
          onCopied('Downloaded backup ✓');
        }}
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[var(--amber-fg)]" aria-hidden="true" />
        <span>Download JSON backup</span>
      </button>

      <label
        role="menuitem"
        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        <FileUp className="w-3.5 h-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
        <span>Import / restore JSON</span>
        <input
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            setOpen(false);
            if (!file) return;
            try {
              if (file.size > 5 * 1024 * 1024) {
                throw new Error('The backup file is too large. Choose a JSON backup under 5 MB.');
              }
              const parsed = JSON.parse(await file.text()) as unknown;
              const backup = validateBriefBackup(parsed);
              onRestore(backup.brief);
              onCopied('Brief restored ✓');
            } catch (error) {
              onCopied(
                error instanceof Error
                  ? `Restore failed: ${error.message}`
                  : 'Restore failed: this file is not a valid BriefReady backup.'
              );
            }
          }}
        />
      </label>
    </div>
  ) : null;

  return (
    <div ref={containerRef} className="app-ui relative inline-flex items-center">
      <div className="inline-flex rounded-full shadow-sm">
        <button
          type="button"
          onClick={() => handleCopy(toMarkdown(brief))}
          className="btn-accent inline-flex items-center gap-1.5 rounded-l-full pl-4 pr-3 py-2 text-xs font-semibold cursor-pointer"
          title="Copy brief as Markdown"
        >
          {justCopied ? (
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{justCopied ? 'Copied' : 'Copy Markdown'}</span>
        </button>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="More copy and export options"
          data-tour="copy-menu"
          className="btn-accent inline-flex items-center justify-center rounded-r-full pl-2 pr-3 py-2 border-l border-white/25 cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {menu && (isMobile ? createPortal(menu, document.body) : menu)}
    </div>
  );
}
