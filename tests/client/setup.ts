import { cleanup, configure } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { provideDesignText } from '#source/client/design-system/design-text';
import { noop } from '#source/client/design-system/noop';
import { applicationDesignText } from '#source/client/features/common/design-text';
import { forgetSession } from '#source/client/session';
import { FakeSocket } from '#tests/client/live-socket';

const consoleMethods = ['error', 'warn'] as const;
const consoleMessages: string[] = [];
const JSDOM_SEARCH_WARNING = /unrecognized in this browser.*\bsearch$/su;

beforeAll(() => {
  configure({ asyncUtilTimeout: 3000, testIdAttribute: 'data-part' });
  MotionGlobalConfig.skipAnimations = true;
  provideDesignText(applicationDesignText);
});

beforeEach(() => {
  consoleMessages.length = 0;
  for (const method of consoleMethods) {
    vi.spyOn(console, method).mockImplementation((...parts: ReadonlyArray<unknown>) => {
      const text = parts.map(String).join(' ');
      if (!JSDOM_SEARCH_WARNING.test(text)) {
        consoleMessages.push(text);
      }
    });
  }
  vi.spyOn(globalThis, 'scrollTo').mockImplementation(noop);
  vi.stubGlobal('WebSocket', FakeSocket);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  forgetSession();
  if (consoleMessages.length > 0) {
    throw new ConsoleMessageError(`The test wrote to the console:\n${consoleMessages.join('\n')}.`);
  }
});

class ConsoleMessageError extends Error {
  override name = 'ConsoleMessageError';
}
