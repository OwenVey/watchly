import { useCallback, useState } from 'react';

export function useToggle(initialValue = false): [boolean, (value?: boolean) => void] {
  const [value, setValue] = useState(initialValue);

  const toggle = useCallback((nextValue?: boolean) => {
    setValue((current) => (typeof nextValue === 'boolean' ? nextValue : !current));
  }, []);

  return [value, toggle];
}
