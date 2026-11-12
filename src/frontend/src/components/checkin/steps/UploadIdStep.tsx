'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Reservation } from '@/types/reservations';
import { Guest } from '@/types/guests';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FormProvider,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
} from '@/components/ui/context-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useUploadGuestIdPhotoMutation, useGuestDetailQuery } from '@/hooks/guests/useGuests';
import {
  CheckCircle2,
  AlertCircle,
  Upload,
  Trash2,
  Download,
  FileCheck,
  FileText,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Image from 'next/image';
import { uploadIdSchema, type UploadIdFormData } from '@/lib/validations/checkin';
import { useTranslations } from 'next-intl';

function isPdfDocument(file: File | null, url: string | null): boolean {
  if (file) {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  }
  if (url) {
    return url.toLowerCase().includes('.pdf') || url.toLowerCase().includes('/pdf');
  }
  return false;
}

function getPdfPageUrl(url: string | null, page: number): string | null {
  if (!url) return null;
  if (url.includes('res.cloudinary.com')) {
    // Cloudinary automatically converts specific page of PDFs to high-res JPG
    if (url.includes('/image/upload/')) {
      return url.replace(/\/image\/upload\//, `/image/upload/f_auto,q_auto,w_1600,pg_${page}/`);
    }
    if (url.includes('/raw/upload/')) {
      return url.replace(/\/raw\/upload\//, `/image/upload/f_auto,q_auto,w_1600,pg_${page}/`).replace(/\.pdf$/i, '.jpg');
    }
    if (url.toLowerCase().endsWith('.pdf')) {
      return url.replace(/\/upload\//, `/upload/f_auto,q_auto,w_1600,pg_${page}/`).replace(/\.pdf$/i, '.jpg');
    }
  }
  return null;
}

interface WindowWithPdfJs extends Window {
  pdfjsLib?: {
    getDocument: (src: { data: ArrayBuffer }) => {
      promise: Promise<{
        numPages: number;
        getPage: (pageNum: number) => Promise<{
          getViewport: (options: { scale: number }) => { width: number; height: number };
          render: (params: { canvasContext: CanvasRenderingContext2D | null; viewport: { width: number; height: number } }) => {
            promise: Promise<void>;
          };
        }>;
      }>;
    };
    GlobalWorkerOptions: {
      workerSrc: string;
    };
  };
}

let pdfjsScriptPromise: Promise<WindowWithPdfJs['pdfjsLib']> | null = null;

function loadPdfJsLib(): Promise<WindowWithPdfJs['pdfjsLib']> {
  if (typeof window === 'undefined') return Promise.reject();
  const win = window as unknown as WindowWithPdfJs;
  if (win.pdfjsLib) return Promise.resolve(win.pdfjsLib);

  if (!pdfjsScriptPromise) {
    pdfjsScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/vendor/pdfjs/pdf.min.js';
      script.async = true;
      script.onload = () => {
        const lib = (window as unknown as WindowWithPdfJs).pdfjsLib;
        if (lib) {
          lib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js';
          resolve(lib);
        } else {
          reject(new Error('pdfjsLib not found'));
        }
      };
      script.onerror = () => {
        pdfjsScriptPromise = null;
        reject(new Error('Failed to load PDF.js script'));
      };
      document.head.appendChild(script);
    });
  }

  return pdfjsScriptPromise;
}

function InlinePdfViewer({
  file,
  url,
  onDownload,
}: {
  file: File | null;
  url: string;
  onDownload: () => void;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [maxPages, setMaxPages] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [localPageUrl, setLocalPageUrl] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<{
    numPages: number;
    getPage: (num: number) => Promise<{
      getViewport: (opt: { scale: number }) => { width: number; height: number };
      render: (param: { canvasContext: CanvasRenderingContext2D | null; viewport: { width: number; height: number } }) => { promise: Promise<void> };
    }>;
  } | null>(null);

  const isCloudinary = url.includes('res.cloudinary.com');

  // Load PDF document for local file / blob URL
  useEffect(() => {
    let isMounted = true;
    if (!isCloudinary) {
      loadPdfJsLib()
        .then(async (pdfjsLib) => {
          if (!pdfjsLib || !isMounted) return;
          let buffer: ArrayBuffer;
          if (file) {
            buffer = await file.arrayBuffer();
          } else {
            const res = await fetch(url);
            buffer = await res.arrayBuffer();
          }
          const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
          if (isMounted) {
            setPdfDoc(doc);
            setMaxPages(doc.numPages);
          }
        })
        .catch(() => {
          // Graceful fallback to object embed
        });
    }
    return () => {
      isMounted = false;
    };
  }, [file, url, isCloudinary]);

  // Render local page when currentPage or pdfDoc changes
  useEffect(() => {
    let isMounted = true;
    if (pdfDoc) {
      pdfDoc
        .getPage(currentPage)
        .then(async (page) => {
          const viewport = page.getViewport({ scale: 2.0 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport }).promise;
            if (isMounted) {
              setLocalPageUrl(canvas.toDataURL('image/jpeg', 0.95));
            }
          }
        })
        .catch(() => {
          if (isMounted) setLocalPageUrl(null);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [pdfDoc, currentPage]);

  const activePageImageUrl = isCloudinary
    ? (!imageError ? getPdfPageUrl(url, currentPage) : null)
    : localPageUrl;

  const handleNextPage = () => {
    if (maxPages !== null && currentPage >= maxPages) return;
    setCurrentPage((prev) => prev + 1);
    setImageError(false);
  };

  const handlePrevPage = () => {
    if (currentPage <= 1) return;
    setCurrentPage((prev) => Math.max(prev - 1, 1));
    setImageError(false);
  };

  const handleImageError = () => {
    if (currentPage > 1) {
      setMaxPages(currentPage - 1);
      setCurrentPage((prev) => Math.max(prev - 1, 1));
      setImageError(false);
    } else {
      setImageError(true);
    }
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(Number((prev + 0.25).toFixed(2)), 2.5));
  const handleZoomOut = () => setZoom((prev) => Math.max(Number((prev - 0.25).toFixed(2)), 0.75));
  const handleResetZoom = () => setZoom(1);

  const handleLightboxZoomIn = () => setLightboxZoom((prev) => Math.min(Number((prev + 0.25).toFixed(2)), 3));
  const handleLightboxZoomOut = () => setLightboxZoom((prev) => Math.max(Number((prev - 0.25).toFixed(2)), 0.75));
  const handleLightboxResetZoom = () => setLightboxZoom(1);

  return (
    <>
      <div className="relative w-full h-full rounded-[24px] overflow-hidden border border-border/40 bg-neutral-100 dark:bg-neutral-900/60 flex flex-col items-center justify-center select-none group">
        
        {/* Top Floating Zoom & Expand Controls (Docked top-right) */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-black/75 backdrop-blur-md text-white px-2 py-1 rounded-full shadow-md">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); handleZoomOut(); }}
            disabled={zoom <= 0.75}
            className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut size={13} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); handleResetZoom(); }}
            className="px-1.5 text-[10px] font-mono hover:text-primary transition-colors cursor-pointer"
            title="Reset Zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); handleZoomIn(); }}
            disabled={zoom >= 2.5}
            className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn size={13} />
          </button>
          <span className="text-white/30 text-xs mx-0.5">|</span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setIsLightboxOpen(true); }}
            className="p-1 hover:text-primary transition-colors cursor-pointer"
            title="Expand In-App"
          >
            <Maximize2 size={13} />
          </button>
        </div>

        {/* Document Surface */}
        <div className="w-full h-full overflow-auto flex items-center justify-center p-3 scrollbar-hide cursor-grab active:cursor-grabbing">
          {activePageImageUrl ? (
            <div
              className="transition-transform duration-150 ease-out origin-center flex items-center justify-center"
              style={{ transform: `scale(${zoom})` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`page-${currentPage}`}
                src={activePageImageUrl}
                alt={`PDF Document Preview Page ${currentPage}`}
                onError={handleImageError}
                className="max-h-[340px] w-auto object-contain rounded-xl shadow-md border border-black/5"
              />
            </div>
          ) : (
            /* Direct PDF Object Embed Fallback */
            <div className="w-full h-full flex flex-col items-center justify-center">
              <object
                data={`${url}#page=${currentPage}`}
                type="application/pdf"
                className="w-full h-full rounded-2xl border-0"
              >
                <div className="flex flex-col items-center justify-center p-6 text-center">
                  <FileText size={36} className="text-amber-500 mb-2" />
                  <p className="text-xs font-medium text-foreground mb-1 font-poppins">{file?.name || 'Document.pdf'}</p>
                  <p className="text-[11px] text-muted-foreground font-poppins">PDF attached & verified</p>
                </div>
              </object>
            </div>
          )}
        </div>

        {/* Bottom Floating Bar: Page Navigator & Download */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
          {/* Page Navigator */}
          {(activePageImageUrl || (maxPages && maxPages > 1)) && (
            <div className="flex items-center gap-1 bg-black/75 backdrop-blur-md text-white px-2.5 py-1 rounded-full shadow-md text-xs font-poppins pointer-events-auto">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handlePrevPage(); }}
                disabled={currentPage <= 1}
                className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1 text-[11px] font-medium whitespace-nowrap select-none">
                Page {currentPage} {maxPages ? `of ${maxPages}` : ''}
              </span>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleNextPage(); }}
                disabled={maxPages !== null && currentPage >= maxPages}
                className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
                title="Next Page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}

          {/* Download Action */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDownload(); }}
            className="ml-auto flex items-center gap-1.5 bg-black/75 backdrop-blur-md text-white hover:text-primary text-[11px] font-medium font-poppins px-3 py-1.5 rounded-full shadow-md transition-colors cursor-pointer pointer-events-auto"
            title="Download PDF"
          >
            <Download size={13} />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* In-App Fullscreen Lightbox Modal (No New Tab Required) */}
      <Dialog open={isLightboxOpen} onOpenChange={setIsLightboxOpen}>
        <DialogContent className="sm:max-w-4xl w-[95vw] h-[85vh] max-h-[85vh] p-0 flex flex-col bg-neutral-950 text-white border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
          <DialogHeader className="px-6 py-4 border-b border-neutral-800/80 flex flex-row items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <FileText size={16} />
              </div>
              <div>
                <DialogTitle className="text-sm font-semibold font-poppins text-white">
                  {file?.name || 'Government ID Document (PDF)'}
                </DialogTitle>
                <DialogDescription className="text-xs text-neutral-400 font-poppins">
                  Page {currentPage} {maxPages ? `of ${maxPages}` : ''} • High-resolution in-app document inspection
                </DialogDescription>
              </div>
            </div>

            {/* Lightbox Controls */}
            <div className="flex items-center gap-3 mr-8">
              {/* Page Navigator in Lightbox */}
              {(activePageImageUrl || (maxPages && maxPages > 1)) && (
                <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 px-2.5 py-1 rounded-full text-xs">
                  <button
                    type="button"
                    onClick={handlePrevPage}
                    disabled={currentPage <= 1}
                    className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
                    title="Previous Page"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="px-1.5 text-xs font-mono select-none">
                    {currentPage} {maxPages ? `/ ${maxPages}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextPage}
                    disabled={maxPages !== null && currentPage >= maxPages}
                    className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
                    title="Next Page"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}

              {/* Lightbox Zoom Controls */}
              <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-3 py-1.5 rounded-full">
                <button
                  type="button"
                  onClick={handleLightboxZoomOut}
                  disabled={lightboxZoom <= 0.75}
                  className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut size={15} />
                </button>
                <button
                  type="button"
                  onClick={handleLightboxResetZoom}
                  className="px-2 text-xs font-mono hover:text-primary transition-colors cursor-pointer"
                  title="Reset Zoom"
                >
                  {Math.round(lightboxZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={handleLightboxZoomIn}
                  disabled={lightboxZoom >= 3}
                  className="p-1 hover:text-primary transition-colors disabled:opacity-30 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn size={15} />
                </button>
                <span className="text-neutral-700 mx-1">|</span>
                <button
                  type="button"
                  onClick={onDownload}
                  className="p-1 hover:text-primary transition-colors cursor-pointer"
                  title="Download PDF"
                >
                  <Download size={15} />
                </button>
              </div>
            </div>
          </DialogHeader>

          {/* Lightbox Content Area */}
          <div className="flex-1 w-full overflow-auto flex items-center justify-center p-6 bg-neutral-900/50 cursor-grab active:cursor-grabbing">
            {activePageImageUrl ? (
              <div
                className="transition-transform duration-150 ease-out origin-center flex items-center justify-center"
                style={{ transform: `scale(${lightboxZoom})` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={`lightbox-page-${currentPage}`}
                  src={activePageImageUrl}
                  alt={`High Resolution PDF Preview Page ${currentPage}`}
                  onError={handleImageError}
                  className="max-h-[66vh] w-auto object-contain rounded-xl shadow-2xl"
                />
              </div>
            ) : (
              <object
                data={`${url}#page=${currentPage}`}
                type="application/pdf"
                className="w-full h-full rounded-xl border-0"
              >
                <div className="flex flex-col items-center justify-center p-12 text-center text-white">
                  <FileText size={48} className="text-amber-500 mb-3" />
                  <p className="text-sm font-medium font-poppins mb-1">{file?.name || 'Document.pdf'}</p>
                  <p className="text-xs text-neutral-400 font-poppins">PDF attached & verified</p>
                </div>
              </object>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface UploadIdStepProps {
  reservation: Reservation;
  preloadedGuest?: Guest | null;
  initialFile?: File | null;
  initialPreview?: string | null;
  initialFormData?: { idType?: 'FAYDA' | 'PASSPORT'; idCode?: string } | null;
  onSaveState?: (
    file: File | null,
    preview: string | null,
    formData: { idType?: 'FAYDA' | 'PASSPORT'; idCode?: string }
  ) => void;
  onNext: () => void;
  onBack: () => void;
}

export function UploadIdStep({
  reservation,
  preloadedGuest = null,
  initialFile = null,
  initialPreview = null,
  initialFormData = null,
  onSaveState,
  onNext,
  onBack,
}: UploadIdStepProps) {
  const tCheckIn = useTranslations('CheckIn');
  const tCommon = useTranslations('Common');
  const tEnums = useTranslations('Enums');

  const { data: guestDetailData } = useGuestDetailQuery(reservation.guestId, !preloadedGuest);
  const guest = preloadedGuest || guestDetailData?.data;

  const existingIdUrl = guest?.idUrl || reservation.guest.idUrl || null;
  const [file, setFile] = useState<File | null>(initialFile || null);
  const [filePreview, setFilePreview] = useState<string | null>(initialPreview || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Active preview: user-selected file takes precedence over initialPreview / saved on-file document
  const activePreview = filePreview || initialPreview || existingIdUrl;

  const form = useForm<UploadIdFormData>({
    resolver: zodResolver(uploadIdSchema),
    mode: 'onChange',
    defaultValues: {
      idType: (initialFormData?.idType || guest?.idType || reservation.guest.idType || undefined) as 'FAYDA' | 'PASSPORT',
      idCode: initialFormData?.idCode || guest?.idCode || reservation.guest.idCode || '',
    },
  });

  const uploadMutation = useUploadGuestIdPhotoMutation();
  const selectedIdType = useWatch({ control: form.control, name: 'idType' });

  useEffect(() => {
    if (!showSuccessToast) return;
    const timer = setTimeout(() => setShowSuccessToast(false), 3000);
    return () => clearTimeout(timer);
  }, [showSuccessToast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      const previewUrl = URL.createObjectURL(selected);
      setFile(selected);
      setFilePreview(previewUrl);
      onSaveState?.(selected, previewUrl, form.getValues());
      setShowSuccessToast(false);
      setErrorMsg(null);
      setFileError(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selected = e.dataTransfer.files[0];
      const previewUrl = URL.createObjectURL(selected);
      setFile(selected);
      setFilePreview(previewUrl);
      onSaveState?.(selected, previewUrl, form.getValues());
      setShowSuccessToast(false);
      setErrorMsg(null);
      setFileError(null);
    }
  };

  const handleRemoveImage = () => {
    if (filePreview && filePreview.startsWith('blob:')) {
      URL.revokeObjectURL(filePreview);
    }
    setFile(null);
    setFilePreview(null);
    onSaveState?.(null, null, form.getValues());
    setShowSuccessToast(false);
    setFileError(null);
  };

  const handleDownloadImage = () => {
    if (!activePreview) return;
    const link = document.createElement('a');
    link.href = activePreview;
    link.download = file?.name || `${reservation.guest.fullName}-id-doc`;
    link.target = '_blank';
    link.click();
  };

  const handleSubmit = async () => {
    setFileError(null);
    setErrorMsg(null);

    // Validate mandatory ID type and ID code
    const isValid = await form.trigger();
    if (!isValid) return;

    // Validate document file is uploaded or exists on file
    if (!file && !activePreview) {
      setFileError(tCheckIn('idDocRequired'));
      return;
    }

    const values = form.getValues();

    if (file) {
      const formData = new FormData();
      formData.append('file', file);
      if (values.idType) formData.append('idType', values.idType);
      if (values.idCode) formData.append('idCode', values.idCode);

      try {
        const targetGuestId = Number(reservation.guestId || reservation.guest?.id);
        const res = await uploadMutation.mutateAsync({ id: targetGuestId, formData });
        const newUrl = (res as { data?: { idUrl?: string } })?.data?.idUrl || filePreview || activePreview;
        onSaveState?.(file, newUrl, values);
        setShowSuccessToast(true);
        setErrorMsg(null);
        setTimeout(() => {
          onNext();
        }, 500);
      } catch (err) {
        const apiErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(apiErr.response?.data?.message || 'Failed to upload ID');
      }
    } else {
      // Document is already on file and ID fields are valid
      onSaveState?.(file, activePreview, values);
      onNext();
    }
  };

  return (
    <div className="bg-card rounded-[var(--radius-large)] shadow-card-shadow flex flex-1 flex-col max-h-[calc(100vh-14rem)] overflow-hidden p-5 lg:p-8 animate-in fade-in slide-in-from-top-2 duration-200 relative font-poppins">
      
      {showSuccessToast && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700 rounded-full px-4 py-2 shadow-lg animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 size={16} />
          <span className="font-bold text-xs whitespace-nowrap">{tCheckIn('uploadSuccess')}</span>
        </div>
      )}

      {/* Dynamic 2-Column Grid Layout */}
      <div className={`flex-1 grid gap-4 lg:gap-6 min-h-0 ${activePreview ? 'lg:grid-cols-2' : 'lg:grid-cols-[6fr_4fr]'}`}>
        
        {/* Left: Content */}
        <div className="min-h-0 flex flex-col h-full overflow-hidden pr-2">
          
          <div className="flex flex-col h-full gap-4 lg:gap-5 justify-between min-h-0">
            
            {/* File Upload / Replace Dropzone */}
            <div className="flex-1 flex flex-col min-h-0">
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border border-dashed rounded-[24px] p-6 flex-1 w-full min-h-[220px] flex flex-col items-center justify-center text-center cursor-pointer hover:bg-secondary/60 transition-colors ${fileError ? 'border-destructive bg-destructive/10' : 'border-border bg-card'}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
                aria-label="Upload ID file, drag and drop or click to choose"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                />
                <Upload size={28} className="text-muted-foreground mb-3" strokeWidth={1.5} />
                
                {activePreview ? (
                  <>
                    <div className="size-12 rounded-2xl bg-primary/20 flex items-center justify-center text-primary mb-2.5">
                      <FileCheck size={24} />
                    </div>
                    <p className="text-sm lg:text-base text-foreground font-semibold font-poppins mb-1">
                      {file ? 'New ID file attached' : 'ID document attached on file'}
                    </p>
                    <p className="text-xs text-muted-foreground mb-4 font-poppins max-w-xs truncate">
                      {file ? file.name : 'Document ready for check-in. Click to choose a replacement file.'}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="px-6 h-10 bg-secondary hover:bg-secondary-hover border border-border text-foreground font-medium font-poppins text-sm rounded-full transition-all duration-150 active:scale-[0.97] cursor-pointer shadow-2xs"
                    >
                      {tCheckIn('changeDocument')}
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-base text-foreground font-medium font-poppins mb-1.5">{tCheckIn('dragDropText')}</p>
                    <p className="text-xs text-muted-foreground mb-4 font-poppins">{tCheckIn('orBrowse')} (PDF or Image)</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="px-7 h-11 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold font-poppins text-sm rounded-full transition-all duration-150 active:scale-[0.97] cursor-pointer border border-transparent shadow-2xs"
                    >
                      {tCheckIn('orBrowse')}
                    </button>
                  </>
                )}
              </div>
              {fileError && (
                <p className="mt-2 text-xs font-medium text-destructive leading-none flex items-center gap-1">
                  <AlertCircle size={12} />
                  {fileError}
                </p>
              )}
            </div>

            {/* Form Fields */}
            <FormProvider {...form}>
              <div className="flex flex-col gap-3.5 shrink-0 pb-1">
                <FormField
                  name="idType"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="font-poppins text-foreground text-xs font-semibold">
                        {tCheckIn('idTypeLabel')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <Select
                        value={field.value || ''}
                        onValueChange={(val) => {
                          field.onChange(val);
                          onSaveState?.(file, activePreview, { ...form.getValues(), idType: val as 'FAYDA' | 'PASSPORT' });
                        }}
                      >
                        <FormControl>
                          <SelectTrigger 
                            className="w-full h-11 px-4 py-2 border border-border/50 rounded-full text-sm font-medium outline-none bg-white dark:bg-card text-left flex justify-between items-center shadow-xs cursor-pointer"
                            style={{ height: '44px', minHeight: '44px' }}
                          >
                            <SelectValue placeholder={tCheckIn('idTypeLabel')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border border-border/50 rounded-xl shadow-md font-poppins">
                          <SelectGroup>
                            <SelectItem value="FAYDA" className="cursor-pointer">
                              {tEnums ? tEnums('IdType.FAYDA') : 'Fayda (National ID)'} (16 digits)
                            </SelectItem>
                            <SelectItem value="PASSPORT" className="cursor-pointer">
                              {tEnums ? tEnums('IdType.PASSPORT') : 'Passport'} (9 characters)
                            </SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <FormMessage className="font-poppins text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  name="idCode"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="font-poppins text-foreground text-xs font-semibold">
                        {tCheckIn('idCodeLabel')} <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          {...field}
                          value={field.value || ''}
                          onChange={(e) => {
                            field.onChange(e);
                            onSaveState?.(file, activePreview, { ...form.getValues(), idCode: e.target.value });
                          }}
                          placeholder={
                            selectedIdType === 'FAYDA'
                              ? tCheckIn('faydaPlaceholder')
                              : selectedIdType === 'PASSPORT'
                                ? tCheckIn('passportPlaceholder')
                                : tCheckIn('idCodeLabel')
                          }
                          className="w-full h-11 px-4 py-2 border border-border rounded-full text-sm font-medium outline-none focus-visible:ring-1 focus-visible:ring-primary bg-white dark:bg-card text-foreground shadow-xs font-poppins"
                        />
                      </FormControl>
                      <FormMessage className="font-poppins text-xs" />
                    </FormItem>
                  )}
                />
              </div>
            </FormProvider>

          </div>
        </div>

        {/* Right: Image/Preview */}
        <div className="hidden lg:flex flex-col h-full min-h-0 pl-2">
          <div className="flex-1 relative min-h-0 w-full flex flex-col">
            {activePreview ? (
              <ContextMenu>
                <ContextMenuTrigger asChild>
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-3 shrink-0">
                      <h4 className="text-sm font-semibold text-foreground font-poppins">
                        {file ? 'New ID preview' : 'ID Document on File'}
                      </h4>
                      <div className="flex items-center gap-2">
                        {isPdfDocument(file, activePreview) && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300 px-2.5 py-0.5 rounded-full font-poppins border border-amber-200 dark:border-amber-800">
                            <FileText size={12} />
                            PDF Document
                          </span>
                        )}
                        {!file && existingIdUrl && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803d] bg-[#dcfce7] dark:bg-emerald-950/60 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-poppins">
                            <FileCheck size={13} />
                            On File
                          </span>
                        )}
                      </div>
                    </div>
                    {isPdfDocument(file, activePreview) ? (
                      <InlinePdfViewer
                        file={file}
                        url={activePreview}
                        onDownload={handleDownloadImage}
                      />
                    ) : (
                      <div className="relative w-full flex-1 rounded-[24px] overflow-hidden border border-border/40 bg-neutral-50 dark:bg-neutral-900/50 flex flex-col items-center justify-center p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activePreview}
                          alt="ID Preview"
                          className="w-full h-full object-contain rounded-2xl"
                        />
                      </div>
                    )}
                  </div>
                </ContextMenuTrigger>
                <ContextMenuContent className="font-poppins">
                  {isPdfDocument(file, activePreview) && (
                    <ContextMenuItem onClick={() => window.open(activePreview, '_blank')} className="cursor-pointer">
                      <ExternalLink size={14} className="mr-2" />
                      Open in new tab
                    </ContextMenuItem>
                  )}
                  <ContextMenuItem onClick={handleRemoveImage} className="cursor-pointer">
                    <Trash2 size={14} className="mr-2" />
                    {tCheckIn('removeDocument')}
                  </ContextMenuItem>
                  <ContextMenuItem onClick={handleDownloadImage} className="cursor-pointer">
                    <Download size={14} className="mr-2" />
                    {tCheckIn('downloadDocument')}
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ) : (
              <div className="flex-1 relative w-full">
                <Image 
                  src="/images/ReservationPeople.png" 
                  alt="Upload ID Illustration" 
                  fill 
                  className="object-contain p-4" 
                  priority 
                />
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Actions Row — Pinned at bottom */}
      <div className="shrink-0 flex flex-col gap-3 pt-4 mt-auto">
        {errorMsg && (
          <div className="flex items-center gap-2 bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-md px-3 py-2 w-full">
            <AlertCircle size={16} className="shrink-0" />
            <span className="font-medium text-xs font-poppins">{errorMsg}</span>
          </div>
        )}
        <div className="flex items-center justify-end gap-3 w-full">
          <div className="grid grid-cols-2 gap-3 w-full lg:w-[40%]">
            <Button 
              onClick={onBack} 
              disabled={uploadMutation.isPending}
              className="w-full h-10 rounded-full bg-secondary hover:bg-secondary-hover border border-border text-foreground text-sm font-medium font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] shadow-2xs"
            >
              {tCommon('previous')}
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={uploadMutation.isPending}
              className="w-full h-10 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-sm font-poppins cursor-pointer transition-all duration-150 active:scale-[0.97] border border-transparent shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploadMutation.isPending ? tCheckIn('uploading') : tCheckIn('verifyAndContinue')}
            </Button>
          </div>
        </div>
      </div>

    </div>
  );
}
