import { ACT, fmt, LV } from '../lib'
import { BTN, Pill, WRAP } from '../components/ui'

const STOPS = [
  ['Historical data', 'Hourly counts, 83 stations'],
  ['Demand forecast', 'Random Forest and XGBoost'],
  ['Expected range', 'Low and high bounds'],
  ['Recommendation', 'Four service levels'],
]

const FEATURES = [
  {
    href: '#/planner',
    icon: 'P',
    color: 'bg-plum',
    title: 'Station planner',
    text: 'Pick a station, date and hour. Get the predicted riders, the expected range and what service to run.',
    cta: 'Open planner',
  },
  {
    href: '#/network',
    icon: 'N',
    color: 'bg-leaf',
    title: 'Network view',
    text: 'See the busiest stations across the whole network at any hour, ranked and colour-coded.',
    cta: 'Open network view',
  },
  {
    href: '#/models',
    icon: 'M',
    color: 'bg-sky',
    title: 'Model results',
    text: 'Compare the baseline, Random Forest and XGBoost on data they never saw during training.',
    cta: 'See the results',
  },
  {
    href: '#/evidence',
    icon: 'E',
    color: 'bg-amber',
    title: 'Evidence',
    text: 'Worked examples, including a failure case, and how recommendations change with different settings.',
    cta: 'View the evidence',
  },
]

export default function Home({ meta }) {
  const m = meta.metrics
  const kpis = [
    [m.data.stations, 'stations covered'],
    [fmt(m.data.rows), `hourly records, ${m.data.first} to ${m.data.last}`],
    [`${m.test[meta.final].MAE_improvement_pct.toFixed(0)}%`, 'lower error than the historical average'],
    [`${m.range.coverage_pct.toFixed(0)}%`, 'of test hours fell inside the range'],
  ]

  return (
    <>
      <section className="relative overflow-hidden bg-ink pt-16 pb-22.5 text-white">
        <div className={WRAP}>
          <h1 className="max-w-[16ch] text-[clamp(34px,5.4vw,60px)] leading-[1.05] font-extrabold">
            Know the crowd before it arrives.
          </h1>
          <p className="mt-4.5 mb-7 max-w-[52ch] text-lg text-[#c5bee3]">
            Predict hourly ridership at every station in the current transit dataset, see the range it is likely to fall
            in, and review a clear service recommendation.
          </p>
          <div className="flex flex-wrap gap-3">
            <a className={`${BTN} bg-leaf`} href="#/planner">
              Try the planner
            </a>
            <a className={`${BTN} border-[1.5px] border-white/40`} href="#/about">
              How it works
            </a>
          </div>
          <div className="mt-10 flex flex-wrap gap-8.5">
            {kpis.map(([value, label]) => (
              <div key={label}>
                <b className="block font-display text-[34px] font-extrabold">{value}</b>
                <span className="block max-w-[18ch] text-[13px] text-[#bdb6dc]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className={WRAP}>
        <div className="relative mx-auto -mt-11 max-w-288 rounded-2xl bg-white px-7 py-6.5 shadow-[0_12px_40px_rgba(28,18,54,.18)]">
          <h2 className="mb-4.5 text-lg font-bold">From past ridership to a service decision</h2>
          <div className="relative grid grid-cols-1 gap-y-5.5 min-[440px]:grid-cols-2 wide:grid-cols-4">
            <div className="metro-line absolute top-3.25 right-[12%] left-[12%] hidden h-1.5 rounded-[3px] wide:block" />
            {STOPS.map(([title, text], i) => (
              <div key={title} className="relative px-2 text-center">
                <i
                  className={`mx-auto -mt-0.75 mb-2.5 block size-8 rounded-full border-[6px] bg-white ${
                    i < 2 ? 'border-plum' : 'border-leaf'
                  }`}
                />
                <b className="block font-display text-base font-bold">{title}</b>
                <span className="text-[13px] text-mut">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`${WRAP} pt-14 pb-2`}>
        <h2 className="mb-1.5 text-3xl font-bold">Everything in one place</h2>
        <p className="mb-6.5 max-w-[60ch] text-mut">
          Choose what you want to do. Each tool uses the same source data and prediction service.
        </p>
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))' }}
        >
          {FEATURES.map((f) => (
            <a
              key={f.title}
              href={f.href}
              className="block rounded-[14px] border-[1.5px] border-transparent bg-white p-5.5 no-underline shadow-[0_1px_2px_rgba(28,18,54,.08)] transition duration-150 hover:-translate-y-0.5 hover:border-plum"
            >
              <div
                className={`mb-3 grid size-10 place-items-center rounded-full font-display text-[17px] font-extrabold text-white ${f.color}`}
              >
                {f.icon}
              </div>
              <h3 className="mb-1 text-[19px] font-bold">{f.title}</h3>
              <p className="text-sm text-mut">{f.text}</p>
              <span className="mt-3 block text-sm font-semibold text-plum">{f.cta}</span>
            </a>
          ))}
        </div>
      </div>

      <section className="mt-14 bg-white py-11">
        <div className={`${WRAP} grid gap-8.5 wide:grid-cols-2`}>
          <div>
            <h2 className="mb-2 text-[26px] font-bold">Four clear service levels</h2>
            <p className="mb-4 max-w-[60ch] text-mut">
              Levels are set per station from its own past ridership. When the upper end of the range crosses a higher
              level, the tool raises the advice one step and flags it.
            </p>
            <a className={`${BTN} bg-plum`} href="#/about">
              Read the method
            </a>
          </div>
          <div className="grid content-start gap-2">
            {LV.map((level, i) => (
              <div key={level} className="flex items-center gap-2.5 text-sm">
                <Pill level={level} className="min-w-21 text-center" />
                <span>{ACT[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
