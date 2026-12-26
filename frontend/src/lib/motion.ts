/** People can ask their computer for less movement. theme.css follows that by itself, and this is for everything else. */
export const wantsLessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
