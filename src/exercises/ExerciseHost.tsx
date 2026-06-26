import { ExerciseOverlay } from './ExerciseOverlay'
import { Exercise1Risk } from './Exercise1Risk'
import { Exercise2Pathway } from './Exercise2Pathway'
import { Exercise3Bottleneck } from './Exercise3Bottleneck'
import { Exercise4ToC } from './Exercise4ToC'
import { Exercise5Evidence } from './Exercise5Evidence'
import { Exercise6Redteam } from './Exercise6Redteam'
import { Exercise7Operationalization } from './Exercise7Operationalization'

// Routes the open exercise id to its workspace body, inside the shared overlay.
export function ExerciseHost({ openId, onClose }: { openId: string; onClose: () => void }) {
  return (
    <ExerciseOverlay exerciseId={openId} onClose={onClose}>
      {openId === 'ex1' && <Exercise1Risk onClose={onClose} />}
      {openId === 'ex2' && <Exercise2Pathway onClose={onClose} />}
      {openId === 'ex3' && <Exercise3Bottleneck onClose={onClose} />}
      {openId === 'ex4' && <Exercise4ToC onClose={onClose} />}
      {openId === 'ex5' && <Exercise5Evidence onClose={onClose} />}
      {openId === 'ex6' && <Exercise6Redteam onClose={onClose} />}
      {openId === 'ex7' && <Exercise7Operationalization onClose={onClose} />}
    </ExerciseOverlay>
  )
}
