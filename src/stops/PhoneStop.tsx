import { Phone } from '@/demos/Phone'
import { PinnedPanel } from '@/film/PinnedPanel'
import { Stop } from './Stop'

export function PhoneStop() {
  return (
    <Stop id="phone">
      <PinnedPanel stop="phone">
        <Phone />
      </PinnedPanel>
    </Stop>
  )
}
