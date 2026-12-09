export function BrandMark({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect width="40" height="40" rx="11" fill="currentColor" />
    <path d="M13 11h11l5 5v13H13a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2Z" stroke="white" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M23.5 11.5V17h5.3M15.8 22l2.7 2.7 5.1-5.2" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 32h13a3 3 0 0 0 3-3V19" stroke="white" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" />
  </svg>;
}

export function UploadArt() {
  return <svg width="120" height="65" viewBox="0 0 120 65" fill="none" aria-hidden="true">
    <path d="M5 51h110M9 15h104M16 32h90M23 5v53M97 5v53M60 5v53" stroke="#e5e9f3" strokeDasharray="2 3" />
    <rect x="20" y="11" width="30" height="40" rx="4" transform="rotate(-10 20 11)" fill="#eef2ff" stroke="#c7d2f3" />
    <path d="M26 11h18l7 7v31a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4Z" fill="white" stroke="#a9b9de" strokeWidth="1.3" />
    <path d="M43.5 11.7V19h6.8" stroke="#a9b9de" strokeWidth="1.3" strokeLinejoin="round" />
    <rect x="27" y="25" width="19" height="14" rx="2" fill="#edf2ff" stroke="#b8c7eb" />
    <path d="M27 30h19M27 34.5h19M33 25v14M40 25v14" stroke="#b8c7eb" />
    <path d="M56 31.5h11m-4-4 4 4-4 4" stroke="#2454c6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="73" y="11" width="28" height="42" rx="4" fill="white" stroke="#8ca6e6" strokeWidth="1.3" />
    <path d="M79 19h16m-16 4h10" stroke="#2454c6" strokeWidth="1.5" strokeLinecap="round" />
    <path d="m78.5 31 1.6 1.6 2.5-3m-4.1 9.4 1.6 1.6 2.5-3" stroke="#2454c6" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M85 31h3m3 0h4m-10 8h3m3 0h4m-16 7h16" stroke="#b8c7eb" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="103" cy="47" r="8" fill="#2454c6" stroke="#f7f9fe" strokeWidth="2" />
    <path d="m100.5 47 1.8 1.8 3-3.5" stroke="white" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
