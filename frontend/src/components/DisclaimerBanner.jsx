import React from "react";
import { AlertTriangle } from "lucide-react";

export default function DisclaimerBanner({ text }) {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-start gap-3 text-xs text-amber-200">
      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        {text ||
          "Statistical Methodology Notice: Historical frequency scores and pattern metrics describe past draw distributions only. They are NOT winning probabilities and cannot predict independent future lottery draws."}
      </p>
    </div>
  );
}
