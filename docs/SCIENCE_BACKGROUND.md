# Science Background

How the five NASA Human Research Program hazards connect to the health problems
named in the challenge, to the indicators the app tracks, and to the sensors
that can measure them on board.

> All figures are approximate and must be verified in the primary sources. See
> `docs/references.md`. Thresholds are illustrative Earth references.

## 1. Why spaceflight is different

On the ISS, flight surgeons talk to the crew in near real time and the crew can
return to Earth within hours. On a Mars mission:

- One-way radio delay is about **3 to 22 minutes** depending on planetary
  positions, so a question and its answer can take **40 minutes or more**.
- There is no quick rescue and no fast resupply.
- Medical supplies, equipment and crew expertise are limited to what was packed.

This is **Earth-independent operation**. A reply can never arrive in less than
**2x the one-way delay**, so the app never waits for ground input before showing
a result.

## 2. The five hazards

| Hazard                         | Mechanism                                                     | Representative effects                                                            |
| ------------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Space radiation**            | Galactic cosmic rays and solar particles damage cells and DNA | Cancer risk, immune weakening, possible cardiovascular and nervous-system effects |
| **Isolation and confinement**  | Small crew, small space, long duration                        | Stress, low mood, anxiety, conflict, poor sleep                                   |
| **Distance from Earth**        | Delayed communication, limited supplies                       | Medical problems must be handled on board                                         |
| **Altered gravity**            | Microgravity in transit; ~1/6 g on the Moon, ~3/8 g on Mars   | Bone and muscle loss, fluid shifts, cardiovascular deconditioning, vision changes |
| **Hostile closed environment** | Artificial air, water, light, noise and microbes              | Infections, altered immunity, nutrition problems, disturbed sleep                 |

## 3. Health problems named in the challenge

| Problem                   | What happens                                                                                                                                             | Indicators the app tracks                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Immune changes**        | Stress, radiation, disrupted sleep and a closed environment alter immune function; dormant viruses can reactivate                                        | Temperature, symptom notes, sleep                       |
| **Bone loss**             | Without gravity loading, bone density falls on the order of ~1% per month at weight-bearing sites without countermeasures (verify in primary literature) | Exercise minutes, calcium/vitamin D check, bone imaging |
| **Cardiovascular events** | Fluid shifts upward, the heart does less work and deconditions; dizziness on return to gravity                                                           | Heart rate, blood pressure, SpO2, respiratory rate      |
| **Inadequate nutrition**  | Food is limited, stored for long periods and loses nutrients; appetite often drops                                                                       | Calorie and water intake, fasting glucose               |
| **Behavioral health**     | Isolation, workload and disturbed sleep lead to low mood, anxiety and cognitive slowing                                                                  | Mood, sleep, social contact, cognitive test             |

Also relevant: **SANS** (spaceflight-associated neuro-ocular syndrome, fluid
shifts changing the shape of the eye), muscle loss, kidney stone risk (bone
calcium plus dehydration), and space motion sickness.

## 4. Hazard to indicator to sensor map

| Hazard                     | Indicators                                       | On-board sensor                                          | Caution                            |
| -------------------------- | ------------------------------------------------ | -------------------------------------------------------- | ---------------------------------- |
| Space radiation            | Temperature, sleep, symptom notes                | Thermometer, questionnaire                               | No direct dose sensor in this app  |
| Isolation and confinement  | Mood, sleep, social contact, cognitive test      | Questionnaire, touchscreen test                          | Self-report bias                   |
| Distance from Earth        | All indicators (self-management)                 | All of the below                                         | Delayed advice                     |
| Altered gravity            | Heart rate, BP, SpO2, exercise, vision           | Chest strap, BP cuff, pulse oximeter, ARED, vision chart | Fluid shifts change normal values  |
| Hostile closed environment | Temperature, respiratory rate, cabin CO2, intake | Thermometer, counting, cabin sensor, meal log            | CO2 is environmental, not personal |

## 5. What can actually be measured on board

| Realistic on board                                                                    | Not realistic on board                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Thermometer, blood pressure cuff, pulse oximeter, wearable heart and activity monitor | Full-size MRI or CT scanner                             |
| Ultrasound with remote guidance                                                       | Large laboratory analyzers                              |
| Small blood analyzers for basic tests                                                 | Long-term hospital monitoring                           |
| Oscillation-based body mass device                                                    | Standard bathroom scale (does not work in microgravity) |
| Surveys and short cognitive tests                                                     | In-person specialist consultation                       |

The app only models measurements from the left column. Body mass uses an
oscillation-based mass device, never a bathroom scale.

## 6. Body regions

| Region                | Function                           | Indicators                                                | Hazards most relevant                                               |
| --------------------- | ---------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------- |
| **Brain**             | Sleep, mood, thinking, vision      | Sleep, mood, cognitive test, social contact, vision       | Isolation and confinement, hostile environment, distance from Earth |
| **Heart**             | Heart rate and blood pressure      | Heart rate, systolic/diastolic BP, SpO2, respiratory rate | Altered gravity, space radiation                                    |
| **Immune**            | Temperature and signs of infection | Temperature                                               | Space radiation, hostile environment                                |
| **Metabolism**        | Blood sugar, food and water intake | Fasting glucose, calories, water                          | Hostile environment, isolation and confinement                      |
| **Bones and muscles** | Exercise and bone loading          | Exercise minutes                                          | Altered gravity                                                     |

## 7. Why combine indicators

Single numbers mislead. A heart rate of 98 after exercise is healthy; the same
rate at rest, with poor sleep and low mood, is a warning. The engine therefore
combines:

- **Threshold classification** - is the value inside the normal range?
- **Personal baseline** - is it unusual for this person?
- **Persistence** - has it been wrong for several days?
- **Combination rules** - do several indicators together suggest a pattern?
- **Escalation** - should the crew contact the flight surgeon?

## 8. Preventive actions

| Early signal                | Preventive actions                                                                                                    |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Low mood and poor sleep     | Guided breathing, scheduled call with family, warmer dimmer cabin lighting, consistent sleep schedule, time with crew |
| Little exercise             | Resistive exercise, calcium and vitamin D check, schedule bone imaging                                                |
| Rising blood pressure       | Rest, hydration, reduce salt, repeat measurement, report if persistent                                                |
| Low-grade fever             | Rest, fluids, isolate if needed, repeat temperature, report if it persists                                            |
| Low calorie or water intake | Prompt to eat and drink, inform the crew medical officer                                                              |

These are the five action groups in `src/content/actions.json`.

## 9. Honest limits

- The architecture and content are a specification; they have **not** been
  tested with astronauts or analog-mission crews.
- Sensor accuracy in microgravity is **not established** here.
- Synthetic scenarios show the behaviour of the design, **not clinical
  validity**.
- Bone-loss rates, delays and gravity fractions are approximate.
