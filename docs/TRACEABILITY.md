# Traceability: App Features to Official Sources

Save as `docs/TRACEABILITY.md`. It shows which NASA or CSA source supports each feature, what the source actually says, and where our own design choices begin.

**How to read it:** "Source says" is paraphrased from the page. "Limit / note" lists what the source does **not** say. Tick the last column only after you confirm the feature exists in the app.

## Sources

| ID | Source | Link |
|---|---|---|
| H | NASA HRP: 5 Hazards of Human Spaceflight | https://www.nasa.gov/hrp/hazards/ |
| R | NASA HRP: Risks of Human Spaceflight (page last updated Jul 21, 2026) | https://www.nasa.gov/hrp/risks/ |
| S | NASA HRP: Ongoing HRP Research | https://www.nasa.gov/hrp/ongoing-hrp-research/ |
| C1 | CSA: Monitoring Radiation for Astronaut Health (26 Feb 2026) | https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-02-26-monitoring-radiation-astronaut-health.asp |
| C2 | CSA: Why Do We Conduct Science Experiments in Space? | https://www.asc-csa.gc.ca/eng/iss/science/why-do-we-conduct-science-experiments-in-space.asp |

Risk detail pages (linked from R): https://www.nasa.gov/reference/ followed by the slug, for example `risk-of-cardiovascular-adaptations/`.

## 1. Feature-to-source table

| # | App feature | Source | Source says | Limit / note | In app? |
|---|---|---|---|---|---|
| 1 | Heart rate, blood pressure, Heart region | R: Risk of Cardiovascular Adaptations | Weightlessness changes blood circulation and heart and vessel function, which may raise the risk of cardiovascular events | No heart-rate or blood-pressure ranges are given. Our thresholds are illustrative Earth values | ☐ |
| 2 | Sleep hours, Brain region | R: Risk of Inadequate Sleep and Irregular Schedules; S: ARCHeR | Crews face chronic sleep loss, constant work demands and body-clock disruption. ARCHeR on Artemis II uses a wrist device that records motion, sleep and light | No sleep-hour targets. ARCHeR is a study description with no results on the page | ☐ |
| 3 | Mood rating, Brain region | R: Risk of Behavioral Changes and Psychiatric Disorders; H: Isolation and confinement | Isolation, radiation, distance and other stressors may affect crew mental health | No mood scale or cut-offs. The 1 to 10 rating is our design | ☐ |
| 4 | Exercise minutes, Bones and muscles region | R: Risk of Reduced Cardiorespiratory and Musculoskeletal Fitness; S: Zero T2 | All astronauts exercise to counter losses in bone density, muscle strength and heart and vessel performance. Zero T2 examines exercise without a treadmill | No minutes-per-day target is given. Our 60-minute reference is illustrative | ☐ |
| 5 | Bone prompts (resistive exercise, bone-imaging reminder) | R: Risk of Spaceflight-Induced Bone Changes; S: Spinal Health | Without gravity bones weaken. Research looks at diet, exercise and medication to preserve strength. Spinal Health studies astronaut spine scans | The page does not name calcium or vitamin D. Treat that action as general advice and mark it "needs review" | ☐ |
| 6 | Temperature and symptom/rash log, Immune region | R: Risk of Altered Immune System Responses; R: Risk of Host-Microorganism Interactions | Stress can awaken dormant viruses and cause rashes and other symptoms. Skin and gut microbiomes can change and may raise the risk of illness | The pages do not name temperature as a measure. Using temperature as a fever and infection sign is our design proposal | ☐ |
| 7 | Glucose, food and water intake, Metabolism region | R: Risk of Inadequate Food and Nutrition; S: Food Acceptability, Food Physiology | A balanced diet is essential for crew health and performance. Studies look at meal design and diet | The pages do not mention glucose or water intake. Those indicators are our design | ☐ |
| 8 | Optional SpO2 | R: Risk of Hypoxia; R: Risk of Injury and Compromised Performance from Spacewalks | Hypoxia (low tissue oxygen) is described in the **spacewalk** context: steps to avoid decompression sickness raise mild-hypoxia risk. The spacewalk page also mentions low oxygen and high carbon dioxide | A daily SpO2 check is our design proposal, not something the page recommends. Label it optional | ☐ |
| 9 | Optional radiation dose log (information only, no status) | R: Risk of Radiation-Induced Cancers; C1 | Crews exposed to space radiation may be more likely to develop cancer. CSA is developing CANS, an autonomous instrument for continuous neutron measurement. Neutrons are about 30 percent of total radiation **on the ISS** | No dose limits are given, so the app shows no normal, watch or act status. CANS is in development, not a wearable. Keep "on the ISS" with the 30 percent figure | ☐ |
| 10 | Combined-indicator rules (for example high resting heart rate with poor sleep and low mood) | R: Sleep risk text ("multiple hazards simultaneously"); H: hazards can worsen one another | Crews face several hazards at once, and the hazards can compound | The specific combination rules are our design. Sources support only the idea of checking together | ☐ |
| 11 | Offline-first, on-board decision support | H: Distance from Earth; C2; R: Risk of Inadequate Systems Operations Support | Help and supplies are harder to get with distance. CSA lists longer communication delays and less ability to rely on Earth for emergency medical help. Crews must handle unexpected problems on board | NASA gives no minutes for delay on these pages. Our 3 to 22 minute figure came from our earlier design papers, so write "approximate" | ☐ |
| 12 | Fixed daily check-in set | S: Standard Measures, Artemis II Standard Measures | Crews supply a consistent set of physiological and psychological measures to a data bank | We do not use or have access to that data. Only the idea of a consistent set is borrowed | ☐ |
| 13 | Sensor adapters (wearable, manual entry) | S: ARCHeR | Wrist actigraphy records motion, sleep and light exposure on Artemis II | No sensor specifications or accuracy figures. Sensor accuracy in space is not established here | ☐ |
| 14 | Flight surgeon report | S: Tempus Pro | NASA tested a commercial telemedicine device that collects and integrates health data, potentially allowing remote, near real-time diagnosis | Our report is a text summary, not a diagnosis. No results for Tempus Pro are given on the page | ☐ |
| 15 | Environment selector and card (station, transit, Moon, rover, Mars) | R: effects vary between low Earth orbit, the Moon and Mars; H: gravity page | NASA states that risk effects differ by destination. The hazards page describes Mars gravity as three-eighths of Earth's | The per-environment body effects, dust and suit-fatigue points are our design proposal. Mark them "needs review". "Surface rover" is not a NASA category | ☐ |
| 16 | Guided breathing, family call, cabin lighting actions | R: Behavioral and Sleep risks; S: Space Gardening | Behavioral and sleep risks exist. Space Gardening studies whether growing vegetables eases isolation | These specific actions are general wellbeing suggestions from our design, not NASA recommendations | ☐ |
| 17 | Optional vision self-test (roadmap) | R: SANS; S: B-Complex, Brain Fluid Pressure, Thigh Cuff | Eye and brain structure can change in spaceflight. Several studies examine fluid shifts and countermeasures | No self-test method is given. Roadmap only unless built | ☐ |
| 18 | Optional dizziness and balance symptom log (roadmap) | R: Risk of Altered Sensorimotor and Vestibular Function | Motion sickness, coordination problems and dizziness can occur during gravity changes | Roadmap only unless built | ☐ |

## 2. Coverage of the 17 NASA risks

| Group | Risk | Coverage in the app |
|---|---|---|
| Physiology | Cardiovascular Adaptations | Covered (heart rate, blood pressure) |
| Physiology | Reduced Cardiorespiratory and Musculoskeletal Fitness | Covered (exercise) |
| Physiology | Spaceflight-Induced Bone Changes | Covered (exercise, bone prompts) |
| Physiology | Altered Immune System Responses | Covered (temperature, symptoms) |
| Physiology | Inadequate Food and Nutrition | Covered (glucose, intake) |
| Behavioral | Behavioral Changes and Psychiatric Disorders | Covered (mood) |
| Behavioral | Inadequate Sleep and Irregular Schedules | Covered (sleep) |
| Physiology | Hypoxia | Partly (optional SpO2, design proposal) |
| Physiology | Host-Microorganism Interactions | Partly (optional symptom log) |
| Physiology | SANS | Roadmap (vision self-test) |
| Physiology | Altered Sensorimotor and Vestibular Function | Roadmap (symptom log) |
| Radiation | Radiation-Induced Cancers | Partly (information-only dose log) |
| Physiology | Decompression Sickness | Not covered (event-driven, spacesuit related) |
| Physiology | Injury and Compromised Performance from Spacewalks | Not covered |
| Behavioral | Injury from Dynamic Loads | Not covered (landing) |
| Behavioral | Inadequate Teamwork | Not covered (group-level risk) |
| Behavioral | Inadequate Systems Operations Support | Not covered directly (offline on-board support is related) |

**Summary:** 7 risks are covered by daily indicators, 5 are partly covered or on the roadmap, and 5 are out of scope for a daily self-check. Adjust the counts if some of your optional features are not built.

## 3. What we do NOT claim

- That NASA or CSA gave normal ranges, thresholds or alert rules. None of the five resources does. Our thresholds are illustrative Earth values that need clinician approval.
- That NASA found, validated or recommends anything our app does. The study pages only describe what is being studied.
- That sleep loss raises heart rate and blood pressure (not stated in the sources we read). If the app says this, label it "general knowledge, needs review" or soften it to "can affect".
- That our environment effects table comes from NASA. It is a design proposal built from the hazards and risks.
- Any accuracy, sensitivity or clinical validity. Results use synthetic data and show how the design behaves, not that it is clinically valid.
- Any NASA or CSA endorsement. Use: "Built for the NASA Space Apps Challenge. Not endorsed by or affiliated with NASA or CSA."

## 4. Verification checklist (10 minutes)

- [ ] Open the Risks page and confirm each risk name above is spelled as on the page.
- [ ] Open each linked risk page you cite in the app and confirm the line you paraphrase is there.
- [ ] Confirm the five resource links open (they are stored as text; the app never loads them, so offline use is unaffected).
- [ ] Search the app text and README for "NASA says", "NASA found", "proven" and "validated". Reword any that go beyond the table.
- [ ] Tick the "In app?" column only for features you have seen working.

## 5. One sentence for judges

"Every feature is traced to a NASA-listed risk or study in our traceability table. The sources give us the risks and the research context, not thresholds, so our ranges are illustrative and need clinician approval."
