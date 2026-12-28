import React, { useEffect, useState } from "react";
import { Save, CheckCircle2 } from "lucide-react";
import { getSettings, updateSettings } from "../api/client";

export default function Settings() {
  const [weights, setWeights] = useState({
    digit_frequency: 0.25,
    positional_frequency: 0.3,
    ending_frequency: 0.25,
    digit_sum_fit: 0.2,
  });
  const [schemes, setSchemes] = useState([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then((data) => {
      if (data.configuration?.weights) {
        setWeights(data.configuration.weights);
      }
      setSchemes(data.schemes || []);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    await updateSettings({ weights });
    setSaved(true);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {saved && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 flex items-center gap-2 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          Model configuration saved to MongoDB.
        </div>
      )}

      <form onSubmit={handleSave} className="terminal-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Combined Ranking Model Weights
        </h2>
        <p className="text-xs text-slate-400">
          Adjust the relative weights used by the Four-Digit Number Intelligence
          combined ranking formula. Weights are normalized automatically at scoring time.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(weights).map(([key, val]) => (
            <div key={key} className="flex flex-col gap-1">
              <label className="text-xs uppercase tracking-wider text-slate-400">
                {key.replace(/_/g, " ")}
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                className="terminal-input font-mono"
                value={val}
                onChange={(e) =>
                  setWeights({ ...weights, [key]: Number(e.target.value) })
                }
              />
            </div>
          ))}
        </div>

        <button type="submit" className="terminal-btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" />
          Save Configuration
        </button>
      </form>

      <div className="terminal-card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Supported Kerala State Lottery Schemes
        </h3>
        <div className="flex flex-wrap gap-2">
          {schemes.map((s) => (
            <span
              key={s}
              className="px-3 py-1.5 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-slate-300"
            >
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
