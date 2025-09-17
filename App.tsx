/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useCallback } from 'react';
import Uploader from './components/SearchBar'; // Re-purposed to Uploader
import ContentView from './components/ContentDisplay'; // Re-purposed to ContentView
import SidePanel from './components/AsciiArtDisplay'; // Re-purposed to SidePanel

type PaperSource = { file: File } | { url: string };
type WordHistoryItem = { word: string; timestamp: number };

const App: React.FC = () => {
  const [source, setSource] = useState<PaperSource | null>(null);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [wordHistory, setWordHistory] = useState<WordHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleLoad = useCallback((newSource: PaperSource) => {
    setIsLoading(true);
    setSource(newSource);
    setSelectedWord(null);
    setWordHistory([]);
    // A small timeout to allow the UI to update to the loading state
    setTimeout(() => setIsLoading(false), 500);
  }, []);

  const handleWordClick = useCallback((word: string) => {
    // Sanitize word
    const cleanWord = word.replace(/[.,!?;:()"'\s]/g, '').toLowerCase();
    if (!cleanWord || cleanWord === selectedWord) return;

    setSelectedWord(cleanWord);
    setWordHistory(prev => [...prev, { word: cleanWord, timestamp: Date.now() }]);
  }, [selectedWord]);

  const handleCloseSidePanel = useCallback(() => {
    setSelectedWord(null);
  }, []);
  
  const handleExport = useCallback(() => {
    if (wordHistory.length === 0) return;

    const header = '# Research Notes\n\n';
    const body = wordHistory
      .map(item => `* **${new Date(item.timestamp).toLocaleString()}**: ${item.word}`)
      .join('\n');

    const markdownContent = header + body;
    const blob = new Blob([markdownContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'research-notes.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [wordHistory]);


  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Research Explorer</h1>
        <button onClick={handleExport} className="export-button" disabled={wordHistory.length === 0}>
          Export Notes
        </button>
      </header>
      <main className="app-main">
        <div className="content-area">
          {!source ? (
            <Uploader onLoad={handleLoad} isLoading={isLoading} />
          ) : (
            <ContentView 
              source={source} 
              onWordClick={handleWordClick} 
              selectedWord={selectedWord} 
            />
          )}
        </div>
        <SidePanel topic={selectedWord} onClose={handleCloseSidePanel} />
      </main>
    </div>
  );
};

export default App;
