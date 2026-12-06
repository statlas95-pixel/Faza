import { tr } from '../../../shared/locale'
import triadImage from '../../assets/visuals/moisturizing-triad-3d.jpg'
import wpuImage from '../../assets/visuals/wpu-treatment-train-3d.jpg'
import { Annotated3DFigure } from './Annotated3DFigure'

export function MoisturizingTriadFigure() {
  return (
    <Annotated3DFigure imageSrc={triadImage} title={tr("Триада увлажнения на роговом слое")} columns={3}
      callouts={[
        { id: 'humectant', x: 18.8, y: 29, side: 'left', accent: 'teal', pinOffset: { x: 0, y: -8 },
          title: tr("Хумектант"), description: tr("Глицерин, гиалуронат и мочевина притягивают и связывают воду в корнеоцитах, поддерживая NMF.") },
        { id: 'emollient', x: 50, y: 29, side: 'left', accent: 'ochre', pinOffset: { x: 0, y: -8 },
          title: tr("Эмолент"), description: tr("Сквалан, эфиры и триглицериды заполняют микротрещины между чешуйками, сглаживая поверхность.") },
        { id: 'occlusive', x: 81, y: 26, side: 'right', accent: 'sage', pinOffset: { x: 0, y: -8 },
          title: tr("Окклюзив"), description: tr("Вазелин, диметикон и воски образуют гидрофобный экран. В примере снижение TEWL в зависимости от материала составляет 30–98 %.") },
      ]}
      legend={<><strong>{tr("Синергия увлажнения")}</strong><div>{tr("Хумектант удерживает воду, эмолент сглаживает чешуйки, а окклюзив ограничивает испарение.")}</div></>}
    />
  )
}

export function WpuTreatmentTrainFigure() {
  return (
    <Annotated3DFigure imageSrc={wpuImage} title={tr("Каскад подготовки воды WPU")} columns={5}
      callouts={[
        { id: 'feed', x: 13, y: 33, side: 'left', accent: 'ochre', pinOffset: { x: 0, y: -8 },
          title: tr("Исходная вода"), description: tr("400 μS/cm · электропроводность на входе.") },
        { id: 'softener', x: 27.5, y: 32, side: 'left', accent: 'ochre', pinOffset: { x: 0, y: -8 },
          title: tr("Умягчитель"), description: tr("Ca²⁺ → Na⁺ · удаление жёсткости и защита мембраны.") },
        { id: 'ro', x: 47.5, y: 46, side: 'left', accent: 'teal', pinOffset: { x: 0, y: -8 },
          title: tr("Обратный осмос RO"), description: tr("~10 μS/cm · мембрана задерживает основную часть растворённых солей.") },
        { id: 'edi', x: 70, y: 30, side: 'right', accent: 'sage', pinOffset: { x: 0, y: -8 },
          title: tr("Электродеионизация EDI"), description: tr("< 1,3 μS/cm · удаление оставшихся ионов.") },
        { id: 'finish', x: 85, y: 37, side: 'right', accent: 'teal', pinOffset: { x: 0, y: -8 },
          title: tr("УФ 254 нм + фильтр 0,22 мкм"), description: tr("< 100 CFU/mL · микробиологический показатель примера.") },
      ]}
      legend={<><strong>{tr("Контроль воды в петле")}</strong><div>{tr("Низкая электропроводность защищает карбомеры. Постоянная циркуляция в петле сдерживает рост биоплёнки.")}</div></>}
    />
  )
}
