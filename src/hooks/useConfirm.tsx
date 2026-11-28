import { useCallback, useRef, useState } from 'react';
import { ConfirmDialog, type ConfirmOptions } from '../components/ui';

/** Zwraca funkcję `confirm(options): Promise<boolean>` oraz element dialogu do wyrenderowania. */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOptions(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const onResult = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  }, []);

  return { confirm, dialog: <ConfirmDialog options={options} onResult={onResult} /> };
}
