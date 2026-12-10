import '#source/client/main.css';
import { render } from '@solidjs/web';
import { Application } from '#source/client/application.tsx';
import { loadFonts } from '#source/client/fonts.ts';
import { showTheme, storedTheme } from '#source/client/theme.ts';

loadFonts();
showTheme(storedTheme());
render(() => <Application />, document.body);
