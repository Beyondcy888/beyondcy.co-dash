import { useEffect, useState } from 'react';
import { todayWIB } from './time.js';

/** Today in WIB ('YYYY-MM-DD'), looked at each minute (a page left open past midnight). */
export function useToday() {
  const [today, setToday] = useState(() => todayWIB());
  useEffect(() => {
    const timer = setInterval(() => setToday(todayWIB()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
