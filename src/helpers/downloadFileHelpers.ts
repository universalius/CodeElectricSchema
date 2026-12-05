function buildDownloadFileName(extension: string): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  return `scheme-${date}-${time}.${extension}`;
}

function triggerDownload(content: string, fileName: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCode(
  componentsText: string,
  connectionsText: string,
): void {
  const content = [
    "Components:",
    componentsText.trimEnd(),
    "",
    "Connections:",
    connectionsText.trimEnd(),
  ].join("\n");

  triggerDownload(content, buildDownloadFileName("txt"), "text/plain;charset=utf-8");
}

export function downloadSvg(svgMarkup: string): void {
  if (!svgMarkup) {
    return;
  }

  triggerDownload(
    svgMarkup,
    buildDownloadFileName("svg"),
    "image/svg+xml;charset=utf-8",
  );
}
