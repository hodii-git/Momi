// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Turns a card on screen into a picture and opens the phone's share sheet (P5-05). */
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

export async function shareCard(card: Parameters<typeof captureRef>[0]) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('This phone cannot share pictures.');
  const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1350, result: 'tmpfile' });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your card' });
}
