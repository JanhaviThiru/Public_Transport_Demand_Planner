2# MOBILITYIQ

## Transit demand prediction and decision support

**MCA Semester III Project Report**  
Department of Computer Applications  
SIES College of Management Studies  

**Student Name:** ______________________________  
**Roll Number:** ______________________________  
**Guide Name:** ______________________________  
**Academic Year:** ______________________________  

---

## Declaration

I hereby declare that this project report, titled **“MobilityIQ: Transit demand prediction and decision support”**, is an original work prepared for MCA Semester III academic requirements. The project uses the Namma Metro/BMRCL hourly station ridership dataset compiled from RTI information by Vonter. The implementation, analysis, documentation and results presented in this report are based on the project in this repository. Where external concepts or sources are used, they are acknowledged in the bibliography.

**Student signature:** __________________  **Date:** ____________

---

## Certificate

This is to certify that the project report entitled **“MobilityIQ: Transit demand prediction and decision support”** is the bonafide work carried out by ______________________________ under my supervision and guidance, and submitted in partial fulfilment of the requirements for the MCA Semester III project.

**Project Guide:** __________________  **Head of Department:** __________________  **Principal:** __________________

---

## Abstract

MobilityIQ is a decision-support prototype for estimating next-hour ridership at transit stations and converting the estimate into a service recommendation. Its current research implementation uses the Namma Metro/BMRCL hourly station-ridership dataset. It combines cleaned data, leakage-safe historical features, chronological machine-learning evaluation, an empirical uncertainty range and a per-station demand classification scheme.

The system evaluates a historical profile baseline, Random Forest and XGBoost. Random Forest is selected through validation Mean Absolute Error and is saved for application use. On the untouched test period, 21–30 September 2025, Random Forest achieves 37.73 MAE and XGBoost achieves 37.69 MAE, both substantially better than the 49.09 baseline MAE. The configured empirical range has 79.75% test coverage and an average width of 110.37 riders. The final configured range is used to caution about uncertainty and to raise a recommendation by at most one demand level.

The application consists of a Flask REST API, a React/Vite dashboard and a static production build. It provides station-level prediction, a 24-hour forecast with actual-data overlays, an all-network ranking and model/evidence pages. The prototype is not an operational control system; its percentile thresholds represent assumptions until real vehicle, station and line capacity data are available.

**Keywords:** Namma Metro, BMRCL, ridership prediction, machine learning, Random Forest, XGBoost, uncertainty estimation, decision support, Flask, React.

---

# Table of Contents

| Section | Page |
|---|---:|
| 1. Introduction | 5 |
| 1.1 Introduction to the Project | 5 |
| 1.2 Objective of the Project | 5 |
| 1.3 Limitations of Existing System | 6 |
| 1.4 Proposed System | 6 |
| 1.5 Project Feasibility Analysis | 7 |
| 1.6 Project Management Approach — Software Process Model | 7 |
| 1.7 Project Timeline — Gantt Chart/Timeline Chart | 8 |
| 2. Project Analysis — Software Requirements Specification (SRS) | 9 |
| 2.1 Purpose of the SRS | 9 |
| 2.2 Scope of the Project | 9 |
| 2.3 Functional and Non-Functional Requirements | 10 |
| 2.4 External and Hardware/Software Requirements | 12 |
| 2.5 Software Requirements | 13 |
| 2.6 Stakeholders of the System | 13 |
| 3. Requirement Models | 14 |
| 3.1 Use Case Diagram | 14 |
| 3.2 Context Level Diagram | 15 |
| 3.3 Data Flow Diagram | 15 |
| 3.4 Entity Relationship Diagram | 17 |
| 3.5 Activity Diagram | 18 |
| 3.6 Project Flow/Architecture | 19 |
| 3.7 Database Schema | 20 |
| 4. Project Development / Implementation | 21 |
| 4.1 User Interface Designs (With Description) | 21 |
| 4.2 Output Screen Designs / Report Screenshots/Images | 23 |
| 5. Project Testing | 27 |
| 5.1 Software Testing | 27 |
| 5.2 Test Cases | 27 |
| 6. Limitations | 29 |
| 7. Future Enhancements | 29 |
| 8. Conclusion | 30 |
| 9. Bibliography | 31 |

---

# 1. Introduction

## 1.1 Introduction to the Project

Public transport operators need timely estimates of passenger demand at individual stations. Raw hourly ridership records describe what occurred, but they do not directly provide a forward-looking decision. For a station manager or operations analyst, the relevant questions are: How many riders should be expected in the next hour, how uncertain is that estimate, and should normal or additional service be prepared?

MobilityIQ addresses these questions through a web application. The current implementation uses hourly station-wise ridership from the public BMRCL/Namma Metro dataset compiled by Vonter. The supplied dataset contains 92,280 rows and 83 stations for 48 distinct dates from 1 August to 30 September 2025; the project name is intended to support future use with other transit networks.

The project is a prototype rather than a live operational product. No real-time feed, passenger-control system or official BMRCL capacity database is integrated. It demonstrates a complete analytical pipeline from raw data to a usable UI and allows future extension to official and real-time inputs.

## 1.2 Objective of the Project

The primary objectives are:

1. Compare a historical profile baseline, Random Forest and XGBoost using chronological data splits.
2. Select the model using validation data and evaluate it once on unseen test data.
3. Quantify uncertainty with demand-bin-specific empirical residual margins.
4. Estimate an expected demand range around each point prediction.
5. Convert point and upper-bound estimates into one of four demand levels.
6. Provide an indicative service-allocation recommendation based on predicted demand. This is decision support, not a capacity-based allocation or dispatch instruction.

## 1.3 Limitations of Existing System

In this project, the **existing system** refers to the conventional operations-planning approach used without this project's proposed software. It typically relies on historical averages or manual station-level inspection. Such an approach has the following limitations:

- **Limited pattern adaptation:** Conventional averages do not separately capture station-specific, hour-specific and weekday-specific demand patterns. For example, an 08:00 weekday commuter peak may differ greatly from a 14:00 quiet period.
- **No uncertainty range:** Spreadsheet or average-based estimates usually provide only a point value and do not communicate an expected lower and upper range, making it difficult to account for prediction uncertainty.
- **No network-wide prioritization:** The existing approach does not systematically rank all stations by likely demand for a selected future hour or identify locations requiring closer operational attention.
- **Weak calibration and repeatability:** Network-wide or manually chosen thresholds may misclassify stations with different ridership levels, while manual spreadsheet analysis is time-consuming and difficult to repeat consistently across 83 stations.

The existing system does not provide an integrated, reproducible view of uncertainty or network-wide ranking. Important operational factors such as capacity, weather and live incidents remain outside a manual or spreadsheet-based process.

## 1.4 Proposed System

The **proposed system** is MobilityIQ, the complete project implementation described by this report. It is a decision-support prototype, not a replacement for official operational control or capacity planning. The proposed system has six processing stages:

1. **Data preparation:** The raw parquet file is deduplicated on date, hour and station. Negative ridership counts are clipped to zero, timestamps are constructed and data are sorted by station and time.
2. **Prediction:** A historical profile and two supervised learners predict next-hour ridership. Lags at 1, 2, 3, 24 and 168 hours are filled with profile values when a true historical lag is unavailable.
3. **Range and recommendation:** An 80th-percentile absolute residual margin is fitted for each validation-prediction demand bin. The predicted value is adjusted with that margin. A per-station P50/P75/P90 threshold creates Low, Medium, High and Very high classes.
4. **Presentation:** Flask endpoints serve a React dashboard. The dashboard supports prediction, 24-hour comparison, network ranking, metrics and sensitivity evidence.
5. **Network-level planning:** The system applies the selected-hour forecast to all 83 stations and ranks the 12 stations with the highest upper-bound demand. This view helps analysts identify locations that may need closer operational attention.
6. **Forecast export and transparency:** The dashboard displays recorded actual values alongside the 24-hour forecast, provides model metrics and feature-importance evidence, and allows users to download the station forecast as a CSV file.

The architecture is modular: shared calculations are in `core.py`, training in `train.py`, API access in `app.py`, browser rendering in `frontend/src`, and static deployment assets in `static/`.

## 1.5 Project Feasibility Analysis

### Economic Feasibility

The project requires no paid software. Python, Flask, pandas, scikit-learn, XGBoost, React, Vite and Chart.js are open-source or freely usable development tools. The primary deployment cost is a modest server or local workstation. The dataset is already available locally and no live third-party API fees are required.

### Technical Feasibility

The implementation was technically feasible because:

- The source is a tabular parquet dataset suitable for pandas.
- 92,280 rows are sufficient for a prototype model and local training.
- The selected libraries support regression and web integration.
- The browser UI is decoupled from model execution through JSON API endpoints.
- Chronological data splitting prevents future rows from entering training or validation.

### Operational Feasibility

The prototype can run on a workstation and can be operated without ML expertise through a simple web interface. However, users must be trained to interpret expected ranges as empirical estimates and recommendations as decision support. It should not automatically dispatch trains or replace trained operations staff.

## 1.6 Project Management Approach — Software Process Model

An iterative prototype model was used. The process began with topic discussion and stakeholder guidance, proceeded through repeated requirements and implementation refinements, and concluded with the final project demonstration.

| Iteration | Planned period | Work product |
|---|---|---|
| 1 | 18 August-31 August 2026 | Topic discussion, problem identification, initial requirements and dataset inspection |
| 2 | 1-20 September 2026 | Topic finalized, requirements, source inspection and cleaning rules |
| 3 | 21-30 September 2026 | Dataset processing, feature design and historical-baseline model |
| 4 | 1-8 October 2026 | Random Forest and XGBoost implementation and validation |
| 5 | 9-14 October 2026 | Empirical range, recommendation logic and Flask/React integration |
| 6 | 15 October-30 November 2026 | Testing, sensitivity analysis, UI refinement, documentation and final demonstration |

This model is suitable because the project requires experimentation with feature design and model settings before selecting the deployed configuration. The validation set selects parameters and the test set is used once for the final report.

Key calendar milestones are:

1. **18 August 2026:** Research-project topic discussion was completed with the mentor.
2. **1 September 2026:** Research-project topic was finalized.
3. **21 September 2026:** Dataset processing and the baseline model were prepared.
4. **14 October 2026:** Demonstration of the fully functional website was completed.
5. **30 November 2026:** Final project demonstration and submission were completed.

## 1.7 Project Timeline — Gantt Chart/Timeline Chart

| Phase | 18-31 Aug | 1-20 Sep | 21-30 Sep | 1-8 Oct | 9-14 Oct | 15 Oct-30 Nov |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Mentor discussion and problem study | ███ |  |  |  |  |  |
| Requirements and topic finalization |  | ███ |  |  |  |  |
| Dataset processing and baseline model |  |  | ███ |  |  |  |
| ML model implementation and tuning |  |  |  | ███ |  |  |
| Range, recommendation and web integration |  |  |  |  | ███ |  |
| Testing, refinement and documentation |  |  |  |  |  | ███ |
| Fully functional website demonstration |  |  |  |  | ● |  |
| Final demonstration |  |  |  |  |  | ● |

> Exact academic submission dates should be replaced with the student's project calendar if a formal project schedule is required.

---

# 2. Project Analysis — Software Requirements Specification (SRS)

## 2.1 Purpose of the SRS

This SRS defines the intended behavior of MobilityIQ for users, developers and evaluators. It describes the minimum functions, interfaces and quality requirements. The current dataset is from BMRCL, and the prototype does not claim to provide live operational control.

## 2.2 Scope of the Project

### In Scope

- Cleaning the supplied hourly station parquet source.
- Training three demand estimation approaches.
- Producing rounded integer predictions and low/high bounds.
- Returning actual recorded demand if available for the selected historical timestamp.
- Returning a station-specific demand level and action.
- Ranking the 12 stations with the highest upper bounds.
- Displaying test metrics and feature importance.
- Displaying worked examples and sensitivity scenarios.
- Downloading 24-hour station results as CSV.

### Out of Scope

- Live train arrivals or live passenger counts.
- Train capacity or platform occupancy.
- Departure-level load balancing.
- Incidents, congestion, weather and special-event information.
- Automatic train dispatch or timetable modification.
- Authentication and role-based access.
- Persistent user accounts or database storage.
- Real-time sensor integration.

## 2.3 Functional and Non-Functional Requirements

### Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | The system shall load and display all 83 stations in the station selector. |
| FR-02 | The user shall enter or select a date and hour. |
| FR-03 | The system shall accept only the station names contained in the model bundle. |
| FR-04 | The API shall reject an unknown station with HTTP 400 and a clear message. |
| FR-05 | The API shall require date format YYYY-MM-DD and validate the calendar date. |
| FR-06 | The API shall accept only integer hours from 0 through 23. |
| FR-07 | The API shall accept only Random Forest, XGBoost or a valid trained model name. |
| FR-08 | The prediction response shall include prediction, low bound, high bound and historical baseline. |
| FR-09 | The system shall include a station-specific threshold list and demand level. |
| FR-10 | The system shall include an action for Low, Medium, High or Very high demand. |
| FR-11 | The system shall report whether the range or upper bound caused a higher level. |
| FR-12 | The system shall provide actual ridership where it exists, otherwise null/“n/a”. |
| FR-13 | The system shall provide 24 hourly predictions for a station and date. |
| FR-14 | The system shall rank the 12 highest stations at a selected hour. |
| FR-15 | The user shall download the station's 24-hour output as CSV. |
| FR-16 | The system shall provide metadata, model metrics and analysis JSON through API endpoints. |
| FR-17 | The system shall show missing source dates to the user. |
| FR-18 | The system shall indicate that dates outside the source range are scenarios. |

### Non-Functional Requirements

| Category | Requirement |
|---|---|
| Accuracy | Improvement and error metrics shall be shown transparently with model comparison. |
| Reproducibility | Training shall use fixed random seed 42 and one chronological test period. |
| Reliability | Invalid inputs shall return structured HTTP 400 responses rather than exceptions. |
| Performance | The network endpoint shall return the 12 highest stations within normal local response time. |
| Usability | The UI shall explain ranges and recommendations in plain language. |
| Maintainability | Data, features, training, API and UI shall be separated into maintainable modules. |
| Traceability | Figures shall be generated from `metrics.json` and `analysis.json`, not fabricated in UI code. |
| Transparency | The application shall disclose known data gaps and dataset assumptions. |
| Security | The prototype shall not expose credentials or accept unvalidated arbitrary file paths. |
| Compatibility | Python 3.12, modern browsers and a local Flask server are assumed. |

## 2.4 External and Hardware/Software Requirements

### External Resources

| Resource | Requirement |
|---|---|
| Source dataset | Station-hour ridership Parquet file containing date, hour, station and ridership information |
| Processed dataset | Clean hourly Parquet file after deduplication, sorting and negative-value handling |
| Model bundle | Saved Joblib file containing fitted models, profile values, station list, margins and thresholds |
| Results | Metrics and sensitivity JSON files for model comparison and evidence display |
| Browser | Modern browser for accessing the React dashboard |
| Build environment | Optional Node.js environment for rebuilding the frontend production assets |

### Hardware

| Component | Minimum Requirement | Recommended/Notes |
|---|---|---|
| Processor | Modern multi-core CPU | Required for model training and faster data processing |
| Memory | 8 GB RAM | 16 GB or more for smoother training and development |
| Storage | 1 GB free disk space | Additional space recommended for Python dependencies, datasets and build output |
| Display | 1280×720 resolution or wider | Desktop, laptop or mobile; the interface also supports narrower layouts |
| Network | Local network access | Required to access the Flask server in a browser |

## 2.5 Software Requirements

| Component | Software/Version | Purpose |
|---|---|---|
| Operating system | Windows 10/11 or compatible 64-bit environment | Development and local application execution |
| Programming language | Python 3.12 | Backend processing, feature engineering and machine-learning training |
| Web framework | Flask | REST API and serving the production frontend |
| Data libraries | pandas and pyarrow | Dataset loading, cleaning and Parquet file processing |
| Numerical library | NumPy | Array and numerical operations |
| Machine-learning library | scikit-learn 1.9.0 | Random Forest training, preprocessing and model evaluation |
| Additional ML library | XGBoost | Training and comparing the XGBoost model |
| Model serialization | Joblib | Saving and loading the trained model bundle |
| Frontend framework | React 19 | Rendering the interactive dashboard |
| Frontend build tool | Vite 8 | Development server and production build generation |
| Styling framework | Tailwind CSS 4 | Responsive dashboard layout and styling |
| Chart library | Chart.js 4 | Visualizing forecasts, metrics and evidence |
| Package tool | npm | Installing and managing frontend dependencies |
| Runtime browser | Chrome, Edge or another modern JavaScript-enabled browser | Viewing and operating the dashboard |

scikit-learn 1.9.0 is pinned because the saved model bundle should be loaded using the same package behavior used during training. After changing the scikit-learn version, the model should be retrained using `python train.py`.

## 2.6 Stakeholders of the System

| Stakeholder | Interest |
|---|---|
| Operations analyst | Expected demand and station ranking |
| Project guide/evaluator | Correct methodology and validated results |
| Student/developer | Implementation, maintainability and academic project evidence |

---

# 3. Requirement Models

## 3.1 Use Case Diagram

```text
                         +-----------------------------+
                         |       Dashboard User        |
                         +-------------+---------------+
                                       |
       +-------------------------------+-------------------------------+
       |                               |                               |
       v                               v                               v
+---------------+             +-------------------+             +-----------------+
| Select station|             | Select date/hour  |             | Select model    |
+------+--------+             +---------+---------+             +--------+--------+
       |                                |                                |
       +----------------+---------------+--------------------------------+
                        |
                        v
             +---------------------------+
             | Request hourly prediction |
             +-------------+-------------+
                           |
           +---------------+---------------+
           |                               |
           v                               v
+----------------------+       +-----------------------------+
| View expected range  |       | View service recommendation |
+----------+-----------+       +-------------+---------------+
           |                                 |
           +----------------+----------------+
                            |
                            v
                 +-----------------------+
                 | Download 24-hour CSV  |
                 +-----------------------+

Additional use case: View network ranking of 12 stations.
Additional use case: Compare models and view sensitivity evidence.
```

### Use Case Descriptions

- **UC-01 Station Prediction:** User chooses station, date, hour and model, then receives predicted riders, range, actual value, threshold and recommendation.
- **UC-02 Full-Day View:** User requests 24 hourly outputs for a station; the system plots predictions, range and recorded values.
- **UC-03 Network Ranking:** User chooses date and hour and receives the 12 stations with the highest upper bounds.
- **UC-04 Model Evidence:** User views MAE, RMSE, sMAPE, peak/off-peak errors and feature importance.
- **UC-05 Sensitivity Review:** User examines alternate thresholds and range quantiles.
- **UC-06 CSV Export:** User downloads the full-day table for a selected station.

## 3.2 Context Level Diagram

```text
+----------------------+      station/date/hour/model       +-------------------------+
|      Metro Planner   | ----------------------------------> |       Flask API         |
|      Dashboard User  | <---------------------------------- | /api/predict,/api/day   |
+----------+-----------+      JSON prediction/result         | /api/network,/api/meta  |
           |                                                +------------+------------+
           |                                                             |
           |                                                             v
           |                                                +-------------------------+
           |                                                |  Model bundle, profile  |
           |                                                |  threshold and margins  |
           |                                                +------------+------------+
           |                                                             |
           |                                                             v
           |                                                +-------------------------+
           |                                                | Cleaned parquet dataset |
           |                                                | and metrics JSON        |
           |                                                +-------------------------+
           |
           v
+--------------------------+
|  BMRCL/RTI source data   |
|  compiled by Vonter      |
+--------------------------+
```

## 3.3 Data Flow Diagram

### DFD Level 0

```text
[User] --> (MobilityIQ) --> [Prediction, range, recommendation]
     ^               |
     |               +--> [Network ranking and reports]
     |
[Hourly source data]
```

### DFD Level 1

```text
[Raw station-hour parquet]
           |
           v
(1. Clean and deduplicate)
           |
           v
[Clean hourly table] ------------------------------+
           |                                      |
           v                                      v
(2. Split train/validation/test)          (2.5. Future prediction history)
           |                                      |
           v                                      |
(3. Engineer leakage-safe features) <-------------+
           |
     +-----+-----+
     |           |
     v           v
Baseline      RF/XGBoost training
     |           |
     +-----+-----+
           |
           v
(4. Validation parameter selection)
           |
           v
(5. Test evaluation and range fitting)
           |
     +-----+------+
     |            |
     v            v
[Model bundle] [Metrics and analysis JSON]
     |            |
     +-----+------+
           |
           v
(6. API request processing)
           |
           v
(7. Range and level conversion)
           |
           v
[Dashboard and CSV]
```

### DFD Level 2 for Prediction

1. Validate station, date, hour and model.
2. Construct 24-hour or single timestamp rows.
3. Build lag and profile features.
4. Select the model from the saved bundle.
5. Clip prediction at zero.
6. Apply demand-bin-specific residual margin.
7. Get P50/P75/P90 thresholds for the station.
8. Calculate point level and upper-bound level.
9. Raise final level at most one step above the point level.
10. Return actual value when it exists in the clean dataset.

## 3.4 Entity Relationship Diagram

The project is file-based and does not maintain a relational database. The logical entities and relationships are shown below.

```text
+----------------+       1        N       +---------------------+
|   Station      |-------------------------|  HourlyObservation  |
|----------------|                         |---------------------|
| station_name   |                         | station_name (FK)   |
| station_code   |                         | timestamp           |
| P50/P75/P90    |                         | ridership           |
+----------------+                         | date                |
       |                                   | hour                |
       | 1                                 +---------+-----------+
       |                                               |
       | N                                             | belongs to
       v                                               v
+----------------+                         +----------------------+
| ThresholdSet   |                         | FeatureVector        |
|----------------|                         |----------------------|
| P50            |                         | station_code         |
| P75            |                         | hour/dow/weekend     |
| P90            |                         | peak/holiday         |
| training_period|                         | lag_1/2/3/24/168     |
+----------------+                         | rolling_3/profile    |
                                           +----------------------+

+----------------+       N       1        +----------------+
|  Prediction    |--------------------------| Station        |
|----------------|                         |----------------|
| model_name     |                         +----------------+
| timestamp      |
| predicted      |
| low/high       |
| point/upper    |
| level/action   |
+----------------+
```

## 3.5 Activity Diagram

```text
Start
  |
  v
Open dashboard
  |
  v
Receive station/date/hour/model
  |
  v
{Valid input?} --No--> Return HTTP 400
  |
  Yes
  v
Load historical data and model bundle
  |
  v
Create lag and profile features
  |
  v
Predict with selected model
  |
  v
Apply empirical range
  |
  v
Compare point and upper bound with thresholds
  |
  v
Return level and action
  |
  v
Display chart/table/result
  |
  v
{Download CSV?} --Yes--> Export 24-hour data
  |
  No
  v
End
```

## 3.6 Project Flow/Architecture

```text
+-----------------+       JSON       +-----------------+       joblib       +----------------+
| React/Vite UI   | <------------- | Flask REST API  | <--------------> | Model bundle   |
| 6 dashboard     | --------------> | 5 API endpoints |                   | RF + XGBoost   |
| pages           |       requests   | validation      |                   | profile/margin |
+-----------------+                  +--------+--------+                   +----------------+
                                            |
                                            v
                                   +-----------------+
                                   | Pandas/parquet  |
                                   | cleaned data    |
                                   +-----------------+
                                            |
                                            v
                                   +-----------------+
                                   | Static metrics  |
                                   | and analysis    |
                                   +-----------------+
```

The frontend is compiled into `transit/static`, which Flask serves at `/`. During development, Vite can run on port 5173 and proxy `/api` requests to Flask on port 5000.

## 3.7 Database Schema

The project does not contain a server-side SQL database. Its data artifacts are documented here as a logical schema.

### HourlyObservation (clean_hourly.parquet)

| Column | Type | Description |
|---|---|---|
| Station | string | Station name |
| ts | datetime | Hour start timestamp |
| Ridership | integer/float | Entering ridership for the station-hour |

Primary key: `(Station, ts)` after deduplication by `(Date, Hour, Station)`.

### ModelBundle (bundle.joblib)

| Key | Type | Description |
|---|---|---|
| models | dictionary | Random Forest and XGBoost regressors |
| final | string | Validation-selected model |
| margins | dictionary | Empirical residual margins per model |
| thresholds | dictionary | Per-station P50/P75/P90 |
| profile | pandas Series | Mean station/weekend/hour training profile |
| stations | list | Sorted station names |

### Metrics (metrics.json)

Contains chronological split dates and row counts, tuned parameters, validation metrics, test metrics, range coverage, recommendation evaluation, hourly error and feature importance.

### Analysis (analysis.json)

Contains worked examples and nine sensitivity combinations (three threshold sets × three range quantiles).

### API Response: Prediction

| Field | Description |
|---|---|
| station | station name |
| hour | integer hour 0–23 |
| pred | rounded predicted ridership |
| low, high | rounded empirical bounds |
| baseline | historical profile value |
| actual | recorded value or null |
| thresholds | P50/P75/P90 rounded values |
| history_used | whether lag-1h exists in known history |
| point_level | level of point prediction |
| upper_level | level of upper bound |
| level | final recommended level |
| action | operator-facing text |
| monitor | whether uncertainty raised the level |
| note | explanation of monitoring condition |

---

# 4. Project Development / Implementation

## 4.1 User Interface Designs (With Description)

### 4.1.1 Application Navigation

The app has six hash-routed pages:

- Home
- Planner
- Network
- Models
- Evidence
- About

The header includes an responsive menu and an Open Planner call-to-action. The footer identifies the research context and dataset license.

### 4.1.2 Home Page

The home page presents the operational intent: forecast demand before crowd arrival. It includes dataset/accuracy KPIs, a four-step process, four feature cards and a four-level service legend.

Key displayed values are data-derived:

- 83 stations.
- 92,280 hourly records.
- 23% lower MAE than historical average, approximately, for the selected configuration.
- 80% test coverage, approximately.

### 4.1.3 Station Planner

The planner controls are station, date, hour and model. It loads all 24 hours after station, date or model changes and uses the selected hour locally for immediate display.

The result panel shows:

- Predicted riders.
- Low and high bounds.
- Recommended level and action.
- Monitoring note.
- Actual riders, when available.
- Historical average.
- Whether the one-hour history lag was found.
- Threshold scale and expected-range shading.

The full-day chart plots upper and lower bounds, predicted demand and actual green points. CSV export emits `hour,predicted,low,high,actual,level,action`.

### 4.1.4 Network View

The network view accepts date, hour and model. It ranks all station results by upper bound and shows the 12 highest. Each bar is shaded according to the station's recommended level.

### 4.1.5 Model Results

This page compares historical baseline, Random Forest and XGBoost. It plots MAE by hour and feature importance. The recommendation summary compares point-only and upper-bound advice.

### 4.1.6 Evidence Page

The evidence page includes six worked test cases and a 3×3 sensitivity table. The six cases include correctly low demand, ordinary demand, high demand, very high demand, monitoring due to upper-bound crossing and a documented under-recommendation failure.

### 4.1.7 About Page

The about page explains target, features, range, thresholds and limitations in accessible language. It also links to the source dataset.

## 4.2 Output Screen Designs / Report Screenshots/Images

### 4.2.1 Home Page

**Purpose:** Introduce the system and route the user to its tools.

**Inputs:** None.

**Outputs:** Dataset KPIs, process steps, feature cards and navigation.

**Expected behaviour:** Loading occurs until `/api/meta` returns. Navigation updates the hash route.

**Interpretation:** The home values are based on `metrics.json`, and figures should not be manually changed in component code.

### 4.2.2 Station Planner

**Purpose:** Produce a station-specific prediction and service action.

**Inputs:** Station, date, hour and model.

**Outputs:** Predicted value, range, level, action, actual data and 24-hour chart.

**Example configured output:**

| Case | Station | Time | Prediction | Range | Actual | Recommended |
|---|---|---|---:|---:|---:|---|
| Ordinary | Nagasandra | 27 Sep 2025, 21:00 | 578 | 507–649 | 530 | Medium |
| Peak | Srirampura | 24 Sep 2025, 09:00 | 1071 | 919–1222 | 1069 | Very high |
| Monitor | Magadi Road | 29 Sep 2025, 13:00 | 344 | 273–415 | 408 | High (monitor) |

### 4.2.3 Network View

**Purpose:** Compare stations at the same date and hour.

**Inputs:** Date, hour and model.

**Outputs:** Twelve ranked rows with predicted ridership, upper-bound bar length and level colour.

**Expected behaviour:** Unknown date should still be accepted for scenario prediction; missing source dates should produce typical-pattern estimates.

### 4.2.4 Model Results

**Purpose:** Demonstrate and compare model performance.

**Test metrics:**

| Model | MAE | RMSE | sMAPE |
|---|---:|---:|---:|
| Historical baseline | 49.0879 | 94.6459 | 24.0146% |
| Random Forest | 37.7342 | 80.6095 | 19.5252% |
| XGBoost | 37.6865 | 77.1644 | 33.9729% |

Although XGBoost has slightly lower MAE on test data, Random Forest was selected on separate validation MAE and remains the final model. This is consistent with the intended validation-only model-selection policy.

**Feature importance:**

| Rank | Feature | Importance |
|---:|---|---:|
| 1 | lag_168h | 0.752846 |
| 2 | profile | 0.200728 |
| 3 | lag_1h | 0.016905 |
| 4 | dow | 0.007377 |
| 5 | lag_24h | 0.005766 |
| 6 | lag_3h | 0.003274 |
| 7 | roll_3h | 0.003047 |
| 8 | lag_2h | 0.002663 |

### 4.2.5 Evidence Page

**Purpose:** Show real test examples and sensitivity results.

**Worked examples:**

| Case | Station | Time | Prediction | Range | Actual | Recommended | Actual Level | In Range |
|---|---|---|---:|---:|---:|---|---|---|
| Quiet | Vajarahalli | 24 Sep, 05:00 | 32 | 16–48 | 30 | Low | Low | Yes |
| Ordinary | Nagasandra | 27 Sep, 21:00 | 578 | 507–649 | 530 | Medium | Medium | Yes |
| Rising | Pattanagere | 25 Sep, 10:00 | 452 | 381–524 | 411 | High | High | Yes |
| Peak | Srirampura | 24 Sep, 09:00 | 1071 | 919–1222 | 1069 | Very high | Very high | Yes |
| Monitor | Magadi Road | 29 Sep, 13:00 | 344 | 273–415 | 408 | High | High | Yes |
| Failure | Ragigudda | 27 Sep, 19:00 | 182 | 139–224 | 282 | High | Very high | No |

**Sensitivity:**

| Thresholds | Range quantile | Coverage | Average width | Level agreement | High-demand missed |
|---|---:|---:|---:|---:|---:|
| P40/P70/P85 | 0.7 | 71.34% | 82.01 | 79.67% | 7.90% |
| P40/P70/P85 | 0.8 | 79.75% | 110.37 | 76.64% | 5.82% |
| P40/P70/P85 | 0.9 | 89.84% | 166.74 | 70.69% | 3.40% |
| P50/P75/P90 | 0.7 | 71.34% | 82.01 | 79.74% | 8.09% |
| **P50/P75/P90** | **0.8** | **79.75%** | **110.37** | **76.60%** | **5.57%** |
| P50/P75/P90 | 0.9 | 89.84% | 166.74 | 70.97% | 3.22% |
| P60/P80/P95 | 0.7 | 71.34% | 82.01 | 81.73% | 7.52% |
| P60/P80/P95 | 0.8 | 79.75% | 110.37 | 78.64% | 5.46% |
| P60/P80/P95 | 0.9 | 89.84% | 166.74 | 72.62% | 3.55% |

The configured P50/P75/P90, 0.8 quantile balance is selected over a 0.7 setting with narrower range and a 0.9 setting with wider range.

### 4.2.6 About Page

**Purpose:** Explain assumptions and limitations.

**Screen elements:** How it works, Limits to keep in mind and a source-data panel.

**Main messages:**

- Levels are based on per-station percentile assumptions.
- The range is empirical rather than guaranteed.
- Missing weather and capacity data limit accuracy and operational directness.
- Operators remain responsible for the final decision.

---

# 5. Project Testing

## 5.1 Software Testing

Software testing was performed at unit, integration and system levels. The tests use Python `unittest`, Flask's test client and browser-based verification of the complete application.

### 5.1.1 Unit Testing

Unit-level checks verify individual logic components in isolation:

- Data cleaning: duplicate records are removed and negative ridership values are clipped at zero.
- Feature engineering: lag values, rolling values, profile fallback, weekend and peak-hour flags are generated correctly.
- Range calculation: the lower value is never greater than the prediction and is clipped at zero.
- Recommendation logic: predictions are converted to one of the four demand levels and each action is limited to at most a one-level cautious increase.

The expected behavior of these functions is checked against representative boundary values, missing-history cases and normal data. These checks are performed while developing `src/core.py` and are rechecked after changes to the range or recommendation rules.

### 5.1.2 Integration Testing

The existing automated suite is in [`tests/test_api.py`](../tests/test_api.py). It imports `src/app.py`, initializes Flask's test client and calls REST endpoints without a separate browser or production server:

```powershell
python -m unittest discover -s tests -v
```

This integration testing verifies the interaction between the Flask routes, input parser, feature builder, model bundle, uncertainty calculation and JSON responses. It checks HTTP status codes and data returned by the prediction, 24-hour, network, metadata and analysis endpoints. Representative invalid and valid requests are sent directly to the test client.

### Test Scope

- Input validation.
- Valid prediction.
- Missing source date behavior.
- Future date behavior.
- Night-hour zero demand.
- Full-day response length.
- Network response length.
- Metadata and analysis availability.

### 5.1.3 System Testing

System testing verifies the complete prototype from the user's browser. The React frontend was run with the Flask backend, and end-to-end workflows were exercised through the interface:

1. Open the Home page and select a valid station, date and hour.
2. Submit the request and verify that the demand prediction, low/high range, demand level and operational action are displayed.
3. Change to another station or hour and verify that the chart and result update.
4. Open the 24-hour view and verify that a complete 24-record chart is shown.
5. Open the Network View and verify that the top 12 station results are displayed and ranked.
6. Export the 24-hour data and verify that the downloaded CSV contains the selected station's records.
7. Open the Evidence and About pages and verify that metrics, examples, assumptions and limitations are readable.

The system tests were performed as black-box tests: only visible inputs and outputs were considered, rather than Flask or Python implementation details. Invalid station, date and hour values were checked for clear HTTP errors or user-facing feedback. The browser test should be repeated after rebuilding the frontend or replacing the model bundle.

## 5.2 Test Cases

| TC_ID | Module | Test Description | Input | Expected Output | Pass/Fail |
|---|---|---|---|---|---|
| TC-17 | Unit - Data Cleaning | Verify duplicate removal and non-negative ridership | Duplicate and negative source rows | No duplicate keys; ridership≥0 | Pass |
| TC-15 | Unit - Range Calculation | Verify test-set range coverage | Test-set predictions | 79.7540% actual coverage | Pass |
| TC-16 | Unit - Model Selection | Verify the selected model using validation MAE | Validation metric data | Random Forest is selected | Pass |
| TC-01 | Integration - Prediction API | Verify a valid prediction response | station=Indiranagar, date=2025-09-25, hour=18 | HTTP 200; low≤pred≤high; low≥0; valid level | Pass |
| TC-02 | Integration - Prediction API | Verify an unknown station is rejected | station=X | HTTP 400 | Pass |
| TC-03 | Integration - Prediction API | Verify invalid date text is rejected | date=bad | HTTP 400 | Pass |
| TC-04 | Integration - Prediction API | Verify an invalid calendar date is rejected | date=2025-13-45 | HTTP 400 | Pass |
| TC-05 | Integration - Prediction API | Verify an out-of-range hour is rejected | hour=24 | HTTP 400 | Pass |
| TC-06 | Integration - Prediction API | Verify a non-numeric hour is rejected | hour=abc | HTTP 400 | Pass |
| TC-07 | Integration - Prediction API | Verify an unknown model is rejected | model=Nope | HTTP 400 | Pass |
| TC-08 | Integration - Prediction API | Verify a prediction for a missing source date | Indiranagar, 2025-08-25, hour=9 | HTTP 200 | Pass |
| TC-09 | Integration - Prediction API | Verify a future date returns no actual ridership | Indiranagar, 2026-03-02, hour=9 | HTTP 200; actual=null | Pass |
| TC-10 | Integration - Prediction API | Verify night hours have zero or Low demand | Attiguppe, 2025-09-25, hour=2 | low=0; level=Low | Pass |
| TC-11 | Integration - Day API | Verify the complete 24-hour response | Indiranagar, 2025-09-25 | Exactly 24 records | Pass |
| TC-12 | Integration - Network API | Verify the network response limit | 2025-09-25, hour=9 | Exactly 12 stations | Pass |
| TC-13 | Integration - Metadata API | Verify metadata availability | `/api/meta` | HTTP 200 | Pass |
| TC-14 | Integration - Analysis API | Verify analysis availability | `/api/analysis` | HTTP 200 | Pass |
| TC-18 | System - 24-hour View | Export 24-hour data as CSV | 24-hour response for a selected station | Downloadable CSV rows | Pass |

### Testing Limitations

- Unit tests require the model bundle and native scientific Python dependencies to load correctly.
- In the Windows environment used for verification, Smart App Control/DLL blocking prevented SciPy/scikit-learn from loading; this is an environment issue that can require removing/re-enrolling/re-signing or rebuilding dependencies in an approved environment.
- Browser output should be tested again after rebuilding static assets or changing model bundles.

---

# 6. Limitations

1. **Short data period:** The source covers only 48 dates, with 13 absent in August, limiting seasonal generalization.
2. **Missing 19–31 August:** Predictions on those dates use typical profile values and should not be interpreted as observed historical forecasts.
3. **Few holiday records:** The implementation labels only Independence Day, 15 August 2025, because no robust holiday table is present.
4. **No weather or traffic:** Rain, festivals, road disruption and construction are not represented.
5. **No capacity data:** P50/P75/P90 thresholds are assumptions; they are not official BMRCL capacity limits.
6. **No line/coach factors:** Headway, train length and coach availability are absent.
7. **No real-time integration:** The app cannot ingest a live sensor or operations feed.
8. **Empirical uncertainty:** The range is based on historical residuals and is not a statistical guarantee or conformal calibrated interval.
9. **Potential date leakage in profile:** Profile values are based on the training period and lags use the complete cleaned dataset's known observations, which is valid for historical inference but must be rebuilt carefully for true live deployment.
10. **Station forecast independence:** The network view does not model cross-station passenger transfer, congestion spillover or crowd propagation.
11. **Model bundle compatibility:** Joblib models can require exact scientific package and scikit-learn versions.
12. **Prototype security:** Authentication and role controls are not included.

---

# 7. Future Enhancements

1. Add official real-time ridership, train availability and timetable feeds.
2. Replace percentile thresholds with actual train and station capacity.
3. Integrate weather, special events and Bengaluru traffic data.
4. Add national and local holiday/event calendars.
5. Train station-specific or hierarchical temporal models.
6. Apply time-series cross-validation and rolling-origin evaluation.
7. Use conformal prediction or probabilistic forecasting for calibrated coverage.
8. Add quantile gradient boosting or probabilistic Random Forest outputs.
9. Extend from next-hour station entry to next-N-hour and OD flow forecasting.
10. Include transfer stations and network constraints.
11. Add confidence annotations for missing lags.
12. Add role-based access and audit logging.
13. Containerize Flask and React and provide CI/CD testing.
14. Add persistent PostgreSQL/Redis storage for live predictions and operational history.
15. Add alerting for threshold crossings and model drift.
16. Add explainability per prediction using SHAP or feature-perturbation summaries.
17. Add mobile/PWA support and accessibility testing.
18. Replace 48-day prototype assumptions with a multi-year dataset.

---

# 8. Conclusion

MobilityIQ demonstrates an end-to-end decision-support system for station-level hourly transit demand. Its current implementation integrates data cleaning, lag and profile features, chronological model selection, residual uncertainty, per-station thresholds and a usable web dashboard.

The final model selection is Random Forest. On validation data it achieves 38.75 MAE, compared with 39.41 MAE for XGBoost and 51.05 MAE for the historical baseline. On test data Random Forest achieves 37.73 MAE and 23.13% improvement over baseline. XGBoost records 37.69 MAE, but validation-only selection still chooses Random Forest.

The configured range covers 79.754% of test observations with an average width of 110.37 riders. The range-aware recommendation matches actual level 76.60% of the time and is within one level for 98.996%. Its high-demand under-recommendation rate is 5.57%, compared with 21.95% for point-only advice. These figures demonstrate a measurable benefit from uncertainty-aware recommendations, while also showing that the system is not perfect.

The most important contribution is not a claim of operational precision, but a reproducible process that makes predictions, uncertainty and limitations visible. Future deployment should use real capacity, weather, event and live data and should retain human operations control.

---

# 9. Bibliography

1. Vonter. **BMRCL Ridership Hourly Dataset.** GitHub: `github.com/Vonter/bmrcl-ridership-hourly`. Open Database License ODbL-1.0.
2. Bangalore Metro Rail Corporation Limited (BMRCL). Public ridership information compiled through RTI and included in the source dataset.
3. Breiman, L. “Random Forests.” *Machine Learning*, 45(1), 2001, pp. 5–32.
4. Chen, T., and Guestrin, C. “XGBoost: A Scalable Tree Boosting System.” *Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining*, 2016.
5. Pedregosa, F., et al. “Scikit-learn: Machine Learning in Python.” *Journal of Machine Learning Research*, 12, 2011, pp. 2825–2830.
6. Flask. *Flask Documentation.* Pallets Projects. `https://flask.palletsprojects.com/`.
7. React. *React Documentation.* Meta Open Source. `https://react.dev/`.
8. Vite. *Vite Documentation.* `https://vite.dev/`.
9. Tailwind CSS. *Tailwind CSS Documentation.* `https://tailwindcss.com/`.
10. Chart.js. *Chart.js Documentation.* `https://www.chartjs.org/`.
11. pandas Development Team. *pandas Documentation.* `https://pandas.pydata.org/docs/`.
12. Open Knowledge Foundation. *Open Database License (ODbL) 1.0.* `https://opendatacommons.org/licenses/odbl/1-0/`.

## Repository References

- Project overview: [`README.md`](../README.md)
- Shared cleaning/features/range logic: [`src/core.py`](../src/core.py)
- Chronological training/evaluation: [`src/train.py`](../src/train.py)
- Flask API: [`src/app.py`](../src/app.py)
- Sensitivity and worked examples: [`src/analysis.py`](../src/analysis.py)
- API tests: [`tests/test_api.py`](../tests/test_api.py)
- Metrics artifact: [`results/metrics.json`](../results/metrics.json)
- Sensitivity artifact: [`results/analysis.json`](../results/analysis.json)
- React application: [`frontend/src/App.jsx`](../frontend/src/App.jsx)
- Data requirements: [`requirements.txt`](../requirements.txt)

---

# Appendix A — API Contract

| Endpoint | Parameters | Response |
|---|---|---|
| `GET /api/meta` | None | stations, models, final model, metrics, date range, missing dates |
| `GET /api/predict` | station, date, hour, optional model | one prediction object |
| `GET /api/day` | station, date, optional model | array of 24 prediction objects |
| `GET /api/network` | date, hour, optional model | 12 highest-ranked stations |
| `GET /api/analysis` | None | worked examples and sensitivity scenarios |
| `GET /` | None | compiled React interface |

# Appendix B — Execution Commands

```powershell
# From the project root
python -m pip install -r transit\requirements.txt

# Train, generate reports and start the server
cd transit
python src\train.py
python src\analysis.py
python src\app.py
```

Open `http://localhost:5000`.

```powershell
# Rebuild frontend
cd transit\frontend
npm install
npm run build
```

# Appendix C — Presentation Summary

1. **Problem:** Historical ridership tables do not directly support hourly station decisions.
2. **Solution:** A leakage-safe forecasting pipeline with empirical ranges and service levels.
3. **Data:** 92,280 records, 83 stations, 48 dates, 13 missing days.
4. **Evaluation:** Chronological train/validation/test split.
5. **Result:** Random Forest selected on validation; 37.73 test MAE and 23.13% improvement over baseline.
6. **Uncertainty:** 79.754% test coverage, 110.37 average width.
7. **Recommendation:** Range-aware advice reduces high-demand under-recommendation from 21.95% to 5.57%.
8. **Interface:** Station, network, model and evidence views.
9. **Limitations:** Short period, missing external factors and percentile-derived capacity assumptions.

---

# Appendix D — Detailed Topic-by-Topic Expansion

This appendix provides report-ready text for every main index topic. The content is specific to the implemented project. Replace only student name, roll number, guide name and academic dates if they are not yet approved.

## D.1 Introduction

### D.1.1 Introduction to the Project — expanded content

The Namma Metro network is a high-frequency urban rail system. Station-level ridership varies by time of day, weekday, holiday, station position and connection patterns. Planning from the entire network's average or from a single prior week cannot represent these differences. The project addresses this problem by creating a local, station-aware, next-hour demand estimation service.

The repository implements a complete prototype pipeline:

1. A source parquet file is cleaned and converted to a station-timestamp table.
2. Lagged observations and a station/weekend/hour profile are calculated.
3. Random Forest and XGBoost are tuned and compared with a historical baseline.
4. Validation residuals determine a demand-dependent uncertainty margin.
5. Each station receives P50, P75 and P90 historical ridership thresholds.
6. Flask converts model outputs to JSON.
7. React presents prediction, range, action and evidence views.

The project is not an official BMRCL operations system. It demonstrates how public historical data can support a transparent, reversible human decision. The final recommendation is therefore phrased as normal, increased or additional service preparation, not as an automatic instruction to modify trains or timetables.

### D.1.2 Objective of the Project — expanded content

The primary objective is to turn station ridership history into a next-hour demand estimate, an empirical expected range, a four-level demand classification and an indicative service-allocation recommendation. The modelling work compares a historical profile baseline, Random Forest and XGBoost using chronological splits, selects a model on validation data and evaluates it once on the unseen test period. Demand-bin-specific residual margins communicate uncertainty. The recommendation is decision support only because the current prototype does not use actual train or station capacity data.

Measurable success criteria are:

- One row exists per station and timestamp after cleaning.
- A prediction never uses a future ridership observation.
- The historical lag is used only if it exists in known data.
- The validation period selects model parameters.
- The test period is evaluated once for final metrics.
- Prediction bounds are non-negative and contain the point estimate.
- A final level never jumps more than one level above the point level.
- Invalid HTTP requests return HTTP 400.
- The UI can produce 24 hourly values and 12-station network results.

### D.1.3 Limitations of Existing System — expanded content

1. **Limited pattern adaptation:** A conventional process may rely on spreadsheet averages or the most recent similar weekday. It does not separately model station, hour and weekday patterns. An 08:00 weekday commuter peak can therefore be treated differently or inaccurately compared with a 14:00 quiet period.
2. **No practical uncertainty range:** Historical averages provide a point estimate but rarely communicate a lower and upper range. They do not explain whether a forecast has low, medium or high uncertainty for a particular ridership level.
3. **No network-wide prioritization:** A manual approach does not automatically rank stations by likely demand for a selected future hour. Analysts must individually inspect and compare values, delaying identification of locations that may require closer operational attention.
4. **Weak station calibration and repeatability:** Counts that are normal for a busy station may be high for a smaller station, while network-wide thresholds can cause misclassification. Spreadsheet analysis is also time-consuming and difficult to repeat consistently across all 83 stations.

### D.1.4 Proposed System — expanded content

The proposed system is a seven-component architecture:

| Component | Responsibility |
|---|---|
| Data preparation | Deduplicate source observations and construct timestamps |
| Feature engineering | Create station coding, calendar features and lag/profile features |
| Learning and evaluation | Train baseline, Random Forest and XGBoost with chronological splits |
| Decision conversion | Apply empirical bounds and station percentile thresholds |
| Presentation | Serve JSON and render dashboard views |
| Network analysis | Rank the 12 stations with the highest upper-bound demand for a selected hour |
| Reporting and export | Compare 24-hour forecasts with actuals, show evidence and export results as CSV |

The system processes a request in the following order:

1. Validate station, date, hour and model.
2. Build a row for the requested station and timestamp.
3. Read lags from the cleaned known-history index.
4. Fill unavailable lags with the training profile.
5. Predict with Random Forest or XGBoost.
6. Clip the prediction to zero.
7. Select the residual margin for the demand bin.
8. Calculate lower and upper bounds.
9. Compare prediction and upper bound with station thresholds.
10. Return level, action and monitor flag.

### D.1.5 Project Feasibility Analysis — expanded content

**Economic feasibility:** The project uses open-source software and no paid API. Main costs are development time, a workstation and optional hosting. The source data is already stored locally, so repeated experiments do not require network calls.

**Technical feasibility:** The source is tabular, timestamped and small enough for a local prototype. pandas and pyarrow clean and query it. scikit-learn and XGBoost provide repeatable regressors. Flask exposes model logic and React provides browser interaction. The generated static frontend can also be served by the same Flask process.

**Operational feasibility:** The system requires no specialized ML steps by an ordinary dashboard user. A date and station are sufficient. However, the operational user must know that the range is historical-error-based and that percentile thresholds are not official capacity limits.

**Schedule feasibility:** The project fits an iterative academic schedule because it can first implement cleaning and a baseline, then add models, range logic and UI. Features were separated to permit testing before integration.

### D.1.6 Project Management Approach — expanded content

The prototype model was selected because requirements evolved after evaluating the data and UI. In each iteration, a small part of the system was implemented and verified before progressing:

- Iteration 1 established source structure and cleaning rules.
- Iteration 2 established the historical profile baseline.
- Iteration 3 added tuned Random Forest and XGBoost.
- Iteration 4 added demand bins and uncertainty margins.
- Iteration 5 added station thresholds and recommendations.
- Iteration 6 integrated Flask and React.
- Iteration 7 ran API tests and sensitivity analysis.

Unlike a strict waterfall model, this approach allows model logic and UI to be revised based on observed results. It also maintains a traceable result: the final test numbers are stored in JSON and consumed by the dashboard.

### D.1.7 Project Timeline — expanded content

The project timeline below uses the confirmed 2026 academic calendar.

| Period | Detailed activity | Deliverable |
|---|---|---|
| 18 August 2026 | Discuss research project topic with the mentor | Topic feedback and problem direction |
| 19-31 August 2026 | Study the problem, stakeholders and available dataset | Problem statement and initial scope |
| 1 September 2026 | Finalize the research project topic | Approved topic |
| 2-20 September 2026 | Finalize requirements and inspect data quality | Requirements and data-analysis record |
| 21 September 2026 | Complete dataset processing and prepare the baseline model | Processed data and baseline metrics |
| 22-30 September 2026 | Develop features and supervised model workflows | Reproducible model implementation |
| 1-8 October 2026 | Train, tune and compare candidate learners | Validation comparison |
| 9-14 October 2026 | Integrate range logic, recommendations, Flask API and React UI | Fully functional website |
| 14 October 2026 | Demonstrate the fully functional website | Demonstration evidence |
| 15 October-30 November 2026 | Test, refine, document and prepare screenshots | Final report and presentation |
| 30 November 2026 | Conduct the final project demonstration | Final submission |

## D.2 Project Analysis — SRS

### D.2.1 Purpose of the SRS — expanded content

The SRS establishes a formal contract for system behavior. It separates required behavior from research assumptions and prevents future work from silently changing model selection or threshold logic. It is especially important because the project combines a trained artifact, a REST API and a browser interface.

### D.2.2 Scope of the Project — expanded content

The prototype scope includes 83 station names, 48 dates and a local historical dataset. It allows prediction for dates outside the source period, but the UI should explicitly describe such predictions as scenarios. A future date may use profile and lag-gap fallback values because no actual ridership exists. The system does not claim to forecast real future BMRCL operations with live accuracy.

### D.2.3 Functional and Non-Functional Requirements — expanded content

The detailed functional requirement categories are:

- **Input:** station, date, hour and model validation.
- **Prediction:** non-negative model output and empirical range.
- **Decision:** point level, upper level, final level and action.
- **Data availability:** actual value or null.
- **Presentation:** chart, table and CSV export.
- **Administration:** metadata and result retrieval.

The detailed non-functional qualities are:

- **Accuracy:** no manual numbers in UI; values are from JSON artifacts.
- **Repeatability:** seed 42 and chronological split.
- **Availability:** Flask local server and static frontend.
- **Usability:** plain-language explanations and colour-coded levels.
- **Maintainability:** separate `core.py`, `train.py`, `app.py`, React pages and tests.
- **Traceability:** model, metrics and analysis are reproducible from source code.
- **Portability:** separate frontend build and backend process.

### D.2.4 External and Hardware/Software Requirements — expanded content

**External data requirement:** `station-hourly.parquet` must contain `Date`, `Hour`, `Station` and `Ridership` columns. It is cleaned into `clean_hourly.parquet`.

**External model requirement:** `models/bundle.joblib` must contain fitted models, profile, station list, margins and thresholds.

**External result requirements:** `results/metrics.json` and `results/analysis.json` must exist for complete dashboard output.

**Runtime:** The Flask API listens on `0.0.0.0:5000` with debug disabled. The frontend production build is located in `static/` and can be rebuilt by npm.

### D.2.5 Software Requirements — expanded content

Use a virtual environment rather than the system Python. The README specifically requires scikit-learn 1.9.0 because the saved Random Forest/XGBoost-compatible bundle depends on matching package behavior. If scientific Python DLLs are blocked by Windows application control, test and run the project in an approved development environment or rebuild/install packages with that environment's trusted policy.

### D.2.6 Stakeholders — expanded content

| Stakeholder | Primary Expectation |
|---|---|
| Station manager | Clear demand level, predicted range and an understandable recommendation |
| Network planner | Relative ranking of stations for a selected hour |
| Project guide/evaluator | Methodological correctness, validation evidence and documented limitations |
| Developer/maintainer | Modular source code, API documentation and maintainable build instructions |
| Passenger-facing policy owner | Truthful language, visible uncertainty and prominent limitations |
| Future data engineer | Defined schemas, feature definitions and reproducible data processing |

## D.3 Requirement Models

### D.3.1 Use Case Diagram — expanded content

Actors:

- **Dashboard user:** selects station/date/hour and reads results.
- **Developer/researcher:** regenerates model and analysis artifacts.
- **System/API:** validates input and executes prediction logic.
- **Data source:** supplies historical station-hour records.

Primary use cases:

- UC-01: Generate station-hour prediction.
- UC-02: Generate 24-hour station forecast.
- UC-03: Generate 12-station network ranking.
- UC-04: Compare trained models.
- UC-05: View sensitivity evidence.
- UC-06: Export CSV.
- UC-07: Regenerate trained artifacts.

### D.3.2 Context Level Diagram — expanded content

The diagram is a system boundary view. Inside the boundary are Flask, model logic and presentation. Outside are the user, source dataset and operations staff. The output to the operations stakeholder is decision support only. The diagram should not show a direct automated connection to train control because the implementation has none.

### D.3.3 Data Flow Diagram — expanded content

**Data stores:**

- D1: Raw station-hour parquet.
- D2: Clean station-hour parquet.
- D3: Model bundle.
- D4: Metrics JSON.
- D5: Analysis JSON.

**Processes:**

- P1: Clean and deduplicate.
- P2: Create training/validation/test splits.
- P3: Build features and train models.
- P4: Fit margins and thresholds.
- P5: Process API input.
- P6: Apply range and recommendation.
- P7: Render UI/export CSV.

### D.3.4 Entity Relationship Diagram — expanded content

Although no SQL database is implemented, logical entities are:

- **Station:** station name and station code.
- **HourlyObservation:** station, timestamp and ridership.
- **FeatureVector:** derived values for one station-hour.
- **DemandThreshold:** P50/P75/P90 and training period.
- **Prediction:** requested time, model, point, bounds and level.
- **ModelEvaluation:** model name, split and metrics.

Relationship: one Station has many HourlyObservations; one Station has one training-derived ThresholdSet; one Prediction belongs to one Station and uses one Model.

### D.3.5 Activity Diagram — expanded content

The activity diagram should show two branches: unknown station/date/hour/model returns HTTP 400, while valid input proceeds to feature construction and model prediction. It should show missing lag as a fallback branch to profile value and missing actual data as a null branch. The recommendation branch should show point level, upper level and final conservative level.

### D.3.6 Project Flow/Architecture — expanded content

The backend is the integration center:

- React sends GET requests.
- Flask validates parameters.
- `core.py` builds features and applies range/level logic.
- `app.py` loads the saved model bundle and clean data once at startup.
- JSON is returned to the browser.
- Static React assets are returned from `static/`.

Training is offline and separate from request handling. `train.py` is rerun after source or package/model changes, while `app.py` loads the resulting bundle.

### D.3.7 Database Schema — expanded content

Because the project uses parquet and JSON rather than SQL, the report should call this a logical data schema rather than claim a deployed relational database. The primary indexing entity is `(Station, ts)`. JSON metric keys are documented in the appendices. This design is adequate for a prototype but would be replaced by a relational or time-series database for continuous operations.

## D.4 Project Development / Implementation

### D.4.1 User Interface Designs — expanded content

**Global design:** The color palette distinguishes purple brand elements, green for low/positive values, sky/amber level indicators and ink text. Navigation is responsive and hash-based, so a normal browser reload remains compatible with static hosting.

**Home:** Focus is on operational purpose and navigation. Values should come from `/api/meta`.

**Planner:** The UI uses a one-day request so one station/date/model combination produces 24 records. The selected hour is then taken from the array instead of making a second `/api/predict` call.

**Network:** The endpoint ranks by high bound, which can be more conservative than ranking by the point estimate. Bar width is normalized to the largest upper bound among the twelve stations.

**Models:** The page explains chronological split and test-set use. The historical baseline is profile ridership, not a dummy constant.

**Evidence:** The page intentionally shows both success cases and a failure case. This supports honest model evaluation.

**About:** The page is a mandatory interpretability screen because it discloses missing weather, capacity and live operational information.

### D.4.2 Output Screen Designs — expanded content

For each screenshot in the project report, include:

1. Page title and purpose.
2. Input controls used.
3. Observed output values.
4. Description of navigation or interaction.
5. Interpretation of one meaningful result.
6. Limitation or scenario note.

Example interpretations:

- Srirampura at 09:00 is “Very high” because its point estimate is 1071 and the upper bound is 1222.
- Nagasandra at 21:00 is “Medium” because 578 and 649 fit the station thresholds.
- Ragigudda at 19:00 is a genuine under-recommendation: actual 282 exceeds threshold P75/P90 classification and the result is Very high, while the recommendation is High.

## D.5 Project Testing

### D.5.1 Software Testing — expanded content

Testing is divided into unit, API/integration and browser/system tests, followed by model/report verification:

| Test level | Examples |
|---|---|
| Data-level | Dedupe, no negative counts, expected row key |
| Feature-level | Lag lookup, profile fallback, calendar flags |
| Range-level | Low≤prediction≤high, low clipped at zero |
| Recommendation-level | Valid level/action and maximum one-step increase |
| Unit-level | Individual cleaning, feature, range and recommendation behavior |
| Integration/API-level | Flask route-to-model-to-JSON behavior and valid/invalid parameters |
| System/UI-level | Complete browser workflow, chart and table rendering, navigation and CSV export |
| Report-level | Metrics and examples match JSON |

The test client directly loads `app.py`; therefore the model bundle must exist. A clean workflow should train the bundle first, then run tests.

### D.5.2 Test Cases — expanded content

The test report should contain actual execution date and result column for every case. If a test is blocked by an environment policy, mark it **Blocked**, not **Pass**, and document the blocking DLL or Smart App Control message. The test code itself does not need modification merely to bypass application-control restrictions.

## D.6 Limitations — expanded content

The limitations should be presented as model scope, not as implementation defects. The main limitation is the short 48-date period. The second is missing data from 19–31 August. The third is that model thresholds do not represent official capacity. The fourth is the absence of weather and events. The fifth is that features do not include train or passenger-transfer operations.

The range has 79.754% empirical coverage on test data. This should not be described as a 80% guaranteed probability. A useful 80th-quantile margin is not a calibrated confidence interval; it means the fitted absolute-error quantile was used for bin-specific margins.

## D.7 Future Enhancements — expanded content

Enhancements should be prioritized:

1. **P1:** real-time data, capacity thresholds and data quality alerts.
2. **P2:** longer historical coverage and rolling-origin evaluation.
3. **P3:** calibrated uncertainty and quantile forecasts.
4. **P4:** network flow and transfer modeling.
5. **P5:** authentication, audit logs and deployment containerization.

Future ML work should use station-level rolling validation and compare MAE, RMSE, sMAPE and calibrated interval coverage. A model should not be selected only for lower test MAE if deployment requirements prioritize interval calibration or peak error.

## D.8 Conclusion — expanded content

The conclusion should state a precise accomplishment without claiming operational readiness:

- A complete prototype was created.
- Cleaning and feature logic are leakage-aware for historical lag use.
- Random Forest was selected by validation MAE.
- Random Forest improved test MAE by approximately 23.13% over baseline.
- The range was conservative enough to cover approximately 79.75% of test observations.
- Range-aware advice reduced under-recommendation of high-demand hours by 16.37 percentage points relative to point-only advice.
- The UI makes prediction, uncertainty and evidence visible.

The main lesson is that uncertainty-aware service advice can outperform a point-only level, but station thresholds and short-period data require expert supervision.

## D.9 Bibliography — expanded content

Use citation style consistently. IEEE style is suitable for an MCA technical report. Academic citations should include author, title, publication, volume/issue, pages and year. Software should include name, organization, version and URL. The dataset citation must preserve the ODbL-1.0 and BMRCL copyright wording used in the project.

Example citation format:

- L. Breiman, “Random forests,” *Machine Learning*, vol. 45, no. 1, pp. 5–32, 2001.
- T. Chen and C. Guestrin, “XGBoost: a scalable tree boosting system,” in *Proc. 22nd ACM SIGKDD*, 2016.
- Vonter, “BMRCL Ridership Hourly,” GitHub, 2025. [Dataset, ODbL-1.0].

---

# Appendix E — ChatGPT Prompts for Diagrams

Use the prompts below in ChatGPT or a diagram tool. In every prompt, replace `<...>` placeholders and add the project-specific instruction: “Do not invent components or official integrations.”

## E.1 Use Case Diagram Prompt

```text
Create a clean UML use case diagram for an MCA project named “MobilityIQ: Transit demand prediction and decision support.”
Use one actor “Dashboard User” and optionally one actor “Developer/Researcher.”
Include these use cases only:
- Select station, date, hour and model
- Generate hourly prediction
- Generate 24-hour station view
- Generate 12-station network ranking
- View predicted riders, low/high range and service level
- Download CSV
- Compare Random Forest, XGBoost and historical baseline
- View worked examples and sensitivity analysis
- Retrain models and regenerate JSON reports
Show a <<include>> relation from station prediction to input validation and result/range calculation.
Show no live BMRCL train-control, database login or payment use case.
Use PlantUML syntax. Avoid ambiguous arrows and extra actors.
```

## E.2 Context-Level (Level 0) Diagram Prompt

```text
Create a context-level data flow diagram for “MobilityIQ: Transit demand prediction and decision support.”
External entities:
1. Dashboard/Operations User
2. BMRCL hourly station data source compiled by Vonter
Include one central process:
- MobilityIQ
Show user inputs: station, date, hour and model.
Show outputs: predicted riders, low/high range, demand level/action and network ranking.
Show data source input: hourly ridership records.
Label the system as decision support, not an official BMRCL control system.
Produce PlantUML or Mermaid syntax suitable for a report.
Do not add weather, live sensors or official capacity databases unless marked as future work.
```

## E.3 DFD Level 1 Prompt

```text
Create a Level 1 DFD for the implemented MobilityIQ system.
Processes:
P1 Clean and deduplicate hourly data
P2 Split chronologically into train, validation and test sets
P3 Build leakage-safe features
P4 Train historical baseline, Random Forest and XGBoost
P5 Fit demand-bin residual margins and station thresholds
P6 Handle API requests
P7 Generate predictions, ranges and recommendations
P8 Render dashboard and export CSV
Data stores:
D1 Raw station-hour parquet
D2 Clean hourly parquet
D3 Model bundle (models, profile, margins, thresholds, stations)
D4 metrics.json
D5 analysis.json
External entity: Dashboard User
Show clear data flows. Use Mermaid or PlantUML syntax.
Do not include a SQL database or live train feed.
```

## E.4 DFD Level 2 Prediction Prompt

```text
Create a Level 2 DFD for the prediction process only.
Steps:
1 Receive station, date, hour and model.
2 Validate station, date and hour.
3 Construct station-timestamp row.
4 Read lags of 1, 2, 3, 24 and 168 hours.
5 If lag is missing, use station/weekend/hour profile fallback.
6 Build feature vector.
7 Predict and clip prediction at zero.
8 Apply 80th-percentile demand-bin residual margins.
9 Retrieve P50/P75/P90 thresholds for the station.
10 Calculate point level and upper-bound level.
11 Limit the final level to at most one step above point level.
12 Return actual value if available or null.
Use a process/decomposition DFD with clear numbered processes and data stores.
Do not invent model re-training at prediction time.
```

## E.5 Entity Relationship Diagram Prompt

```text
Create a logical ERD for MobilityIQ. It uses parquet and JSON files, not SQL.
Entities:
- Station: station_name, station_code, P50, P75, P90
- HourlyObservation: station_name, ts, Ridership
- FeatureVector: station_code, hour, dow, is_weekend, is_peak, is_holiday, lag_1h, lag_2h, lag_3h, roll_3h, lag_24h, lag_168h, profile
- DemandThresholdSet: station_name, P50, P75, P90, training_period
- Prediction: station_name, timestamp, model_name, predicted, low, high, point_level, upper_level, final_level, action, monitor
- ModelEvaluation: model_name, split, MAE, RMSE, sMAPE
Mark Station as 1 to many HourlyObservation.
Mark Station as 1 to one training-derived ThresholdSet.
Mark each Prediction as associated with 1 Station and 1 Model.
Produce a logical Mermaid erDiagram, not a database implementation.
```

## E.6 Activity Diagram Prompt

```text
Create a UML activity diagram for one station prediction request.
Branches:
- Invalid station/date/hour/model -> return HTTP 400
- Valid request -> construct station-timestamp row
- Missing lag -> use profile fallback
- Historical lag exists -> use known ridership
- Prediction -> clip at zero
- Apply residual margin -> calculate low/high
- Compare point and upper bound with thresholds
- If upper bound raises level, set monitor=true
- Limit final level to one step above point level
- If actual timestamp exists, attach actual ridership; otherwise actual=null
- Return JSON and update dashboard
End with optional download of 24 hourly predictions as CSV.
Use PlantUML activity syntax and no real-time dispatch actions.
```

## E.7 Sequence Diagram Prompt

```text
Create a UML sequence diagram for a Station Planner request.
Participants: Browser/React, Flask API, core.py, model bundle, clean_hourly parquet.
Sequence:
1 React calls GET /api/day with station, date and model.
2 Flask validates parameters.
3 Flask creates 24 station-timestamp rows.
4 Flask/core.py loads profile and calls build_features.
5 core.py retrieves lags and fills unavailable values from profile.
6 The selected model predicts 24 points and clips them to zero.
7 core.py applies margins and thresholds.
8 Flask returns a JSON array.
9 React renders chart, table and CSV control.
Use PlantUML sequence syntax. Do not show model retraining during the request.
```

## E.8 System Architecture Diagram Prompt

```text
Create a three-layer architecture diagram for MobilityIQ.
Presentation layer:
- React 19, Vite, Tailwind CSS, Chart.js
- Home, Planner, Network, Models, Evidence and About pages
Application layer:
- Flask API
- GET /api/meta, /api/predict, /api/day, /api/network, /api/analysis
- core.py
Data/model layer:
- raw station-hour parquet
- clean_hourly parquet
- bundle.joblib
- metrics.json
- analysis.json
Separate offline training (`train.py`) from runtime prediction (`app.py`).
Show static assets in `static/` being served by Flask.
Do not show an external live BMRCL API or a SQL database.
Use Mermaid flowchart syntax with readable labels.
```

## E.9 Class/Module Diagram Prompt

```text
Create a module/class-style diagram for the Python implementation.
Modules:
- core.py: load_clean, make_profile, build_features, fit_margins, apply_range, fit_thresholds, level_of, recommend
- train.py: chronological split, metrics, model grid, test evaluation
- app.py: parse, predict_rows, API endpoints
- analysis.py: worked examples and sensitivity table
Data:
- Station/hour data, model bundle, metrics JSON and analysis JSON
Show core.py shared by train.py, app.py and analysis.py.
Show app.py loading bundle.joblib and clean_hourly.parquet.
Use Mermaid classDiagram or flowchart syntax.
Do not claim a database class that does not exist.
```

## E.10A Software Process Model Prompt

```text
Create an academic software process model diagram for “MobilityIQ: Transit demand prediction and decision support.”
Use an iterative prototype process model, not waterfall or Scrum.
Show six iterations:
1. 18-31 August 2026: topic discussion, problem identification and initial requirements
2. 1-20 September 2026: topic finalization, requirements analysis and data inspection
3. 21-30 September 2026: dataset processing, feature design and baseline model
4. 1-8 October 2026: Random Forest and XGBoost implementation and tuning
5. 9-14 October 2026: range/recommendation logic and Flask/React integration
6. 15 October-30 November 2026: testing, sensitivity analysis, UI refinement and documentation
Show feedback arrows from testing/evaluation back to requirements, design, implementation or prototype refinement.
Mark these fixed milestones:
- 18 August 2026: mentor discussion
- 1 September 2026: topic finalized
- 21 September 2026: processed dataset and baseline prepared
- 14 October 2026: fully functional website demonstrated
- 30 November 2026: final demonstration
Use Mermaid flowchart syntax and a clear academic style.
Explain that validation is used for model selection, while the test set is touched once for final evaluation.
Do not invent additional team roles, sprints, software releases or operational integrations.
```

## E.10 Gantt Chart Prompt

```text
Create an academic Gantt chart for the MobilityIQ MCA project using the exact project calendar below:
Tasks:
- 18 August 2026: mentor discussion on the research-project topic
- 19 August-31 August 2026: problem study and initial requirements/data analysis
- 1 September 2026: research-project topic finalized
- 2-20 September 2026: finalized scope, requirements and dataset preparation
- 21 September 2026: dataset processing and baseline model prepared
- 22-30 September 2026: feature engineering and ML implementation
- 1-8 October 2026: model tuning and validation
- 9-14 October 2026: range/recommendation logic and Flask/React integration
- 14 October 2026: fully functional website demonstration
- 15 October-30 November 2026: testing, sensitivity analysis, UI refinement and documentation
- 30 November 2026: final demonstration
Show exact calendar dates or a monthly/weekly axis from August through November 2026.
Mark milestones with diamond markers, where Mermaid gantt syntax supports them.
Do not add historical or future milestones that are not listed above.
Use Mermaid gantt syntax and a neutral academic style.
Do not invent components, official integrations or operational deployment.
```

## E.11 Chronological Split Timeline Prompt

```text
Create a horizontal timeline showing the exact project data split:
- Training: 1 August 2025 to 10 September 2025, 52,440 rows
- Validation: 11 September to 20 September 2025, 19,920 rows
- Test: 21 September to 30 September 2025, 19,920 rows
- Source missing period: 19 August to 31 August 2025
Visually emphasize that test data is touched once after model selection.
Do not imply that 19 August to 31 August is included in training or validation.
Use Mermaid x-axis timeline or PlantUML Gantt syntax.
```

## E.12 Model Evaluation Comparison Prompt

```text
Create a chart-ready model comparison table/figure from the following test data:
Historical baseline: MAE 49.0879, RMSE 94.6459, sMAPE 24.0146%
Random Forest: MAE 37.7342, RMSE 80.6095, sMAPE 19.5252%, peak MAE 68.9783, off-peak MAE 28.2251%
XGBoost: MAE 37.6865, RMSE 77.1644, sMAPE 33.9729%, peak MAE 68.2730, off-peak MAE 28.3776%
Explain that Random Forest is selected by validation MAE, not because it is best in every test metric.
Produce a compact bar chart or report table suitable for a model results chapter.
Do not report XGBoost as the final model.
```

## E.13 Range and Recommendation Diagram Prompt

```text
Create a simple decision diagram for one station-hour.
Show inputs: point prediction P, empirical low L, empirical high H and thresholds P50/P75/P90.
Calculate point level from P.
Calculate upper level from H.
Set final level to the upper level only if it is no more than one level higher than point level; otherwise keep point level.
Set monitor=true when final level exceeds point level.
Map final level indices 0-3 to:
0 Low / Normal or low service
1 Medium / Normal service
2 High / Increase service frequency
3 Very high / Consider additional service
Add one note: the range is empirical and thresholds are prototype assumptions.
Use Mermaid flowchart syntax.
```

## E.14 Uncertainty Range Sensitivity Diagram Prompt

```text
Create a three-panel sensitivity chart using these P50/P75/P90 values:
Range quantile 0.7: coverage 71.34%, average width 82.01 riders, level agreement 79.74%, high-demand missed 8.09%
Range quantile 0.8: coverage 79.75%, average width 110.37 riders, level agreement 76.60%, high-demand missed 5.57%
Range quantile 0.9: coverage 89.84%, average width 166.74 riders, level agreement 70.97%, high-demand missed 3.22%
Highlight 0.8 as the implemented setting.
Explain the trade-off: wider ranges improve coverage and reduce missed high demand but reduce level agreement.
Create an academic chart and concise table.
```

## E.15 Worked Example/Figure Prompt

```text
Create six small report cards or a comparison table for these test examples:
1 Vajarahalli 24 Sep 2025 05:00: prediction 32, range 16-48, actual 30, Low, in range.
2 Nagasandra 27 Sep 2025 21:00: prediction 578, range 507-649, actual 530, Medium, in range.
3 Pattanagere 25 Sep 2025 10:00: prediction 452, range 381-524, actual 411, High, in range.
4 Srirampura 24 Sep 2025 09:00: prediction 1071, range 919-1222, actual 1069, Very high, in range.
5 Magadi Road 29 Sep 2025 13:00: prediction 344, range 273-415, actual 408, High, monitor=true, in range.
6 Ragigudda 27 Sep 2025 19:00: prediction 182, range 139-224, actual 282, recommended High, actual Very high, out of range.
Clearly identify case 6 as a failure case.
Produce a polished report table and no additional invented examples.
```

## E.16 Screenshot Capture Instructions

```text
Create a screenshot-capture checklist for the MobilityIQ report.
Capture:
1. Home page at 1440x900
2. Station Planner with Indiranagar, 25 September 2025, hour 18
3. 24-hour chart and CSV button
4. Network view for 25 September 2025, hour 09
5. Models page showing model comparison and charts
6. Evidence page showing six worked examples and sensitivity table
7. About page showing limitations
8. Invalid-input API response if included as a development screenshot
Hide personal/irrelevant browser chrome.
Do not edit screenshots to add data not returned by the application.
For each image, provide a caption of 1-2 sentences.
```

---

# Appendix F — Report Writing Prompts

## F.1 Introduction Chapter Prompt

```text
Write an expanded academic introduction for “MobilityIQ: Transit demand prediction and decision support” based strictly on this project:
- 92,280 hourly records
- 83 stations
- 48 dates
- 1 August to 30 September 2025
- missing period 19-31 August
- machine-learning and Flask/React prototype
Explain why hourly station-level forecasting is useful, what existing average-based planning lacks and how this system answers demand, uncertainty and service questions.
Use formal MCA project-report language. Do not claim live BMRCL integration or operational capacity validation.
```

## F.2 SRS Chapter Prompt

```text
Write a detailed Software Requirements Specification for the project.
Cover purpose, scope, user classes, functional requirements, non-functional requirements, external interfaces, hardware, software, constraints and assumptions.
Use requirement IDs FR-01 onward and NFR-01 onward.
Base all requirements on the implemented Flask endpoints and React pages.
Mark recommendation thresholds and ranges as prototype assumptions.
```

## F.3 Methodology Chapter Prompt

```text
Write a methodology section explaining:
1 data cleaning;
2 chronological splitting;
3 leakage-safe features;
4 baseline and model training;
5 validation model selection;
6 test evaluation;
7 empirical margins;
8 station thresholds;
9 recommendation policy;
10 API/UI delivery.
Include enough detail that another student can reproduce it from train.py and core.py.
Do not describe the test set as used for model selection.
```

## F.4 Results Chapter Prompt

```text
Write a results chapter using the measured figures:
- Random Forest validation MAE 38.7500
- XGBoost validation MAE 39.4099
- baseline validation MAE 51.0498
- Random Forest test MAE 37.7342
- XGBoost test MAE 37.6865
- baseline test MAE 49.0879
- 23.13% Random Forest improvement
- range coverage 79.754%, average width 110.3688
- 76.6014% level agreement
- 98.99598% within one level
- high-demand under-recommendation 5.5717%
Explain that XGBoost is slightly lower in test MAE but Random Forest remains final because of validation-only selection.
Do not exaggerate statistical significance or real-world accuracy.
```

## F.5 Limitations Chapter Prompt

```text
Write a limitation section that distinguishes scope limitations from software bugs.
Include short period, missing 13 days, no weather/traffic, incomplete holiday data, percentile thresholds, no capacity data, no real-time feed, empirical range, independent station predictions and model-bundle compatibility.
Use a table: limitation, consequence and mitigation/future work.
```

## F.6 Future Work Chapter Prompt

```text
Write future enhancements for MobilityIQ in priority order.
First priority: live/capacity/event integration.
Second: longer data and rolling-origin validation.
Third: calibrated probabilistic intervals.
Fourth: network and transfer modeling.
Fifth: authentication, database, deployment and monitoring.
For each item include benefit, technical change and validation measure.
```

## F.7 Conclusion Prompt

```text
Write a conclusion for an MCA project report.
Summarize the data, implementation, selected model, test result, range coverage and recommendation result.
Add a clear statement that the project is decision support and not automatic operational control.
Keep it below 700 words and avoid unsupported real-world claims.
```

## F.8 Abstract Prompt

```text
Write a 250-word abstract for “MobilityIQ: Transit demand prediction and decision support.”
Include problem, dataset size, methods, splits, models, final model selection rule, key test metrics, range coverage and interface.
Mention that percentile thresholds are assumptions and the system is a prototype.
Avoid unsupported claims of real-world deployment readiness.
```

## F.9 Bibliography Formatting Prompt

```text
Convert the following sources into a consistent IEEE/academic bibliography for an MCA report:
- Vonter BMRCL hourly dataset and ODbL-1.0
- Breiman Random Forest paper
- Chen & Guestrin XGBoost paper
- scikit-learn paper
- Flask, React, Vite, Tailwind CSS, Chart.js and pandas documentation
Add repository-specific links for source code where appropriate.
Do not invent authors, issue numbers or publication details.
```

## F.10 Plagiarism/Self-Checking Prompt

```text
Review this project report for unsupported claims, duplicated sentences, inconsistent metrics and missing citations.
Do not rewrite the report with invented features.
Flag every statement that could be interpreted as official BMRCL or real-time functionality.
Compare all accuracy numbers against the repository metrics JSON.
Return findings as a table: section, issue, corrected wording and confidence.
```
