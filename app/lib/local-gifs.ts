export const gifSizeLimit = 20 * 1024 * 1024;

async function withGifStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("emocontex-media", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("gifs");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("gifs", mode);
      const request = operation(transaction.objectStore("gifs"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  } finally {
    db.close();
  }
}

export async function hasGifHeader(file: Blob) {
  const header = await file.slice(0, 6).text();
  return header === "GIF87a" || header === "GIF89a";
}

export function readGif(id: string): Promise<Blob | undefined> {
  return withGifStore("readonly", store => store.get(id));
}

export function storeGif(id: string, file: File) {
  return withGifStore("readwrite", store => store.add(file, id));
}

export function removeGif(id: string) {
  return withGifStore("readwrite", store => store.delete(id));
}

const gifLoopBlock = new Uint8Array([0x21, 0xff, 0x0b, ...new TextEncoder().encode("NETSCAPE2.0"), 3, 1, 0, 0, 0]);
const gifLoopIdentifiers = ["NETSCAPE2.0", "ANIMEXTS1.0"].map(value => new TextEncoder().encode(value));

function gifColorTableSize(flags: number) {
  return flags & 0x80 ? 3 * (2 << (flags & 7)) : 0;
}

export async function loopGif(file: Blob) {
  if (!(await hasGifHeader(file))) return file;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const firstBlock = 13 + gifColorTableSize(bytes[10]);
  let loopFound = false;
  let changed = false;
  let offset = firstBlock;

  while (offset < bytes.length && bytes[offset] !== 0x3b) {
    const block = bytes[offset++];
    if (block === 0x21) {
      const label = bytes[offset++];
      if (label === 0xff && bytes[offset] === 11 &&
        gifLoopIdentifiers.some(identifier => identifier.every((byte, index) => bytes[offset + 1 + index] === byte)) &&
        bytes[offset + 12] === 3 && bytes[offset + 13] === 1) {
        loopFound = true;
        if (bytes[offset + 14] || bytes[offset + 15]) {
          bytes[offset + 14] = bytes[offset + 15] = 0;
          changed = true;
        }
      }
    } else if (block === 0x2c && offset + 9 < bytes.length) {
      offset += 10 + gifColorTableSize(bytes[offset + 8]);
    } else {
      return file;
    }

    while (offset < bytes.length) {
      const length = bytes[offset++];
      if (!length) break;
      offset += length;
    }
  }

  if (bytes[offset] !== 0x3b) return file;
  if (loopFound) return changed ? new Blob([bytes], { type: "image/gif" }) : file;
  const parts = [bytes.slice(0, firstBlock), gifLoopBlock, bytes.slice(firstBlock)];
  parts[0][4] = 0x39;
  return new Blob(parts, { type: "image/gif" });
}
