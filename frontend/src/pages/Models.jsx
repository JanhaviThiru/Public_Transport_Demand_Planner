import { useMemo } from 'react'
import { BEST_ROW, Card, CardTitle, ChartBox, DataTable, Page, Tip } from '../components/ui'

const bar = (entries, color, options = {}) => ({
  type: 'bar',
  data: { labels: entries.map((x) => x[0]), datasets: [{ data: entries.map((x) => x[1]), backgroundColor: color }] },
  options: { plugins: { legend: { display: false } }, ...options },
})

export default function Models({ meta }) {
  const m = meta.metrics
  const r = m.recommendation

  const hourChart = useMemo(
    () => bar(Object.entries(m.mae_by_hour).map(([h, v]) => [h + 'h', v]), '#6a2c91'),
    [m],
  )
  const importanceChart = useMemo(
    () => bar(Object.entries(m.importance).slice(0, 8), '#1f9d57', { indexAxis: 'y' }),
    [m],
  )
  const comparisonChart = useMemo(
    () =>
      bar(
        meta.models
          .filter((name) => m.test[name])
          .map((name) => [name, Number(m.test[name].MAE.toFixed(1))]),
        '#6a2c91',
        { scales: { y: { beginAtZero: true, title: { display: true, text: 'MAE (riders)' } } } },
      ),
    [m, meta.models],
  )

  return (
    <Page
      title="Model results"
      sub="These held-out test metrics evaluate the trained models. The deployed Random Forest and XGBoost use the same trained trees, with profile-based lag fallbacks when records are missing."
    >
      <Card>
        <CardTitle>Model comparison</CardTitle>
        <Tip>
          Chronological split. Train {m.split.train[0]} to {m.split.train[1]}, validation to {m.split.val[1]}, test{' '}
          {m.split.test[0]} to {m.split.test[1]}.
        </Tip>
        <DataTable head={['Model', 'MAE', 'RMSE', 'sMAPE', 'Peak MAE', 'Off-peak MAE', 'vs baseline']}>
          {meta.models.map((name) => {
            const x = m.test[name]
            const best = name === meta.final
            return (
              <tr key={name} className={best ? BEST_ROW : ''}>
                <td>
                  {name}
                  {best && ' (selected)'}
                </td>
                <td>{x.MAE.toFixed(1)}</td>
                <td>{x.RMSE.toFixed(1)}</td>
                <td>{x.sMAPE.toFixed(1)}%</td>
                <td>{x.MAE_peak.toFixed(1)}</td>
                <td>{x.MAE_offpeak.toFixed(1)}</td>
                <td>{x.MAE_improvement_pct ? `-${x.MAE_improvement_pct.toFixed(1)}%` : '-'}</td>
              </tr>
            )
          })}
        </DataTable>
        <div className="mt-3 rounded-md border-l-4 border-leaf bg-[#eaf7f0] px-3 py-2 text-sm">
          <b>Recommendation check:</b> using the upper bound cut missed high-demand hours from{' '}
          {r.point_only_high_demand_under_pct.toFixed(1)}% to {r.high_demand_under_recommended_pct.toFixed(1)}%. Levels
          matched actual demand {r.agreement_pct.toFixed(0)}% of the time, and {r.within_one_level_pct.toFixed(0)}% were
          within one level.
        </div>
      </Card>

      <div className="mt-4.5 grid gap-4.5 wide:grid-cols-2">
        <Card>
          <CardTitle>Test MAE by model</CardTitle>
          <Tip>Lower mean absolute error indicates a more accurate model.</Tip>
          <ChartBox config={comparisonChart} />
        </Card>
        <Card>
          <CardTitle>Error by hour of day</CardTitle>
          <Tip>Mean absolute error in riders on the test period.</Tip>
          <ChartBox config={hourChart} />
        </Card>
        <Card>
          <CardTitle>What drives the prediction</CardTitle>
          <Tip>Feature importance of the selected model.</Tip>
          <ChartBox config={importanceChart} />
        </Card>
      </div>
    </Page>
  )
}
