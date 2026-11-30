import React from 'react';
import { Monitor } from 'lucide-react';
import { VisualTheme } from '../types/lab';

interface ThemeSwitcherProps {
  theme: VisualTheme;
  onChange: (theme: VisualTheme) => void;
}

const THEMES: { id: VisualTheme; label: string; dotClass: string }[] = [
  { id: 'windows', label: 'Windows', dotClass: 'bg-[#005A9E]' },
  { id: 'crt-green', label: 'Fósforo 80s', dotClass: 'bg-[#00FF66]' },
  { id: 'cyber-neon', label: 'CiberNeón', dotClass: 'bg-[#FF2A85]' },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ theme, onChange }) => {
  return (
    <div
      className="theme-switcher inline-flex items-center gap-1 rounded border border-[#D8DEE6] bg-[#F4F6F9] p-0.5 text-[11px]"
      role="group"
      aria-label="Selector de estilo visual"
    >
      <span className="hidden xl:inline-flex items-center gap-1 px-1.5 text-slate-500 font-medium">
        <Monitor className="w-3 h-3" />
        Estilo:
      </span>
      {THEMES.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded font-medium whitespace-nowrap transition-colors ${
              active
                ? 'bg-[#005A9E] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <span className={`w-2 h-2 rounded-xs shrink-0 ${t.dotClass}`} />
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
};
