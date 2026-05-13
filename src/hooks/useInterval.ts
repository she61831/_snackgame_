import { useEffect, useRef } from 'react';

/**
 * Custom hook for setting up intervals in a way that works well with React's lifestyle.
 * @param callback The function to be called on each interval.
 * @param delay The delay in milliseconds. If null, the interval is cleared.
 */
export function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);

  // Remember the latest callback if it changes.
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // Set up the interval.
  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}
