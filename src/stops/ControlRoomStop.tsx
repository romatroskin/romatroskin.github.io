import { ControlRoom } from '@/demos/ControlRoom'
import { PinnedPanel } from '@/film/PinnedPanel'
import { Stop } from './Stop'

export function ControlRoomStop() {
  return (
    <Stop id="control-room">
      <PinnedPanel stop="control-room">
        <ControlRoom />
      </PinnedPanel>
    </Stop>
  )
}
