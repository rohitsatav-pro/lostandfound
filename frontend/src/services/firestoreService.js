import {
  collection, doc, query, where, getDocs, getDoc, orderBy, limit,
  writeBatch, serverTimestamp, Timestamp, updateDoc, setDoc,
} from "firebase/firestore";
import { db } from "./firebase.js";
import { DEFAULT_EXPIRY_DAYS } from "../constants.js";

// Creates the report, its photos (items/<id>/photos/p0..p2) and, for found items,
// the private verification answer in one atomic batch.
export async function createReport({ user, type, fields, photos, privateAnswer }) {
  const itemRef = doc(collection(db, "items"));
  const batch = writeBatch(db);

  const expires = new Date();
  expires.setDate(expires.getDate() + (await getExpiryDays()));

  batch.set(itemRef, {
    ...fields,
    type,
    status: "active",
    ownerId: user.uid,
    ownerName: user.displayName || "Student",
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromDate(expires),
  });

  photos.forEach((data, i) => {
    batch.set(doc(db, "items", itemRef.id, "photos", `p${i}`), { data, order: i });
  });

  if (type === "found" && privateAnswer) {
    batch.set(doc(db, "items", itemRef.id, "private", "verification"), { answer: privateAnswer });
  }
  await batch.commit();
  return itemRef.id;
}

// Sorted in the browser to avoid needing a composite Firestore index.
export async function getMyItems(uid) {
  const snap = await getDocs(query(collection(db, "items"), where("ownerId", "==", uid)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export const markRecovered = (id) => updateDoc(doc(db, "items", id), { status: "recovered" });

export async function deleteReport(item) {
  const batch = writeBatch(db);
  for (let i = 0; i < (item.imageCount || 0); i++) batch.delete(doc(db, "items", item.id, "photos", `p${i}`));
  if (item.type === "found") batch.delete(doc(db, "items", item.id, "private", "verification"));
  batch.delete(doc(db, "items", item.id));
  await batch.commit();
}

// ---------- Phase 5: browsing ----------
export const isExpired = (item) => item.status === "active" && item.expiresAt?.toMillis?.() < Date.now();

// Active and recovered reports; expired ones are hidden by the callers. Filtering happens in the browser.
export async function getBrowseItems() {
  const snap = await getDocs(query(collection(db, "items"), where("status", "in", ["active", "recovered"]), limit(300)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getRecentItems(n = 4) {
  const all = (await getBrowseItems()).filter((i) => i.status === "active" && !isExpired(i));
  return all.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, n);
}

export async function getItem(id) {
  const snap = await getDoc(doc(db, "items", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getItemPhotos(id) {
  const snap = await getDocs(query(collection(db, "items", id, "photos"), orderBy("order")));
  return snap.docs.map((d) => d.data().data);
}

// ---------- Phase 8: admin-configurable expiry ----------
export async function getExpiryDays() {
  try {
    const snap = await getDoc(doc(db, "settings", "app"));
    const days = snap.data()?.expiryDays;
    return Number.isInteger(days) && days >= 1 && days <= 365 ? days : DEFAULT_EXPIRY_DAYS;
  } catch {
    return DEFAULT_EXPIRY_DAYS;
  }
}

export async function saveExpiryDays(days) {
  await setDoc(doc(db, "settings", "app"), { expiryDays: days });
}
