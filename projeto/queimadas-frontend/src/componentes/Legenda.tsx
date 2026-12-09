import { COR_ESFERA, COR_SEM_FOCO, PALETA, rotulosLegenda, type Quebras } from '../util/cores.ts'

const CORES = [COR_SEM_FOCO, ...PALETA]

export function Legenda({ quebras }: { quebras: Quebras }) {
  return (
    <div id="leg">
      <b>Focos por cidade</b>
      {rotulosLegenda(quebras).map((rotulo, i) => (
        <div key={rotulo}>
          <i style={{ background: CORES[i] }} />
          {rotulo}
        </div>
      ))}
      {Object.entries(COR_ESFERA).map(([esfera, cor]) => (
        <div key={esfera}>
          <i style={{ border: `2px solid ${cor}` }} />
          UC {esfera.toLowerCase()}
        </div>
      ))}
    </div>
  )
}
