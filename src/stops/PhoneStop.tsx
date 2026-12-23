import { Phone } from '@/demos/Phone'
import { PinnedPanel } from '@/film/PinnedPanel'
import { useText } from '@/text/TextContext'
import { Actions, More } from './Actions'
import { Stop } from './Stop'

export function PhoneStop() {
  const { more } = useText()
  return (
    <Stop
      id="phone"
      actions={
        <Actions>
          <More to={more.mobileApps} />
        </Actions>
      }
    >
      <PinnedPanel stop="phone">
        <Phone />
      </PinnedPanel>
    </Stop>
  )
}
