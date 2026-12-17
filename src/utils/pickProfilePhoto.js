import { Alert } from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

const OPTIONS = {
  mediaType: 'photo',
  quality: 0.8,
  selectionLimit: 1,
  saveToPhotos: false,
};

const chooseSource = (title, message) =>
  new Promise(resolve => {
    Alert.alert(title, message, [
      { text: 'Take photo', onPress: () => resolve('camera') },
      { text: 'Choose from gallery', onPress: () => resolve('gallery') },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ]);
  });

/** Opens the camera or gallery and returns a local image URI, or null if cancelled. */
export default async function pickProfilePhoto(
  title = 'Change profile photo',
  message = 'Take a new photo or choose one from the gallery.',
) {
  const source = await chooseSource(title, message);
  if (!source) return null;

  const result = source === 'camera' ? await launchCamera(OPTIONS) : await launchImageLibrary(OPTIONS);
  if (result.didCancel) return null;
  if (result.errorCode) {
    throw new Error(result.errorMessage || 'Could not open the photo picker');
  }
  return result.assets?.[0]?.uri || null;
}
