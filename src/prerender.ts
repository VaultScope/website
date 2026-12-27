/**
 * Entry for `vite build --ssr`: the unmodified app, bundled for scripts/render-pages.mjs, which
 * turns every public page into plain HTML for crawlers that do not run JavaScript.
 * Nothing in the browser bundle imports this file.
 */
export { createElement } from 'react';
export { createRoot } from 'react-dom/client';
export { default as App } from './App';
