import { CardSkeleton } from '../ui/Skeleton';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CircleHelp, Copy, Download, Mail, Save, Trash2 } from 'lucide-react';
import { Letter, letterErrorMessage, saveLetter } from '../../services/letterService';
import type { AuthUser } from '../../services/authService';
import { PdfPreview, RenderedLetter } from '../preview/ResumePreview';
import { Modal } from '../ui/Modal';
import { LetterDocument } from './LetterDocument';

const field = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-surface px-3 py-2.5 text-sm font-normal outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';
const action = 'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50';
const primary = action + ' bg-indigo-600 text-white hover:bg-indigo-500';

export function LetterList({ pending, letters, error, onRetry, onEdit, onDelete, onDuplicate }: {
  pending: string | null;
  letters: Letter[];
  error: string;
  onRetry: () => void;
  onEdit: (letter: Letter) => void;
  onDelete: (id: string) => void;
  onDuplicate: (letter: Letter) => void;
}) {
  return (
    <section className="mt-10">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
        <Mail size={20} className="text-indigo-600" /> Your Cover Letters ({letters.length})
      </h3>
      {error && <p role="alert" className="text-sm text-red-700">
        Could not load cover letters. {error}{' '}
        <button className="busy-mask underline" aria-busy={pending === 'reload-letters'} onClick={onRetry}>Retry</button>
      </p>}
      {!letters.length && !error && (
        <p className="rounded-3xl border-2 border-dashed border-slate-300 bg-surface p-8 text-center text-sm text-slate-500">
          Choose Create Cover Letter to start with a plain template.
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {letters.map(letter => pending === letter.id ? <CardSkeleton key={letter.id} /> : (
          <article key={letter.id} className="min-w-0 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
            <h4 className="truncate font-bold">{letter.content.title || 'Untitled cover letter'}</h4>
            <p className="mt-1 truncate text-sm text-slate-600">{[letter.content.role, letter.content.company].filter(Boolean).join(' · ') || letter.content.recipient}</p>
            <p className="my-4 text-xs text-slate-500">Updated {new Date(letter.updatedAt).toLocaleDateString()}</p>
            <div className="flex gap-1 border-t border-slate-100 pt-4">
              <button className={primary} onClick={() => onEdit(letter)}>Edit letter</button>
              <button className={action + ' hover:bg-slate-100'} onClick={() => onDuplicate(letter)}><Copy size={15}/> Duplicate</button>
              <button aria-label="Delete letter" className="ml-auto p-2 text-red-600" onClick={() => onDelete(letter.id)}><Trash2 size={16}/></button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const fields = [
  ['name', 'Your name'], ['email', 'Email'], ['phone', 'Phone'], ['date', 'Date'],
  ['recipient', 'Send to'], ['company', 'Company'], ['role', 'Position'],
] as const;

export function LetterEditor({ initial, user, onSaved, onBack }: {
  initial: Letter;
  user: AuthUser;
  onSaved: (letter: Letter) => void;
  onBack: () => void;
}) {
  const [content, setContent] = useState(initial.content);
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState('Unsaved');
  const [leaving, setLeaving] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState('');
  const [rendered, setRendered] = useState<RenderedLetter>();
  const source = useMemo(() => <LetterDocument content={content} />, [content]);
  const [failedSource, setFailedSource] = useState<RenderedLetter['source']>();
  const [copying, setCopying] = useState(false);
  const [writing, setWriting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const saving = writing || leaving;
  const ready = rendered?.source === source;
  const rendering = !ready && failedSource !== source;
  const filename = content.title.trim() || 'Cover Letter';
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const queue = useRef(Promise.resolve(true));
  const saved = useRef<Letter['content'] | null>(null);
  const latest = useRef(content);

  // Serialize writes so an older request cannot overwrite a more recent edit.
  function save() {
    queue.current = queue.current.then(async () => {
      if (saved.current === content) {
        if (latest.current === content) setStatus('Saved');
        return true;
      }
      setWriting(true);
      try {
        const result = await saveLetter(user, { ...initial, content });
        saved.current = content;
        setSaveError('');
        onSaved(result);
        if (latest.current === content) setStatus('Saved');
        return true;
      } catch (error) {
        setSaveError(letterErrorMessage(error));
        setStatus('Save failed');
        return false;
      } finally {
        setWriting(false);
      }
    });
    return queue.current;
  }

  useEffect(() => {
    latest.current = content;
    setStatus('Unsaved');
    const timer = window.setTimeout(save, 800);
    return () => window.clearTimeout(timer);
  }, [content]);

  function openPrompt() {
    setCopyStatus('');
    setPrompt(`Write only the body of a cover letter for the ${content.role || '[position]'} role at ${content.company || '[company]'}.

Job posting or main requirements
[Paste the relevant details here]

My experience and results
[Add two specific examples with real outcomes]

Why this organization interests me
[Add a personal reason]

Use three short paragraphs and a warm, professional tone. Keep it under 250 words. Open with my motivation, connect my strongest example to a specific need in the posting, and close with an invitation to discuss the role. Use only the facts I provide. Ask for missing details before drafting. Return plain text without a header, date, greeting, subject, signature or commentary.`);
  }

  function downloadPdf() {
    if (!ready) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(rendered.blob);
    link.download = filename + '.pdf';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex flex-wrap items-center gap-2 bg-ink px-4 py-3 text-white sm:px-6">
        <button aria-label="Back to dashboard" disabled={leaving} className="rounded-xl bg-slate-800 p-2" onClick={async () => {
          setLeaving(true);
          if (await save()) onBack();
          else setLeaving(false);
        }}><ArrowLeft size={18}/></button>
        <div className="mr-auto">
          <h1 className="text-sm font-bold">Cover Letter</h1>
          <p aria-live="polite" aria-busy={saving} className="busy-mask rounded text-xs text-slate-300">{status}{user.isGuest && ' · Guest session only'}</p>
        </div>
        <button className={action + ' busy-mask bg-slate-800'} aria-busy={saving} onClick={save} disabled={saving}><Save size={15}/> Save</button>
        <button className={primary + ' busy-mask'} aria-busy={rendering} onClick={downloadPdf} disabled={!ready}><Download size={15}/> PDF</button>
        {ready ? rendered.images.map((src, index) => (
          <a key={index} href={src} download={filename + (rendered.images.length > 1 ? '-' + (index + 1) : '') + '.jpg'} className={primary}>
            <Download size={15}/> JPEG{rendered.images.length > 1 && ' ' + (index + 1)}
          </a>
        )) : <button disabled aria-busy={rendering} className={primary + ' busy-mask'}>JPEG</button>}
        <button className={action + ' bg-slate-700 lg:hidden'} onClick={() => setPreview(!preview)}>{preview ? 'Editor' : 'Preview'}</button>
      </header>
      {saveError && (
        <div role="alert" className="bg-red-50 p-3 text-center text-sm text-red-800">
          Could not save. {saveError} Keep this tab open and press Save to retry.{' '}
          <button className="underline" onClick={() => { if (confirm('Leave without saving changes?')) onBack(); }}>Leave without saving</button>
        </div>
      )}
      <main className="flex min-h-0 flex-1">
        <fieldset disabled={leaving} className={`min-w-0 w-full overflow-y-auto bg-surface p-5 sm:p-8 lg:block lg:w-[46%] ${preview ? 'hidden' : ''}`}>
          <div className="mx-auto max-w-xl space-y-5 text-sm font-semibold text-slate-700">
            <label className="block">Document title
              <input className={field} value={content.title} onChange={e => setContent({ ...content, title: e.target.value })}/>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(([key, label]) => (
                <label key={key} className={key === 'role' ? 'sm:col-span-2' : ''}>{label}
                  <input className={field} value={content[key]} onChange={e => setContent({ ...content, [key]: e.target.value })}/>
                </label>
              ))}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="letter-body">Cover letter</label>
                <button className={action + ' text-indigo-600 hover:bg-indigo-50'} onClick={openPrompt}><CircleHelp size={16}/> AI prompt</button>
              </div>
              <p className="text-xs font-normal text-slate-500">The preview fills in [position] and [company] and adds your greeting and signature. Replace the other brackets or paste your own text.</p>
              <textarea id="letter-body" ref={bodyRef} rows={16} className={field + ' leading-relaxed'} value={content.body} onChange={e => setContent({ ...content, body: e.target.value })}/>
            </div>
          </div>
        </fieldset>
        <div className={`min-w-0 flex-1 lg:block ${preview ? '' : 'hidden'}`}>
          <PdfPreview source={source} onRendered={setRendered} onError={setFailedSource}/>
        </div>
      </main>
      <Modal isOpen={prompt !== null} onClose={() => setPrompt(null)} title="Customize your AI prompt" maxWidth="2xl">
        <div className="max-h-[60dvh] space-y-4 overflow-auto">
          <p className="text-sm text-slate-600">Edit the prompt, copy it into your preferred AI tool, then paste the response into the cover letter field. Nothing is sent automatically. Prompt edits last until you close this window.</p>
          <textarea aria-label="AI prompt" rows={12} className={field} value={prompt ?? ''} onChange={e => { setPrompt(e.target.value); setCopyStatus(''); }}/>
          <div className="flex flex-wrap items-center gap-2">
            <button className={primary + ' busy-mask'} aria-busy={copying} disabled={copying || !prompt?.trim()} onClick={async () => {
              try {
                setCopying(true);
                await navigator.clipboard.writeText(prompt);
                setCopyStatus('Copied');
              } catch {
                setCopyStatus('Select the prompt and copy it manually.');
              } finally {
                setCopying(false);
              }
            }}><Copy size={16}/> Copy prompt</button>
            <button className={action} onClick={() => { setPrompt(null); bodyRef.current?.select(); }}>Return to letter</button>
            <span role="status" className="text-xs">{copyStatus}</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
