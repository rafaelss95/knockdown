import { cleanup, configure } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { provideDesignText } from '#source/client/design-system/design-text';
import { noop } from '#source/client/design-system/noop';
import { applicationDesignText } from '#source/client/features/common/design-text';
import { FakeSocket } from '#tests/client/live-socket';

const WAIT_TIMEOUT_IN_MILLISECONDS = 3000;
const consoleMethods = ['error', 'warn'] as const;
const consoleMessages: string[] = [];
const jsdomSearchWarning = /unrecognized in this browser.*\bsearch$/su;

beforeAll(() => {
  configure({ asyncUtilTimeout: WAIT_TIMEOUT_IN_MILLISECONDS });
  MotionGlobalConfig.skipAnimations = true;
  provideDesignText(applicationDesignText);
});

beforeEach(() => {
  consoleMessages.length = 0;
  for (const method of consoleMethods) {
    vi.spyOn(console, method).mockImplementation((...parts: ReadonlyArray<unknown>) => {
      const text = parts.map(String).join(' ');
      if (!jsdomSearchWarning.test(text)) {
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
  if (consoleMessages.length > 0) {
    throw new Error(`The test wrote to the console:\n${consoleMessages.join('\n')}`);
  }
});
