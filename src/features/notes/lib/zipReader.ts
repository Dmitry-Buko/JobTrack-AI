/**
 * Лёгкий zero-dependency распаковщик ZIP для браузера (и Node 18+),
 * использующий Central Directory и встроенный DecompressionStream('deflate-raw').
 */

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const EOCD_SIGNATURE = 0x06054b50;
const CD_SIGNATURE = 0x02014b50;
const LFH_SIGNATURE = 0x04034b50;

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Браузер не поддерживает DecompressionStream для распаковки ZIP');
  }
  const stream = new Blob([compressed as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

/** Извлекает первый .html-файл из ZIP-архива Microsoft Whiteboard в виде UTF-8 строки. */
export async function extractHtmlFromZip(buffer: ArrayBuffer): Promise<string | null> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Поиск End of Central Directory (EOCD) с конца файла
  const minOffset = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Некорректный ZIP-архив (не найдена сигнатура EOCD)');
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');

  let pos = cdOffset;
  for (let i = 0; i < entryCount; i += 1) {
    if (pos + 46 > bytes.length || view.getUint32(pos, true) !== CD_SIGNATURE) {
      break;
    }

    const compressionMethod = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const fileNameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);

    const nameBytes = bytes.subarray(pos + 46, pos + 46 + fileNameLen);
    const fileName = decoder.decode(nameBytes);
    pos += 46 + fileNameLen + extraLen + commentLen;

    if (!fileName.toLowerCase().endsWith('.html') && !fileName.toLowerCase().endsWith('.htm')) {
      continue;
    }

    if (view.getUint32(localHeaderOffset, true) !== LFH_SIGNATURE) {
      throw new Error(`Повреждённый заголовок файла ${fileName} в ZIP-архиве`);
    }
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    let unpacked: Uint8Array;
    if (compressionMethod === 0) {
      unpacked = rawSlice;
    } else if (compressionMethod === 8) {
      unpacked = await inflateRaw(rawSlice);
    } else {
      throw new Error(`Неподдерживаемый метод сжатия ZIP (${compressionMethod})`);
    }

    return decoder.decode(unpacked);
  }

  return null;
}
