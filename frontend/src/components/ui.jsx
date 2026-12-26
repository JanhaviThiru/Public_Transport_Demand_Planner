import { useEffect, useRef } from 'react'
import Chart from 'chart.js/auto'
import { COL, LV, pad } from '../lib'

export const WRAP = 'mx-auto w-full max-w-300 px-6'
export const BTN =
  'inline-block cursor-pointer rounded-[9px] px-4.5 py-2.5 font-semibold text-white no-underline hover:brightness-110'
const CONTROL = 'h-11 w-full rounded-[9px] border-[1.5px] border-line bg-white px-3 text-ink'

export function Card({ className = '', children, ...rest }) {
  return (
    <section
      className={`min-w-0 rounded-[14px] bg-white p-5 shadow-[0_1px_2px_rgba(28,18,54,.08),0_8px_24px_rgba(28,18,54,.06)] ${className}`}
      {...rest}
    >
      {children}
    </section>
  )
}

export function CardTitle({ children }) {
  return <h2 className="mb-1 text-xl font-bold">{children}</h2>
}

export function Tip({ className = 'mb-2.5', children }) {
  return <p className={`text-[13px] text-mut ${className}`}>{children}</p>
}

/** Dark page header with the page body pulled up over its bottom edge. */
export function Page({ title, sub, children }) {
  return (
    <>
      <div className="bg-ink pt-8.5 pb-15.5 text-white">
        <div className={WRAP}>
          <h1 className="text-[34px] font-bold">{title}</h1>
          <p className="mt-1.5 max-w-[62ch] text-[#c5bee3]">{sub}</p>
        </div>
      </div>
      <div className={`${WRAP} -mt-8.5 pb-12.5`}>{children}</div>
    </>
  )
}

export function Pill({ level, className = '' }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${className}`}
      style={{ background: COL[LV.indexOf(level)] }}
    >
      {level}
    </span>
  )
}

export function ErrorBox({ children, className = '' }) {
  return <div className={`rounded-md border-l-4 border-danger bg-[#fde8e7] px-3 py-2.5 ${className}`}>{children}</div>
}

function Field({ id, label, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold text-mut">
        {label}
      </label>
      {children}
    </div>
  )
}

export function SelectField({ id, label, value, onChange, options }) {
  return (
    <Field id={id} label={label}>
      <select id={id} className={CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </Field>
  )
}

export function HourField({ id, value, onChange }) {
  return (
    <Field id={id} label="Hour">
      <select id={id} className={CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        {[...Array(24).keys()].map((h) => (
          <option key={h} value={h}>
            {pad(h)}:00 to {pad(h)}:59
          </option>
        ))}
      </select>
    </Field>
  )
}

export function DateField({ id, value, onChange, min }) {
  return (
    <Field id={id} label="Date">
      <input
        type="date"
        id={id}
        className={CONTROL}
        value={value}
        min={min}
        max="2026-12-31"
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}

/** Right-aligned numeric table with a left-aligned first column. */
export function DataTable({ head, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm [&_td]:border-b [&_td]:border-line [&_td]:px-1.5 [&_td]:py-2 [&_td]:text-right [&_td:first-child]:text-left [&_th]:border-b [&_th]:border-line [&_th]:px-1.5 [&_th]:py-2 [&_th]:text-right [&_th:first-child]:text-left">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export const BEST_ROW = '[&>td]:bg-[#f4eefb] [&>td]:font-semibold'

/** Chart.js canvas. Pass a memoised config; the chart is rebuilt whenever it changes. */
export function ChartBox({ config }) {
  const ref = useRef(null)
  useEffect(() => {
    const chart = new Chart(ref.current, {
      ...config,
      options: { responsive: true, maintainAspectRatio: false, ...config.options },
    })
    return () => chart.destroy()
  }, [config])
  return (
    <div className="relative h-75">
      <canvas ref={ref} />
    </div>
  )
}
