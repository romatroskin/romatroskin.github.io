/** ?fps in the address shows the frame rate, for testing on real devices. */
export const isMeasuring = () => new URLSearchParams(window.location.search).has('fps')
