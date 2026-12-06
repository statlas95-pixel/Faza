import { tr } from '../../../shared/locale'
import { ClayChart } from '../charts/ClayChart'

const cmc = 1.2 // ммоль/л, модельная система из урока
const cmcX = Math.log10(cmc / 1000)
const concentrations = [-5, -4.5, -4, -3.5, -3, cmcX, -2.5, -2, -1.5, -1]
const tension = concentrations.map((logC) => 72 - 11.5 * Math.log1p(Math.min(cmc, 1000 * 10 ** logC) / .04))

export function CmcTensionDiagram() {
  const title = tr('Изотерма поверхностного натяжения и точка ККМ')
  return (
    <section className="cmc-tension-diagram">
      <h3>{title}</h3>
      <ClayChart title={title} xValues={concentrations}
        series={[{ id: 'tension', label: tr('Натяжение γ'), values: tension }]}
        xAxis={{ label: tr('lg C (C в моль/л)'), tooltipLabel: 'lg C', domain: [-5, -1], ticks: [-5, -4, -3, -2, -1] }}
        yAxis={{ label: tr('γ, мН/м'), domain: [20, 80], ticks: [20, 32, 45, 60, 72] }}
        markers={[0, 5, concentrations.length - 1]}
        reference={{ x: cmcX, label: tr('ККМ · 1,2 ммоль/л') }}
      />
      <div className="cmc-regimes">
        <div>
          <strong>{tr('Ниже ККМ · адсорбция')}</strong>
          <p>{tr('Мономеры ПАВ заполняют поверхность, и натяжение падает. По наклону до ККМ находят адсорбцию Гиббса.')}</p>
          <span className="num">Γ = −(1/RT) · (dγ/d ln C)</span>
        </div>
        <div>
          <strong>{tr('Выше ККМ · мицеллы в объёме')}</strong>
          <p>{tr('Поверхность насыщена. Добавка ПАВ образует мицеллы, а натяжение выходит на плато.')}</p>
        </div>
      </div>
    </section>
  )
}
