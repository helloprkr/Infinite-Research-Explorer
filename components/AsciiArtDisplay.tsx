/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect } from 'react';
import { getDefinition, searchArxiv, ArxivSearchResult } from '../services/geminiService';
import LoadingSkeleton from './LoadingSkeleton';

interface SidePanelProps {
  topic: string | null;
  onClose: () => void;
}

const SidePanel: React.FC<SidePanelProps> = ({ topic, onClose }) => {
  const [definition, setDefinition] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<ArxivSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!topic) {
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      setDefinition(null);
      setSearchResults([]);
      
      try {
        const [def, results] = await Promise.all([
          getDefinition(topic),
          searchArxiv(topic)
        ]);
        setDefinition(def);
        setSearchResults(results);
      } catch (e) {
        console.error("Error fetching side panel data:", e);
        setError(e instanceof Error ? e.message : 'An unknown error occurred.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [topic]);
  
  const wikipediaUrl = topic ? `https://en.wikipedia.org/wiki/${encodeURIComponent(topic)}` : '';

  return (
    <aside className={`side-panel ${!topic ? 'closed' : ''}`} aria-label="Contextual Information">
      {topic && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.5rem', textTransform: 'capitalize' }}>{topic}</h2>
            <button onClick={onClose} aria-label="Close panel" style={{fontSize: '1.5rem'}}>
              &times;
            </button>
          </div>
          
          <div style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto', paddingRight: '1rem' }}>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            
            <section>
              <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>Definition</h3>
              {isLoading && !definition ? <LoadingSkeleton /> : <p>{definition}</p>}
              {definition && (
                 <a href={wikipediaUrl} target="_blank" rel="noopener noreferrer" style={{fontSize: '0.9rem'}}>
                    View on Wikipedia
                  </a>
              )}
            </section>
            
            <section>
               <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>Related on arXiv</h3>
               {isLoading && searchResults.length === 0 ? <LoadingSkeleton /> : (
                 <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                   {searchResults.map(item => (
                     <li key={item.id}>
                       <a href={item.id} target="_blank" rel="noopener noreferrer" style={{textDecoration: 'none', color: 'inherit'}}>
                         <strong style={{display: 'block', marginBottom: '0.25rem'}}>{item.title}</strong>
                         <small style={{color: '#6c757d'}}>{item.authors.join(', ')}</small>
                       </a>
                     </li>
                   ))}
                 </ul>
               )}
            </section>
          </div>
        </div>
      )}
    </aside>
  );
};

export default SidePanel;
