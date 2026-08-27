/** EMVCo MPM / QRIS TLV helpers */

export type QrisField = {
  tag: string;
  length: number;
  value: string;
};

export type ParsedQris = {
  fields: QrisField[];
  merchantName: string;
  merchantCity: string;
  nmid: string;
  terminalId: string;
  postalCode: string;
  mcc: string;
  country: string;
  raw: string;
  crcValid: boolean;
};

const MERCHANT_NAME_MAX = 25;

export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc =
        (crc & 0x8000) !== 0
          ? ((crc << 1) ^ 0x1021) & 0xffff
          : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function parseTlv(payload: string): QrisField[] {
  const fields: QrisField[] = [];
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const length = Number.parseInt(payload.slice(i + 2, i + 4), 10);
    if (Number.isNaN(length) || i + 4 + length > payload.length) {
      throw new Error("Payload QRIS tidak valid (TLV rusak).");
    }
    const value = payload.slice(i + 4, i + 4 + length);
    fields.push({ tag, length, value });
    i += 4 + length;
    if (tag === "63") break;
  }
  return fields;
}

function findField(fields: QrisField[], tag: string): QrisField | undefined {
  return fields.find((f) => f.tag === tag);
}

function nestedValue(parent: string, tag: string): string {
  try {
    return findField(parseTlv(parent), tag)?.value ?? "";
  } catch {
    return "";
  }
}

export function parseQris(raw: string): ParsedQris {
  const payload = raw.trim();
  if (!payload.startsWith("000201")) {
    throw new Error("Ini bukan payload QRIS/EMVCo yang dikenali.");
  }

  const fields = parseTlv(payload);
  const crcField = findField(fields, "63");
  const body = payload.slice(0, -4);
  const crcValid = Boolean(
    crcField && crcField.value.toUpperCase() === crc16CcittFalse(body),
  );

  const mai = findField(fields, "51")?.value ?? findField(fields, "26")?.value ?? "";
  const additional = findField(fields, "62")?.value ?? "";

  return {
    fields,
    merchantName: findField(fields, "59")?.value ?? "",
    merchantCity: findField(fields, "60")?.value ?? "",
    nmid: nestedValue(mai, "02") || nestedValue(findField(fields, "51")?.value ?? "", "02"),
    terminalId: nestedValue(additional, "07"),
    postalCode: findField(fields, "61")?.value ?? "",
    mcc: findField(fields, "52")?.value ?? "",
    country: findField(fields, "58")?.value ?? "",
    raw: payload,
    crcValid,
  };
}

export function normalizeMerchantName(name: string): string {
  const cleaned = name.replace(/\s+/g, " ").trim().toUpperCase();
  if (!cleaned) throw new Error("Nama merchant tidak boleh kosong.");
  if (cleaned.length > MERCHANT_NAME_MAX) {
    throw new Error(`Nama merchant maksimal ${MERCHANT_NAME_MAX} karakter.`);
  }
  // EMVCo: printable ASCII
  if (!/^[\x20-\x7E]+$/.test(cleaned)) {
    throw new Error("Nama merchant hanya boleh karakter ASCII biasa.");
  }
  return cleaned;
}

export function rebuildPayload(fields: QrisField[]): string {
  const withoutCrc = fields
    .filter((f) => f.tag !== "63")
    .map((f) => `${f.tag}${String(f.length).padStart(2, "0")}${f.value}`)
    .join("");
  const withHeader = `${withoutCrc}6304`;
  return `${withHeader}${crc16CcittFalse(withHeader)}`;
}

/** Ganti tag 59 (Merchant Name), hitung ulang CRC tag 63. Rekening/NMID tetap. */
export function renameMerchant(raw: string, newName: string): string {
  const name = normalizeMerchantName(newName);
  const fields = parseTlv(raw.trim()).map((field) => {
    if (field.tag !== "59") return field;
    return { tag: "59", length: name.length, value: name };
  });

  if (!fields.some((f) => f.tag === "59")) {
    throw new Error("Tag nama merchant (59) tidak ditemukan di QRIS.");
  }

  return rebuildPayload(fields);
}

export const MERCHANT_NAME_LIMIT = MERCHANT_NAME_MAX;
