import { cleanup, configure } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { provideDesignText } from '#source/client/design-system/design-text';
import { noop } from '#source/client/design-system/noop';
import { applicationDesignText } from '#source/client/features/common/design-text';
import { FakeSocket } from '#tests/client/live-socket';

const WAIT_TIMEOUT_IN_MILLISECONDS = 3000;

configure({ asyncUtilTimeout: WAIT_TIMEOUT_IN_MILLISECONDS });
MotionGlobalConfig.skipAnimations = true;
provideDesignText(applicationDesignText);

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(noop);
  vi.stubGlobal('WebSocket', FakeSocket);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
