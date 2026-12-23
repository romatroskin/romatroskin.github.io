import { ControlRoom } from '@/demos/ControlRoom'
import { PinnedPanel } from '@/film/PinnedPanel'
import { useText } from '@/text/TextContext'
import { Actions, FullVersion, More } from './Actions'
import { Stop } from './Stop'

export function ControlRoomStop() {
  const { more } = useText()
  return (
    <Stop
      id="control-room"
      actions={
        <Actions>
          <FullVersion />
          <More to={more.webApps} />
        </Actions>
      }
    >
      <PinnedPanel stop="control-room">
        <ControlRoom />
      </PinnedPanel>
    </Stop>
  )
}
