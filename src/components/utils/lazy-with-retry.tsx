'use client';

import { ComponentType, lazy, LazyExoticComponent } from 'react';

interface RetryOptions {
  maxRetries?: number;
  retryDelay?: number;
}

/**
 * Wrapper per lazy loading con retry automatico in caso di ChunkLoadError
 * Utile durante lo sviluppo quando Next.js ricompila i chunk
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  componentImport: () => Promise<{ default: T }>,
  options: RetryOptions = {}
): LazyExoticComponent<T> {
  const { maxRetries = 3, retryDelay = 1000 } = options;

  return lazy(() => {
    return new Promise<{ default: T }>((resolve, reject) => {
      let retries = 0;

      const attemptImport = () => {
        componentImport()
          .then(resolve)
          .catch((error) => {
            // Se è un ChunkLoadError e non abbiamo superato i retry, riprova
            if (
              (error.name === 'ChunkLoadError' || 
               error.message?.includes('Loading chunk') ||
               error.message?.includes('Failed to fetch dynamically imported module')) &&
              retries < maxRetries
            ) {
              retries++;
              console.log(`Chunk load failed, retrying (${retries}/${maxRetries})...`);
              setTimeout(attemptImport, retryDelay);
            } else {
              // Se non è un ChunkLoadError o abbiamo esaurito i retry, ricarica la pagina
              if (error.name === 'ChunkLoadError' || 
                  error.message?.includes('Loading chunk') ||
                  error.message?.includes('Failed to fetch dynamically imported module')) {
                console.error('Max retries reached, reloading page...');
                window.location.reload();
              }
              reject(error);
            }
          });
      };

      attemptImport();
    });
  });
}
