import type { BufferKm, Esfera, GrupoParam } from '../api/tipos.ts'
import { useFiltros } from '../estado/useFiltros.ts'
import { rotuloMes } from '../util/formatacao.ts'

const ESFERAS: Esfera[] = ['Federal', 'Estadual', 'Municipal']

export function PainelFiltros({ meses, onLimpar }: { meses: string[]; onLimpar?: () => void }) {
  const { estado, despachar } = useFiltros()

  return (
    <aside>
      <div className="card">
        <h2>Esfera da UC</h2>
        {ESFERAS.map((esfera) => (
          <label key={esfera}>
            <input
              type="checkbox"
              checked={estado.esferas.includes(esfera)}
              onChange={() => despachar({ t: 'alternarEsfera', esfera })}
            />{' '}
            <span className={`tag ${esfera}`}>{esfera}</span>
          </label>
        ))}
        <h2 style={{ marginTop: 10 }}>Grupo</h2>
        <select
          aria-label="Grupo"
          value={estado.grupo ?? ''}
          onChange={(e) => despachar({ t: 'definirGrupo', grupo: (e.target.value || null) as GrupoParam | null })}
        >
          <option value="">Todos</option>
          <option value="protecao-integral">Proteção Integral</option>
          <option value="uso-sustentavel">Uso Sustentável</option>
        </select>
      </div>

      <div className="card">
        <h2>Período e cidades</h2>
        <label>
          Mês{' '}
          <select value={estado.mes ?? ''} onChange={(e) => despachar({ t: 'definirMes', mes: e.target.value || null })}>
            <option value="">Todo o período</option>
            {meses.map((mes) => (
              <option key={mes} value={mes}>
                {rotuloMes(mes)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mínimo de focos por cidade{' '}
          {/* value em texto: com número o React deixaria "015" no campo depois de digitar sobre o zero. */}
          <input
            type="number"
            min="0"
            value={String(estado.minFocos)}
            onChange={(e) => despachar({ t: 'definirMin', min: e.target.valueAsNumber })}
          />
        </label>
        <label>
          Entorno da UC{' '}
          <select
            value={estado.bufferKm}
            onChange={(e) => despachar({ t: 'definirBuffer', km: Number(e.target.value) as BufferKm })}
          >
            <option value="0">sem entorno</option>
            <option value="3">3 km</option>
            <option value="10">10 km</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={estado.soComUc}
            onChange={(e) => despachar({ t: 'definirSoComUc', v: e.target.checked })}
          />{' '}
          só cidades com UC
        </label>
      </div>

      <div className="card">
        <h2>Camadas</h2>
        <label>
          <input
            type="checkbox"
            checked={estado.camadas.focos}
            onChange={() => despachar({ t: 'alternarCamada', camada: 'focos' })}
          />{' '}
          focos
        </label>
        <label>
          <input
            type="checkbox"
            checked={estado.camadas.ucs}
            onChange={() => despachar({ t: 'alternarCamada', camada: 'ucs' })}
          />{' '}
          UCs
        </label>
        <button
          type="button"
          style={{ width: '100%', marginTop: 8 }}
          onClick={() => {
            despachar({ t: 'limparTudo' })
            onLimpar?.()
          }}
        >
          Limpar filtros
        </button>
      </div>
    </aside>
  )
}
