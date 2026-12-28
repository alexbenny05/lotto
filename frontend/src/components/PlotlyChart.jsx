import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";

export default function PlotlyChart({ data, layout = {}, config = {}, className = "w-full h-72" }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const mergedLayout = {
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(7,11,20,0.45)",
      font: { color: "#CBD5E1", family: "Inter, system-ui, sans-serif", size: 11 },
      margin: { t: 28, r: 16, b: 40, l: 46 },
      xaxis: { gridcolor: "#1E293B", zerolinecolor: "#334155" },
      yaxis: { gridcolor: "#1E293B", zerolinecolor: "#334155" },
      ...layout,
    };

    const mergedConfig = {
      responsive: true,
      displayModeBar: false,
      ...config,
    };

    Plotly.react(el, data, mergedLayout, mergedConfig);

    const handleResize = () => {
      if (el) Plotly.Plots.resize(el);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      Plotly.purge(el);
    };
  }, [data, layout, config]);

  return <div ref={containerRef} className={className} />;
}
