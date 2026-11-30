import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  Sliders,
  BarChart3,
  Layers,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  RotateCcw,
  ShieldAlert,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ComposedChart,
  Line,
  Area
} from 'recharts';

// ============================================================================
// DATOS EXACTOS EXTRAÍDOS DE: 05_Finanzas_Presupuesto_vs_Real.xlsx
// ============================================================================

const QUARTERLY_DATA = [
  {
    quarter: 'T1',
    ingresosPresup: 10.70,
    ingresosReal: 10.85,
    ebitdaPresup: 2.11,
    ebitdaReal: 1.78,
    fletesReal: 0.68,
    pddReal: 0.16,
    margenEbitdaReal: 16.41,
  },
  {
    quarter: 'T2',
    ingresosPresup: 11.40,
    ingresosReal: 11.75,
    ebitdaPresup: 2.25,
    ebitdaReal: 1.83,
    fletesReal: 0.79,
    pddReal: 0.22,
    margenEbitdaReal: 15.57,
  },
  {
    quarter: 'T3',
    ingresosPresup: 12.70,
    ingresosReal: 12.50,
    ebitdaPresup: 2.60,
    ebitdaReal: 1.16,
    fletesReal: 1.05,
    pddReal: 0.34,
    margenEbitdaReal: 9.28,
  },
  {
    quarter: 'T4',
    ingresosPresup: 13.80,
    ingresosReal: 13.40,
    ebitdaPresup: 2.89,
    ebitdaReal: 1.00,
    fletesReal: 1.22,
    pddReal: 0.39,
    margenEbitdaReal: 7.48,
  },
];

const PRODUCT_LINES = [
  {
    id: 'ergopro',
    name: 'Taranis ErgoPro',
    category: 'Sillas Corporativas NR-17',
    share: 48.5,
    presup: 23.50,
    real: 23.85,
    varPct: 1.5,
    grossMargin: 44.2,
    bottleneck: 'Margen comprimido por fletes exprés de emergencia en entregas B2B.',
    severity: 'media',
  },
  {
    id: 'smartdesk',
    name: 'Taranis SmartDesk',
    category: 'Escritorios Elevables Eléctricos',
    share: 27.5,
    presup: 13.20,
    real: 12.65,
    varPct: -4.2,
    grossMargin: 38.5,
    bottleneck: 'Retrasos de 48h en homologación de crédito B2B provocan cancelaciones.',
    severity: 'alta',
  },
  {
    id: 'silence',
    name: 'Taranis Silence',
    category: 'Cabinas Acústicas Modulares',
    share: 18.0,
    presup: 8.60,
    real: 8.10,
    varPct: -5.8,
    grossMargin: 52.0,
    bottleneck: 'Ciclo comercial largo (90d) y fricción en logística de montaje técnico (4h).',
    severity: 'alta',
  },
  {
    id: 'accesorios',
    name: 'Accesorios y Periféricos',
    category: 'Soportes, Brazos y Ergonomía',
    share: 6.0,
    presup: 2.70,
    real: 2.80,
    varPct: 3.7,
    grossMargin: 61.0,
    bottleneck: 'Alto volumen de pedidos pequeños y conciliación manual de boletos.',
    severity: 'baja',
  },
];

// Formateador de moneda USD
const formatUSD = (value) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
};

// Tooltip personalizado para los gráficos en modo oscuro
const CustomTooltip = ({ active, payload, label, metricMode }) => {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="bg-slate-900/95 border border-slate-700 rounded-xl p-3.5 shadow-2xl backdrop-blur-md">
      <p className="text-slate-200 font-semibold text-sm mb-2 border-b border-slate-800 pb-1">
        Trimestre {label} — Desempeño (USD Millones)
      </p>
      <div className="space-y-1.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-2 text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}:
            </span>
            <span className="font-mono font-bold text-white">
              ${Number(entry.value).toFixed(2)}M
            </span>
          </div>
        ))}
      </div>
      {metricMode === 'ebitda' && (
        <div className="mt-2 pt-1.5 border-t border-slate-800 text-[11px] text-amber-400">
          Margen EBITDA Real: {payload[0]?.payload?.margenEbitdaReal}%
        </div>
      )}
    </div>
  );
};

export default function App() {
  // Estado para el selector de métrica del gráfico trimestral
  const [metricMode, setMetricMode] = useState('ebitda');

  // Estados para los 4 controles deslizantes del Simulador Q1 con IA (valores recomendados por defecto)
  const [creditReduction, setCreditReduction] = useState(60); // 60% -> +$440k rev -> +$154k EBITDA
  const [freightReduction, setFreightReduction] = useState(55); // 55% -> +$407k EBITDA
  const [pddReduction, setPddReduction] = useState(55); // 55% -> +$145.75k EBITDA
  const [closingReduction, setClosingReduction] = useState(55); // 55% -> +$60.5k EBITDA

  // Restablecer valores recomendados por defecto
  const handleResetSimulator = () => {
    setCreditReduction(60);
    setFreightReduction(55);
    setPddReduction(55);
    setClosingReduction(55);
  };

  // Cálculos dinámicos en tiempo real del Simulador Q1 Próximo Año
  const simulation = useMemo(() => {
    const baseRevenueQ1 = 14405000; // Ingresos Brutos Q1 Inercial (+7.5% QoQ sobre T4)
    const baseEbitdaQ1 = 1077150;   // EBITDA Base Q1 Inercial (7.48% margen)

    // 1. Recuperación de ventas B2B canceladas por demora de crédito (<4h vs 48h)
    // Al 60% = +$440,000 en ingresos (100% = $733,333.33) -> 35% margen operativo neto (+$154,000 al 60%)
    const maxRecoverableRevenue = 440000 / 0.60;
    const recoveredRevenue = maxRecoverableRevenue * (creditReduction / 100);
    const ebitdaFromSales = recoveredRevenue * 0.35;

    // 2. Reducción de Fletes Exprés y Reentregas (Exceso T4: $740,000/trimestre; 55% = $407,000)
    const ebitdaFromFreight = 740000 * (freightReduction / 100);

    // 3. Automatización de Cobranza / Reducción PDD >90d (Exceso T4: $265,000/trimestre; 55% = $145,750)
    const ebitdaFromPdd = 265000 * (pddReduction / 100);

    // 4. Automatización de Cierre Contable 7d -> 2d (Exceso Admin T4: $110,000/trimestre; 55% = $60,500)
    const ebitdaFromClosing = 110000 * (closingReduction / 100);

    const totalEbitdaGain =
      ebitdaFromSales + ebitdaFromFreight + ebitdaFromPdd + ebitdaFromClosing;
    const newRevenueQ1 = baseRevenueQ1 + recoveredRevenue;
    const newEbitdaQ1 = baseEbitdaQ1 + totalEbitdaGain;
    const newMarginPct = (newEbitdaQ1 / newRevenueQ1) * 100;
    const ebitdaGrowthPct = (totalEbitdaGain / baseEbitdaQ1) * 100;
    const annualizedGain = totalEbitdaGain * 4;

    return {
      baseRevenueQ1,
      baseEbitdaQ1,
      recoveredRevenue,
      ebitdaFromSales,
      ebitdaFromFreight,
      ebitdaFromPdd,
      ebitdaFromClosing,
      totalEbitdaGain,
      newRevenueQ1,
      newEbitdaQ1,
      newMarginPct,
      ebitdaGrowthPct,
      annualizedGain,
    };
  }, [creditReduction, freightReduction, pddReduction, closingReduction]);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans selection:bg-sky-500/30 pb-12">
      {/* BARRA SUPERIOR EJECUTIVA */}
      <header className="border-b border-slate-800 bg-[#0f172a]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shadow-sky-500/20">
              TB
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  Taranis Black | Panel Ejecutivo de Finanzas y Operaciones
                </h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                  Ruta 4 • FP&A + IA
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Diagnóstico DRE Anual (T1–T4), Cuellos de Botella Operativos y Simulador Predictivo Q1
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300 bg-[#1e293b] px-3.5 py-2 rounded-xl border border-slate-700/80">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Fuente auditada: <strong className="text-white">05_Finanzas_Presupuesto_vs_Real.xlsx</strong></span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* =====================================================================
            MÓDULO 1: TARJETAS KPI EJECUTIVAS (PARTE SUPERIOR)
        ===================================================================== */}
        <section aria-label="Indicadores Clave de Desempeño">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Ingresos Brutos Reales */}
            <div className="bg-[#1e293b] border border-slate-800 rounded-2xl p-5 shadow-lg hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Ingresos Brutos Reales
                </span>
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  $48,500,000
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  -0.21% vs. Presup.
                </span>
                <span className="text-slate-400">Meta: $48.60M</span>
              </div>
            </div>

            {/* KPI 2: EBITDA Real Anual */}
            <div className="bg-[#1e293b] border border-rose-500/30 rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-bl-full pointer-events-none" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  EBITDA Real (Anual)
                </span>
                <div className="p-2 rounded-lg bg-rose-500/15 text-rose-400">
                  <TrendingDown className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  $5,770,000
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-rose-400 bg-rose-500/15 px-2 py-0.5 rounded-md">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  -41.41% vs. $9.85M
                </span>
                <span className="text-slate-300 font-medium">Margen: 11.90%</span>
              </div>
            </div>

            {/* KPI 3: Lucro Líquido Real */}
            <div className="bg-[#1e293b] border border-slate-800 rounded-2xl p-5 shadow-lg hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Lucro Líquido Real
                </span>
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <BarChart3 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  $3,108,600
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  -47.89% vs. Presup.
                </span>
                <span className="text-slate-400">Meta: $5.97M</span>
              </div>
            </div>

            {/* KPI 4: Pérdida por Cuellos de Botella */}
            <div className="bg-[#1e293b] border border-amber-500/30 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Costo Cuellos de Botella
                </span>
                <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-amber-400 tracking-tight">
                  $3,890,000
                </span>
                <span className="text-xs text-slate-400 font-medium">/año</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">
                  5 ineficiencias críticas
                </span>
                <span className="text-rose-400 font-semibold">8.02% de ventas</span>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            MÓDULO 2 Y MÓDULO 3: GRÁFICO TRIMESTRAL + LÍNEAS DE PRODUCTO
        ===================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* MÓDULO 2: GRÁFICO COMPARATIVO TRIMESTRAL (T1 - T4) */}
          <section className="lg:col-span-6 bg-[#1e293b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-sky-400" />
                    Evolución Trimestral (T1 a T4)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Comparativa Presupuestado vs. Realizado (USD Millones)
                  </p>
                </div>

                {/* Selector interactivo de métrica */}
                <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800 self-start">
                  <button
                    type="button"
                    onClick={() => setMetricMode('ebitda')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      metricMode === 'ebitda'
                        ? 'bg-sky-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    EBITDA
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetricMode('ingresos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      metricMode === 'ingresos'
                        ? 'bg-emerald-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Ingresos
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetricMode('gastos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      metricMode === 'gastos'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Fletes y PDD
                  </button>
                </div>
              </div>

              {/* Contenedor responsivo del gráfico */}
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {metricMode === 'ebitda' ? (
                    <BarChart
                      data={QUARTERLY_DATA}
                      margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey="quarter" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fontSize: 12 }}
                        tickFormatter={(v) => `$${v}M`}
                      />
                      <Tooltip content={<CustomTooltip metricMode="ebitda" />} />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Bar
                        dataKey="ebitdaPresup"
                        name="EBITDA Presupuestado"
                        fill="#38bdf8"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                      <Bar
                        dataKey="ebitdaReal"
                        name="EBITDA Realizado"
                        fill="#f43f5e"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  ) : metricMode === 'ingresos' ? (
                    <BarChart
                      data={QUARTERLY_DATA}
                      margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey="quarter" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fontSize: 12 }}
                        tickFormatter={(v) => `$${v}M`}
                      />
                      <Tooltip content={<CustomTooltip metricMode="ingresos" />} />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Bar
                        dataKey="ingresosPresup"
                        name="Ingresos Presupuestados"
                        fill="#64748b"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                      <Bar
                        dataKey="ingresosReal"
                        name="Ingresos Realizados"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  ) : (
                    <ComposedChart
                      data={QUARTERLY_DATA}
                      margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey="quarter" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fontSize: 12 }}
                        tickFormatter={(v) => `$${v}M`}
                      />
                      <Tooltip content={<CustomTooltip metricMode="gastos" />} />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Bar
                        dataKey="fletesReal"
                        name="Fletes y Logística CD (Real)"
                        fill="#f59e0b"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                      <Line
                        type="monotone"
                        dataKey="pddReal"
                        name="Provisión Morosidad PDD (Real)"
                        stroke="#f43f5e"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#f43f5e' }}
                      />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Nota analítica dinámica según el filtro */}
            <div className="mt-4 p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              {metricMode === 'ebitda' && (
                <span>
                  <strong className="text-white">Erosión crítica en 2S:</strong> Mientras las ventas crecieron, el EBITDA cayó de <strong className="text-emerald-400">$1.78M (16.4%)</strong> en T1 a <strong className="text-rose-400">$1.00M (7.48%)</strong> en T4 por descontrol en fletes exprés y reprocesos.
                </span>
              )}
              {metricMode === 'ingresos' && (
                <span>
                  <strong className="text-white">Freno comercial en T3–T4:</strong> Tras superar el presupuesto en T1 (+$0.15M) y T2 (+$0.35M), las demoras de aprobación de crédito (48h) causaron pérdidas de <strong className="text-rose-400">-$0.60M</strong> en ventas en T3–T4.
                </span>
              )}
              {metricMode === 'gastos' && (
                <span>
                  <strong className="text-white">Escalada de sobrecostos:</strong> Los fletes saltaron <strong className="text-amber-400">+79.4%</strong> en T4 ($1.22M) y la PDD subió <strong className="text-rose-400">+143.8%</strong> respecto a T1 ($0.39M vs. $0.16M) por falta de cobranza automatizada.
                </span>
              )}
            </div>
          </section>

          {/* MÓDULO 3: DESEMPEÑO POR LÍNEA DE PRODUCTO */}
          <section className="lg:col-span-6 bg-[#1e293b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-emerald-400" />
                    Desempeño por Línea de Producto
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Participación en ingresos, cumplimiento de meta, margen bruto y cuello raíz
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900 text-slate-300 border border-slate-800">
                  Total: $48.50M
                </span>
              </div>

              <div className="space-y-3">
                {PRODUCT_LINES.map((item) => {
                  const isPositive = item.varPct >= 0;
                  const barWidth = Math.min(100, (item.real / 25) * 100);
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 hover:border-slate-700 transition-all"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white">
                              {item.name}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
                              Mix: {item.share}%
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">{item.category}</p>
                        </div>

                        <div className="flex items-center gap-3 text-right">
                          <div>
                            <div className="text-xs text-slate-400">
                              Presup: <span className="font-mono">${item.presup.toFixed(2)}M</span>
                            </div>
                            <div className="text-sm font-bold text-white font-mono">
                              Real: ${item.real.toFixed(2)}M
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-md ${
                                isPositive
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-rose-500/15 text-rose-400'
                              }`}
                            >
                              {isPositive ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                              )}
                              {isPositive ? `+${item.varPct}%` : `${item.varPct}%`}
                            </span>
                            <span className="text-[11px] font-semibold text-sky-400">
                              MB: {item.grossMargin}%
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Barra visual comparativa */}
                      <div className="mt-2.5 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isPositive ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      {/* Cuello de botella asociado */}
                      <p className="mt-2 text-[11px] text-slate-300 flex items-center gap-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            item.severity === 'alta'
                              ? 'bg-rose-400'
                              : item.severity === 'media'
                              ? 'bg-amber-400'
                              : 'bg-sky-400'
                          }`}
                        />
                        <span className="text-slate-400 font-medium">Cuello:</span> {item.bottleneck}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* =====================================================================
            MÓDULO 4: SIMULADOR INTERACTIVO DE RECUPERACIÓN DE EBITDA CON IA (Q1)
        ===================================================================== */}
        <section className="bg-[#1e293b] border border-sky-500/30 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-sky-500/15 text-sky-400">
                  <Sliders className="w-5 h-5" />
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Simulador Interactivo de Recuperación de EBITDA con IA (Proyección Q1 Próximo Año)
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Ajusta el porcentaje de mitigación por iniciativa de IA para proyectar el impacto financiero sobre la base inercial de Q1 (Ingresos: $14.41M | EBITDA Base: $1.08M).
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetSimulator}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors self-start md:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
              Restaurar Metas Recomendadas (60% / 55%)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
            {/* COLUMNA IZQUIERDA: 4 SLIDERS DE INICIATIVAS DE IA */}
            <div className="lg:col-span-7 space-y-4">
              {/* Slider 1: Crédito B2B */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-credit" className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-sky-400" />
                    1. Aprobación Crédito B2B (&lt;4h vs. 48h actuales)
                  </label>
                  <span className="px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-400 font-mono font-bold text-xs">
                    {creditReduction}% eficiencia
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Recupera ventas B2B canceladas por demora (+{formatUSD(simulation.recoveredRevenue)} en ingresos →{' '}
                  <strong className="text-emerald-400">+{formatUSD(simulation.ebitdaFromSales)} EBITDA neto</strong>)
                </p>
                <input
                  id="slider-credit"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={creditReduction}
                  onChange={(e) => setCreditReduction(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>0% (Inercial)</span>
                  <span className="text-sky-400/80">Meta Piloto: 60%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Slider 2: Fletes Exprés y Reentregas */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-freight" className="text-sm font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    2. Validación Pre-NF-e y Reglas Flete CIF/FOB
                  </label>
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-mono font-bold text-xs">
                    {freightReduction}% ahorro
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Mitiga exceso T4 de $740,000/trim. en fletes exprés y reentregas CD Joinville (
                  <strong className="text-emerald-400">+{formatUSD(simulation.ebitdaFromFreight)} al EBITDA</strong>)
                </p>
                <input
                  id="slider-freight"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={freightReduction}
                  onChange={(e) => setFreightReduction(Number(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>0% (Inercial)</span>
                  <span className="text-emerald-400/80">Meta Piloto: 55%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Slider 3: Automatización Cobranza / PDD */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-pdd" className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-400" />
                    3. Cobranza Preventiva Automatizada (Reducción PDD &gt;90d)
                  </label>
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-400 font-mono font-bold text-xs">
                    {pddReduction}% ahorro
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Mitiga exceso T4 de $265,000/trim. en Provisión de Deudores Dudosos (
                  <strong className="text-emerald-400">+{formatUSD(simulation.ebitdaFromPdd)} al EBITDA</strong>)
                </p>
                <input
                  id="slider-pdd"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={pddReduction}
                  onChange={(e) => setPddReduction(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>0% (Inercial)</span>
                  <span className="text-amber-400/80">Meta Piloto: 55%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Slider 4: Automatización Cierre Contable */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="slider-closing" className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    4. Conciliación ERP–Excel y Cierre Contable (7d → 2d)
                  </label>
                  <span className="px-2.5 py-0.5 rounded-md bg-purple-500/15 text-purple-300 font-mono font-bold text-xs">
                    {closingReduction}% ahorro
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Mitiga exceso T4 de $110,000/trim. en horas extras y retrabajo legado (
                  <strong className="text-emerald-400">+{formatUSD(simulation.ebitdaFromClosing)} al EBITDA</strong>)
                </p>
                <input
                  id="slider-closing"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={closingReduction}
                  onChange={(e) => setClosingReduction(Number(e.target.value))}
                  className="w-full accent-purple-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>0% (Inercial)</span>
                  <span className="text-purple-300/80">Meta Piloto: 55%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            {/* COLUMNA DERECHA: RESULTADO EJECUTIVO EN TIEMPO REAL */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                  <Sparkles className="w-3.5 h-3.5" />
                  Impacto Proyectado Q1 (Con IA)
                </span>

                {/* Nuevo EBITDA Proyectado Q1 */}
                <div className="mt-5">
                  <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                    Nuevo EBITDA Proyectado Q1
                  </p>
                  <div className="mt-1 flex items-baseline gap-3 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-black text-white tracking-tight font-mono">
                      {formatUSD(simulation.newEbitdaQ1)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400">
                      <ArrowUpRight className="w-4 h-4" />
                      +{simulation.ebitdaGrowthPct.toFixed(2)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">
                    vs. Escenario Inercial sin IA:{' '}
                    <span className="text-slate-200 font-mono font-semibold">
                      {formatUSD(simulation.baseEbitdaQ1)}
                    </span>
                  </p>
                </div>

                {/* Tarjetas de métricas derivadas */}
                <div className="grid grid-cols-2 gap-3 mt-6">
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">
                      Recuperación EBITDA Q1
                    </span>
                    <span className="text-lg font-extrabold text-emerald-400 font-mono mt-0.5 block">
                      +{formatUSD(simulation.totalEbitdaGain)}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">
                      Nuevo Margen EBITDA
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-lg font-extrabold text-sky-400 font-mono">
                        {simulation.newMarginPct.toFixed(2)}%
                      </span>
                      <span className="text-[11px] text-slate-400">(base 7.48%)</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">
                      Ingresos Proyectados Q1
                    </span>
                    <span className="text-base font-bold text-white font-mono mt-0.5 block">
                      {formatUSD(simulation.newRevenueQ1)}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/20">
                    <span className="text-[11px] text-emerald-300/80 block">
                      Impacto Anualizado (4T)
                    </span>
                    <span className="text-base font-extrabold text-emerald-400 font-mono mt-0.5 block">
                      +{formatUSD(simulation.annualizedGain)}
                    </span>
                  </div>
                </div>

                {/* Desglose visual de contribución al ahorro */}
                <div className="mt-6 pt-5 border-t border-slate-800/80">
                  <p className="text-xs font-semibold text-slate-300 mb-3">
                    Composición de la Recuperación Trimestral:
                  </p>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>• Validación Pre-NF-e y Fletes CIF/FOB:</span>
                      <span className="font-mono font-semibold text-slate-200">
                        +{formatUSD(simulation.ebitdaFromFreight)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Ventas B2B recuperadas (Crédito &lt;4h):</span>
                      <span className="font-mono font-semibold text-slate-200">
                        +{formatUSD(simulation.ebitdaFromSales)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Cobranza preventiva (Reducción PDD):</span>
                      <span className="font-mono font-semibold text-slate-200">
                        +{formatUSD(simulation.ebitdaFromPdd)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>• Conciliación ERP–Excel (Cierre 2d):</span>
                      <span className="font-mono font-semibold text-slate-200">
                        +{formatUSD(simulation.ebitdaFromClosing)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                <strong className="text-slate-200">Nota Ejecutiva:</strong> Con los parámetros recomendados de despliegue a 90 días, Taranis Black revierte la caída de rentabilidad de T4 y recupera <strong className="text-emerald-400">+4.94 puntos porcentuales</strong> de margen operativo en el primer trimestre.
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
