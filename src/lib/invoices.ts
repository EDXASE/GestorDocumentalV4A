export type InvoiceStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'ANULADA';

export type StoredInvoice = {
  id: string;
  date: string;
  name: string;
  number: string;
  status: InvoiceStatus;
  registeredAt: string;
  fileName: string;
  fileType: string;
  total?: string;
  uploadedBy?: string;
  processorName?: string;
  processorComment?: string;
  processedAt?: string;
};

export const INVOICES_STORAGE_KEY = 'gestor_documental_facturas_v1';
export const INVOICES_CHANGED_EVENT = 'gestor-invoices-changed';
const DB_NAME = 'gestor-documental-files';
const STORE_NAME = 'invoice-files';

export const DEMO_INVOICES: StoredInvoice[] = [];

export function loadInvoices(): StoredInvoice[] {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredInvoice[];
    if (!Array.isArray(parsed)) return [];
    // Limpia definitivamente los registros de demostración de versiones anteriores.
    const cleaned = parsed.filter((invoice) => !invoice.id.startsWith('demo-'));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveInvoices(invoices: StoredInvoice[]) {
  localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));
  window.dispatchEvent(new CustomEvent(INVOICES_CHANGED_EVENT));
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveInvoiceFile(id: string, file: Blob): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getInvoiceFile(id: string): Promise<Blob | null> {
  const db = await openDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return blob;
}

export function invoiceStats(invoices: StoredInvoice[]) {
  return {
    total: invoices.length,
    pending: invoices.filter((item) => item.status === 'PENDIENTE').length,
    approved: invoices.filter((item) => item.status === 'APROBADA').length,
    rejected: invoices.filter((item) => item.status === 'RECHAZADA').length,
    annulled: invoices.filter((item) => item.status === 'ANULADA').length,
  };
}


export function invoiceDateToIso(value: string): string {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
  if (iso) return iso;
  const months: Record<string, string> = { ene: '01', feb: '02', mar: '03', abr: '04', may: '05', jun: '06', jul: '07', ago: '08', sep: '09', oct: '10', nov: '11', dic: '12' };
  const match = value.toLowerCase().match(/(\d{1,2})\s+([a-záéíóú]{3})\s+(\d{4})/);
  if (!match) return new Date().toISOString().slice(0, 10);
  return `${match[3]}-${months[match[2]] ?? '01'}-${match[1].padStart(2, '0')}`;
}

export function invoiceStatusToDocumentState(status: InvoiceStatus): 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'ANULADO' {
  if (status === 'APROBADA') return 'APROBADO';
  if (status === 'RECHAZADA') return 'RECHAZADO';
  if (status === 'ANULADA') return 'ANULADO';
  return 'PENDIENTE';
}

export async function downloadStoredInvoice(invoice: StoredInvoice): Promise<boolean> {
  const blob = await getInvoiceFile(invoice.id);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = invoice.fileName || `factura-${invoice.number}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
