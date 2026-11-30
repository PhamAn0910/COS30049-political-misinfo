// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: Save text content (CSV, SVG...) to the user's computer from the browser
// Key Interface/Contract: `downloadTextFile(filename, content, mime)`; used by pages/Batch.jsx and components/Charts/NetworkGraph.jsx

export function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Free the temporary URL once the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
