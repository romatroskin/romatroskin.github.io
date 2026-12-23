import { Phone } from '@/demos/Phone'
import { PinnedPanel } from '@/film/PinnedPanel'
import { Actions, More } from './Actions'
import { Stop } from './Stop'

export function PhoneStop() {
  return (
    <Stop
      id="phone"
      actions={
        <Actions>
          <More href="/mobile-apps">More about mobile apps</More>
        </Actions>
      }
    >
      <PinnedPanel stop="phone">
        <Phone />
      </PinnedPanel>
    </Stop>
  )
}
