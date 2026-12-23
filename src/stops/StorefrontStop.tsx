import { Storefront } from '@/demos/Storefront'
import { PinnedPanel } from '@/film/PinnedPanel'
import { FullVersion } from './FullVersion'
import { Stop } from './Stop'

export function StorefrontStop() {
  return (
    <Stop id="storefront" actions={<FullVersion />}>
      <PinnedPanel stop="storefront">
        <Storefront />
      </PinnedPanel>
    </Stop>
  )
}
