import { NativeModules, Platform, Share } from 'react-native';

/** Opens the device print dialog for a bill. Falls back to the share sheet. */
export async function printHtml(html, jobName) {
  if (Platform.OS === 'android' && NativeModules.ClinicPrint?.printHtml) {
    return NativeModules.ClinicPrint.printHtml(html, jobName);
  }
  return Share.share({ title: jobName, message: jobName });
}
