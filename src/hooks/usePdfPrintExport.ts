import { useCallback, useEffect, useState } from 'react';
import { isNativeApp } from '../utils/nativeBridge';
import {
  generateA4PdfFromElement,
  isIosStandalonePwa,
  shareOrDownloadPdf,
  type GeneratedPdf,
} from '../utils/pdfExport';

export function usePdfPrintExport() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [readyPdf, setReadyPdf] = useState<GeneratedPdf | null>(null);
  const [statusHint, setStatusHint] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const iosStandalone = isNativeApp() || isIosStandalonePwa();

  const clearReadyPdf = useCallback(() => {
    setReadyPdf((prev) => {
      if (prev) URL.revokeObjectURL(prev.blobUrl);
      return null;
    });
    setStatusHint(null);
    setErrorMsg(null);
  }, []);

  useEffect(() => {
    return () => {
      setReadyPdf((prev) => {
        if (prev) URL.revokeObjectURL(prev.blobUrl);
        return null;
      });
    };
  }, []);

  const triggerShareReadyPdf = useCallback(
    async (shareTitle: string) => {
      if (!readyPdf) return;
      const outcome = await shareOrDownloadPdf(readyPdf.file, readyPdf.blobUrl, shareTitle);
      if (outcome === 'shared') {
        setStatusHint('已開啟系統分享／列印選單，可選擇「列印 (AirPrint)」或「儲存到檔案」。');
      } else if (outcome === 'downloaded') {
        setStatusHint('已下載 A4 PDF 檔案。');
      } else if (outcome === 'needs_tap') {
        setStatusHint('PDF 已生成，請點擊下方「開啟分享 / 列印選單」按鈕。');
      }
    },
    [readyPdf]
  );

  const generateAndSharePdf = useCallback(
    async (element: HTMLElement | null, filename: string, shareTitle: string) => {
      if (!element || isGenerating) return;

      // If PDF for current view is already generated, share immediately inside synchronous user tap
      if (readyPdf && readyPdf.file.name === filename) {
        await triggerShareReadyPdf(shareTitle);
        return;
      }

      setIsGenerating(true);
      setErrorMsg(null);
      setStatusHint(null);

      try {
        const generated = await generateA4PdfFromElement(element, filename);
        setReadyPdf((prev) => {
          if (prev) URL.revokeObjectURL(prev.blobUrl);
          return generated;
        });

        const outcome = await shareOrDownloadPdf(generated.file, generated.blobUrl, shareTitle);
        if (outcome === 'needs_tap') {
          setStatusHint('A4 PDF 已準備好！請點一下下方「開啟分享 / 列印選單」即可列印或儲存。');
        } else if (outcome === 'shared') {
          setStatusHint('已開啟分享／列印選單，可選擇「列印」或「儲存到檔案」。');
        } else if (outcome === 'downloaded') {
          setStatusHint('已成功匯出 A4 PDF 檔案。');
        }
      } catch (err) {
        console.error('PDF generation error:', err);
        setErrorMsg('生成 PDF 時發生錯誤，請再試一次。');
      } finally {
        setIsGenerating(false);
      }
    },
    [isGenerating, readyPdf, triggerShareReadyPdf]
  );

  return {
    iosStandalone,
    isGenerating,
    readyPdf,
    statusHint,
    errorMsg,
    clearReadyPdf,
    generateAndSharePdf,
    triggerShareReadyPdf,
  };
}
