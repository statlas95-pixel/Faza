import { tr } from '../../../shared/locale'
import { ClayDecisionDiagram } from './primitives/ClayDecisionDiagram'
import { ClayMatrixDiagram } from './primitives/ClayMatrixDiagram'
import { ClayPipelineDiagram } from './primitives/ClayPipelineDiagram'
import { ClayPyramidDiagram } from './primitives/ClayPyramidDiagram'

export function GmpMapDiagram() {
  return (
    <ClayPyramidDiagram title={tr("Регуляторика и система качества GMP")} levels={[
      { id: 'market', accent: 'teal', title: tr("Требования к рынку"),
        description: tr("ЕС: Регламент 1223/2009, приложения II–VI, PIF и CPSR. ЕАЭС: ТР ТС 009/2011, декларация или госрегистрация. Для отдушки сверяют применимые стандарты IFRA.") },
      { id: 'preservation', accent: 'sage', title: tr("Консервация · ISO 11930"),
        description: tr("Челлендж-тест на бактериях, дрожжах и плесени. Критерии A и B оценивают по динамике до 28 суток.") },
      { id: 'stability', accent: 'ochre', title: tr("Стабильность · ISO/TR 18811"),
        description: tr("Оценивают влияние нагрева, холода, заморозки, света и упаковки для обоснования срока годности и PAO.") },
      { id: 'gmp', accent: 'terracotta', title: tr("Производство · ISO 22716"),
        description: tr("Входной контроль CoA, карантин, протокол партии и архив проб. При отклонении проводят расследование и назначают CAPA.") },
    ]} />
  )
}

export function IngredientDocumentsDiagram() {
  return (
    <ClayMatrixDiagram title={tr("Документы на сырьё")} columns={3} cells={[
      { id: 'tds', accent: 'teal', title: tr("TDS · техническая спецификация"),
        description: tr("Для разработки рецептуры: INCI, доля актива, дозировка, окно pH, растворимость, температура, срок и хранение.") },
      { id: 'sds', accent: 'terracotta', title: tr("SDS · паспорт безопасности"),
        description: tr("Для охраны труда и PIF: опасность по GHS, СИЗ, вентиляция, CAS, примеси, точка вспышки и утилизация.") },
      { id: 'coa', accent: 'sage', title: tr("CoA · сертификат анализа"),
        description: tr("Для входного контроля партии: номер и срок, фактический титр, кислотное и перекисное числа, микробиология.") },
    ]} />
  )
}

export function CpsrCalculationDiagram() {
  return (
    <ClayPipelineDiagram title={tr("Расчёт SED и MoS для CPSR")} steps={[
      { id: 'input', accent: 'teal', title: tr("Исходные данные"),
        description: tr("Крем для лица: 1,54 г/сут, 1 % вещества, масса тела 60 кг. Стартовый сценарий DAₚ = 50 %.") },
      { id: 'exposure', accent: 'ochre', title: tr("Системная экспозиция"),
        description: tr("SED = (1540 × 0,01 × 0,50) / 60 ≈ 0,128 мг/кг·сут. RF учитывает, сколько продукта остаётся на коже.") },
      { id: 'mos', accent: 'sage', title: tr("Запас безопасности"),
        description: tr("При NOAEL 10 запас MoS ≈ 78, при NOAEL 50 он ≈ 390. Если тест Франца даёт DAₚ = 10 %, при NOAEL 10 MoS ≈ 390.") },
      { id: 'compare', accent: 'terracotta', title: tr("Сравнение при 0,5 %"),
        description: tr("При NOAEL 20 шампунь (RF 0,01) даёт MoS ≈ 4587. Лосьон (RF 1) даёт SED в 75 раз выше и MoS ≈ 61.") },
    ]} />
  )
}

export function DropletDiagnosisDiagram() {
  return (
    <ClayDecisionDiagram title={tr("Диагностика роста капель эмульсии")} root={{
      id: 'growth', accent: 'teal', title: tr("Капли укрупнились"),
      description: tr("Проверьте распределение размеров капель и наличие свободного масла."),
      children: [
        { id: 'ripening', accent: 'ochre', title: tr("Рост d₅₀ без слоя масла"),
          description: tr("Оствальдово созревание: из-за разницы давления Лапласа молекулы переходят из мелких капель в крупные. Возможная мера из урока: 15 % MCT или сквалана в масляной фазе.") },
        { id: 'coalescence', accent: 'terracotta', title: tr("Свободное масло и крупный хвост PSD"),
          description: tr("Коалесценция: межфазная плёнка рвётся, капли сливаются. Проверьте эмульгатор, жирный спирт/LGN и стабилизацию водной фазы.") },
      ],
    }} />
  )
}
