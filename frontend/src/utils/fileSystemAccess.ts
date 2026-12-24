/**
 * Feature-detected wrapper for the browser File System Access API.
 * Strictly permission-based and degrades gracefully where unsupported.
 * Never claims physical media sanitization or hidden-block erasure.
 */

interface FileHandleLike {
  name: string;
  getFile: () => Promise<File>;
  remove?: () => Promise<void>;
  queryPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window;
}

export function isHandleRemoveSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'FileSystemFileHandle' in window &&
    'remove' in (window as unknown as { FileSystemFileHandle: { prototype: object } }).FileSystemFileHandle.prototype
  );
}

export async function pickLocalFileWithHandle(): Promise<{ file: File; handle: FileHandleLike }> {
  if (!isFileSystemAccessSupported()) {
    throw new Error('File System Access API is not supported in this browser. Use the standard file picker instead.');
  }
  const picker = (window as unknown as { showOpenFilePicker: (opts?: object) => Promise<FileHandleLike[]> })
    .showOpenFilePicker;
  const handles = await picker({ multiple: false });
  if (!handles || handles.length === 0) {
    throw new Error('No file selected.');
  }
  const handle = handles[0];
  const file = await handle.getFile();
  return { file, handle };
}

export async function requestLogicalDeleteOnHandle(handle: FileHandleLike): Promise<{
  supported: boolean;
  deleted: boolean;
  message: string;
}> {
  if (!handle.remove) {
    return {
      supported: false,
      deleted: false,
      message:
        'Your browser does not support FileSystemFileHandle.remove() for logical deletion. Delete the original file manually via your OS file manager after verifying your encrypted backup.',
    };
  }
  if (handle.requestPermission) {
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') {
      return {
        supported: true,
        deleted: false,
        message: 'Permission denied by user. Original file was not modified or deleted.',
      };
    }
  }
  await handle.remove();
  return {
    supported: true,
    deleted: true,
    message:
      'Browser-level logical deletion completed. Physical sanitization of underlying storage blocks (wear leveling, FTL, snapshots) is NOT verified.',
  };
}
