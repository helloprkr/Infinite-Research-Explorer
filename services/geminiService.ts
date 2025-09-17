/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import {GoogleGenAI} from '@google/genai';

if (!process.env.API_KEY) {
  console.error(
    'API_KEY environment variable is not set. The application will not be able to connect to the Gemini API.',
  );
}

const ai = new GoogleGenAI({apiKey: process.env.API_KEY!});
const textModelName = 'gemini-2.5-flash';

export interface ArxivPaper {
  id: string;
  title: string;
  summary: string;
  authors: string[];
}
export interface ArxivSearchResult extends Omit<ArxivPaper, 'summary'> {}

/**
 * Fetches a definition for a given topic from the Gemini API.
 * @param topic The word or term to define.
 * @returns A promise that resolves to the definition string.
 */
export async function getDefinition(topic: string): Promise<string> {
  if (!process.env.API_KEY) {
    throw new Error('API_KEY is not configured.');
  }

  const prompt = `Provide a concise, single-paragraph, encyclopedia-style definition for the scientific term: "${topic}". Focus on its meaning in an academic or research context. Do not use markdown, titles, or any special formatting.`;

  try {
    const response = await ai.models.generateContent({
      model: textModelName,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 },
      },
    });
    return response.text;
  } catch (error) {
    console.error(`Error getting definition for "${topic}":`, error);
    throw new Error(`Could not generate definition. ${error instanceof Error ? error.message : ''}`);
  }
}

function parseArxivXml(xmlString: string): ArxivPaper[] {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
  const entries = Array.from(xmlDoc.getElementsByTagName('entry'));
  
  return entries.map(entry => {
    const title = entry.getElementsByTagName('title')[0]?.textContent?.trim().replace(/\s+/g, ' ') || 'No title';
    const summary = entry.getElementsByTagName('summary')[0]?.textContent?.trim() || 'No summary';
    const id = entry.getElementsByTagName('id')[0]?.textContent?.trim() || '#';
    const authors = Array.from(entry.getElementsByTagName('author')).map(
      author => author.getElementsByTagName('name')[0]?.textContent?.trim() || ''
    );
    return { id, title, summary, authors };
  });
}

/**
 * Fetches an abstract from an arXiv URL.
 * @param url The arXiv URL.
 * @returns A promise that resolves to the paper's details.
 */
export async function fetchArxivAbstract(url: string): Promise<ArxivPaper> {
  const match = url.match(/(?:abs|pdf)\/([\w.-]+)/);
  const paperId = match ? match[1] : null;

  if (!paperId) {
    throw new Error('Could not extract paper ID from the URL.');
  }

  const apiUrl = `https://export.arxiv.org/api/query?id_list=${paperId}`;
  
  try {
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`arXiv API request failed with status ${response.status}`);
    }
    const xmlString = await response.text();
    const papers = parseArxivXml(xmlString);
    if (papers.length === 0) {
      throw new Error('Paper not found on arXiv.');
    }
    return papers[0];
  } catch (error) {
    console.error(`Error fetching from arXiv for ID "${paperId}":`, error);
    throw new Error(`Could not fetch abstract. ${error instanceof Error ? error.message : ''}`);
  }
}

/**
 * Searches arXiv for a given topic.
 * @param topic The term to search for.
 * @returns A promise that resolves to an array of search results.
 */
export async function searchArxiv(topic: string): Promise<ArxivSearchResult[]> {
    const apiUrl = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(topic)}&start=0&max_results=5`;

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error(`arXiv API search failed with status ${response.status}`);
        }
        const xmlString = await response.text();
        const papers = parseArxivXml(xmlString);
        return papers.map(({ summary, ...rest }) => rest); // Exclude summary for search results
    } catch (error) {
        console.error(`Error searching arXiv for "${topic}":`, error);
        throw new Error(`Could not perform search. ${error instanceof Error ? error.message : ''}`);
    }
}
