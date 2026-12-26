import { DATASET_URL } from '../lib'
import { Card, CardTitle, Page } from '../components/ui'

const LIST = 'list-disc pl-4.5 [&>li]:my-1.5'

export default function About() {
  return (
    <Page title="About this tool" sub="What it does, how it works and what it cannot do.">
      <div className="grid gap-4.5 wide:grid-cols-2">
        <Card>
          <CardTitle>How it works</CardTitle>
          <ul className={LIST}>
            <li>
              <b>Target:</b> riders entering one station in the next hour.
            </li>
            <li>
              <b>Features:</b> hour, weekday, peak time, holiday, and ridership in the previous hours, days and week.
              Only information available at prediction time is used.
            </li>
            <li>
              <b>Range:</b> the prediction plus or minus a typical error measured on validation data, for similar
              demand levels. It is an empirical range, not a guarantee.
            </li>
            <li>
              <b>Recommendation:</b> each station's own 50th, 75th and 90th percentile of past hourly ridership
              separate the four levels. The upper bound can raise the level by one step.
            </li>
          </ul>
        </Card>
        <Card>
          <CardTitle>Limits to keep in mind</CardTitle>
          <ul className={LIST}>
            <li>Only 48 days of data, so weekly patterns are thinly sampled.</li>
            <li>The source has no records for 19 to 31 August 2025.</li>
            <li>No weather or traffic data. Only Independence Day is flagged as a holiday.</li>
            <li>Thresholds are percentile-based assumptions until real vehicle capacity figures are available.</li>
            <li>Dates outside the recorded data are scenarios based on typical hourly patterns.</li>
            <li>
              Historical baseline, Random Forest and XGBoost are available in the deployed app. The tree models are
              exported for lightweight inference; missing lag values fall back to the training-period profile. The
              displayed metrics are from a chronological held-out test period, not a guarantee of future accuracy.
            </li>
            <li>This is decision support. It advises, and operators decide.</li>
          </ul>
        </Card>
      </div>
      <Card className="mt-4.5">
        <CardTitle>Data</CardTitle>
        <p className="mt-1.5">
          Hourly station-wise ridership of the Namma Metro network operated by BMRCL, obtained through RTI and compiled
          by Vonter. Released under the Open Database License (ODbL-1.0). Some contents remain under BMRCL copyright.{' '}
          <a href={DATASET_URL} target="_blank" rel="noopener" className="font-semibold text-plum underline">
            View the dataset
          </a>
          .
        </p>
      </Card>
    </Page>
  )
}
