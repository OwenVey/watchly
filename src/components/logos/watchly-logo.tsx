import type { SVGProps } from 'react';

export function WatchlyLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={32} height={32} viewBox="0 0 64 64" fill="none" {...props}>
      <title>Watchly Logo</title>
      <rect width={64} height={64} rx={16} fill="currentColor" />
      <rect x={11} y={16} width={42} height={32} rx={6} fill="#fff" />
      <rect x={15} y={20} width={5} height={5} rx={1.5} fill="currentColor" />
      <rect x={15} y={29.5} width={5} height={5} rx={1.5} fill="currentColor" />
      <rect x={15} y={39} width={5} height={5} rx={1.5} fill="currentColor" />
      <rect x={44} y={20} width={5} height={5} rx={1.5} fill="currentColor" />
      <rect x={44} y={29.5} width={5} height={5} rx={1.5} fill="currentColor" />
      <rect x={44} y={39} width={5} height={5} rx={1.5} fill="currentColor" />
      <path
        fill="currentColor"
        d="M28.2 25.5C28.2 24.4 29.4 23.7 30.4 24.3L39.2 30.8C39.9 31.3 39.9 32.7 39.2 33.2L30.4 39.7C29.4 40.3 28.2 39.6 28.2 38.5V25.5Z"
      />
    </svg>
  );
}
