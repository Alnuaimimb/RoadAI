import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  runTransaction,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { cameraConverter } from "@/lib/firebase/converters";
import type { Camera, CameraConfig } from "@/types/camera";
import type { CameraStatus } from "@/lib/constants";
import { normalizeCameraId, validateCameraId } from "@/lib/camera-id";

const camerasRef = collection(db, "cameras").withConverter(cameraConverter);

export function subscribeToCameras(
  callback: (cameras: Camera[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(camerasRef, orderBy("name"));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((doc) => doc.data()));
    },
    (error) => onError?.(error)
  );
}

export async function createCamera(data: {
  id: string;
  name: string;
  location: string;
  status: CameraStatus;
  config: CameraConfig;
}): Promise<string> {
  const id = normalizeCameraId(data.id);
  const idValidationError = validateCameraId(id);

  if (idValidationError) {
    throw new Error(idValidationError);
  }

  const docRef = doc(db, "cameras", id);
  await runTransaction(db, async (tx) => {
    const existing = await tx.get(docRef);
    if (existing.exists()) {
      throw new Error("camera_id_already_used");
    }

    tx.set(docRef, {
      name: data.name,
      location: data.location,
      status: data.status,
      config: data.config,
      lastEventAt: null,
      createdAt: new Date(),
    });
  });

  return id;
}

export function subscribeToCamera(
  id: string,
  callback: (camera: Camera | null) => void,
  onError?: (error: Error) => void
): () => void {
  const docRef = doc(db, "cameras", id).withConverter(cameraConverter);
  return onSnapshot(
    docRef,
    (snapshot) => {
      callback(snapshot.exists() ? snapshot.data() : null);
    },
    (error) => onError?.(error)
  );
}

export async function updateCamera(
  id: string,
  data: Partial<Pick<Camera, "name" | "location" | "status" | "config">>
): Promise<void> {
  const docRef = doc(db, "cameras", id);
  await updateDoc(docRef, data);
}

export async function deleteCamera(id: string): Promise<void> {
  const docRef = doc(db, "cameras", id);
  await deleteDoc(docRef);
}
