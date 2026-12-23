import React, { useEffect, useRef, useState } from 'react';
import { ResumeData } from '../../types';
import { pdf } from '@react-pdf/renderer';
import { ResumePdfDocument } from '../pdf/ResumePdfDocument';
import { PreviewSkeleton } from '../ui/Skeleton';
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface Props {
  data: ResumeData;
  className?: string;
}

interface PreviewPage {
  pageNumber: number;
  width: number;
  height: number;
  src: string;
}

export const ResumePreview: React.FC<Props> = ({ data, className }) => {
  const document = React.useMemo(() => <ResumePdfDocument data={data} />, [data]);
  return <PdfPreview source={document} className={className} />;
};

export interface RenderedLetter {
  source: React.ReactElement;
  blob: Blob;
  images: string[];
}

export function PdfPreview({ source, className = '', onRendered, onError }: {
  onError?: (source: React.ReactElement) => void;
  source: Parameters<typeof pdf>[0];
  className?: string;
  onRendered?: (result: RenderedLetter) => void;
}) {
  const [pages, setPages] = useState<PreviewPage[]>([]);
  const [isRendering, setIsRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const renderIdRef = useRef(0);

  useEffect(() => {
    const renderId = renderIdRef.current + 1;
    renderIdRef.current = renderId;
    setIsRendering(true);
    setRenderError(null);

    const timer = window.setTimeout(async () => {
      try {
        const blob = await pdf(source).toBlob();
        const buffer = await blob.arrayBuffer();
        const documentTask = pdfjsLib.getDocument({ data: buffer });
        const pdfDocument = await documentTask.promise;
        const nextPages: PreviewPage[] = [];

        for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber++) {
          if (renderIdRef.current !== renderId) {
            await documentTask.destroy?.();
            return;
          }

          const page = await pdfDocument.getPage(pageNumber);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');

          if (!context) {
            throw new Error('Canvas rendering is not supported in this browser.');
          }

          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          await page.render({
            canvasContext: context,
            viewport,
          }).promise;

          nextPages.push({
            pageNumber,
            width: viewport.width,
            height: viewport.height,
            src: onRendered ? canvas.toDataURL('image/jpeg', 0.96) : canvas.toDataURL('image/png'),
          });

          page.cleanup();
        }

        await documentTask.destroy?.();

        if (renderIdRef.current === renderId) {
          setPages(nextPages);
          onRendered?.({ source, blob, images: nextPages.map(page => page.src) });
          setIsRendering(false);
        }
      } catch (error: any) {
        if (renderIdRef.current === renderId) {
          onError?.(source);
          setRenderError(error?.message || 'Unable to render PDF preview.');
          setIsRendering(false);
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      renderIdRef.current++;
    };
  }, [source, onRendered, onError]);

  return (
    <div className={`relative flex h-full w-full flex-col overflow-hidden bg-slate-200 ${className}`}>
      {isRendering && pages.length > 0 && (
        <div role="status" aria-label="Updating preview" className="skeleton absolute inset-x-0 top-0 z-10 h-1.5" />
      )}

      <div className="flex-1 overflow-auto px-4 py-6 sm:px-6 lg:px-8">
        {pages.length === 0 && isRendering ? (
          <PreviewSkeleton />
        ) : renderError ? (
          <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center text-center text-slate-700">
            <p className="text-sm font-semibold">Preview could not be rendered.</p>
            <p className="mt-1 text-xs text-slate-500">{renderError}</p>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6">
            {pages.map((page) => (
              <div
                key={page.pageNumber}
                className="w-full max-w-full"
                style={{ maxWidth: page.width / 2 }}
              >
                <img
                  src={page.src}
                  width={page.width / 2}
                  height={page.height / 2}
                  alt={`Document preview page ${page.pageNumber}`}
                  className="block h-auto w-full bg-white shadow-xl ring-1 ring-slate-300"
                  draggable={false}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
