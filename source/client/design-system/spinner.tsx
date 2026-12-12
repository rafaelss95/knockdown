import type { ReactNode } from 'react';
import '#source/client/design-system/spinner.css';

export function Spinner(): ReactNode {
  return <span aria-hidden="true" className="spinner" />;
}
