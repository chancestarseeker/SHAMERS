import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export async function uploadReportImages(
  reportId: string,
  files: File[],
): Promise<string[]> {
  if (!storage) throw new Error("Firebase not configured.");
  const urls: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (file.size > MAX_SIZE) {
      throw new Error(`Image ${file.name} exceeds 5MB limit.`);
    }
    const storageRef = ref(storage, `report-images/${reportId}/${i}`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    urls.push(url);
  }
  return urls;
}
