/**
 * The safety notice text. One definition, used by the footer and the dialog.
 * Wording follows AGENTS.md section 7 and DISCLAIMER.md.
 */
export const DISCLAIMER_SHORT =
  'Decision support only. Not a medical device. Thresholds are illustrative Earth references.';

export const DISCLAIMER_FULL = [
  'This app is a demonstration and a decision-support tool. It is not a medical device, and it does not diagnose, treat, cure or prevent any disease.',
  'All thresholds are common adult Earth reference ranges used for illustration. Spaceflight shifts several normal values, so personal baselines are preferred. Before any real use, every threshold must be replaced with a clinician-approved, mission-specific limit.',
  'This tool has not been tested with astronauts or analog-mission crews. Sensor accuracy in microgravity is not established here. Synthetic scenarios demonstrate the behaviour of the design, not clinical validity.',
  'The app shows what was measured, how it compares with a reference range and with your own recent values, and what actions are commonly recommended. When it is uncertain, it advises contacting the flight surgeon.',
];
