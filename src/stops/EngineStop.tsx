import { Engine } from '@/demos/Engine'
import { useText } from '@/text/TextContext'
import { Actions, More } from './Actions'
import { Stop } from './Stop'

export function EngineStop() {
  const { more } = useText()
  return (
    <Stop
      id="engine"
      actions={
        <Actions>
          <More to={more.kumo} />
        </Actions>
      }
    >
      <Engine />
    </Stop>
  )
}
