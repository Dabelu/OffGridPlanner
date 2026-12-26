// Móvil: escribe el archivo y abre el menú de compartir.
import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveFile(filename: string, data: string, type: string): Promise<boolean> {
  try {
    const file = new File(Paths.cache, filename);
    if (file.exists) file.delete();
    file.create();
    file.write(data);
    await Sharing.shareAsync(file.uri, { mimeType: type });
    return true;
  } catch {
    return false;
  }
}

export async function copyText(s: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(s);
  } catch {
    return false;
  }
}
