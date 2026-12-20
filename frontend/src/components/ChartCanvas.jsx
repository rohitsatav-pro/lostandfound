import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";

// Thin wrapper so charts are created once per data change and always cleaned up.
export default function ChartCanvas({ type, data, options, height = 240 }) {
  const ref = useRef(null);
  useEffect(() => {
    const chart = new Chart(ref.current, { type, data, options: { responsive: true, maintainAspectRatio: false, ...options } });
    return () => chart.destroy();
  }, [type, JSON.stringify(data), JSON.stringify(options)]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div style={{ height }}><canvas ref={ref} /></div>;
}
