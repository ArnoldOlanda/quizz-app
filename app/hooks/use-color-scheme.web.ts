import { useEffect, useState } from 'react';

/**
 * Web variant: returns 'dark' once hydrated to match the native hook.
 */
export function useColorScheme(): 'dark' | 'light' {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (hasHydrated) {
    return 'dark';
  }

  return 'dark';
}