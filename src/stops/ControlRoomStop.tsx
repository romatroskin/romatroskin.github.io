import { ControlRoom } from '@/demos/ControlRoom'
import { PinnedPanel } from '@/film/PinnedPanel'
import { Actions, FullVersion, More } from './Actions'
import { Stop } from './Stop'

export function ControlRoomStop() {
  return (
    <Stop
      id="control-room"
      actions={
        <Actions>
          <FullVersion />
          <More href="/custom-web-apps">More about web apps</More>
        </Actions>
      }
    >
      <PinnedPanel stop="control-room">
        <ControlRoom />
      </PinnedPanel>
    </Stop>
  )
}
