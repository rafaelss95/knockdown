import '#source/client/main.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Application } from '#source/client/application';
import { loadFonts } from '#source/client/fonts';
import { showTheme, storedTheme } from '#source/client/theme';

loadFonts();
showTheme(storedTheme());
const root = document.createElement('div');
document.body.append(root);
createRoot(root).render(
  <StrictMode>
    <Application />
  </StrictMode>,
);
