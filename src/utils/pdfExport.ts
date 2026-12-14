import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isIosStandalonePwa(): boolean {
  if (!isIosDevice() || typeof window === 'undefined') return false;
  const navStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  return Boolean(navStandalone || mediaStandalone);
}

export function canSharePdfFile(file: File): boolean {
  try {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    );
  } catch {
    return false;
  }
}

export interface GeneratedPdf {
  file: File;
  blobUrl: string;
}

/**
 * Captures a print-ready DOM subtree at fixed A4 width (794px @ 96dpi)
 * and renders it into a crisp multi-page A4 PDF entirely offline.
 * Uses html2canvas-pro (full Tailwind v4 oklch() support) + jsPDF.
 */
export async function generateA4PdfFromElement(
  sourceEl: HTMLElement,
  filename: string
): Promise<GeneratedPdf> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);

  const A4_PX_WIDTH = 794;
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = `${A4_PX_WIDTH}px`;
  wrapper.style.padding = '28px';
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.color = '#0f172a';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.zIndex = '-1';

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.style.overflow = 'visible';
  clone.style.maxHeight = 'none';
  clone.style.height = 'auto';
  clone.style.padding = '0';
  clone.style.margin = '0';
  clone.style.width = '100%';

  // Remove any hidden UI controls inside clone
  clone.querySelectorAll('.no-print').forEach((node) => node.remove());

  // Ensure inline SVGs have explicit pixel dimensions for WebKit/Safari rasterization
  clone.querySelectorAll('svg').forEach((svg) => {
    const vb = svg.getAttribute('viewBox');
    if (vb && (!svg.getAttribute('width') || !svg.getAttribute('height'))) {
      const parts = vb.trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        svg.setAttribute('width', String(parts[2]));
        svg.setAttribute('height', String(parts[3]));
      }
    }
  });

  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  let canvas: HTMLCanvasElement;
  try {
    canvas = await html2canvas(wrapper, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: A4_PX_WIDTH,
      windowWidth: 1024,
      logging: false,
    });
  } finally {
    document.body.removeChild(wrapper);
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginMm = 10;
  const contentWidthMm = pageWidthMm - marginMm * 2;
  const contentHeightMm = pageHeightMm - marginMm * 2;

  const totalHeightMm = (canvas.height * contentWidthMm) / canvas.width;

  if (totalHeightMm <= contentHeightMm) {
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', marginMm, marginMm, contentWidthMm, totalHeightMm, undefined, 'FAST');
  } else {
    // Cleanly slice canvas into properly margined A4 pages
    const sliceHeightPx = Math.floor((contentHeightMm / contentWidthMm) * canvas.width);
    let offsetY = 0;
    let pageIndex = 0;

    while (offsetY < canvas.height) {
      const currentSlicePx = Math.min(sliceHeightPx, canvas.height - offsetY);
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = currentSlicePx;

      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          offsetY,
          canvas.width,
          currentSlicePx,
          0,
          0,
          canvas.width,
          currentSlicePx
        );
      }

      if (pageIndex > 0) {
        pdf.addPage();
      }
      const sliceHeightMm = (currentSlicePx * contentWidthMm) / canvas.width;
      pdf.addImage(
        pageCanvas.toDataURL('image/png'),
        'PNG',
        marginMm,
        marginMm,
        contentWidthMm,
        sliceHeightMm,
        undefined,
        'FAST'
      );

      offsetY += currentSlicePx;
      pageIndex += 1;
    }
  }

  const blob = pdf.output('blob');
  const file = new File([blob], filename, { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  return { file, blobUrl };
}

export type SharePdfOutcome = 'shared' | 'downloaded' | 'cancelled' | 'needs_tap';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('無法轉換 PDF 編碼'));
    reader.readAsDataURL(blob);
  });
}

export async function shareOrDownloadPdf(
  file: File,
  blobUrl: string,
  shareTitle: string
): Promise<SharePdfOutcome> {
  // Native Android / iOS Capacitor App: write to Cache and open native OS Share/AirPrint sheet
  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = await blobToBase64(file);
      const written = await Filesystem.writeFile({
        path: file.name,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: shareTitle,
        files: [written.uri],
        dialogTitle: '列印或儲存 A4 PDF',
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && /cancel/i.test(err.message)) {
        return 'cancelled';
      }
      throw err;
    }
  }

  if (canSharePdfFile(file)) {
    try {
      await navigator.share({
        files: [file],
        title: shareTitle,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        return 'needs_tap';
      }
      // Fall through to anchor download if share failed for another reason
    }
  }

  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = file.name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return 'downloaded';
}
