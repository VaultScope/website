import { createContext, useContext } from 'react';

export interface DocsTocEntry {
  id: string;
  label: string;
  level: 2 | 3;
}

/** Headings of the current docs article, derived by DocsLayout from the rendered DOM. */
export const DocsTocContext = createContext<DocsTocEntry[]>([]);

export const useDocsToc = () => useContext(DocsTocContext);

/** Pages with fewer headings than this get no outline at all. */
export const MIN_TOC_ITEMS = 3;
