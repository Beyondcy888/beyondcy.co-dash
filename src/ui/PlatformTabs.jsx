export const PLATFORM_NAME = { instagram: 'Instagram', tiktok: 'TikTok' };

/** All platforms · Instagram · TikTok (Audience and Content Performance); null = all */
export function PlatformTabs({ value, onChange }) {
  return (
    <div className="au-plat" role="group" aria-label="Platform">
      {[[null, 'All platforms'], ...Object.entries(PLATFORM_NAME)].map(([id, label]) => (
        <button key={label} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}
