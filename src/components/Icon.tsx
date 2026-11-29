const paths = {
  library: 'M3 4h4v17H3zM10 3h4v18h-4zM17 5l4-1 3 16-4 1z',
  sliders: 'M3 6h7m4 0h7M3 12h11m4 0h3M3 18h3m4 0h11M10 3v6m4 0v6M6 15v6',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M6 18 18 6',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4.5v15l12-7.5z',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  back: 'm14 6-6 6 6 6',
  forward: 'm10 6 6 6-6 6',
  refresh: 'M20 7v5h-5M19 11a7 7 0 1 0-1 6',
  search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15m5.5-2 6 6',
  split: 'M3 4h18v16H3zM12 4v16',
  sidebar: 'M3 4h18v16H3zM9 4v16',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z',
  shield: 'm12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6zM8 12l3 3 5-6',
  check: 'm5 12 4 4L19 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  sparkle: 'm12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  external: 'M14 3h7v7m0-7L10 14M9 4H4v16h16v-5',
  wifi: 'M2 8q10-9 20 0M5 12q7-6 14 0M8 16q4-3 8 0M12 20h.01',
  zap: 'M13 2 3 14h9l-1 8 10-12h-9z',
  cpu: 'M4 4h16v16H4zM9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3',
  layers: 'm12 2 10 5-10 5L2 7zm0 10 10 5-10 5-10-5zm0 5 10 5-10 5-10-5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5',
  auto: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 3v18',
  copy: 'M9 9h11v11H9zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
  stack: 'M7 3h10M5 6h14M4 9h16v12H4z',
  brush: 'M20 3 9 14M9 14c-3 0-5 2-5 5v2h2c3 0 5-2 5-5z',
  archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
}
export type IconName = keyof typeof paths
export function Icon({
  name,
  size = 18,
  className = '',
}: {
  name: IconName
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
