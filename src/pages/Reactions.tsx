import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { language, tr } from '../../shared/locale'
import {
  getDefaultReactionParams,
  REACTIONS_CATALOG,
  simulateReaction,
  type ReactionDefinition,
  type ReactionId,
  type ReactionSimulationResult,
} from '../../shared/reactions-sim'
import { topicById } from '../content'
import { ClayChart } from '../components/charts/ClayChart'
import { ReactionDepthScene } from '../components/ReactionDepthScenes'
import { TeaStearate3DScene } from '../components/TeaStearate3DScene'
import { Micro3DViewer } from '../components/Micro3DViewer'
import { showToast } from '../components/Toast'
import { useTitle } from './util'

/** Анимированная SVG-сцена молекулярного / коллоидного механизма для выбранной реакции. */
function ReactionMechanismScene({
  def,
  sim,
  params,
  playing,
}: {
  def: ReactionDefinition
  sim: ReactionSimulationResult
  params: Record<string, number>
  playing: boolean
}) {
  const en = language === 'en'
  if (def.id === 'saponification-stearate') {
    return <TeaStearate3DScene tempC={params.tempC ?? 75} progressRatio={sim.progressRatio} playing={playing} />
  }
  return <ReactionDepthScene key={def.id} def={def} params={params} sim={sim} playing={playing} title={en ? def.titleEn : def.titleRu} />
}

export default function ReactionsPage() {
  useTitle(tr('Реакции и механизмы'))
  const en = language === 'en'

  const [selectedId, setSelectedId] = useState<ReactionId>('saponification-stearate')
  const [paramState, setParamState] = useState<Record<ReactionId, Record<string, number>>>(() => {
    const init = {} as Record<ReactionId, Record<string, number>>
    for (const r of REACTIONS_CATALOG) init[r.id] = getDefaultReactionParams(r.id)
    return init
  })
  const [playing, setPlaying] = useState(true)

  const def = REACTIONS_CATALOG.find((r) => r.id === selectedId) ?? REACTIONS_CATALOG[0]
  const curParams = paramState[selectedId]
  const sim = useMemo(() => simulateReaction(selectedId, curParams), [selectedId, curParams])

  function setParam(paramId: string, val: number) {
    setParamState((prev) => ({
      ...prev,
      [selectedId]: { ...prev[selectedId], [paramId]: val },
    }))
  }

  function resetParams() {
    setParamState((prev) => ({
      ...prev,
      [selectedId]: getDefaultReactionParams(selectedId),
    }))
  }

  function copySmiles(smiles: string, name: string) {
    navigator.clipboard?.writeText(smiles).then(() => {
      showToast(`${tr('SMILES скопирован:')} ${name}`)
    }).catch(() => {})
  }

  return (
    <div className="page reactions-page">
      <div className="sandbox-head-row">
        <div>
          <h1>{tr('Реакции и механизмы косметической химии')}</h1>
        </div>
        <div className="row">
          <button type="button" className="btn small" onClick={() => setPlaying((p) => !p)}>
            {playing ? tr('⏸ Пауза анимации') : tr('▶ Запустить анимацию')}
          </button>
          <button type="button" className="btn small" onClick={resetParams}>
            {tr('Сбросить параметры')}
          </button>
        </div>
      </div>

      <p className="lead">
        {tr('Интерактивное моделирование ключевых органических и коллоидных реакций: меняйте температуру, pH, электролиты, антиоксиданты и солюбилизаторы, наблюдая кинетику и перестройку молекул в реальном времени.')}
      </p>

      {/* Переключатель 6 реакций */}
      <div className="rx-selector" role="tablist" aria-label={tr('Выбор реакции')}>
        {REACTIONS_CATALOG.map((item) => {
          const active = item.id === selectedId
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rx-tab ${active ? 'on' : ''}`}
              onClick={() => setSelectedId(item.id)}
            >
              <span className="rx-tab-cat">{en ? item.categoryEn : item.categoryRu}</span>
              <b>{en ? item.titleEn : item.titleRu}</b>
            </button>
          )
        })}
      </div>

      {/* Основная панель выбранной реакции */}
      <section className="panel rx-main">
        <div className="rx-head">
          <p className="eyebrow">{en ? def.categoryEn : def.categoryRu}</p>
          <h2>{en ? def.titleEn : def.titleRu}</h2>
          <p className="small muted">{en ? def.subtitleEn : def.subtitleRu}</p>
          <div className="rx-eq num">{en ? def.equationEn : def.equation}</div>
        </div>

        {/* Визуал механизма + график кинетики */}
        <div className="rx-visual-grid">
          <div className="rx-box">
            <div className="lab6-chart-head">
              <b>{tr('Молекулярно-коллоидный механизм')}</b>
              {sim.swatchHex && (
                <span className="rx-swatch-pill small">
                  <span className="rx-swatch-dot" style={{ background: sim.swatchHex }} />
                  {en ? sim.swatchLabelEn : sim.swatchLabelRu}
                </span>
              )}
            </div>
            <ReactionMechanismScene def={def} sim={sim} params={curParams} playing={playing} />
            <p className="small" style={{ margin: '6px 0 0' }}>
              {en ? def.mechanismSummaryEn : def.mechanismSummaryRu}
            </p>
          </div>

          <div className="rx-box">
            <div className="lab6-chart-head">
              <b>{tr('Расчётная кривая кинетики / равновесия')}</b>
              <span className="tag num">RK4 · {sim.times.length} {tr('точек')}</span>
            </div>
            <ClayChart key={def.id} title={tr('График кинетики реакции')}
              xValues={sim.times}
              series={sim.series.map((item) => ({ id: item.id, label: en ? item.labelEn : item.labelRu, values: item.values }))}
              xAxis={{ label: en ? def.timeUnitEn : def.timeUnitRu, labelPosition: def.timeUnitEn === 'pH' ? 'before' : 'after', domain: [sim.times[0] ?? 0, sim.tMax] }}
              yAxis={{ label: en ? sim.yUnitEn : sim.yUnitRu, domain: [0, sim.yMax] }}
            />
          </div>
        </div>

        {/* Ползунки условий реакции */}
        <div className="rx-params-grid">
          {def.params.map((spec) => {
            const val = curParams[spec.id] ?? spec.defaultValue
            return (
              <label key={spec.id} className="rx-param-card">
                <span className="sb-param-head small">
                  <b>{en ? spec.labelEn : spec.labelRu}</b>
                  <b className="num">{val} {en ? spec.unitEn : spec.unitRu}</b>
                </span>
                <input
                  type="range"
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  value={val}
                  onChange={(e) => setParam(spec.id, Number(e.target.value))}
                />
              </label>
            )
          })}
        </div>

        {/* Итоговые KPI + инженерный вердикт */}
        <dl className="outcome rx-kpis">
          {sim.kpis.map((k, idx) => (
            <div key={idx} className={k.tone ? `rx-tone-${k.tone}` : ''}>
              <dt>{en ? k.labelEn : k.labelRu}</dt>
              <dd className="num"><b>{k.value}</b></dd>
            </div>
          ))}
        </dl>

        <p className={`rx-verdict ${sim.collapseRatio >= 0.5 ? 'warn' : 'ok'}`} role="status">
          {en ? sim.verdictEn : sim.verdictRu}
        </p>

        {/* Пошаговый механизм + Молекулы/SMILES + Связанные темы */}
        <div className="rx-bottom-grid">
          <div className="rx-subcard">
            <h3>{tr('Стадии механизма')}</h3>
            <ol className="small rx-steps">
              {(en ? sim.stepsEn : sim.stepsRu).map((s, i) => <li key={i}>{s.replace(/^\d+\.\s+/, '')}</li>)}
            </ol>
          </div>

          <div className="rx-subcard">
            <h3>{tr('Ключевые молекулы и SMILES (для хемоинформатики)')}</h3>
            <ul className="rx-mol-list small">
              {def.molecules.map((m) => (
                <li key={m.smiles}>
                  <div>
                    <b>{en ? m.nameEn : m.nameRu}</b> <span className="muted num">({m.formula})</span>
                    <div className="rx-smiles num">{m.smiles}</div>
                  </div>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => copySmiles(m.smiles, en ? m.nameEn : m.nameRu)}
                  >
                    SMILES
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {def.relatedTopicIds.length > 0 && (
          <div className="row small" style={{ marginTop: 10, alignItems: 'center' }}>
            <span className="muted"><b>{tr('Связанные темы курса:')}</b></span>
            {def.relatedTopicIds.map((tid) => {
              const t = topicById(tid)
              if (!t) return null
              return (
                <Link key={tid} className="chip" to={`/topics/${tid}`}>
                  {t.title} →
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <Micro3DViewer />
    </div>
  )
}
