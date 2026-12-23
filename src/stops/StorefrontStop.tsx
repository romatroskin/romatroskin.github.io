import { Storefront } from '@/demos/Storefront'
import { PinnedPanel } from '@/film/PinnedPanel'
import { Actions, FullVersion, More } from './Actions'
import { Stop } from './Stop'

export function StorefrontStop() {
  return (
    <Stop
      id="storefront"
      actions={
        <Actions>
          <FullVersion />
          <More href="/websites-and-online-shops">More about websites</More>
        </Actions>
      }
    >
      <PinnedPanel stop="storefront">
        <Storefront />
      </PinnedPanel>
    </Stop>
  )
}
