import { Storefront } from '@/demos/Storefront'
import { PinnedPanel } from '@/film/PinnedPanel'
import { Stop } from './Stop'

export function StorefrontStop() {
  return (
    <Stop id="storefront">
      <PinnedPanel stop="storefront">
        <Storefront />
      </PinnedPanel>
    </Stop>
  )
}
