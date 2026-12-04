import { describe, expect, it } from 'vitest'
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
} from '../shared/widget-models'

describe('Phase 2 engineering widget models', () => {
  it('computes SCCS SED and MoS accurately for leave-on and rinse-off', () => {
    const face = calcSccsMos(1.54, 1.0, 1.0, 50, 60, 50)
    expect(face.sed).toBeCloseTo(0.1283, 3)
    expect(face.mos).toBeCloseTo(389.6, 0)
    expect(face.pass).toBe(true)

    const bodyFail = calcSccsMos(7.82, 1.0, 0.5, 50, 60, 20)
    expect(bodyFail.pass).toBe(false)
    expect(bodyFail.mos).toBeLessThan(100)
  })

  it('computes ISO 16128 NOI with and without water', () => {
    const r = calcIso16128Noi(68, 22, 6, 0.78, 4)
    expect(r.noiWithWater).toBeCloseTo(94.68, 1)
    expect(r.noiWithoutWater).toBeCloseTo(83.38, 1)
  })

  it('computes polyol water activity reduction and microbial thresholds', () => {
    const highWater = calcWaterActivityHurdle(2, 0, 0, 5.5, false)
    expect(highWater.aw).toBeGreaterThan(0.98)
    expect(highWater.bacteriaBlocked).toBe(false)

    const polyolRich = calcWaterActivityHurdle(22, 15, 6, 5.0, true)
    expect(polyolRich.aw).toBeLessThan(0.91)
    expect(polyolRich.bacteriaBlocked).toBe(true)
  })

  it('computes Arrhenius acceleration factor and equivalent shelf life', () => {
    const r = calcArrheniusShelf(45, 25, 65, 90)
    expect(r.af).toBeGreaterThan(4.5)
    expect(r.equivMonths).toBeGreaterThan(14)
  })

  it('computes exact HLB blend proportions and detects out-of-range', () => {
    const ok = calcHlbBlend(10.5, 4.3, 15.0, 4.0)
    expect(ok.inRange).toBe(true)
    expect(ok.achievedHlb).toBeCloseTo(10.5, 2)
    expect(ok.pctLow + ok.pctHigh).toBeCloseTo(4.0, 4)

    const bad = calcHlbBlend(16.0, 4.3, 15.0, 4.0)
    expect(bad.inRange).toBe(false)
  })

  it('distinguishes centrifugal vs lobe/PC pump shear and viscosity efficiency', () => {
    const cent = calcPumpOperating(15000, 2.0, 3.0, 'centrifugal')
    const lobe = calcPumpOperating(15000, 2.0, 3.0, 'lobe')
    expect(cent.shearRate).toBeGreaterThan(10000)
    expect(cent.emulsionSafe).toBe(false)
    expect(lobe.emulsionSafe).toBe(true)
    expect(lobe.volEfficiency).toBeGreaterThan(0.95)
  })

  it('models Kozeny-Carman porosity drop and compressible cake trap', () => {
    const open = calcDarcyKozenyFilter(0.45, 10, 1.0, 10, 0.1)
    const tight = calcDarcyKozenyFilter(0.30, 10, 1.0, 10, 0.8)
    expect(open.permeabilityM2 / tight.permeabilityM2).toBeGreaterThan(5.0)
    expect(tight.dpGainAt2x).toBeCloseTo(1.1487, 3)
  })

  it('converts CIP MACO ppm into surface and swab limits with recovery', () => {
    const r = calcCipMacoSwab(1000, 10, 500, 25, 0.8)
    expect(r.macoMg).toBe(10000)
    expect(r.surfaceLimitUgDm2).toBe(20000)
    expect(r.swabLimitUg).toBeCloseTo(4000, 1)
  })

  it('shows SPF collapse under uneven film and crystallization risk without polar solvent', () => {
    const uneven = calcSpfFilm(11, 4, 0.55, 8)
    const even = calcSpfFilm(11, 4, 0.98, 19)
    expect(even.opticalSpf).toBeGreaterThan(uneven.opticalSpf * 1.5)
    expect(uneven.crystallizationRisk).toBe(true)
    expect(even.crystallizationRisk).toBe(false)
  })

  it('computes W/Si Water-Break phase volume and skin burst trigger', () => {
    const wb = calcWaterBreakPhi(75, 1.0, 2.5, 120)
    expect(wb.phiWater).toBeCloseTo(0.736, 2)
    expect(wb.regime).toBe('waterbreak')
    expect(wb.breaksOnSkin).toBe(true)
  })

  it('computes LGN molar ratio and optimal alpha-gel window', () => {
    const opt = calcLgnMolarRatio(1.2, 3.0)
    expect(opt.molarRatio).toBeCloseTo(3.52, 2)
    expect(opt.optimalWindow).toBe(true)
    expect(opt.phaseState).toBe('alpha-gel')
  })

  it('computes ASM commercial input and carried water balance', () => {
    const r = calcStoichiometryAsm(8.4, 28, 500)
    expect(r.rawPct).toBeCloseTo(30.0, 2)
    expect(r.rawMassKg).toBeCloseTo(150.0, 2)
    expect(r.carriedWaterKg).toBeCloseTo(108.0, 2)
  })
})
