import { fmt } from '../lib'
import { BEST_ROW, Card, CardTitle, DataTable, Page, Pill, Tip } from '../components/ui'

export default function Evidence({ analysis }) {
  return (
    <Page title="Evidence" sub="Real hours from the test period, and how the advice changes if the settings change.">
      {!analysis ? (
        <Card>
          Run <code>python analysis.py</code> to generate this page.
        </Card>
      ) : (
        <>
          <Card>
            <CardTitle>Worked examples</CardTitle>
            <Tip>The last case is a failure, shown on purpose.</Tip>
            <DataTable head={['Case', 'Station, time', 'Predicted (range)', 'Actual', 'Recommended', 'Actual level']}>
              {analysis.examples.map((e) => (
                <tr key={e.case}>
                  <td>{e.case}</td>
                  <td>
                    {e.station}, {e.time.slice(5, 16)}
                  </td>
                  <td>
                    {fmt(e.pred)} ({fmt(e.low)} to {fmt(e.high)})
                  </td>
                  <td className={`font-semibold ${e.in_range ? 'text-leaf' : 'text-danger'}`}>{fmt(e.actual)}</td>
                  <td>
                    <Pill level={e.recommended} />
                    {e.monitor && ' monitor'}
                  </td>
                  <td>
                    <Pill level={e.actual_level} />
                  </td>
                </tr>
              ))}
            </DataTable>
          </Card>

          <Card className="mt-4.5">
            <CardTitle>How sensitive are the recommendations?</CardTitle>
            <Tip>
              Wider ranges miss fewer high-demand hours but agree with actual demand less often. The bold row is the
              setting the app uses.
            </Tip>
            <DataTable
              head={['Thresholds', 'Range quantile', 'Coverage', 'Avg width', 'Level agreement', 'High-demand missed']}
            >
              {analysis.sensitivity.map((r) => (
                <tr
                  key={`${r.thresholds}-${r.range_q}`}
                  className={r.thresholds === 'P50/P75/P90' && r.range_q === 0.8 ? BEST_ROW : ''}
                >
                  <td>{r.thresholds}</td>
                  <td>{r.range_q}</td>
                  <td>{r.coverage_pct.toFixed(1)}%</td>
                  <td>{fmt(r.avg_width)}</td>
                  <td>{r.agreement_pct.toFixed(1)}%</td>
                  <td>{r.high_demand_missed_pct.toFixed(1)}%</td>
                </tr>
              ))}
            </DataTable>
          </Card>
        </>
      )}
    </Page>
  )
}
