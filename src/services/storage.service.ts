import { ref, getDownloadURL, uploadBytes } from "firebase/storage";
import { storage } from "@/lib/firebase/client";

export async function getEvidenceUrl(path: string): Promise<string> {
  const storageRef = ref(storage, path);
  return getDownloadURL(storageRef);
}

export async function uploadEvidence(
  violationId: string,
  fileName: string,
  data: Uint8Array,
  contentType: string = "image/jpeg"
): Promise<string> {
  const path = `evidence/${violationId}/${fileName}`;
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, data, { contentType });
  return getDownloadURL(snapshot.ref);
}
