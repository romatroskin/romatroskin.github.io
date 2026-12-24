let open = 0

/** Counts a download the city needs, until it arrives or fails. */
export function track<T>(download: Promise<T>) {
  open++
  const done = () => { open-- }
  download.then(done, done)
  return download
}
export const expected = () => open

const LONGEST = 8000

/** Says once when the city may replace its still picture: everything arrived and was drawn, or the wait got too long. */
export class Curtain {
  private start?: number
  private quiet = 0
  private up = false
  frame(now: number, waiting: number) {
    this.start ??= now
    this.quiet = waiting ? 0 : this.quiet + 1
    if (this.up || (this.quiet < 3 && now - this.start < LONGEST)) return false
    return (this.up = true)
  }
}
