# Crop Advisor

Recommend the crop that best fits a field, from seven soil and weather readings.

AI Datathon 2026, BMS College of Engineering · Team **Public Static Void Main**: Niranjan K (team lead), Srujan S, Tushar Jain.

**Live app:** https://cropadvisorbmsce-sandbox.mxapps.io

## What it does

A soil test gives nitrogen (N), phosphorus (P), potassium (K) and pH; a weather report gives temperature, humidity and rainfall. From those seven readings Crop Advisor suggests the best of 22 crops, a second choice, and warns when the readings are unusual for every crop.

The project has two parts:

| | Track A: model | Track B: app |
|---|---|---|
| Tool | RapidMiner AI Studio | Mendix Studio Pro 11.12.9 |
| Job | Clean the data, compare three models, measure accuracy | A web app that scores a field against 22 crop profiles |
| Folder | [`track-a/`](track-a) | [`track-b/`](track-b) |

## Data

[`data/PublicStaticVoidMain_Dataset.csv`](data/PublicStaticVoidMain_Dataset.csv): the Crop Recommendation Dataset by Atharva Ingle (Kaggle). 2,200 records, 22 crops with 100 records each, columns `N, P, K, temperature, humidity, ph, rainfall, label`.
It has no missing values and no duplicate rows, so the cleaned data is identical to the original file.

## Track A: results

The process ([`track-a/PublicStaticVoidMain_Process.rmp`](track-a/PublicStaticVoidMain_Process.rmp)) runs: Read CSV → Remove Duplicates → Filter Examples (no missing values) → Set Role (`label`) → Split Data (80/20, stratified, seed 1992) → Decision Tree, Naive Bayes, Random Forest → Performance. It also runs 10-fold stratified cross-validation of each model and Weight by Information Gain.

| Model | Test accuracy (440 unseen rows) | Kappa | 10-fold CV (2,200 rows) |
|---|---|---|---|
| **Naive Bayes** | **99.55%** (438/440) | 0.9952 | **99.50% ± 0.50** |
| Random Forest (100 trees) | 99.32% (437/440) | 0.9929 | 99.23% ± 0.53 |
| Decision Tree (gain ratio, depth 10) | 97.95% (431/440) | 0.9786 | 96.77% ± 1.97 |

Naive Bayes's only test errors were two rice records predicted as jute. Humidity, potassium and nitrogen carry the most information; soil pH the least.

[`track-a/Crop_Profiles.rmp`](track-a/Crop_Profiles.rmp) calculates each crop's average and standard deviation for the seven readings; these are the profiles the app uses. It writes `crop_profiles.csv`.

To run either process: open the `.rmp` in RapidMiner AI Studio with `PublicStaticVoidMain_Dataset.csv` in the same folder (if Read CSV loses the path, browse to the CSV), then press Run.

## Track B: the app

[`track-b/`](track-b) is the Mendix project (open `App.mpr` in Studio Pro 11.12.9).

- A `CropProfile` entity stores, for each crop, the average and standard deviation of all seven readings, calculated in RapidMiner from the 2,200 records. A startup microflow loads them.
- The microflow `ACT_SoilInput_Recommend` scores every crop and sorts them; the lowest score is the recommendation and the next is the second choice:

  ```
  score = Σ over the 7 readings of ((reading − crop average) ÷ crop standard deviation)²
  best score ≤ 20 → strong match; above 20 → flagged as unusual
  ```
- The look (WebGL waves, info panels, example-record buttons) is custom code in [`track-b/theme/web/main.scss`](track-b/theme/web/main.scss) and [`track-b/theme/web/js/runtime.js`](track-b/theme/web/js/runtime.js). It does not affect the results.

**Note:** the app uses the same averages and spreads as Naive Bayes but leaves out Naive Bayes's per-crop spread term. In a 10-fold check this rule scores 98.86%, against 99.45% for full Naive Bayes. The per-crop values of that term are in [`verification/Mendix_LogSpread.csv`](verification/Mendix_LogSpread.csv). App checks reuse rows from the same dataset, so they confirm the app's behaviour rather than measure new accuracy.

## Other files

| Folder | Contents |
|---|---|
| [`docs/`](docs) | Demo deck (PPTX), project and demo guide (PDF) |
| [`verification/`](verification) | Confusion matrices, the 22 crop profiles, live app test cases, and run notes |

## Limits

The dataset is clean and balanced, so these accuracy figures are higher than real farm data would give. It has no season, soil type or region. The "unusual" threshold of 20 is a prototype rule that has not been calibrated on independent field data.
