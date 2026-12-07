export function cosine(a, b) {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0, left = 0, right = 0;
  for (const [index, value] of a.entries()) {
    const other = b[index];
    dot += value * other;
    left += value * value;
    right += other * other;
  }
  return left && right ? Math.max(0, Math.min(1, dot / Math.sqrt(left * right))) : 0;
}

export function sharedMood(left, right, axes) {
  return axes
    .map((axis, index) => ({axis, strength:left[index] * right[index]}))
    .filter(item => item.strength >= .12)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 2)
    .map(item => item.axis);
}

export function rankTracks(query, tracks, axes, limit = 3) {
  if (!query.some(level => level > 0)) return [];
  return tracks
    .map(track => ({track, score:cosine(query, track.moods), reasons:sharedMood(query, track.moods, axes)}))
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score || a.track.id.localeCompare(b.track.id))
    .slice(0, limit);
}
