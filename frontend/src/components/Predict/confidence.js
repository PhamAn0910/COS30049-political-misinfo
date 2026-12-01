// Role/Owner: Member 2 (ML & Data Engineering Lead)
// Core Responsibility: The confidence band in words for a prediction score
// Key Interface/Contract: `confidenceBand(score)` returns `{ word, tone }`; used by ResultCard and ResultExplanation

// `score` is the probability of the predicted label, so it is always between 0.5 and 1.
export function confidenceBand(score) {
  if (score >= 0.85) return { word: 'Confident', tone: 'strong' };
  if (score >= 0.65) return { word: 'Fairly confident', tone: 'medium' };
  return { word: 'Borderline', tone: 'weak' };
}
