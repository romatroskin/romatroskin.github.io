import { WatchFilm } from '@/demos/WatchFilm'
import { PinnedPanel } from '@/film/PinnedPanel'
import { useText } from '@/text/TextContext'
import { Actions, More } from './Actions'
import { Stop } from './Stop'

export function WatchStop() {
  const { more, watch } = useText()
  return (
    <Stop
      id="watch"
      actions={
        <Actions>
          <a className="ghost" href={watch.href} target="_blank" rel="noopener" aria-label={watch.fullLabel}>
            {watch.full}
          </a>
          <More to={more.watch} />
        </Actions>
      }
    >
      <PinnedPanel stop="watch">
        <WatchFilm />
      </PinnedPanel>
    </Stop>
  )
}
