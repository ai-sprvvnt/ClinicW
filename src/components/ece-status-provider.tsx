'use client';

import React, { createContext, useContext } from 'react';

type EceStatus = {
  enabled: boolean;
  ready: boolean;
};

const EceStatusContext = createContext<EceStatus>({ enabled: false, ready: false });

type Props = {
  enabled: boolean;
  ready: boolean;
  children: React.ReactNode;
};

export function EceStatusProvider({ enabled, ready, children }: Props) {
  return <EceStatusContext.Provider value={{ enabled, ready }}>{children}</EceStatusContext.Provider>;
}

export function useEceStatus() {
  return useContext(EceStatusContext);
}
