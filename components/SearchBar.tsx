/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useCallback } from 'react';

interface UploaderProps {
  onLoad: (source: { file: File } | { url: string }) => void;
  isLoading: boolean;
}

const Uploader: React.FC<UploaderProps> = ({ onLoad, isLoading }) => {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const handleUrlSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (url.trim()) {
       const isValidUrl = /^(https|http):\/\/(arxiv\.org|alphaxiv\.org)\/(abs|pdf)\/[\w.-]+/.test(url.trim());
       if (isValidUrl) {
           setError(null);
           onLoad({ url: url.trim() });
       } else {
           setError('Please enter a valid arxiv.org or alphaxiv.org URL.');
       }
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.type === 'application/pdf') {
        setError(null);
        onLoad({ file });
      } else {
        setError('Only PDF files are accepted.');
      }
    }
  };
  
  const handleDrop = useCallback((event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.files && event.dataTransfer.files[0]) {
      const file = event.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        setError(null);
        onLoad({ file });
      } else {
        setError('Only PDF files are accepted.');
      }
    }
  }, [onLoad]);
  
  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
      event.preventDefault();
      event.stopPropagation();
  };

  return (
    <div style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
      <h2 style={{ marginBottom: '2rem', fontSize: '1.5rem' }}>Upload a Paper</h2>
      
      <label 
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        style={{ 
            display: 'block', 
            padding: '3rem', 
            border: '2px dashed var(--border-color)', 
            marginBottom: '2rem',
            cursor: 'pointer'
        }}
      >
        <p>Drop a PDF here, or click to select a file</p>
        <input
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          style={{ display: 'none' }}
          disabled={isLoading}
        />
      </label>
      
      <p style={{ margin: '1rem 0' }}>or</p>

      <form onSubmit={handleUrlSubmit}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter an arxiv.org or alphaxiv.org URL"
          disabled={isLoading}
          style={{
              width: '100%',
              padding: '0.75rem',
              fontSize: '1rem',
              boxSizing: 'border-box',
              marginBottom: '1rem'
          }}
        />
        <button type="submit" disabled={isLoading || !url} style={{
            padding: '0.75rem 1.5rem',
            fontSize: '1rem',
            width: '100%',
            border: '1px solid var(--text-color)',
            cursor: 'pointer'
        }}>
          {isLoading ? 'Loading...' : 'Load from URL'}
        </button>
      </form>

      {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
    </div>
  );
};

export default Uploader;
