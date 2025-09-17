/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { TextItem, TextMarkedContent, PDFPageViewport, PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';

// Set worker source for pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.5.136/build/pdf.worker.mjs';

interface ContentViewProps {
  source: { file: File } | { url: string } | null;
  onWordClick: (word: string) => void;
  selectedWord: string | null;
}

const InteractiveTextLayer: React.FC<{
    items: (TextItem | TextMarkedContent)[];
    viewport: PDFPageViewport;
    onWordClick: (word: string) => void;
    selectedWord: string | null;
}> = ({ items, viewport, onWordClick, selectedWord }) => {
    
    const textItems = items.filter((item): item is TextItem => 'str' in item && !!item.str.trim());

    return (
        <>
            {textItems.map((item, index) => {
                const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
                const style: React.CSSProperties = {
                    left: `${tx[4]}px`,
                    top: `${tx[5]}px`,
                    height: `${item.height}px`,
                    width: `${item.width}px`,
                    fontSize: `${Math.hypot(tx[0], tx[1])}px`,
                    transform: `matrix(${tx[0]}, ${tx[1]}, ${tx[2]}, ${tx[3]}, 0, 0)`,
                    transformOrigin: '0% 0%',
                    position: 'absolute',
                    whiteSpace: 'pre',
                    color: 'transparent', // Makes text invisible but preserves layout
                    cursor: 'pointer',
                };
                
                return (
                    <span key={index} style={style} aria-hidden="true">
                        {item.str.split(/(\s+)/).map((word, wordIndex) => {
                            if (!word.trim()) {
                                return <span key={wordIndex}>{word}</span>;
                            }
                            const cleanWord = word.replace(/[.,!?;:()"'\s]/g, '').toLowerCase();
                            const isSelected = selectedWord && cleanWord === selectedWord;
                            
                            return (
                                <span
                                    key={wordIndex}
                                    onClick={() => onWordClick(word)}
                                    style={{
                                      backgroundColor: isSelected ? 'var(--highlight-bg)' : 'transparent',
                                      display: 'inline-block', // Ensures background covers the word
                                    }}
                                >
                                    {word}
                                </span>
                            );
                        })}
                    </span>
                );
            })}
        </>
    );
};


const PDFViewer: React.FC<{file: File, onWordClick: (word: string) => void, selectedWord: string | null}> = ({ file, onWordClick, selectedWord }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const viewerRef = useRef<HTMLDivElement>(null);
    const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [textItems, setTextItems] = useState<(TextItem | TextMarkedContent)[]>([]);
    const [viewport, setViewport] = useState<PDFPageViewport | null>(null);


    useEffect(() => {
        const loadPdf = async () => {
            setPdfDoc(null);
            setCurrentPage(1);
            setTotalPages(0);
            setTextItems([]);
            setViewport(null);
            
            const reader = new FileReader();
            reader.onload = async (e) => {
                if (e.target?.result) {
                    const data = new Uint8Array(e.target.result as ArrayBuffer);
                    try {
                        const doc = await pdfjsLib.getDocument({ data }).promise;
                        setPdfDoc(doc);
                        setTotalPages(doc.numPages);
                    } catch (error) {
                        console.error("Error loading PDF document:", error);
                    }
                }
            };
            reader.readAsArrayBuffer(file);
        };
        loadPdf();
    }, [file]);

    const renderPage = useCallback(async (pageNum: number) => {
        if (!pdfDoc) return;
        try {
            const page = await pdfDoc.getPage(pageNum);
            const scale = 1.5;
            const pageViewport = page.getViewport({ scale });
            setViewport(pageViewport);

            const canvas = canvasRef.current;
            if (!canvas) return;
            
            const context = canvas.getContext('2d');
            if (!context) return;
            canvas.height = pageViewport.height;
            canvas.width = pageViewport.width;
            
            await page.render({ canvasContext: context, viewport: pageViewport }).promise;
            
            const textContent = await page.getTextContent();
            setTextItems(textContent.items);

        } catch (error) {
            console.error(`Error rendering page ${pageNum}:`, error);
        }
    }, [pdfDoc]);

    useEffect(() => {
        if (pdfDoc) {
            renderPage(currentPage);
        }
    }, [pdfDoc, currentPage, renderPage]);

    const changePage = useCallback((offset: number) => {
        setCurrentPage(prev => Math.min(Math.max(prev + offset, 1), totalPages));
    }, [totalPages]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                changePage(-1);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                changePage(1);
            }
        };

        const viewerElement = viewerRef.current;
        if (viewerElement) {
          viewerElement.focus();
          viewerElement.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            if (viewerElement) {
                viewerElement.removeEventListener('keydown', handleKeyDown);
            }
        };
    }, [changePage]);

    return (
        <div 
            ref={viewerRef} 
            tabIndex={0} 
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', outline: 'none' }}
            aria-label="PDF Viewer, use left and right arrow keys to navigate pages"
        >
             <div style={{ position: 'relative', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                <canvas ref={canvasRef} />
                <div 
                    className="textLayer"
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: viewport?.width,
                        height: viewport?.height,
                        overflow: 'hidden'
                    }}
                >
                    {viewport && textItems.length > 0 && (
                        <InteractiveTextLayer
                            items={textItems}
                            viewport={viewport}
                            onWordClick={onWordClick}
                            selectedWord={selectedWord}
                        />
                    )}
                </div>
            </div>

            {totalPages > 0 && (
                 <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => changePage(-1)} disabled={currentPage <= 1}>&larr; Prev</button>
                    <span>Page {currentPage} of {totalPages}</span>
                    <button onClick={() => changePage(1)} disabled={currentPage >= totalPages}>Next &rarr;</button>
                 </div>
            )}
        </div>
    );
}

const ContentView: React.FC<ContentViewProps> = ({ source, onWordClick, selectedWord }) => {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!source) {
      setIsLoading(false);
      setError(null);
      setPdfFile(null);
      return;
    }

    const loadSource = async () => {
      setIsLoading(true);
      setError(null);
      setPdfFile(null);

      try {
        if ('file' in source) {
          setPdfFile(source.file);
        } else if ('url' in source) {
          // Convert arxiv abstract URL to PDF URL
          let pdfUrl = source.url.replace('/abs/', '/pdf/');
          // Ensure URL ends with .pdf for fetch
          if (!pdfUrl.endsWith('.pdf')) {
            pdfUrl += '.pdf';
          }
          
          // Use a CORS proxy to bypass browser security restrictions.
          const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(pdfUrl)}`;
          
          const response = await fetch(proxyUrl);

          if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
          }

          const blob = await response.blob();
          const file = new File([blob], 'paper.pdf', { type: 'application/pdf' });
          setPdfFile(file);
        }
      } catch (e) {
        console.error("Failed to load PDF:", e);
        setError('Could not load the PDF from the provided URL. The resource may be unavailable or the network request failed. Please try downloading the PDF and uploading it directly.');
      } finally {
        setIsLoading(false);
      }
    };

    loadSource();
  }, [source]);

  if (isLoading) return <div style={{textAlign: 'center', padding: '2rem'}}>Loading paper...</div>;
  if (error) return <div style={{color: 'red', padding: '2rem', textAlign: 'center'}}>{error}</div>;

  if (pdfFile) {
    return (
        <div>
            <p style={{marginBottom: '1rem', color: '#6c757d', textAlign: 'center'}}>
                Click any word to learn more, or use the arrow keys to navigate pages.
            </p>
            <PDFViewer file={pdfFile} onWordClick={onWordClick} selectedWord={selectedWord} />
        </div>
    );
  }
  
  return <div style={{textAlign: 'center', padding: '2rem'}}>Please upload a document or provide a URL to begin.</div>;
};

export default ContentView;