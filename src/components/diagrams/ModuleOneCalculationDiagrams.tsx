import { tr } from '../../../shared/locale'
import { ClayPipelineDiagram } from './primitives/ClayPipelineDiagram'
import { ClayMatrixDiagram } from './primitives/ClayMatrixDiagram'
import { ClayDecisionDiagram } from './primitives/ClayDecisionDiagram'

export function StoichiometryChainDiagram() {
  return (
    <ClayPipelineDiagram title={tr("От формулы вещества до карты взвешивания")} steps={[
      { id: 'moles', accent: 'teal', title: tr("Стехиометрия"),
        description: tr("n = m/M, c = n/V (моль/л). NaCl → Na⁺ + Cl⁻, MgSO₄ → Mg²⁺ + SO₄²⁻. При одинаковой концентрации вклад двухзарядного иона в ионную силу в 4 раза выше.") },
      { id: 'hydrate', accent: 'ochre', title: tr("Кристаллогидраты"),
        description: tr("MgSO₄·7H₂O: M = 246,5 г/моль, доля MgSO₄ = 120,4/246,5 = 48,8 %. Для 1,00 г соли нужно 2,05 г гидрата. У лимонной кислоты·H₂O доля безводной кислоты 91,4 %.") },
      { id: 'raw', accent: 'sage', title: tr("Товарное сырьё"),
        description: tr("Массу актива делят на его долю из CoA. Для 10 % активного SLES нужно 10/0,70 = 14,29 % пасты, включая 4,29 % воды. Соль из CAPB учитывают отдельно.") },
      { id: 'balance', accent: 'terracotta', title: tr("Баланс 100 %"),
        description: tr("Вычтите воду растворов, гидратов и корректоров pH из Aqua q.s. ad 100. Массовые доли должны дать Σwᵢ = 100,00 %. Затем пересчитайте проценты в г или кг партии.") },
    ]} />
  )
}

export function NeutralizingBasesDiagram() {
  return (
    <ClayMatrixDiagram title={tr("Эквивалентные массы щелочей при нейтрализации")} columns={2}
      note={tr("Для полной нейтрализации 10 г лимонной кислоты (M = 192,1 г/моль) кислота отдаёт ≈ 0,156 моль-экв H⁺. При нейтрализации одного и того же количества карбомера соотношения масс чистых щелочей сохраняются.")} cells={[
      { id: 'naoh', accent: 'teal', title: tr("NaOH · 6,25 г"),
        description: tr("M = 40,0 г/моль. 6,25 г чистого вещества или 62,5 г 10 %-ного раствора. База сравнения: 1,00×.") },
      { id: 'koh', accent: 'ochre', title: tr("KOH · 8,76 г"),
        description: tr("M = 56,1 г/моль. 8,76 г чистого вещества или 87,6 г 10 %-ного раствора. Масса в 1,40 раза больше, чем у NaOH.") },
      { id: 'amp', accent: 'sage', title: tr("AMP · 13,91 г"),
        description: tr("M = 89,1 г/моль. 13,91 г чистого AMP или 139,1 г 10 %-ного раствора. Коэффициент 2,23×. Для AMP-95 пересчитайте по доле актива.") },
      { id: 'tea', accent: 'terracotta', title: tr("TEA · 23,30 г"),
        description: tr("M = 149,2 г/моль. 23,30 г чистого вещества или 233,0 г 10 %-ного раствора. Коэффициент 3,73×.") },
    ]} />
  )
}

export function CommercialMatterDiagram() {
  return (
    <ClayPipelineDiagram title={tr("От активного вещества к товарной загрузке")}
      note={tr("Для полной карты взвешивания добавьте вклады остальных растворов и сверьте состав товарного сырья с CoA.")} steps={[
      { id: 'target', accent: 'teal', title: tr("Цель по активному веществу"),
        description: tr("На 100 % шампуня: SLES 10,00 % AM и CAPB 3,00 % AM. Вместе 13,00 % активных ПАВ.") },
      { id: 'divide', accent: 'ochre', title: tr("Товарная паста и раствор"),
        description: tr("SLES: 10,00/0,70 = 14,29 % пасты (вода 4,29 %). CAPB: 3,00/0,30 = 10,00 % раствора. Его состав в примере: 30 % актива, 65 % воды и 5 % NaCl.") },
      { id: 'adjust', accent: 'sage', title: tr("Вычет воды и соли"),
        description: tr("Эти два ПАВ вносят 4,29 + 6,50 = 10,79 % воды и 0,50 % NaCl. Вычтите их из фазы A и добавляемой соли соответственно и проверьте баланс 100,00 %.") },
    ]} />
  )
}

export function SolutionMatterDiagram() {
  return (
    <ClayPipelineDiagram title={tr("Активное вещество и вода до 100 %")} steps={[
      { id: 'raw', accent: 'teal', title: tr("Рассчитать товарные навески"),
        description: tr("SLES: 10,50/0,70 = 15,00 % пасты. MgSO₄·7H₂O: 120,4/246,5 = 48,8 % соли, поэтому для 1,00 % MgSO₄ нужно 2,05 % гидрата.") },
      { id: 'carry', accent: 'ochre', title: tr("Учесть внесённую воду"),
        description: tr("Паста даёт 15,00 − 10,50 = 4,50 % воды. Гидрат даёт 2,05 − 1,00 = 1,05 % воды. Вместе ΔH₂O = 5,55 %.") },
      { id: 'total', accent: 'sage', title: tr("Закрыть баланс до 100 %"),
        description: tr("Паста 15,00 % + гидрат 2,05 % + прочие 5,00 % = 22,05 %. Доливаемая вода составляет 77,95 %. Всего воды: 77,95 + 5,55 = 83,50 %.") },
    ]} />
  )
}

export function ConcentrationUnitsDiagram() {
  return (
    <ClayMatrixDiagram title={tr("Карта пересчёта концентраций")} columns={2}
      note={tr("Пример 10 % NaOH при ρ = 1,11 г/см³ и M = 40,0 г/моль даёт c = 2,78 моль/л, b = 2,78 моль/кг и 100 000 ppm. При допущении ρ = 1,00 молярность ошибочно снизится до 2,50 моль/л (примерно на 10 %).")} cells={[
      { id: 'mass', accent: 'teal', title: tr("Массовая доля · % масс."),
        description: tr("w = 100 × масса вещества / масса раствора. Не зависит от температуры и плотности. Удобна для карт взвешивания.") },
      { id: 'molar', accent: 'ochre', title: tr("Молярность · моль/л"),
        description: tr("c = n / V раствора. При w в % и ρ в г/см³: c = 10wρ/M, w = cM/(10ρ). Зависит от температуры через плотность. Нужна для pH и титрования.") },
      { id: 'molal', accent: 'sage', title: tr("Моляльность · моль/кг"),
        description: tr("b = n / масса растворителя в кг. Для заданной массовой доли b = 1000w/[M(100 − w)]. Нужна для осмоляльности и снижения температуры замерзания.") },
      { id: 'ppm', accent: 'terracotta', title: tr("Следовые количества · ppm"),
        description: tr("1 ppm = 1 мг/кг = 10⁻⁴ %. На массовой основе ppm = w × 10⁴. Применяется для аллергенов, следов Fe³⁺ и TOC.") },
    ]} />
  )
}

export function HydrateDilutionDiagram() {
  return (
    <ClayMatrixDiagram title={tr("Разбавление и материальный баланс кристаллогидрата")} columns={2}
      note={tr("Сверяйте форму соли в CoA. Для MgSO₄·7H₂O и CaCl₂·2H₂O пересчитывайте безводную соль и воду раздельно.")} cells={[
      { id: 'dilution', accent: 'terracotta', title: tr("Разбавление NaOH"),
        description: tr("m₁w₁ = m₂w₂. Для 500 г 10 %-ного раствора нужно 100 г 50 %-ного концентрата и 400 г воды. Масса NaOH сохраняется и равна 50 г. Разбавление экзотермично: концентрат добавляют в воду при перемешивании и охлаждении.") },
      { id: 'hydrate', accent: 'teal', title: tr("Кристаллизационная вода MgSO₄·7H₂O"),
        description: tr("246,5 г/моль = 120,4 соли + 126,1 воды. Это 48,8 % MgSO₄ и 51,2 % H₂O. Для 1,00 % безводной соли требуется 2,05 % гидрата. Внесённые 1,05 % воды вычитают из q.s.") },
    ]} />
  )
}

export function WaterFailureDiagram() {
  return (
    <ClayDecisionDiagram title={tr("Четыре сбоя рецептуры из-за примесей воды")} root={{ id: 'root', accent: 'teal', title: tr("Проверка технологической воды"),
        description: tr("Вода занимает 60–85 % крема в примере. Сопоставьте сбой с типом примеси и проверьте качество воды."),
        children: [
          { id: 'hardness', accent: 'ochre', title: tr("Ca²⁺ / Mg²⁺ · потеря вязкости"),
            description: tr("Жёсткость экранирует и связывает –COO⁻ карбомера и даёт хлопья Ca/Mg-мыл. В примере применяют RO/EDI (< 5 μS/cm) и хелатор.") },
          { id: 'metals', accent: 'terracotta', title: tr("Fe и Cu · окисление и цвет"),
            description: tr("Следы металлов ускоряют окисление L-AA и масел, могут менять цвет авобензона. Проверяют хелаторы, например фитат натрия и Na₂EDTA.") },
          { id: 'carbon', accent: 'teal', title: tr("CO₂ · дрейф pH"),
            description: tr("Небуферизованная вода RO/EDI поглощает CO₂. Пример сдвига pH — 7,0 → 5,5. Цитратный или лактатный буфер помогает удерживать pH рецептуры.") },
          { id: 'biofilm', accent: 'sage', title: tr("TOC и биоплёнка · консервация"),
            description: tr("Органика и биоплёнка могут снижать доступность консерванта и ухудшать результат ISO 11930. Контролируют TOC (ориентир примера < 500 ppb), циркуляцию и санобработку петли.") },
        ],
      }} />
  )
}
