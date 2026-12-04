/**
 * Чистые детерминированные инженерные расчёты для 12 встроенных мини-виджетов Фазы 2.
 * Все единицы — СИ / SCCS / ISO; функции покрыты модульными тестами (tests/widget-models.test.ts).
 */

export interface SccsMosResult {
  retainedGDay: number
  sed: number // mg/(kg·bw·d)
  mos: number
  pass: boolean
}

export function calcSccsMos(
  amountGDay: number,
  retentionFactor: number,
  concPct: number,
  dermalAbsPct: number,
  bwKg: number,
  noael: number,
): SccsMosResult {
  const retainedGDay = amountGDay * retentionFactor
  const sed = (retainedGDay * 1000 * (concPct / 100) * (dermalAbsPct / 100)) / Math.max(1, bwKg)
  const mos = sed > 0 ? noael / sed : Infinity
  return { retainedGDay, sed, mos, pass: mos >= 100 }
}

export interface Iso16128NoiResult {
  totalPct: number
  noiWithWater: number // %
  noiWithoutWater: number // %
}

export function calcIso16128Noi(
  waterPct: number,
  naturalPct: number,
  derivedPct: number,
  derivedNoi: number,
  syntheticPct: number,
): Iso16128NoiResult {
  const totalPct = Math.max(0.01, waterPct + naturalPct + derivedPct + syntheticPct)
  const numWith = waterPct * 1 + naturalPct * 1 + derivedPct * derivedNoi
  const nonWater = Math.max(0.01, naturalPct + derivedPct + syntheticPct)
  const numWithout = naturalPct * 1 + derivedPct * derivedNoi
  return {
    totalPct,
    noiWithWater: (numWith / totalPct) * 100,
    noiWithoutWater: (numWithout / nonWater) * 100,
  }
}

export interface WaterActivityResult {
  aw: number
  bacteriaBlocked: boolean
  yeastBlocked: boolean
  moldBlocked: boolean
  preservativeCutPct: number
}

export function calcWaterActivityHurdle(
  glycerinPct: number,
  propanediolPct: number,
  pentylenePct: number,
  ph: number,
  hasChelator: boolean,
): WaterActivityResult {
  // Оценка активности воды по закону Рауля для водно-полиольной фазы (остаток — вода)
  const polyols = Math.min(60, glycerinPct + propanediolPct + pentylenePct)
  const waterPct = Math.max(10, 100 - polyols)
  const nWater = waterPct / 18.015
  const nGly = glycerinPct / 92.09
  const nProp = propanediolPct / 76.09
  const nPent = pentylenePct / 104.15
  const xWater = nWater / (nWater + nGly + nProp + nPent)
  // Неидеальная поправка Норриша для полиолов (эффективное связывание воды немного сильнее идеального)
  const xSolute = 1 - xWater
  const aw = Math.max(0.55, Math.min(0.998, xWater * Math.exp(-1.1 * xSolute * xSolute)))

  let cut = 0
  if (aw <= 0.92) cut += 20
  else if (aw <= 0.95) cut += 10
  if (pentylenePct >= 3) cut += 15
  if (ph <= 5.2) cut += 15
  if (hasChelator) cut += 10

  return {
    aw,
    bacteriaBlocked: aw < 0.91,
    yeastBlocked: aw < 0.88,
    moldBlocked: aw < 0.8,
    preservativeCutPct: Math.min(50, cut),
  }
}

export interface ArrheniusShelfResult {
  af: number
  q10: number
  equivDays: number
  equivMonths: number
}

export function calcArrheniusShelf(
  testTempC: number,
  refTempC: number,
  eaKjMol: number,
  testDays: number,
): ArrheniusShelfResult {
  const R = 8.314462618e-3 // kJ/(mol·K)
  const tRef = refTempC + 273.15
  const tTest = testTempC + 273.15
  const af = Math.exp((eaKjMol / R) * (1 / tRef - 1 / tTest))
  const q10 = Math.exp((eaKjMol / R) * (1 / tRef - 1 / (tRef + 10)))
  const equivDays = testDays * af
  return { af, q10, equivDays, equivMonths: equivDays / 30.4375 }
}

export interface HlbBlendResult {
  inRange: boolean
  fracLow: number
  fracHigh: number
  pctLow: number
  pctHigh: number
  achievedHlb: number
}

export function calcHlbBlend(
  reqHlb: number,
  hlbLow: number,
  hlbHigh: number,
  totalEmulsifierPct: number,
): HlbBlendResult {
  const lo = Math.min(hlbLow, hlbHigh)
  const hi = Math.max(hlbLow, hlbHigh)
  const inRange = reqHlb >= lo && reqHlb <= hi && hi > lo
  const rawFracHigh = hi > lo ? (reqHlb - lo) / (hi - lo) : 0.5
  const fracHigh = Math.max(0, Math.min(1, rawFracHigh))
  const fracLow = 1 - fracHigh
  const achievedHlb = fracLow * lo + fracHigh * hi
  return {
    inRange,
    fracLow,
    fracHigh,
    pctLow: totalEmulsifierPct * fracLow,
    pctHigh: totalEmulsifierPct * fracHigh,
    achievedHlb,
  }
}

export type PumpKind = 'centrifugal' | 'lobe' | 'pc'

export interface PumpOperatingResult {
  shearRate: number // s^-1
  volEfficiency: number // 0..1
  shaftPowerKw: number
  emulsionSafe: boolean
}

export function calcPumpOperating(
  viscosityMPas: number,
  flowM3h: number,
  dpBar: number,
  kind: PumpKind,
): PumpOperatingResult {
  // Оценка характерной скорости сдвига и объёмного КПД для 3 типов насосов
  const shearRate =
    kind === 'centrifugal'
      ? 12000 + flowM3h * 800
      : kind === 'lobe'
        ? 45 + flowM3h * 18
        : 25 + flowM3h * 10

  let volEfficiency: number
  if (kind === 'centrifugal') {
    // Центробежный резко теряет подачу/КПД при вязкости > 200 мПа·с
    volEfficiency = Math.max(0.12, 0.78 / (1 + Math.pow(viscosityMPas / 350, 0.85)))
  } else if (kind === 'lobe') {
    // Кулачковый: скольжение высоко на воде (1 мПа·с), почти 100% на вязком креме
    volEfficiency = Math.min(0.99, 0.62 + 0.37 * (1 - Math.exp(-viscosityMPas / 250)))
  } else {
    // Эксцентриково-винтовой (PC): высокий КПД и минимальный сдвиг
    volEfficiency = Math.min(0.98, 0.78 + 0.2 * (1 - Math.exp(-viscosityMPas / 150)))
  }

  const mechEff = kind === 'centrifugal' ? volEfficiency : Math.max(0.45, volEfficiency * 0.78)
  const qM3s = flowM3h / 3600
  const dpPa = dpBar * 1e5
  const shaftPowerKw = (qM3s * dpPa) / (mechEff * 1000)
  const emulsionSafe = kind !== 'centrifugal' && shearRate < 300

  return { shearRate, volEfficiency, shaftPowerKw, emulsionSafe }
}

export interface DarcyKozenyResult {
  permeabilityM2: number
  kozenyFactor: number // ε³/(1-ε)²
  alphaMultiplier: number // (ΔP/1 bar)^s
  fluxLm2h: number
  dpGainAt2x: number // 2^(1-s)
}

export function calcDarcyKozenyFilter(
  porosity: number,
  particleUm: number,
  dpBar: number,
  viscosityMPas: number,
  compressibilityS: number,
): DarcyKozenyResult {
  const eps = Math.max(0.15, Math.min(0.75, porosity))
  const dp = Math.max(0.1, dpBar)
  const dM = particleUm * 1e-6
  const kozenyFactor = (eps * eps * eps) / ((1 - eps) * (1 - eps))
  const permeabilityM2 = (kozenyFactor * dM * dM) / 180
  const alphaMultiplier = Math.pow(dp, compressibilityS)
  // Опорный слой осадка L = 2 мм, с учётом сжимаемости эффективная проницаемость падает как ΔP^-s
  const kEff = permeabilityM2 / alphaMultiplier
  const muPas = Math.max(0.5, viscosityMPas) * 1e-3
  const fluxMs = (kEff * (dp * 1e5)) / (muPas * 0.002)
  const fluxLm2h = fluxMs * 1000 * 3600
  const dpGainAt2x = Math.pow(2, 1 - compressibilityS)
  return { permeabilityM2, kozenyFactor, alphaMultiplier, fluxLm2h, dpGainAt2x }
}

export interface CipMacoResult {
  macoMg: number
  surfaceLimitUgDm2: number
  swabLimitUg: number
  passEasy: boolean
}

export function calcCipMacoSwab(
  nextBatchKg: number,
  ppmLimit: number,
  surfaceAreaDm2: number,
  swabAreaCm2: number,
  recovery: number,
): CipMacoResult {
  // MACO по критерию ppm: nextBatchKg * ppmLimit (мг, т.к. 1 ppm = 1 мг/кг)
  const macoMg = nextBatchKg * ppmLimit
  const surfaceLimitUgDm2 = (macoMg * 1000) / Math.max(1, surfaceAreaDm2)
  // 1 dm² = 100 cm²; учитываем коэффициент извлечения R_rec
  const swabLimitUg = surfaceLimitUgDm2 * (swabAreaCm2 / 100) * Math.max(0.1, recovery)
  return { macoMg, surfaceLimitUgDm2, swabLimitUg, passEasy: swabLimitUg >= 10 }
}

export interface SpfFilmResult {
  opticalSpf: number
  idealSpf: number
  minPolarSolventPct: number
  solventMarginPct: number
  crystallizationRisk: boolean
}

export function calcSpfFilm(
  solidFilterPct: number,
  liquidFilterPct: number,
  uniformity: number, // 0.5..1.0
  polarSolventPct: number,
): SpfFilmResult {
  const totalFilter = solidFilterPct + liquidFilterPct
  // Учебная модель Бера–Ламберта с учётом микрорельефа (равномерность плёнки)
  const idealA = totalFilter * 0.105
  const idealSpf = Math.min(95, Math.pow(10, idealA))
  // Неравномерность плёнки резко открывает «окна» пропускания (эффект тонких пиков)
  const effA = idealA * (0.45 + 0.55 * uniformity * uniformity)
  const opticalSpf = Math.max(2, Math.min(95, Math.pow(10, effA)))
  // Средняя потребность в полярном растворителе для твёрдых фильтров ≈ 1.45×
  const minPolarSolventPct = solidFilterPct * 1.45
  const solventMarginPct = polarSolventPct - minPolarSolventPct
  return {
    opticalSpf,
    idealSpf,
    minPolarSolventPct,
    solventMarginPct,
    crystallizationRisk: solventMarginPct < 0,
  }
}

export interface WaterBreakPhiResult {
  phiWater: number
  yieldStressPa: number
  breaksOnSkin: boolean
  regime: 'dilute' | 'packed' | 'waterbreak'
}

export function calcWaterBreakPhi(
  waterPct: number,
  saltPct: number,
  emulsifierPct: number,
  skinShearPa: number,
): WaterBreakPhiResult {
  const rhoW = 1.0 + saltPct * 0.007
  const rhoOil = 0.94
  const vW = waterPct / rhoW
  const vOil = Math.max(5, 100 - waterPct) / rhoOil
  const phiWater = vW / (vW + vOil)
  // Предел текучести растёт при приближении к плотной упаковке и зависит от эмульгатора/соли
  const baseTau = 12 + Math.max(0, phiWater - 0.55) * 140
  const emFactor = 0.6 + emulsifierPct * 0.16
  const saltFactor = saltPct >= 0.5 ? 1.0 : 0.65
  const yieldStressPa = baseTau * emFactor * saltFactor
  const breaksOnSkin = skinShearPa >= yieldStressPa && phiWater >= 0.65
  const regime = phiWater >= 0.68 ? 'waterbreak' : phiWater >= 0.55 ? 'packed' : 'dilute'
  return { phiWater, yieldStressPa, breaksOnSkin, regime }
}

export interface LgnMolarRatioResult {
  molarRatio: number // mol fatty alcohol / mol surfactant
  boundWaterPct: number
  optimalWindow: boolean
  phaseState: 'micellar' | 'alpha-gel' | 'beta-excess'
}

export function calcLgnMolarRatio(
  surfactantPct: number,
  fattyAlcoholPct: number,
  surfMw = 360,
  fattyAlcMw = 256,
): LgnMolarRatioResult {
  const nSurf = Math.max(0.0001, surfactantPct / surfMw)
  const nAlc = fattyAlcoholPct / fattyAlcMw
  const molarRatio = nAlc / nSurf
  // Оптимальное окно набухшего α-геля: мольное отношение 2.5..4.5
  const optimalWindow = molarRatio >= 2.5 && molarRatio <= 4.5
  const lgnTotal = surfactantPct + fattyAlcoholPct
  const swellingFactor = optimalWindow ? 7.5 : molarRatio < 2.5 ? 4.0 : 4.5
  const boundWaterPct = Math.min(65, lgnTotal * swellingFactor)
  const phaseState = molarRatio < 2.5 ? 'micellar' : molarRatio <= 4.5 ? 'alpha-gel' : 'beta-excess'
  return { molarRatio, boundWaterPct, optimalWindow, phaseState }
}

export interface StoichiometryAsmResult {
  rawPct: number
  rawMassKg: number
  carriedWaterPct: number
  carriedWaterKg: number
}

export function calcStoichiometryAsm(
  targetAsmPct: number,
  rawActivityPct: number,
  batchKg: number,
): StoichiometryAsmResult {
  const act = Math.max(1, Math.min(100, rawActivityPct))
  const rawPct = (targetAsmPct / act) * 100
  const rawMassKg = (batchKg * rawPct) / 100
  const carriedWaterPct = Math.max(0, rawPct - targetAsmPct)
  const carriedWaterKg = (batchKg * carriedWaterPct) / 100
  return { rawPct, rawMassKg, carriedWaterPct, carriedWaterKg }
}
