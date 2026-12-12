import { useCallback, useEffect, useState } from 'react';
import { loadContext, normalizeContext, persistContext } from '../lib/context.js';

export function useAcademicContext() {
  const [context, setContext] = useState(loadContext);

  useEffect(() => {
    persistContext(context);
  }, [context]);

  const saveContext = useCallback((draft) => {
    setContext(normalizeContext(draft));
  }, []);

  return { context, saveContext };
}
