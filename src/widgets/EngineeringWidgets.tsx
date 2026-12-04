import { useState } from 'react'
import { Link } from 'react-router-dom'
import { language } from '../../shared/locale'
import {
  calcArrheniusShelf,
  calcCipMacoSwab,
  calcDarcyKozenyFilter,
  calcHlbBlend,
  calcIso16128Noi,
  calcLgnMolarRatio,
  calcPumpOperating,
  calcSccsMos,
  calcSpfFilm,
  calcStoichiometryAsm,
  calcWaterActivityHurdle,
  calcWaterBreakPhi,
  type PumpKind,
} from '../../shared/widget-models'
import { Slider } from '../ui'

const L = (ru: string, en: string) => (language === 'en' ? en : ru)
const fmt = (n: number, dec = 2) => {
  const out = Number.isFinite(n) ? n.toFixed(dec) : '—'
  return language === 'en' ? out : out.replace('.', ',')
}

function EngFrame({
  title,
  note,
  toolLink,
  toolLabel,
  children,
}: {
  title: string
  note?: string
  toolLink?: string
  toolLabel?: string
  children: React.ReactNode
}) {
  return (
    <section className="widget exp-widget" aria-label={title}>
      <header>
        <span className="wtag">{L('Инженерный тренажёр', 'Engineering Simulator')}</span>
        <h4>{title}</h4>
      </header>
      {children}
      {(note || toolLink) && (
        <div className="wnote" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          {note && <span style={{ flex: '1 1 260px' }}>{note}</span>}
          {toolLink && toolLabel && (
            <Link className="btn small ghost" to={toolLink}>
              {toolLabel} →
            </Link>
          )}
        </div>
      )}
    </section>
  )
}

function MeterBar({ pct, color, label }: { pct: number; color: string; label: string }) {
  const clamped = Math.max(2, Math.min(100, pct))
  return (
    <div style={{ marginTop: 10 }}>
      <div className="stack" role="img" aria-label={label}>
        <span style={{ width: `${clamped}%`, background: color, transition: 'width .18s ease' }} />
      </div>
      <p className="small" style={{ margin: '4px 0 0' }}>{label}</p>
    </div>
  )
}

/** 1. SCCS SED & MoS калькулятор (toxicology-pif-cpsr-mos) */
export function SccsMosWidget() {
  const [cat, setCat] = useState<'face' | 'body' | 'shampoo'>('face')
  const [conc, setConc] = useState(1.0)
  const [da, setDa] = useState(50)
  const [noael, setNoael] = useState(50)

  const presets = {
    face: { a: 1.54, rf: 1.0, ru: 'Крем для лица (1,54 г/сут, RF=1)', en: 'Face cream (1.54 g/d, RF=1)' },
    body: { a: 7.82, rf: 1.0, ru: 'Лосьон для тела (7,82 г/сут, RF=1)', en: 'Body lotion (7.82 g/d, RF=1)' },
    shampoo: { a: 10.46, rf: 0.01, ru: 'Шампунь rinse-off (10,46 г/сут, RF=0,01)', en: 'Shampoo rinse-off (10.46 g/d, RF=0.01)' },
  }
  const p = presets[cat]
  const res = calcSccsMos(p.a, p.rf, conc, da, 60, noael)
  const color = res.pass ? 'var(--teal)' : 'var(--coral)'

  return (
    <EngFrame
      title={L('SCCS 12th Rev: расчёт SED и запаса безопасности MoS', 'SCCS 12th Rev: SED & Margin of Safety (MoS)')}
      note={L('Переключайте категорию продукта (RF = 1,0 vs 0,01) и абсорбцию DA_p: порог безопасности SCCS — MoS ≥ 100.', 'Switch product category (RF = 1.0 vs 0.01) and dermal absorption DA_p: SCCS safety threshold is MoS ≥ 100.')}
      toolLink="/tools?tab=mos"
      toolLabel={L('Открыть полный калькулятор MoS в Tools 2.0', 'Open full MoS calculator in Tools 2.0')}
    >
      <div className="row" style={{ gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {(['face', 'body', 'shampoo'] as const).map((k) => (
          <button key={k} type="button" className={`chip ${cat === k ? 'on' : ''}`} onClick={() => setCat(k)}>
            {L(presets[k].ru, presets[k].en)}
          </button>
        ))}
      </div>
      <div className="wgrid">
        <div>
          <Slider label={L('Концентрация актива C', 'Active concentration C')} value={conc} min={0.1} max={5.0} step={0.1} onChange={setConc} show={`${fmt(conc, 1)} %`} />
          <Slider label={L('Кожная абсорбция DA_p', 'Dermal absorption DA_p')} value={da} min={5} max={100} step={5} onChange={setDa} show={`${da} %`} />
          <Slider label="NOAEL (POD_sys)" value={noael} min={5} max={300} step={5} onChange={setNoael} show={`${noael} mg/(kg·d)`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>SED</dt><dd className="num">{fmt(res.sed, 4)} <small>mg/(kg·d)</small></dd></div>
            <div><dt>MoS = NOAEL / SED</dt><dd className="num" style={{ color }}><b>{res.mos > 9999 ? '>9999' : fmt(res.mos, 1)}</b></dd></div>
            <div><dt>{L('Статус CPSR', 'CPSR Verdict')}</dt><dd style={{ color }}><b>{res.pass ? L('PASS (MoS ≥ 100)', 'PASS (MoS ≥ 100)') : L('FAIL (MoS < 100 — снизить C или уточнить DA_p)', 'FAIL (MoS < 100 — lower C or refine DA_p)')}</b></dd></div>
          </dl>
          <MeterBar pct={Math.min(100, (res.mos / 200) * 100)} color={color} label={L(`Удержанная доза: ${fmt(res.retainedGDay, 2)} г/сут при BW = 60 кг`, `Retained dose: ${fmt(res.retainedGDay, 2)} g/day at BW = 60 kg`)} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 2. ISO 16128 NOI калькулятор (d4-d5-microplastics-iso16128) */
export function Iso16128NoiWidget() {
  const [water, setWater] = useState(68)
  const [natural, setNatural] = useState(22)
  const [derived, setDerived] = useState(6)
  const [derivedNoi, setDerivedNoi] = useState(0.78)
  const synthetic = Math.max(0, 100 - water - natural - derived)
  const res = calcIso16128Noi(water, natural, derived, derivedNoi, synthetic)

  return (
    <EngFrame
      title={L('ISO 16128: индекс натурального происхождения (NOI) с водой и без воды', 'ISO 16128: Natural Origin Index (NOI) with & without water')}
      note={L('Вода имеет NOI = 1,0 и сильно «подтягивает» цифру на этикетке — сравнивайте оба показателя честно.', 'Water carries NOI = 1.0 and strongly lifts the headline label claim — compare both figures transparently.')}
      toolLink="/tools?tab=iso16128"
      toolLabel={L('Рассчитать по реальному INCI в Tools 2.0', 'Calculate from full INCI in Tools 2.0')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Вода (NOI = 1,00)', 'Water (NOI = 1.00)')} value={water} min={20} max={85} step={1} onChange={setWater} show={`${water} %`} />
          <Slider label={L('Натуральные масла / биоалканы (NOI = 1,00)', 'Natural oils / bio-alkanes (NOI = 1.00)')} value={natural} min={0} max={40} step={1} onChange={setNatural} show={`${natural} %`} />
          <Slider label={L('Производные натурального (эмульгатор)', 'Derived-natural (emulsifier)')} value={derived} min={0} max={15} step={1} onChange={setDerived} show={`${derived} %`} />
          <Slider label={L('NOI эмульгатора (по паспорту поставщика)', 'Emulsifier NOI (supplier doc)')} value={derivedNoi} min={0.4} max={1.0} step={0.02} onChange={setDerivedNoi} show={fmt(derivedNoi, 2)} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('NOI с водой', 'NOI including water')}</dt><dd className="num" style={{ color: 'var(--teal)' }}><b>{fmt(res.noiWithWater, 1)} %</b></dd></div>
            <div><dt>{L('NOI без воды (сухой остаток)', 'NOI excluding water')}</dt><dd className="num"><b>{fmt(res.noiWithoutWater, 1)} %</b></dd></div>
            <div><dt>{L('Синтетика (карбомер, консерванты)', 'Synthetic balance (NOI = 0)')}</dt><dd className="num">{fmt(synthetic, 1)} %</dd></div>
          </dl>
          <MeterBar pct={res.noiWithWater} color="var(--teal)" label={L(`Разница «с водой / без воды»: +${fmt(res.noiWithWater - res.noiWithoutWater, 1)} п.п.`, `Water inflation gap: +${fmt(res.noiWithWater - res.noiWithoutWater, 1)} pp`)} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 3. Барьерная консервация и активность воды a_w (hurdle-preservation-microbiome) */
export function WaterActivityHurdleWidget() {
  const [gly, setGly] = useState(10)
  const [prop, setProp] = useState(8)
  const [pent, setPent] = useState(5)
  const [ph, setPh] = useState(5.0)
  const [chelator, setChelator] = useState(true)
  const res = calcWaterActivityHurdle(gly, prop, pent, ph, chelator)
  const color = res.moldBlocked ? '#047857' : res.yeastBlocked ? 'var(--teal)' : res.bacteriaBlocked ? '#D97706' : 'var(--coral)'

  return (
    <EngFrame
      title={L('Hurdle Technology: активность воды a_w и пороги роста микробов', 'Hurdle Technology: Water Activity a_w & Microbial Thresholds')}
      note={L('Бактерии тормозятся при a_w < 0,91, дрожжи < 0,88, плесени < 0,80. Сочетайте полиолы, pH и хелатор.', 'Bacteria halt below a_w 0.91, yeast below 0.88, molds below 0.80. Combine polyols, pH, and chelators.')}
      toolLink="/sandbox"
      toolLabel={L('Собрать барьерную формулу в Песочнице', 'Build a hurdle formula in Sandbox')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Глицерин', 'Glycerin')} value={gly} min={0} max={25} step={1} onChange={setGly} show={`${gly} %`} />
          <Slider label={L('Пропандиол', 'Propanediol')} value={prop} min={0} max={20} step={1} onChange={setProp} show={`${prop} %`} />
          <Slider label={L('Пентиленгликоль (бустер)', 'Pentylene Glycol (booster)')} value={pent} min={0} max={10} step={0.5} onChange={setPent} show={`${fmt(pent, 1)} %`} />
          <Slider label="pH" value={ph} min={4.2} max={7.0} step={0.1} onChange={setPh} show={fmt(ph, 1)} />
          <label className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={chelator} onChange={(e) => setChelator(e.target.checked)} />
            {L('Хелатор 0,1 % (Sodium Phytate / GLDA)', 'Chelator 0.1% (Sodium Phytate / GLDA)')}
          </label>
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Оценка активности воды a_w', 'Estimated water activity a_w')}</dt><dd className="num" style={{ color }}><b>{fmt(res.aw, 3)}</b></dd></div>
            <div><dt>{L('Потенциал снижения основного консерванта', 'Primary preservative reduction')}</dt><dd className="num"><b>−{res.preservativeCutPct} %</b></dd></div>
            <div>
              <dt>{L('Пороги блокировки', 'Inhibition thresholds')}</dt>
              <dd className="small">
                {L('Бактерии (0,91)', 'Bacteria (0.91)')}: {res.bacteriaBlocked ? '✓' : '✗'} ·{' '}
                {L('Дрожжи (0,88)', 'Yeast (0.88)')}: {res.yeastBlocked ? '✓' : '✗'} ·{' '}
                {L('Плесени (0,80)', 'Mold (0.80)')}: {res.moldBlocked ? '✓' : '✗'}
              </dd>
            </div>
          </dl>
          <MeterBar pct={((1 - res.aw) / 0.25) * 100} color={color} label={L(`Свободной воды в водной фазе: ${Math.max(10, 100 - Math.min(60, gly + prop + pent))} %`, `Free water share in aqueous phase: ${Math.max(10, 100 - Math.min(60, gly + prop + pent))} %`)} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 4. Уравнение Аррениуса и ускоренное старение (stability-testing, unstable-actives) */
export function ArrheniusShelfWidget() {
  const [testT, setTestT] = useState(45)
  const [refT, setRefT] = useState(25)
  const [ea, setEa] = useState(65)
  const [days, setDays] = useState(90)
  const res = calcArrheniusShelf(testT, refT, ea, days)

  return (
    <EngFrame
      title={L('Аррениус и Q₁₀: пересчёт термостата в срок годности', 'Arrhenius & Q₁₀: Converting Accelerated Aging to Shelf Life')}
      note={L('Учебная оценка: при T > 45 °C эмульсии могут плавиться и нарушать закон Аррениуса (фазовый переход).', 'Educational estimate: above 45 °C emulsions may melt, breaking Arrhenius linearity via phase transition.')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Температура термостата T_test', 'Oven temperature T_test')} value={testT} min={30} max={55} step={1} onChange={setTestT} show={`${testT} °C`} />
          <Slider label={L('Температура хранения T_ref', 'Storage temperature T_ref')} value={refT} min={15} max={25} step={1} onChange={setRefT} show={`${refT} °C`} />
          <Slider label={L('Энергия активации E_a', 'Activation energy E_a')} value={ea} min={40} max={100} step={5} onChange={setEa} show={`${ea} kJ/mol`} />
          <Slider label={L('Выдержка в термостате', 'Days in oven')} value={days} min={14} max={180} step={7} onChange={setDays} show={`${days} ${L('сут', 'd')}`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Фактор ускорения AF', 'Acceleration factor AF')}</dt><dd className="num" style={{ color: 'var(--teal)' }}><b>×{fmt(res.af, 2)}</b></dd></div>
            <div><dt>{L('Эквивалентный срок годности', 'Equivalent shelf life')}</dt><dd className="num"><b>{fmt(res.equivMonths, 1)} {L('мес', 'mo')}</b> <small>({Math.round(res.equivDays)} {L('сут', 'd')})</small></dd></div>
            <div><dt>Q₁₀</dt><dd className="num">{fmt(res.q10, 2)}</dd></div>
          </dl>
          <MeterBar pct={Math.min(100, (res.equivMonths / 36) * 100)} color={testT > 45 ? '#D97706' : 'var(--teal)'} label={testT > 45 ? L('⚠ Выше 45 °C высок риск нефизического расплавления восков/LGN', '⚠ Above 45 °C high risk of non-Arrhenius wax/LGN melting') : L('Режим в безопасном коридоре ISO/TR 18811 (≤ 45 °C)', 'Within safe ISO/TR 18811 accelerated window (≤ 45 °C)')} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 5. Подбор пары эмульгаторов по ГЛБ (emulsifier-selection) */
export function HlbBlendWidget() {
  const [reqHlb, setReqHlb] = useState(10.5)
  const [hlbLow, setHlbLow] = useState(4.3)
  const [hlbHigh, setHlbHigh] = useState(15.0)
  const [totalPct, setTotalPct] = useState(4.0)
  const res = calcHlbBlend(reqHlb, hlbLow, hlbHigh, totalPct)

  return (
    <EngFrame
      title={L('Баланс пары эмульгаторов под требуемый ГЛБ (rHLB)', 'Emulsifier Pair Balance for Required HLB (rHLB)')}
      note={L('Комбинация низкого ГЛБ (Span / Glyceryl Stearate) и высокого ГЛБ (Tween / PEG-100 Stearate) даёт плотную упаковку на границе фаз.', 'Pairing a low-HLB and high-HLB emulsifier tightens interfacial packing around droplets.')}
      toolLink="/sandbox"
      toolLabel={L('Подобрать эмульсию в Песочнице', 'Formulate an emulsion in Sandbox')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Требуемый ГЛБ масляной фазы (rHLB)', 'Required oil-phase HLB (rHLB)')} value={reqHlb} min={4} max={16} step={0.5} onChange={setReqHlb} show={fmt(reqHlb, 1)} />
          <Slider label={L('Низкий ГЛБ (со-эмульгатор A)', 'Low-HLB co-emulsifier A')} value={hlbLow} min={2} max={8} step={0.1} onChange={setHlbLow} show={fmt(hlbLow, 1)} />
          <Slider label={L('Высокий ГЛБ (эмульгатор B)', 'High-HLB emulsifier B')} value={hlbHigh} min={10} max={18} step={0.1} onChange={setHlbHigh} show={fmt(hlbHigh, 1)} />
          <Slider label={L('Суммарный ввод эмульгаторов', 'Total emulsifier input')} value={totalPct} min={1.5} max={8.0} step={0.5} onChange={setTotalPct} show={`${fmt(totalPct, 1)} %`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Эмульгатор A (низкий ГЛБ)', 'Emulsifier A (low HLB)')}</dt><dd className="num"><b>{fmt(res.pctLow, 2)} %</b> <small>({Math.round(res.fracLow * 100)} %)</small></dd></div>
            <div><dt>{L('Эмульгатор B (высокий ГЛБ)', 'Emulsifier B (high HLB)')}</dt><dd className="num"><b>{fmt(res.pctHigh, 2)} %</b> <small>({Math.round(res.fracHigh * 100)} %)</small></dd></div>
            <div><dt>{L('Итоговый ГЛБ смеси', 'Resulting blend HLB')}</dt><dd className="num" style={{ color: res.inRange ? 'var(--teal)' : 'var(--coral)' }}><b>{fmt(res.achievedHlb, 2)}</b> {!res.inRange && L('(вне диапазона пары!)', '(outside pair range!)')}</dd></div>
          </dl>
          <MeterBar pct={res.fracHigh * 100} color="var(--teal)" label={L(`Доля высокого ГЛБ: ${Math.round(res.fracHigh * 100)} % / низкого: ${Math.round(res.fracLow * 100)} %`, `High-HLB share: ${Math.round(res.fracHigh * 100)}% / Low-HLB: ${Math.round(res.fracLow * 100)}%`)} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 6. Подбор насоса: вязкость, сдвиг и мощность (pump-selection) */
export function PumpOperatingWidget() {
  const [kind, setKind] = useState<PumpKind>('lobe')
  const [logVisc, setLogVisc] = useState(3.5) // 10^3.5 ≈ 3162 mPa·s
  const [flow, setFlow] = useState(2.0)
  const [dp, setDp] = useState(3.0)
  const visc = Math.pow(10, logVisc)
  const res = calcPumpOperating(visc, flow, dp, kind)
  const labels: Record<PumpKind, [string, string]> = {
    centrifugal: ['Центробежный', 'Centrifugal'],
    lobe: ['Кулачковый', 'Rotary Lobe'],
    pc: ['Винтовой (PC)', 'Progressive Cavity'],
  }

  return (
    <EngFrame
      title={L('Насос и эмульсия: сдвиг, КПД и мощность на валу', 'Pump & Emulsion: Shear Rate, Efficiency & Shaft Power')}
      note={L('Сравните поведение центробежного, кулачкового и винтового насосов при переходе от тоника (1 мПа·с) к крему (30 000 мПа·с).', 'Compare centrifugal, rotary lobe, and progressive cavity pumps from a 1 mPa·s tonic to a 30,000 mPa·s cream.')}
    >
      <div className="row" style={{ gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {(['centrifugal', 'lobe', 'pc'] as const).map((k) => (
          <button key={k} type="button" className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>
            {L(labels[k][0], labels[k][1])}
          </button>
        ))}
      </div>
      <div className="wgrid">
        <div>
          <Slider label={L('Вязкость среды η (лог.)', 'Fluid viscosity η (log)')} value={logVisc} min={0} max={4.5} step={0.1} onChange={setLogVisc} show={`${visc >= 1000 ? `${fmt(visc / 1000, 1)} Pa·s` : `${Math.round(visc)} mPa·s`}`} />
          <Slider label={L('Подача Q', 'Flow rate Q')} value={flow} min={0.5} max={8.0} step={0.5} onChange={setFlow} show={`${fmt(flow, 1)} m³/h`} />
          <Slider label={L('Перепад давления ΔP', 'Differential pressure ΔP')} value={dp} min={0.5} max={8.0} step={0.5} onChange={setDp} show={`${fmt(dp, 1)} bar`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Оценка скорости сдвига γ̇', 'Estimated shear rate γ̇')}</dt><dd className="num" style={{ color: res.emulsionSafe ? 'var(--teal)' : 'var(--coral)' }}><b>{Math.round(res.shearRate).toLocaleString()} s⁻¹</b></dd></div>
            <div><dt>{L('Объёмный КПД η_v', 'Volumetric efficiency η_v')}</dt><dd className="num"><b>{Math.round(res.volEfficiency * 100)} %</b></dd></div>
            <div><dt>{L('Мощность на валу P', 'Shaft power P')}</dt><dd className="num"><b>{fmt(res.shaftPowerKw, 2)} kW</b></dd></div>
          </dl>
          <MeterBar pct={res.volEfficiency * 100} color={res.emulsionSafe ? 'var(--teal)' : 'var(--coral)'} label={res.emulsionSafe ? L('Бережный сдвиг — безопасно для структуры LGN-крема', 'Gentle shear — safe for structured LGN emulsions') : L('⚠ Разрушительный сдвиг! Для кремов и гелей непригоден', '⚠ Destructive shear! Unsuitable for structured creams/gels')} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 7. Дарси — Козени — Карман и сжимаемость осадка (filtration, porous-flow) */
export function DarcyKozenyWidget() {
  const [eps, setEps] = useState(0.45)
  const [dp, setDp] = useState(1.0)
  const [visc, setVisc] = useState(5)
  const [s, setS] = useState(0.2)
  const res = calcDarcyKozenyFilter(eps, 10, dp, visc, s)

  return (
    <EngFrame
      title={L('Закон Дарси — Козени — Кармана: пористость ε и ловушка сжимаемости s', 'Darcy–Kozeny–Carman: Porosity ε & Compressible Cake Trap s')}
      note={L('Снижение пористости осадка с 0,45 до 0,30 режет проницаемость в 5,5×; при сжимаемом осадке (s = 0,8) удвоение ΔP даёт лишь +15 % потока.', 'Dropping porosity from 0.45 to 0.30 cuts permeability 5.5×; with compressible cake (s = 0.8), doubling ΔP yields only +15% flux.')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Пористость слоя ε', 'Bed porosity ε')} value={eps} min={0.25} max={0.60} step={0.01} onChange={setEps} show={fmt(eps, 2)} />
          <Slider label={L('Перепад давления ΔP', 'Pressure drop ΔP')} value={dp} min={0.2} max={4.0} step={0.2} onChange={setDp} show={`${fmt(dp, 1)} bar`} />
          <Slider label={L('Вязкость фильтрата μ', 'Filtrate viscosity μ')} value={visc} min={1} max={60} step={1} onChange={setVisc} show={`${visc} mPa·s`} />
          <Slider label={L('Индекс сжимаемости осадка s', 'Cake compressibility s')} value={s} min={0.0} max={0.9} step={0.1} onChange={setS} show={fmt(s, 1)} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Фактор Козени ε³/(1−ε)²', 'Kozeny factor ε³/(1−ε)²')}</dt><dd className="num"><b>{fmt(res.kozenyFactor, 3)}</b></dd></div>
            <div><dt>{L('Прирост потока при 2× ΔP (2^(1−s))', 'Flux gain at 2× ΔP (2^(1−s))')}</dt><dd className="num" style={{ color: s >= 0.6 ? 'var(--coral)' : 'var(--teal)' }}><b>×{fmt(res.dpGainAt2x, 2)}</b></dd></div>
            <div><dt>{L('Оценочный удельный поток J', 'Estimated flux J')}</dt><dd className="num"><b>{res.fluxLm2h > 1000 ? Math.round(res.fluxLm2h).toLocaleString() : fmt(res.fluxLm2h, 1)} L/(m²·h)</b></dd></div>
          </dl>
          <MeterBar pct={Math.min(100, (res.dpGainAt2x / 2) * 100)} color={s >= 0.6 ? 'var(--coral)' : 'var(--teal)'} label={s >= 0.6 ? L('Сжимаемый осадок: нужен фильтроперлит (body-feed), а не рост давления', 'Compressible cake: add perlite/diatomite body-feed rather than pushing ΔP') : L('Жёсткий осадок: поток почти линейно растёт с ΔP', 'Rigid cake: flux scales nearly linearly with ΔP')} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 8. CIP валидация: MACO и лимит на тампон (cip-verification) */
export function CipMacoSwabWidget() {
  const [batchKg, setBatchKg] = useState(500)
  const [ppm, setPpm] = useState(10)
  const [areaDm2, setAreaDm2] = useState(400)
  const [rec, setRec] = useState(0.8)
  const res = calcCipMacoSwab(batchKg, ppm, areaDm2, 25, rec)

  return (
    <EngFrame
      title={L('CIP-валидация: перевод MACO (ppm) в лимит на тампон 25 см²', 'CIP Validation: Converting MACO (ppm) into 25 cm² Swab Limit')}
      note={L('Чем больше площадь контакта оборудования и меньше следующая партия, тем строже лимит на тампон (с поправкой на извлечение R_rec).', 'Larger wetted area and smaller next batch tighten the swab limit (adjusted by recovery factor R_rec).')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Масса следующей партии', 'Next batch size')} value={batchKg} min={50} max={2000} step={50} onChange={setBatchKg} show={`${batchKg} kg`} />
          <Slider label={L('Лимит переноса (критерий ppm)', 'Carryover limit (ppm)')} value={ppm} min={1} max={20} step={1} onChange={setPpm} show={`${ppm} ppm`} />
          <Slider label={L('Смачиваемая площадь реактора', 'Wetted surface area')} value={areaDm2} min={100} max={1500} step={50} onChange={setAreaDm2} show={`${areaDm2} dm²`} />
          <Slider label={L('Коэффициент извлечения R_rec', 'Swab recovery R_rec')} value={rec} min={0.5} max={1.0} step={0.05} onChange={setRec} show={`${Math.round(rec * 100)} %`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>MACO</dt><dd className="num"><b>{fmt(res.macoMg, 0)} mg</b></dd></div>
            <div><dt>{L('Поверхностный лимит', 'Surface limit')}</dt><dd className="num"><b>{fmt(res.surfaceLimitUgDm2, 1)} µg/dm²</b></dd></div>
            <div><dt>{L('Лимит на тампон (25 см²)', 'Swab limit (25 cm²)')}</dt><dd className="num" style={{ color: res.passEasy ? 'var(--teal)' : '#D97706' }}><b>{fmt(res.swabLimitUg, 1)} µg</b></dd></div>
          </dl>
          <MeterBar pct={Math.min(100, (res.swabLimitUg / 1000) * 100)} color={res.passEasy ? 'var(--teal)' : '#D97706'} label={res.passEasy ? L('Достаточный аналитический запас для ВЭЖХ / TOC', 'Comfortable analytical margin for HPLC / TOC') : L('⚠ Очень жёсткий лимит — нужен высокочувствительный метод анализа', '⚠ Very tight limit — requires high-sensitivity analytical method')} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 9. Оптическая плёнка SPF и растворимость фильтров (sunscreens-spf) */
export function SpfBeerLambertWidget() {
  const [solidF, setSolidF] = useState(11)
  const [liquidF, setLiquidF] = useState(4)
  const [unif, setUnif] = useState(0.88)
  const [polar, setPolar] = useState(19)
  const res = calcSpfFilm(solidF, liquidF, unif, polar)
  const color = res.crystallizationRisk ? 'var(--coral)' : 'var(--teal)'

  return (
    <EngFrame
      title={L('Оптическая плёнка SPF: равномерность нанесения и запас полярных растворителей', 'SPF Optical Film: Film Uniformity & Polar Solvent Margin')}
      note={L('Снизьте равномерность плёнки с 0,98 до 0,60 — увидите, как реальный SPF рушится вдвое при тех же процентах фильтров.', 'Drop film uniformity from 0.98 to 0.60 to see real SPF collapse despite identical filter percentages.')}
      toolLink="/sandbox"
      toolLabel={L('Протестировать SPF в Песочнице', 'Test SPF in Sandbox')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Твёрдые УФ-фильтры (Uvinul A+, Tinosorb S, T 150)', 'Solid UV filters (crystalline)')} value={solidF} min={2} max={16} step={0.5} onChange={setSolidF} show={`${fmt(solidF, 1)} %`} />
          <Slider label={L('Жидкие УФ-фильтры', 'Liquid UV filters')} value={liquidF} min={0} max={12} step={0.5} onChange={setLiquidF} show={`${fmt(liquidF, 1)} %`} />
          <Slider label={L('Равномерность плёнки на микрорельефе', 'Film uniformity on skin microrelief')} value={unif} min={0.50} max={1.00} step={0.02} onChange={setUnif} show={fmt(unif, 2)} />
          <Slider label={L('Полярные эмоленты-растворители (фаза B)', 'Polar solvent emollients (Phase B)')} value={polar} min={6} max={30} step={1} onChange={setPolar} show={`${polar} %`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Оценочный реальный SPF', 'Estimated real SPF')}</dt><dd className="num" style={{ color: 'var(--teal)' }}><b>SPF {Math.round(res.opticalSpf)}</b> <small>({L('идеал', 'ideal')} {Math.round(res.idealSpf)})</small></dd></div>
            <div><dt>{L('Мин. масса полярных растворителей', 'Min. polar solvents (+4 °C)')}</dt><dd className="num"><b>{fmt(res.minPolarSolventPct, 1)} %</b></dd></div>
            <div><dt>{L('Запас против кристаллизации', 'Crystallization safety margin')}</dt><dd className="num" style={{ color }}><b>{res.solventMarginPct >= 0 ? `+${fmt(res.solventMarginPct, 1)} %` : `${fmt(res.solventMarginPct, 1)} % ⚠`}</b></dd></div>
          </dl>
          <MeterBar pct={Math.min(100, (res.opticalSpf / 60) * 100)} color={color} label={res.crystallizationRisk ? L('⚠ Дефицит полярных растворителей: кристаллы выпадут при +4 °C!', '⚠ Polar solvent deficit: crystals will precipitate at +4 °C!') : L('Растворимость обеспечена; управляйте плёнкообразователем для роста SPF', 'Solubility secured; boost film uniformity to maximize SPF')} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 10. W/Si Water-Break фазовый объём φ и выброс воды (kbeauty-hybrid-textures) */
export function WaterBreakPhiWidget() {
  const [waterPct, setWaterPct] = useState(75)
  const [saltPct, setSaltPct] = useState(1.0)
  const [emPct, setEmPct] = useState(2.5)
  const [shearPa, setShearPa] = useState(120)
  const res = calcWaterBreakPhi(waterPct, saltPct, emPct, shearPa)

  return (
    <EngFrame
      title={L('W/Si Water-Break: объёмная доля воды φ_w и триггер разрыва на коже', 'W/Si Water-Break: Internal Phase Fraction φ_w & Shear Burst Trigger')}
      note={L('При φ_w > 0,68 капли воды упакованы в многогранные ячейки: сдвиг пальца выше τ₀ мгновенно высвобождает «росу».', 'Above φ_w = 0.68 water droplets pack into polyhedral cells; finger shear above τ₀ instantly releases water droplets.')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Водная фаза (внутренняя)', 'Internal aqueous phase')} value={waterPct} min={45} max={82} step={1} onChange={setWaterPct} show={`${waterPct} %`} />
          <Slider label={L('Электролит NaCl / MgSO₄', 'Electrolyte NaCl / MgSO₄')} value={saltPct} min={0} max={2.0} step={0.1} onChange={setSaltPct} show={`${fmt(saltPct, 1)} %`} />
          <Slider label="PEG-10 Dimethicone" value={emPct} min={1.0} max={5.0} step={0.5} onChange={setEmPct} show={`${fmt(emPct, 1)} %`} />
          <Slider label={L('Сдвиг при нанесении τ_skin', 'Application shear τ_skin')} value={shearPa} min={10} max={200} step={10} onChange={setShearPa} show={`${shearPa} Pa`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Объёмная доля фазы φ_w', 'Internal volume fraction φ_w')}</dt><dd className="num" style={{ color: res.regime === 'waterbreak' ? 'var(--teal)' : '#D97706' }}><b>{fmt(res.phiWater, 3)}</b></dd></div>
            <div><dt>{L('Предел текучести сетки τ₀', 'Network yield stress τ₀')}</dt><dd className="num"><b>{fmt(res.yieldStressPa, 1)} Pa</b></dd></div>
            <div><dt>{L('Эффект на коже', 'Skin release effect')}</dt><dd style={{ color: res.breaksOnSkin ? 'var(--teal)' : 'var(--fg2)' }}><b>{res.breaksOnSkin ? L('✓ Выброс капель воды (Water-Break!)', '✓ Instant water droplet burst!') : L('Обычный W/Si-крем без видимой «росы»', 'Standard W/Si cream without visible water burst')}</b></dd></div>
          </dl>
          <MeterBar pct={res.phiWater * 100} color={res.breaksOnSkin ? 'var(--teal)' : '#D97706'} label={L(`Порог плотной упаковки: φ = 0,68 · текущее τ_skin / τ₀ = ${fmt(shearPa / Math.max(1, res.yieldStressPa), 2)}`, `Close-packing threshold: φ = 0.68 · current τ_skin / τ₀ = ${fmt(shearPa / Math.max(1, res.yieldStressPa), 2)}`)} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 11. Мольное соотношение ламеллярной гель-сети (lamellar-gel-network) */
export function LgnMolarRatioWidget() {
  const [surfPct, setSurfPct] = useState(1.2)
  const [alcPct, setAlcPct] = useState(3.0)
  const res = calcLgnMolarRatio(surfPct, alcPct)
  const color = res.optimalWindow ? 'var(--teal)' : res.phaseState === 'micellar' ? '#D97706' : 'var(--coral)'

  return (
    <EngFrame
      title={L('Ламеллярная гель-сеть (LGN): мольный баланс ПАВ : жирный спирт', 'Lamellar Gel Network (LGN): Surfactant : Fatty Alcohol Molar Balance')}
      note={L('Оптимум набухшего α-геля — мольное соотношение 2,5–4,5 : 1. Избыток жирного спирта ускоряет β-кристаллизацию и «крупинки».', 'Optimal swollen α-gel forms at 2.5–4.5 : 1 molar ratio. Excess fatty alcohol drives β-crystal graininess.')}
      toolLink="/sandbox"
      toolLabel={L('Собрать LGN-крем в Песочнице', 'Formulate an LGN cream in Sandbox')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Ионный/полярный ПАВ (MW ≈ 360)', 'Ionic/polar surfactant (MW ≈ 360)')} value={surfPct} min={0.4} max={3.0} step={0.1} onChange={setSurfPct} show={`${fmt(surfPct, 1)} %`} />
          <Slider label={L('Cetearyl Alcohol C16/C18 (MW ≈ 256)', 'Cetearyl Alcohol C16/C18 (MW ≈ 256)')} value={alcPct} min={0.5} max={8.0} step={0.2} onChange={setAlcPct} show={`${fmt(alcPct, 1)} %`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Мольное отношение (спирт : ПАВ)', 'Molar ratio (alcohol : surf)')}</dt><dd className="num" style={{ color }}><b>{fmt(res.molarRatio, 2)} : 1</b></dd></div>
            <div><dt>{L('Оценка связанной межслоевой воды', 'Estimated bound interlamellar water')}</dt><dd className="num"><b>~{Math.round(res.boundWaterPct)} %</b></dd></div>
            <div><dt>{L('Состояние фазы', 'Phase state')}</dt><dd style={{ color }}><b>{res.phaseState === 'alpha-gel' ? L('✓ Набухший α-гель (гладкий крем)', '✓ Swollen α-gel (smooth cream)') : res.phaseState === 'micellar' ? L('Мало спирта — жидкий лосьон', 'Too little alcohol — thin lotion') : L('⚠ Избыток спирта — риск β-кристаллов', '⚠ Excess alcohol — β-crystal risk')}</b></dd></div>
          </dl>
          <MeterBar pct={Math.min(100, (res.molarRatio / 6) * 100)} color={color} label={L('Рабочее окно α-геля: от 2,5 : 1 до 4,5 : 1', 'Target α-gel window: 2.5 : 1 to 4.5 : 1')} />
        </div>
      </div>
    </EngFrame>
  )
}

/** 12. Стехиометрия и пересчёт ASM (stoichiometry-active-matter) */
export function StoichiometryAsmWidget() {
  const [targetAsm, setTargetAsm] = useState(8.4)
  const [rawAct, setRawAct] = useState(28)
  const [batchKg, setBatchKg] = useState(500)
  const res = calcStoichiometryAsm(targetAsm, rawAct, batchKg)

  return (
    <EngFrame
      title={L('Пересчёт активного вещества (ASM) в торговое сырьё и водный баланс', 'Active Surfactant Matter (ASM) to Commercial Raw Input & Water Balance')}
      note={L('При замене SLES 28 % на SLES 70 % масса торгового сырья падает в 2,5 раза — а разницу нужно восполнить очищенной водой!', 'Switching from 28% to 70% SLES cuts commercial raw input 2.5× — and you must top up the water balance!')}
    >
      <div className="wgrid">
        <div>
          <Slider label={L('Целевой % активного вещества (ASM)', 'Target Active Matter (ASM)')} value={targetAsm} min={1} max={18} step={0.2} onChange={setTargetAsm} show={`${fmt(targetAsm, 1)} %`} />
          <Slider label={L('Активность торгового сырья (по CoA)', 'Commercial raw activity (CoA)')} value={rawAct} min={20} max={100} step={1} onChange={setRawAct} show={`${rawAct} %`} />
          <Slider label={L('Масса партии', 'Batch size')} value={batchKg} min={10} max={2000} step={10} onChange={setBatchKg} show={`${batchKg} kg`} />
        </div>
        <div>
          <dl className="readout">
            <div><dt>{L('Ввод торгового сырья', 'Commercial raw input')}</dt><dd className="num" style={{ color: 'var(--teal)' }}><b>{fmt(res.rawPct, 2)} %</b> <small>({fmt(res.rawMassKg, 1)} kg)</small></dd></div>
            <div><dt>{L('Вода, внесённая вместе с сырьём', 'Water carried in with raw')}</dt><dd className="num"><b>{fmt(res.carriedWaterPct, 2)} %</b> <small>({fmt(res.carriedWaterKg, 1)} kg)</small></dd></div>
          </dl>
          <MeterBar pct={Math.min(100, res.rawPct * 2)} color="var(--teal)" label={L(`Чистый актив в партии: ${fmt((batchKg * targetAsm) / 100, 1)} кг + «попутная» вода: ${fmt(res.carriedWaterKg, 1)} кг`, `Pure active in batch: ${fmt((batchKg * targetAsm) / 100, 1)} kg + carried water: ${fmt(res.carriedWaterKg, 1)} kg`)} />
        </div>
      </div>
    </EngFrame>
  )
}
