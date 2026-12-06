import { tr } from '../../../shared/locale'
import { ClayPyramidDiagram } from './primitives/ClayPyramidDiagram'
import { ClayPipelineDiagram } from './primitives/ClayPipelineDiagram'
import { ClayMatrixDiagram } from './primitives/ClayMatrixDiagram'

export function BondHydrolysisDiagram() {
  return (
    <ClayPyramidDiagram title={tr("Гидролитическая стойкость связей в водной косметике")}
      note={tr("В учебном сравнении уязвимость к гидролизу растёт от простого эфира к амиду, сложному эфиру и мочевине.")} levels={[
      { id: 'ether', accent: 'sage', title: tr("Простой эфир · R–O–R′"),
        description: tr("Дикаприлиловый эфир и лаурет-спирты. Связь устойчива к гидролизу в воде в широком диапазоне pH (2–12).") },
      { id: 'amide', accent: 'teal', title: tr("Амид · R–CONHR′"),
        description: tr("Ниацинамид, пептиды, церамиды. Ориентир стабильности в примере pH 5–7. При pH < 4 ниацинамид может медленно гидролизоваться.") },
      { id: 'ester', accent: 'ochre', title: tr("Сложный эфир · R–COOR′"),
        description: tr("Триглицериды, IPM и полисорбаты. Щелочное омыление ускоряется при pH > 8, кислотный гидролиз — при pH < 3.") },
      { id: 'urea', accent: 'terracotta', title: tr("Мочевина · H₂N–CO–NH₂"),
        description: tr("В водной эмульсии без буфера возможен гидролиз с выделением NH₃ и CO₂ и ростом pH выше 8.") },
    ]} />
  )
}

export function LipidOxidationDiagram() {
  return (
    <ClayPipelineDiagram title={tr("Перекисное окисление ПНЖК и двойная защита")}
      note={tr("Хелатор и антиоксидант действуют на разных стадиях: на запуске и при росте цепи.")} steps={[
      { id: 'start', accent: 'terracotta', title: tr("Инициация радикала"),
        description: tr("Свет, нагрев и ионы Fe³⁺/Cu²⁺ запускают отрыв H• от линолевой кислоты в участке –CH=CH–CH₂–CH=CH–. Образуется R•. Чем больше двойных связей, тем выше уязвимость.") },
      { id: 'chain', accent: 'ochre', title: tr("Рост радикальной цепи"),
        description: tr("R• + O₂ → ROO•. Затем ROO• + RH → ROOH + R•, и цикл повторяется. Из ROOH образуются альдегиды, кетоны и эпоксиды. Растут PV и AV, появляется прогорклый запах.") },
      { id: 'defend', accent: 'sage', title: tr("Хелатор + антиоксидант"),
        description: tr("EDTA или GLDA (0,1–0,2 % в примере) связывает металлы на старте. Токоферол или BHT (0,05–0,2 %) отдаёт H•: ROO• → ROOH + ArO•. Более устойчивый ArO• обрывает цепь.") },
    ]} />
  )
}

export function WinterTewlDiagram() {
  return (
    <ClayMatrixDiagram title={tr("Зимнее увлажнение и TEWL при RH 25 %")} columns={2}
      note={tr("Хумектант удерживает воду, эмолент сглаживает чешуйки, а окклюзив уменьшает испарение.")} cells={[
      { id: 'hum', accent: 'teal', title: tr("Трёхслойная система · хумектант"),
        description: tr("6 % Glycerin + Na PCA + Panthenol связывают воду в корнеоцитах, пополняя NMF. Пример системы рассчитан на pH 5,0.") },
      { id: 'emol', accent: 'ochre', title: tr("Трёхслойная система · эмолент"),
        description: tr("14 % CCT + Squalane + Ceramide NP заполняют промежутки между чешуйками. Биомиметическая ламеллярная система поддерживает липидные слои.") },
      { id: 'occl', accent: 'sage', title: tr("Трёхслойная система · окклюзив"),
        description: tr("5 % масла ши и диметикона дают поверхностный экран. В примерах TEWL снижается на 20–30 % с диметиконом и до 95–98 % с петролатумом.") },
      { id: 'control', accent: 'terracotta', title: tr("Глицериновый гель без масел"),
        description: tr("При RH 25 % гель с 5–10 % глицерина не даёт липидного экрана. Для повреждённого барьера в учебном сравнении TEWL остаётся 30–60 г/(м²·ч).") },
    ]} />
  )
}

export function FormulaPhasesDiagram() {
  return (
    <ClayPipelineDiagram title={tr("Архитектура эмульсии O/W · A + B + C = 100 %")} steps={[
      { id: 'phase-a', accent: 'teal', title: tr("A · водная фаза"),
        description: tr("~65–80 % · обычно 70–75 °C. Очищенная вода до 100 %, глицерин 3–5 %, ксантан или карбомер, EDTA 0,1 %.") },
      { id: 'phase-b', accent: 'ochre', title: tr("B · масляная фаза"),
        description: tr("~15–25 % · обычно 70–75 °C. Эмоленты, масла, эмульгаторы с нужным ГЛБ, жирные спирты или воски, УФ-фильтры либо BHT по формуле.") },
      { id: 'phase-c', accent: 'sage', title: tr("C · фаза охлаждения"),
        description: tr("~2–8 % · до 35–40 °C. Термолабильные активы, консервирующая пара, отдушка, токоферол и финальная коррекция pH.") },
    ]} />
  )
}

export function InciLineDiagram() {
  return (
    <ClayPyramidDiagram title={tr("Как читать список INCI и линию 1 %")}
      note={tr("Место рядом с консервантом или загустителем помогает оценить порядок величины. Точную концентрацию по списку INCI определить нельзя.")} levels={[
      { id: 'above', accent: 'teal', title: tr("Выше 1 % · по убыванию массы"),
        description: tr("Пример: Aqua (~72 %), Glycerin (~5 %), Caprylic/Capric Triglyceride (~4 %), Cetearyl Alcohol (~2,5 %).") },
      { id: 'below', accent: 'ochre', title: tr("Ниже 1 % · порядок может меняться"),
        description: tr("Ориентиры: Phenoxyethanol (предел 1 % в ЕС), Xanthan Gum (0,2–0,5 %), EDTA, Parfum (0,1–0,4 %). Активы, экстракты и пептиды могут быть на уровне 0,01–0,05 %.") },
      { id: 'tail', accent: 'terracotta', title: tr("Красители и декларируемые аллергены"),
        description: tr("Красители, например CI 77891 и CI 77492, допускаются в конце в произвольном порядке. Для указанных в приложении III отдушечных аллергенов пороги маркировки составляют 0,001 % в несмываемом и 0,01 % в смываемом продукте.") },
    ]} />
  )
}
