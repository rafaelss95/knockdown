import '#source/client/main.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Application } from '#source/client/application';
import { loadFonts } from '#source/client/fonts';
import { startScreen } from '#source/client/screen-start';
import { showTheme, storedTheme } from '#source/client/theme';

loadFonts();
startScreen(window.location.pathname, window.location.search);
showTheme(storedTheme());
const root = document.querySelector('[data-root]');
if (root != null) {
  createRoot(root).render(
    <StrictMode>
      <Application />
    </StrictMode>,
  );
}
