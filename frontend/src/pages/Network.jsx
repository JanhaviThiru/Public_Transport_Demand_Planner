import { useEffect, useState } from 'react'
import { api, COL, fmt, LV } from '../lib'
import { Card, DateField, ErrorBox, HourField, Page, Pill, SelectField, Tip } from '../components/ui'

export default function Network({ meta, network: p, setNetwork }) {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const set = (key) => (value) => setNetwork({ ...p, [key]: value })

  useEffect(() => {
    let live = true
    setRows([])
    setError('')
    api('network', p)
      .then((n) => {
        if (!live) return
        setRows(n)
        setError('')
      })
      .catch((e) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [p])

  const max = rows[0]?.high || 1

  return (
    <Page
      title="Network view"
      sub={`The twelve busiest stations at your chosen hour using ${p.model}, ranked by the upper end of their expected range.`}
    >
      <Card>
        <div className="grid items-end gap-3.5 wide:grid-cols-[1.4fr_1fr_1fr]">
          <DateField id="nd" value={p.date} onChange={set('date')} min={meta.date_min} />
          <HourField id="nh" value={p.hour} onChange={set('hour')} />
          <SelectField
            id="nm"
            label="Model"
            value={p.model}
            onChange={set('model')}
            options={meta.models?.length ? meta.models : ['Historical baseline', 'Random Forest', 'XGBoost']}
          />
        </div>
      </Card>
      <Tip className="mt-2.5">{meta.prediction_note}</Tip>

      <Card className="mt-4.5">
        {error ? (
          <ErrorBox>{error}</ErrorBox>
        ) : (
          <div className="mt-2.5 grid gap-2.25">
            {rows.map((x) => (
              <div key={x.station} className="grid grid-cols-[120px_1fr_60px] items-center gap-2.5 text-sm wide:grid-cols-[200px_1fr_80px]">
                <span>{x.station}</span>
                <span className="h-3 overflow-hidden rounded-md bg-mist">
                  <i className="block h-full" style={{ width: `${(x.high / max) * 100}%`, background: COL[x.level_idx] }} />
                </span>
                <b className="text-right">{fmt(x.pred)}</b>
              </div>
            ))}
            <div className="mt-1.5 flex flex-wrap gap-3">
              {LV.map((level) => (
                <Pill key={level} level={level} />
              ))}
            </div>
          </div>
        )}
        <Tip className="mt-3.5">
          Bar length shows the upper bound. The number is the predicted riders. Colour shows the recommended service
          level.
        </Tip>
      </Card>
    </Page>
  )
}
