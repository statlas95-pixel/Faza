import { tr } from '../../../shared/locale'
import skinImage from '../../assets/visuals/skin-barrier-brick-mortar.jpg'
import { Annotated3DFigure } from './Annotated3DFigure'

export function SkinBarrier3DFigure() {
  return (
    <Annotated3DFigure imageSrc={skinImage} title={tr("Барьер рогового слоя")}
      subtitle={tr("Модель «кирпичи и раствор»")}
      sideTitles={{ left: tr("Интактный барьер"), right: tr("Повреждение ПАВ · делипидизация") }}
      callouts={[
        { id: 'mantle', x: 32, y: 29, side: 'left', accent: 'teal',
          title: tr("Кислотная мантия · pH 4,5–5,5"), description: tr("Кислая среда поддерживает барьер и микробиом.") },
        { id: 'cells', x: 17, y: 47, side: 'left', accent: 'ochre',
          title: tr("Корнеоциты (NMF + кератин)"), description: tr("Кератин придаёт прочность, а натуральный увлажняющий фактор удерживает воду в корнеоцитах.") },
        { id: 'layers', x: 35, y: 59, side: 'left', accent: 'sage',
          title: tr("Липидный «раствор» (ламеллы)"), description: tr("Упорядоченные липидные слои заполняют промежутки между клетками.") },
        { id: 'normal', x: 24, y: 22, side: 'left', accent: 'teal',
          title: tr("TEWL ≈ 5–10 г/м²·ч"), description: tr("Плотный барьер ограничивает трансэпидермальную потерю воды.") },
        { id: 'disrupted', x: 65, y: 29, side: 'right', accent: 'terracotta',
          title: tr("Нарушенная мантия · pH 6,5–8,0"), description: tr("В этой модели после воздействия жёстких ПАВ поверхность становится менее кислой.") },
        { id: 'loss', x: 72, y: 19, side: 'right', accent: 'teal',
          title: tr("Утечка воды · TEWL > 25–40 г/м²·ч"), description: tr("Через повреждённую липидную матрицу вода испаряется быстрее.") },
        { id: 'entry', x: 83, y: 38, side: 'right', accent: 'terracotta',
          title: tr("Проникновение ПАВ ↓"), description: tr("ПАВ легче попадают в промежутки между корнеоцитами, когда липидные слои нарушены.") },
      ]}
      legend={<><strong>{tr("Липидный «раствор» · мольное соотношение ≈ 3 : 1 : 1")}</strong><div>{tr("Церамиды (3) · Холестерин (1) · Свободные жирные кислоты (1)")}</div></>}
    />
  )
}
