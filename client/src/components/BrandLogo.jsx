import clsx from 'clsx';

export default function BrandLogo({ glow = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-[20px]';

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={clsx(
          'flex items-center justify-center rounded bg-primary/15 border border-primary/40 text-primary shrink-0',
          iconBox,
          glow && 'brand-glow'
        )}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 17L10 7L14.5 14.5L20 6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="6" r="2" fill="currentColor" />
        </svg>
      </div>
      <span className={clsx('font-headline font-semibold text-on-surface tracking-tight', textSize)}>
        AutoFlow AI
      </span>
    </div>
  );
}
