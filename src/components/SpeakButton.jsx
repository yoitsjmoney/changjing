export default function SpeakButton({
  text,
  label = 'Speak',
  className = '',
  iconClassName = 'w-5 h-5',
}) {
  function speak() {
    if (!text?.trim()) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    window.speechSynthesis.speak(u)
  }

  return (
    <button
      type="button"
      onClick={speak}
      aria-label={label}
      className={`inline-flex items-center justify-center rounded-lg border border-border bg-surface p-2 text-ink-muted transition-colors duration-100 hover:bg-surface-hover active:scale-[0.98] ${className}`}
    >
      <svg
        className={iconClassName}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M17.66 6.34a8 8 0 0 1 0 11.32" />
      </svg>
    </button>
  )
}
