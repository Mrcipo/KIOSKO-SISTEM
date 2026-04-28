import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const DEFAULT_CONFIG = {
  businessName: 'Kiosko System',
  businessTaxId: '',
  ivaRate: 0.19,
};

const AppConfigContext = createContext(DEFAULT_CONFIG);

export function AppConfigProvider({ children }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  useEffect(() => {
    let alive = true;
    if (typeof api.get !== 'function') return undefined;
    const request = api.get('/config');
    if (!request?.then) return undefined;
    request
      .then(({ data }) => {
        if (alive) setConfig({ ...DEFAULT_CONFIG, ...data });
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const value = useMemo(() => config, [config]);
  return <AppConfigContext.Provider value={value}>{children}</AppConfigContext.Provider>;
}

export function useAppConfig() {
  return useContext(AppConfigContext);
}
