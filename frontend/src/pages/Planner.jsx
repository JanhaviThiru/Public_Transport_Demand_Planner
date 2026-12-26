import { useEffect, useMemo, useState } from 'react'
import { api, COL, fmt, pad } from '../lib'
import { Card, CardTitle, ChartBox, DateField, ErrorBox, HourField, Page, SelectField, Tip } from '../components/ui'

export default function Planner({ meta, planner: p, setPlanner }) {
  const [day, setDay] = useState(null) // 24 hourly predictions, index = hour
  const [error, setError] = useState('')
  const set = (key) => (value) => setPlanner({ ...p, [key]: value })
  const { station, date, model } = p

  // one request covers every hour, so changing only the hour needs no round trip
  useEffect(() => {
    let live = true
    setDay(null)
    setError('')
    api('day', { station, date, model })
      .then((d) => {
        if (!live) return
        setDay(d)
        setError('')
      })
      .catch((e) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [station, date, model])

  const result = day?.[Number(p.hour)]

  let dateNote = ''
  if (p.date > meta.date_max || p.date < meta.date_min)
    dateNote =
      'This date is outside the recorded data, so the model uses typical hourly patterns instead of recent ridership. Treat it as a scenario.'
  else if (meta.missing.includes(p.date))
    dateNote = 'The source has no records for this date, so the prediction uses typical patterns only.'

  const dayChart = useMemo(
    () =>
      day && {
        type: 'line',
        data: {
          labels: day.map((x) => x.hour + 'h'),
          datasets: [
            { label: 'Upper', data: day.map((x) => x.high), borderColor: 'transparent', backgroundColor: 'rgba(106,44,145,.18)', pointRadius: 0, fill: '+1' },
            { label: 'Lower', data: day.map((x) => x.low), borderColor: 'transparent', pointRadius: 0 },
            { label: `${model} prediction`, data: day.map((x) => x.pred), borderColor: '#6a2c91', borderWidth: 2.5, pointRadius: 0, tension: 0.3 },
            { label: 'Actual', data: day.map((x) => x.actual), borderColor: 'transparent', backgroundColor: '#1f9d57', pointRadius: 4, showLine: false },
          ],
        },
        options: {
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { labels: { filter: (i) => i.text !== 'Upper' && i.text !== 'Lower' } } },
        },
      },
    [day, model],
  )

  function downloadCsv() {
    if (!day?.length) return
    const lines = ['model,hour,predicted,low,high,actual,level,action'].concat(
      day.map((x) => [p.model, x.hour, x.pred, x.low, x.high, x.actual ?? '', x.level, `"${x.action}"`].join(',')),
    )
    const a = document.createElement('a')
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    a.href = url
    a.download = `demand_${p.station.replace(/\W+/g, '_')}_${p.date}.csv`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <Page title="Station planner" sub="Choose a station and time to see the forecast and the recommended service level.">
      <Card>
        <div className="grid items-end gap-3.5 wide:grid-cols-[2fr_1.2fr_1fr_1.2fr]">
          <SelectField id="st" label="Station" value={p.station} onChange={set('station')} options={meta.stations} />
          <DateField id="dt" value={p.date} onChange={set('date')} min={meta.date_min} />
          <HourField id="hr" value={p.hour} onChange={set('hour')} />
          <SelectField
            id="md"
            label="Model"
            value={p.model}
            onChange={set('model')}
            options={meta.models?.length ? meta.models : ['Historical baseline', 'Random Forest', 'XGBoost']}
          />
        </div>
        {dateNote && <Tip className="mt-2.5">{dateNote}</Tip>}
        <Tip className="mt-2.5">{meta.prediction_note}</Tip>
      </Card>

      <div className="mt-4.5 grid gap-4.5 wide:grid-cols-[1.05fr_1.4fr]">
        <Card aria-live="polite">
          {error ? <ErrorBox>{error}</ErrorBox> : result && <Result r={result} />}
        </Card>
        <Card>
          <div className="flex items-start justify-between gap-2.5">
            <CardTitle>Full day at this station - {model}</CardTitle>
            <button
              type="button"
              onClick={downloadCsv}
              className="cursor-pointer rounded-lg border-[1.5px] border-plum bg-white px-3 py-1.75 text-[13px] font-semibold text-plum"
            >
              Download CSV
            </button>
          </div>
          <Tip>Prediction with expected range. Green dots are actual ridership where recorded.</Tip>
          {dayChart && <ChartBox config={dayChart} />}
        </Card>
      </div>
    </Page>
  )
}

function Result({ r }) {
  const th = r.thresholds
  const top = th[2] * 1.35 || 1
  const pc = (v) => Math.min(100, (v / top) * 100)
  const segments = [th[0], th[1] - th[0], th[2] - th[1], top - th[2]].map((v) => (Math.max(v, 0) / top) * 100)
  const facts = [
    [r.actual === null ? 'n/a' : fmt(r.actual), 'actual'],
    [fmt(r.baseline), 'historical avg'],
    [r.history_used ? 'Yes' : 'No', 'used last hour'],
  ]

  return (
    <>
      <div className="text-mut">
        {r.station}, {pad(r.hour)}:00
      </div>
      <div className="font-display text-[64px] leading-none font-extrabold tracking-[-0.02em]">
        {fmt(r.pred)}
        <span className="font-sans text-lg font-medium tracking-normal text-mut"> riders</span>
      </div>
      <div className="text-mut">
        Expected range {fmt(r.low)} to {fmt(r.high)}
      </div>
      <span
        className="mt-3 mb-1 inline-block rounded-full px-3.5 py-1.5 font-semibold text-white"
        style={{ background: COL[r.level_idx] }}
      >
        {r.level} demand: {r.action}
      </span>
      {r.note && <div className="mt-3 rounded-md border-l-4 border-amber bg-[#fff6e5] px-3 py-2 text-sm">{r.note}</div>}

      {/* threshold scale: coloured level bands, shaded expected range, pin at the prediction */}
      <div className="relative mt-5.5 mb-1.5 h-4">
        <div className="flex h-full overflow-hidden rounded-lg">
          {segments.map((w, i) => (
            <i key={i} style={{ flex: w, background: COL[i] }} />
          ))}
        </div>
        <div
          className="absolute top-0.5 h-3 rounded-md bg-ink/35"
          style={{ left: `${pc(r.low)}%`, width: `${Math.max(pc(r.high) - pc(r.low), 0.8)}%` }}
        />
        <div className="absolute -top-1.5 h-7 w-1 rounded-sm bg-ink" style={{ left: `calc(${pc(r.pred)}% - 2px)` }} />
      </div>
      <div className="flex justify-between text-xs text-mut">
        <span>0</span>
        <span>{fmt(th[0])}</span>
        <span>{fmt(th[1])}</span>
        <span>{fmt(th[2])}+</span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {facts.map(([value, label]) => (
          <div key={label} className="rounded-[9px] bg-mist p-2.5">
            <b className="block font-display text-xl font-bold">{value}</b>
            <span className="text-mut">{label}</span>
          </div>
        ))}
      </div>
    </>
  )
}
