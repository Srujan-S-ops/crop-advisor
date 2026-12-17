# Make the Mendix app run Naive Bayes

The app's current score is `Σ ((reading − avg) ÷ sd)²`.
Gaussian Naive Bayes, with equal priors (true here: 100 records per crop), ranks crops by the same sum **plus `2 × Σ ln(sd)`**.
That extra term is a fixed number per crop, so we store it as `LogSpread` and add it before sorting.

Checked on the 5 live test cases (with the stored profiles): **all five give the same first and second crop**, and the displayed score and warning do not change.
10-fold CV on the dataset (Python check): current formula 98.86%, with LogSpread 99.45%.

## LogSpread values (from the stored profiles)

Also saved as `Demo Kit/Verification/Mendix_LogSpread.csv`.

| Crop | LogSpread | Crop | LogSpread |
|---|---|---|---|
| apple | 13.2256 | lentil | 17.9840 |
| banana | 15.9758 | maize | 20.3475 |
| blackgram | 16.2416 | mango | 17.0371 |
| chickpea | 16.4725 | mothbeans | 23.0882 |
| coconut | 18.3022 | mungbean | 14.5034 |
| coffee | 20.4533 | muskmelon | 10.9047 |
| cotton | 17.6095 | orange | 18.3770 |
| grapes | 16.1170 | papaya | 20.0835 |
| jute | 18.7231 | pigeonpeas | 25.8873 |
| kidneybeans | 17.2667 | pomegranate | 15.6572 |
| rice | 19.9207 | watermelon | 14.3056 |

## Steps in Studio Pro 11.12.9

Do it in `CropAdvisor/App-Main` first, test, then repeat in `CropAdvisorPublic`.
Back up first: the .mpk files in Demo Kit and Verification already exist; export a new one if you have changed anything since.

1. **Domain model** (MyFirstModule): on `CropProfile` add two Decimal attributes, `LogSpread` and `NBScore`.
2. **Microflow `ACT_SoilInput_Recommend`**:
   - Inside the loop, after the existing *Change IteratorCropProfile* activity (the one that sets `Score`), add a new **Change object** on `IteratorCropProfile`, no commit:
     `NBScore` = `$IteratorCropProfile/Score + $IteratorCropProfile/LogSpread`
   - Open the **Sort** list operation (`CropProfileList_SortedProfiles`) and change the sort attribute from `Score` to `NBScore`, ascending.
   - Leave everything else alone. `BestScore` and the "≤ 20 = strong match" warning keep using `Score`, so the threshold still means the same thing.
3. **Fill the 22 values.**
   - *App-Main (local DB):* add `LogSpread` to the `CropProfile_NewEdit` page (drag the attribute into the form), run locally, open Crop profiles and enter the value for each crop from the table.
   - *CropAdvisorPublic:* the profiles are created by the after-startup microflow `ACT_LoadCropProfiles` (one *Create CropProfile* activity per crop). In each of the 22 activities add a member `LogSpread` = the value from the table. Check that the public `ACT_SoilInput_Recommend` matches step 2.
4. **Test** (local): run the 5 cases from `Demo Kit/Verification/Mendix_live_tests.csv`. Expected, unchanged:
   rice/jute 5.21 · apple/grapes 0.08 · muskmelon/watermelon 0.10 · chickpea/jute 0.02 · jute/mango 114.42 (warning).
   If a crop has `LogSpread` = 0 it will be favoured wrongly, so check that none are empty.
5. Commit, then **Publish** CropAdvisorPublic and test the live URL in a private window.

## What to say

"The app runs our winning model. Naive Bayes scores a crop by how many spreads each reading is from the crop's average, plus a spread term. RapidMiner learned the averages and spreads, and the Mendix microflow does the same calculation for all 22 crops."

---

# Deck and notes updates (10-fold cross-validation)

The submitted .rmp now has three extra results (7–9): 10-fold stratified cross-validation, seed 1992, on all 2,200 rows. Results 1–6 are unchanged.

| Model | 80/20 split (440) | 10-fold CV (2,200) |
|---|---|---|
| Naive Bayes | 99.55% | **99.50% ± 0.50%** · κ 0.9948 |
| Random Forest | 99.32% | 99.23% ± 0.53% · κ 0.9919 |
| Decision Tree | 97.95% | 96.77% ± 1.97% · κ 0.9662 |

Naive Bayes CV errors: 11 of 2,200; 10 of them are rice/jute mix-ups and 1 is maize/cotton.

Suggested text changes:

- **Slide 4** (under the split): "Then 10-fold cross-validation on all 2,200 rows to confirm the ranking."
- **Slide 5** caption: "Confirmed by 10-fold cross-validation: NB 99.50% ± 0.50, RF 99.23% ± 0.53, DT 96.77% ± 1.97."
- **Slide 6** card: "Across 10 folds, 10 of Naive Bayes's 11 errors were rice ↔ jute."
- **Slide 7** (if you make the app change): title "Mendix runs our Naive Bayes model"; formula line "score = Σ ((reading − avg) ÷ spread)² + 2 Σ ln(spread) · lowest wins · distance above 20 means unusual".
- **Slide 9**: remove "One 80/20 split, not repeated cross-validation" and "10-fold cross-validation..." from next steps; replace with "Calibrate the 'unusual' threshold on independent farm data".
- **Speaking notes, Srujan**: after "...Naive Bayes got 438", add "We confirmed this with 10-fold cross-validation: Naive Bayes stayed first at 99.5%, Random Forest 99.2%, the tree 96.8%."
- **Judge Q "Why Naive Bayes?"**: "It led on the split and on 10-fold CV, with the lowest variation. It is also the model the app runs."
- **Judge Q "Does Mendix execute the trained model?"** (after the app change): "Yes, the same Gaussian Naive Bayes formula with the RapidMiner-learned means and spreads; priors are equal because every crop has 100 records."

AI Studio demo: results 7–9 appear as three extra Performance tabs. Running the whole process takes a few seconds longer.
