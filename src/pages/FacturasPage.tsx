import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Filter,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import facturaEjemplo from '../assets/factura-ejemplo.png';
import {
  getInvoiceFile,
  invoiceStats,
  loadInvoices,
  saveInvoiceFile,
  saveInvoices,
  type InvoiceStatus,
  type StoredInvoice,
} from '../lib/invoices';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(date)
    .replace('.', '');
}

function StatusPill({ status }: { status: InvoiceStatus }) {
  const styles: Record<InvoiceStatus, string> = {
    APROBADA: 'bg-emerald-100 text-emerald-700',
    PENDIENTE: 'bg-amber-100 text-amber-700',
    RECHAZADA: 'bg-rose-100 text-rose-700',
    ANULADA: 'bg-slate-200 text-slate-700',
  };
  const labels: Record<InvoiceStatus, string> = {
    APROBADA: 'Aprobada',
    PENDIENTE: 'Pendiente',
    RECHAZADA: 'Rechazada',
    ANULADA: 'Anulada',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>{labels[status]}</span>;
}

interface UploadDrawerProps {
  open: boolean;
  onClose: () => void;
  onExtracted: (file: File, date: string) => void;
}

function UploadDrawer({ open, onClose, onExtracted }: UploadDrawerProps) {
  const { profile } = useAuth();
  const isProcessor = profile?.role?.name === 'PROCESADOR';
  const fileInput = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(todayIso());
  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setExtracting(false);
      setDate(todayIso());
    }
  }, [open]);

  const selectFile = (next: File | null) => {
    if (!next) return;
    const allowed = ['application/pdf', 'application/xml', 'text/xml'];
    if (!allowed.includes(next.type) && !/\.(pdf|xml)$/i.test(next.name)) return;
    setFile(next);
    setExtracting(true);
    window.setTimeout(() => {
      setExtracting(false);
      onExtracted(next, date);
    }, 700);
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-slate-950/45" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[500px] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600"><FileUp className="h-5 w-5 text-white" /></div>
            <div>
              <h2 className="font-bold text-slate-800">Cargar Documento</h2>
              <p className="text-xs text-slate-500">Factura — {profile?.branch?.name ?? 'Sucursal asignada'}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">Fecha del documento <span className="text-rose-500">*</span></label>
          <div className="relative mb-5">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <label className="mb-1.5 block text-sm font-semibold text-slate-700">Archivo PDF o XML <span className="text-rose-500">*</span></label>
          <input ref={fileInput} type="file" accept=".pdf,.xml,application/pdf,application/xml,text/xml" className="hidden" onChange={(e) => selectFile(e.target.files?.[0] ?? null)} />
          <button type="button" onClick={() => fileInput.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); selectFile(e.dataTransfer.files?.[0] ?? null); }} className="flex h-48 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white text-center hover:border-blue-400 hover:bg-blue-50/30">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100"><Upload className="h-5 w-5 text-slate-500" /></div>
            <p className="text-sm font-semibold text-slate-700">Arrastra el PDF o XML o haz clic</p>
            <p className="mt-1 text-xs text-slate-400">Solo archivos PDF o XML — máximo 10 MB</p>
            {file && <p className="mt-3 max-w-[85%] truncate text-xs font-medium text-blue-600">{file.name}</p>}
          </button>

          {extracting && <div className="mt-5"><div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Extrayendo información...</div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full w-2/3 animate-pulse rounded-full bg-blue-500" /></div></div>}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-200 px-5 py-4">
          <button onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancelar</button>
          <button disabled={!file || extracting} onClick={() => file && onExtracted(file, date)} className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><Upload className="h-4 w-4" /> Cargar</button>
        </div>
      </aside>
    </>
  );
}

interface ExtractionModalProps {
  open: boolean;
  file: File | null;
  onClose: () => void;
  onSave: (values: { number: string; provider: string; total: string }) => void;
}

function ExtractionModal({ open, file, onClose, onSave }: ExtractionModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [number, setNumber] = useState('001-012-023435842');
  const [provider, setProvider] = useState('MEGADATOS SA');
  const [total, setTotal] = useState('$34.49');

  useEffect(() => {
    if (!open || !file) return;
    const url = URL.createObjectURL(file);
    setPdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, open]);

  if (!open) return null;
  const isPdf = file?.type === 'application/pdf' || /\.pdf$/i.test(file?.name ?? '');

  return (
    <div className="fixed inset-0 z-[60] bg-white">
      <div className="flex h-screen w-screen flex-col bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Extracción de Datos de Factura</h2>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
          <div className="min-h-0 overflow-hidden border-r border-slate-200 bg-slate-100 p-3">
            {isPdf && pdfUrl ? (
              <iframe title="Vista previa de factura" src={`${pdfUrl}#view=FitH`} className="h-full min-h-[500px] w-full rounded-lg border border-slate-300 bg-white" />
            ) : (
              <img src={facturaEjemplo} alt="Factura" className="h-full w-full object-contain" />
            )}
          </div>
          <div className="min-h-0 overflow-y-auto p-6">
            <SectionTitle>Datos del Emisor:</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Field label="RUC Emisor" defaultValue="1791287541001" />
              <ControlledField label="Razón Social Emisor" value={provider} onChange={setProvider} />
              <div className="col-span-2"><Field label="Dirección Matriz" defaultValue="NUNEZ DE VELA E313 Y ATAHUALPA, QUITO" /></div>
            </div>
            <SectionTitle>Datos del Receptor:</SectionTitle>
            <div className="grid grid-cols-2 gap-3"><Field label="RUC Receptor" defaultValue="1717521817001" /><Field label="Razón Social Receptor" defaultValue="EDUARDO XAVIER SEGURA BRIONES" /></div>
            <SectionTitle>Detalles de la Factura:</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Fecha de Emisión" defaultValue="01/07/2026" />
              <ControlledField label="Nro. de Factura" value={number} onChange={setNumber} />
              <Field label="Número de Autorización (49 dígitos)" defaultValue="0107202601179128754100120010120234358421791882710" />
              <Field label="Establecimiento / Punto de Emisión" defaultValue="001 / 012" />
              <SelectField label="Concepto de Pago" defaultValue="Servicios de Internet" />
              <Field label="Clave de Acceso" defaultValue="0107202601179128754100120010120234358421791882710" />
            </div>
            <SectionTitle>Valores y Desglose:</SectionTitle>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Field label="Valor sin IVA" defaultValue="$29.99" /><Field label="IVA (15%)" defaultValue="$4.50" /><Field label="ICE / Otros" defaultValue="$0.00" /><ControlledField label="Valor Total" value={total} onChange={setTotal} /></div>
            <SectionTitle>Campos de Usuario:</SectionTitle>
            <div className="grid grid-cols-2 gap-3"><Field label="Días para pago" defaultValue="15" /><Field label="Observaciones de Pago" defaultValue="Servicio mensual de internet corporativo." /></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button onClick={onClose} className="rounded-xl border border-rose-300 px-5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">Rechazar Extracción</button>
          <button onClick={() => onSave({ number, provider, total })} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Validar y Guardar</button>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 mt-5 border-b border-slate-200 pb-2 text-sm font-bold text-slate-800 first:mt-0">{children}</h3>;
}
function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span><input defaultValue={defaultValue} className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500" /></label>;
}
function ControlledField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span><input value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500" /></label>;
}
function SelectField({ label, defaultValue }: { label: string; defaultValue: string }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span><select defaultValue={defaultValue} className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"><option>{defaultValue}</option><option>Servicios profesionales</option><option>Compra de bienes</option></select></label>;
}

export function FacturasPage() {
  const { profile } = useAuth();
  const isProcessor = profile?.role?.name === 'PROCESADOR';
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [extractionOpen, setExtractionOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [invoices, setInvoices] = useState<StoredInvoice[]>(() => loadInvoices());
  const [toast, setToast] = useState('');
  const [errorToast, setErrorToast] = useState('');

  useEffect(() => saveInvoices(invoices), [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((row) => row.name.toLowerCase().includes(q) || row.number.toLowerCase().includes(q));
  }, [invoices, search]);

  const stats = invoiceStats(invoices);

  const openExtraction = (file: File, date: string) => {
    setSelectedFile(file);
    setSelectedDate(date);
    setExtractionOpen(true);
  };

  const saveExtraction = async (values: { number: string; provider: string; total: string }) => {
    const normalized = values.number.replace(/\s/g, '').toLowerCase();
    const duplicate = invoices.some((item) => item.number.replace(/\s/g, '').toLowerCase() === normalized);
    if (duplicate) {
      setErrorToast('Factura Duplicada');
      window.setTimeout(() => setErrorToast(''), 4000);
      return;
    }
    if (!selectedFile) return;

    const id = crypto.randomUUID();
    await saveInvoiceFile(id, selectedFile);
    const displayDate = formatDate(selectedDate);
    const next: StoredInvoice = {
      id,
      date: displayDate,
      name: `${values.provider} — Internet`,
      number: values.number,
      status: 'PENDIENTE',
      registeredAt: displayDate,
      fileName: selectedFile.name,
      fileType: selectedFile.type || 'application/octet-stream',
      total: values.total,
      uploadedBy: profile?.full_name ?? 'Usuario cargador',
    };
    setInvoices((prev) => [next, ...prev]);
    setExtractionOpen(false);
    setDrawerOpen(false);
    setSelectedFile(null);
    setToast('Factura validada y guardada correctamente.');
    window.setTimeout(() => setToast(''), 3500);
  };

  const downloadInvoice = async (invoice: StoredInvoice) => {
    const blob = await getInvoiceFile(invoice.id);
    if (!blob) {
      setErrorToast(invoice.id.startsWith('demo-') ? 'El PDF de ejemplo no está almacenado.' : 'No se encontró el archivo PDF.');
      window.setTimeout(() => setErrorToast(''), 3500);
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = invoice.fileName || `factura-${invoice.number}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const processInvoice = (invoice: StoredInvoice, nextStatus: 'APROBADA' | 'RECHAZADA') => {
    const comment = window.prompt(
      nextStatus === 'APROBADA' ? 'Comentario del procesador (opcional):' : 'Motivo del rechazo:'
    );
    if (comment === null) return;
    const updated = invoices.map((item) => item.id === invoice.id ? {
      ...item,
      status: nextStatus,
      processorName: profile?.full_name ?? 'Usuario procesador',
      processorComment: comment.trim(),
      processedAt: new Date().toISOString(),
    } : item);
    setInvoices(updated);
    setToast(nextStatus === 'APROBADA' ? 'Factura aprobada correctamente.' : 'Factura rechazada correctamente.');
    window.setTimeout(() => setToast(''), 3500);
  };


  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h1 className="text-2xl font-bold text-slate-800">Facturas</h1><p className="mt-0.5 text-sm text-slate-500">Total documentos cargados <span className="ml-1 text-xs">{profile?.branch?.name ?? 'Sucursal asignada'}</span></p></div>
        <div className="flex items-center gap-2"><button onClick={() => setInvoices(loadInvoices())} className="rounded-xl border border-slate-300 p-2.5 text-slate-600 hover:bg-slate-100"><RefreshCw className="h-4 w-4" /></button>{!isProcessor && <button onClick={() => setDrawerOpen(true)} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" /> Cargar Documento</button>}</div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Mis facturas', stats.total, 'bg-white text-slate-800'],
          ['Pendientes', stats.pending, 'bg-amber-50 text-amber-700'],
          ['Aprobados', stats.approved, 'bg-emerald-50 text-emerald-700'],
          ['Rechazados', stats.rejected, 'bg-rose-50 text-rose-700'],
        ].map(([label, value, cls]) => <div key={String(label)} className={`rounded-xl border border-slate-200 px-4 py-3 ${cls}`}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>)}
      </div>

      <div className="flex gap-2 rounded-xl border border-slate-200 bg-white p-3"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por comprobante o nombre..." className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" /></div><button className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50"><Filter className="h-4 w-4" /> Filtros</button></div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"><FileText className="h-4 w-4" /> Mis Documentos</div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Comprobante</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Registrado</th><th className="px-4 py-3 text-center">PDF</th>{isProcessor && <th className="px-4 py-3 text-center">Procesar</th>}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((row, index) => <tr key={row.id} className="hover:bg-slate-50"><td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3 text-slate-600">{row.date}</td><td className="px-4 py-3"><div className="flex items-center gap-2 font-medium text-slate-700"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50"><FileText className="h-3.5 w-3.5 text-blue-600" /></span>{row.name}</div></td><td className="px-4 py-3"><span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{row.number}</span></td><td className="px-4 py-3"><StatusPill status={row.status} /></td><td className="px-4 py-3 text-slate-500">{row.registeredAt}</td><td className="px-4 py-3 text-center"><button type="button" title="Descargar PDF" onClick={() => void downloadInvoice(row)} className="rounded p-2 text-blue-600 hover:bg-blue-50"><Download className="h-4 w-4" /></button></td>{isProcessor && <td className="px-4 py-3"><div className="flex justify-center gap-2"><button disabled={row.status !== 'PENDIENTE'} onClick={() => processInvoice(row, 'APROBADA')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Aprobar</button><button disabled={row.status !== 'PENDIENTE'} onClick={() => processInvoice(row, 'RECHAZADA')} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Rechazar</button></div></td>}</tr>)}</tbody></table></div>
      </div>

      {toast && <div className="fixed bottom-5 right-5 z-[80] flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg"><CheckCircle2 className="h-4 w-4" />{toast}</div>}
      {errorToast && <div className="fixed bottom-5 right-5 z-[90] flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-lg"><X className="h-4 w-4" />{errorToast}</div>}

      <UploadDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} onExtracted={openExtraction} />
      <ExtractionModal open={extractionOpen} file={selectedFile} onClose={() => setExtractionOpen(false)} onSave={(values) => void saveExtraction(values)} />
    </div>
  );
}

export default FacturasPage;
