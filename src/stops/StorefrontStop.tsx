import { Storefront } from '@/demos/Storefront'
import { PinnedPanel } from '@/film/PinnedPanel'
import { useText } from '@/text/TextContext'
import { Actions, FullVersion, More } from './Actions'
import { Stop } from './Stop'

export function StorefrontStop() {
  const { more } = useText()
  return (
    <Stop
      id="storefront"
      actions={
        <Actions>
          <FullVersion />
          <More to={more.websites} />
          <More to={more.watch} />
        </Actions>
      }
    >
      <PinnedPanel stop="storefront">
        <Storefront />
      </PinnedPanel>
    </Stop>
  )
}
