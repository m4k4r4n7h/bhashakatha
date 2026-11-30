import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

export async function exportTextFile(filename: string, text: string, mimeType = 'text/plain;charset=utf-8'): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Share.share({ title: filename, text, dialogTitle: `Export ${filename}` });
    return;
  }
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
