// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: Sample claims the user can click to fill the verifier form
// Key Interface/Contract: Exports `SAMPLE_CLAIMS`, an array of `{ id, source, label, text }`
//
// Copied verbatim (`text_raw`) from the held-out test split, backend/data/processed/test.csv,
// so the model never saw them during training. `label` is the dataset's ground truth, not a model output.
// Source ids: politifact943, politifact938, politifact13924, politifact14247,
// 580320945740480512 (PHEME germanwings-crash), 524949443607412737 (PHEME ottawashooting).

export const SAMPLE_CLAIMS = [
  {
    id: 'politifact943',
    source: 'PolitiFact',
    label: 'factual',
    text: 'Earmark reform? 2009 spending bill contains 9,000 of them',
  },
  {
    id: 'politifact13924',
    source: 'PolitiFact',
    label: 'misinformation',
    text: 'Colorado Rockies Baseball Team To Sell Marijuana Brownies At Their Concession Stands',
  },
  {
    id: '580320945740480512',
    source: 'PHEME',
    label: 'factual',
    text: '#BREAKING: A #Germanwings Airbus A320 plane has crashed in southern France, police and aviation officials say.',
  },
  {
    id: '524949443607412737',
    source: 'PHEME',
    label: 'misinformation',
    text: 'Ottawa Police report a third shooting at Rideau Centre, no reports of injuries.',
  },
  {
    id: 'politifact938',
    source: 'PolitiFact',
    label: 'factual',
    text: 'Peanut Product Recall Took Company Approval',
  },
  {
    id: 'politifact14247',
    source: 'PolitiFact',
    label: 'misinformation',
    text: 'Chinese Lunar Rover Finds No Evidence Of American Moon Landings',
  },
];
