import { ControlRoom } from '@/demos/ControlRoom'
import { PinnedPanel } from '@/film/PinnedPanel'
import { FullVersion } from './FullVersion'
import { Stop } from './Stop'

export function ControlRoomStop() {
  return (
    <Stop id="control-room" actions={<FullVersion />}>
      <PinnedPanel stop="control-room">
        <ControlRoom />
      </PinnedPanel>
    </Stop>
  )
}
