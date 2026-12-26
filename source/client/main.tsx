import '#source/client/main.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Application } from '#source/client/application';
import { provideDesignText } from '#source/client/design-system/design-text';
import { applicationDesignText } from '#source/client/features/common/design-text';
import { loadFonts } from '#source/client/fonts';
import { startScreen } from '#source/client/screen-start';
import { showTheme, storedTheme } from '#source/client/theme';

const root = document.querySelector('[data-root]');
if (root != null) {
  provideDesignText(applicationDesignText);
  loadFonts();
  startScreen(location.pathname, location.search);
  showTheme(storedTheme());
  createRoot(root).render(
    <StrictMode>
      <Application />
    </StrictMode>,
  );
}
