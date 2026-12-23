import { Engine } from '@/demos/Engine'
import { Actions, More } from './Actions'
import { Stop } from './Stop'

export function EngineStop() {
  return (
    <Stop
      id="engine"
      actions={
        <Actions>
          <More href="/kumo-ramen">How we built it</More>
        </Actions>
      }
    >
      <Engine />
    </Stop>
  )
}
