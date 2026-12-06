import { tr } from '../../../shared/locale'
import { ClayChart } from '../charts/ClayChart'

const skinPh = [4, 4.5, 5, 5.5, 6, 7, 8, 8.5, 9, 9.5]
const enzymeActivity = [.44, .79, 1, .84, .58, .35, .19, .12, .08, .06]
const waterClasses = [1, 2, 3, 4]
const conductivity = [[300, 800], [300, 800], [5, 20]] as const
const logRanges = conductivity.map(([min, max]) => [Math.log10(min), Math.log10(max)] as const)
const logConductivity = [...logRanges.map(([min, max]) => (min + max) / 2), Math.log10(1.3)]

export function SkinAcidMantleChart() {
  const title = tr("Кислотная мантия и активность ферментов")
  const low = tr("Низкая")
  const reduced = tr("Снижена")
  const high = tr("Высокая")
  return (
    <section className="clay-diagram clay-lesson-chart">
      <h3>{title}</h3>
      <ClayChart title={title} xValues={skinPh}
        series={[{
          id: 'enzyme', label: tr("Ремонт липидов"), values: enzymeActivity,
          valueLabels: [reduced, high, tr("Пик около pH 5"), high, reduced, reduced, low, low, low, low],
        }]}
        xAxis={{ label: tr("pH рогового слоя"), tooltipLabel: 'pH', domain: [4, 9.5], ticks: [4, 4.5, 5.5, 7, 8.5, 9.5] }}
        yAxis={{
          label: tr("Активность β-глюкоцереброзидазы · схематично"),
          domain: [0, 1.08], ticks: [0, .5, 1], format: (v) => v === 1 ? tr("Пик") : v === 0 ? tr("Низк.") : '',
        }}
        markers={[2]}
        zones={[
          { from: 4.5, to: 5.5, label: tr("Физиологическое окно pH 4,5–5,5"), color: 'var(--svg-emerald-bg)' },
          { from: 8.5, to: 9.5, label: tr("Щелочное мыло pH 8,5–9,5"), color: 'var(--svg-coral-bg)' },
        ]}
      />
      <div className="clay-chart-notes">
        <div><strong>{tr("Кислотное окно")}</strong><p>{tr("Пик активности около pH 5,0 поддерживает образование зрелых церамидов. Кислотная мантия благоприятствует резидентному микробиому, в том числе S. epidermidis.")}</p></div>
        <div><strong>{tr("Щелочной сдвиг")}</strong><p>{tr("Ремонт липидов замедляется, TEWL может вырасти, а баланс микробиома сместиться в пользу S. aureus. Восстановление pH после мытья может занимать от 30 минут до нескольких часов.")}</p></div>
      </div>
      <p className="clay-explanation clay-diagram-note">{tr("В уроке pH 4,8–5,5 используется как ориентир для несмываемых кремов и мягких гелей. Кривая иллюстрирует тенденцию и не выражает измеренную долю активности.")}</p>
    </section>
  )
}

export function WaterConductivityChart() {
  const title = tr("Электропроводность и жёсткость технологической воды")
  const tap = tr("Исходная")
  const soft = tr("Умягчённая")
  const labels = [tap, soft, 'RO', 'EDI']
  return (
    <section className="clay-diagram clay-lesson-chart">
      <h3>{title}</h3>
      <ClayChart title={title} xValues={waterClasses}
        series={[{
          id: 'conductivity', label: 'μS/cm', values: logConductivity, connect: false,
          ranges: [...logRanges, null],
          valueLabels: ['300–800', '300–800', '5–20', tr("< 1,3")],
        }]}
        xAxis={{ label: tr("Тип воды"), domain: [.55, 4.45], ticks: waterClasses, format: (value) => labels[value - 1] }}
        yAxis={{ label: tr("Электропроводность μS/cm · логарифмическая шкала"), domain: [0, 3], ticks: [0, 1, 2, 3], format: (value) => String(10 ** value) }}
        markers={[0, 1, 2, 3]}
      />
      <div className="clay-chart-notes">
        <div><strong>{tr("Водопроводная · 300–800 μS/cm")}</strong><p>{tr("Жёсткость 3–8 °Ж. Ионы Ca²⁺/Mg²⁺ дают осадок мыл и нарушают карбомерный гель, а следы железа способствуют окислению. В примере подходит для технической мойки.")}</p></div>
        <div><strong>{tr("Умягчённая · 300–800 μS/cm")}</strong><p>{tr("Жёсткость около нуля. Ca²⁺ и Mg²⁺ заменяются Na⁺: мембрана RO защищена от накипи, но электропроводность остаётся высокой и натрий влияет на гели.")}</p></div>
        <div><strong>{tr("Обратный осмос · 5–20 μS/cm")}</strong><p>{tr("Отсев солей 97–99 % в примере, остаются следы Na⁺ и растворённый CO₂. Подходит для ряда смываемых продуктов и O/W-эмульсий при контроле биоплёнки.")}</p></div>
        <div><strong>{tr("EDI · < 1,3 μS/cm")}</strong><p>{tr("Точка EDI показывает верхний ориентир. В учебном примере TOC < 500 ppb и < 100 CFU/mL после УФ. Низкое содержание ионов важно для карбомера и чувствительных активов.")}</p></div>
      </div>
    </section>
  )
}
