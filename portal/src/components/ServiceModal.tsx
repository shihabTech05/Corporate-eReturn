import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Download, Search, Printer } from 'lucide-react';
import {
  DEMO_REPRESENTATIVES,
  Language,
  NBR_SERVICES,
  ServiceId,
  TDS_SECTION_RATES,
} from '../data/services';
import {
  calculateTdsDeduction,
  formatBdtNumber,
  PsrVerificationResult,
  validateSupportTicket,
  validateTinRegistration,
  verifyPsrRecord,
} from '../utils/taxPortalLogic';

interface ServiceModalProps {
  activeService: ServiceId | null;
  initialSubTab?: string;
  language: Language;
  onClose: () => void;
}

export function ServiceModal({
  activeService,
  initialSubTab,
  language,
  onClose,
}: ServiceModalProps) {
  const serviceMeta = NBR_SERVICES.find((s) => s.id === activeService);

  // eReturn state
  const [eReturnTab, setEReturnTab] = useState<'file' | 'express'>(
    initialSubTab === 'express' ? 'express' : 'file'
  );
  const [eReturnTin, setEReturnTin] = useState('482910384756');
  const [eReturnStarted, setEReturnStarted] = useState(false);

  // eTIN state
  const [tinForm, setTinForm] = useState({
    fullName: '',
    nidNumber: '',
    mobileNumber: '',
    dateOfBirth: '',
  });
  const [tinErrors, setTinErrors] = useState<Record<string, string>>({});
  const [generatedTin, setGeneratedTin] = useState<string | null>(null);

  // PSR state
  const [psrTin, setPsrTin] = useState('');
  const [psrYear, setPsrYear] = useState('2025-2026');
  const [psrResult, setPsrResult] = useState<PsrVerificationResult | null>(null);

  // TRMS state
  const [repQuery, setRepQuery] = useState('');
  const [authorizedReps, setAuthorizedReps] = useState<Record<string, boolean>>({
    'rep-1': true,
  });

  // eTDS state
  const [tdsGross, setTdsGross] = useState('250000');
  const [tdsSectionIdx, setTdsSectionIdx] = useState(1);
  const [tdsHasTin, setTdsHasTin] = useState(true);
  const [challanCreated, setChallanCreated] = useState(false);

  // eTaxService state
  const [ticketForm, setTicketForm] = useState({
    tin: '',
    email: '',
    category: 'eReturn Filing Assistance',
    message: '',
  });
  const [ticketErrors, setTicketErrors] = useState<Record<string, string>>({});
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  useEffect(() => {
    setEReturnTab(initialSubTab === 'express' ? 'express' : 'file');
  }, [initialSubTab, activeService]);

  useEffect(() => {
    if (!activeService) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeService, onClose]);

  if (!activeService || !serviceMeta) return null;

  const selectedTdsSection = TDS_SECTION_RATES[tdsSectionIdx] ?? TDS_SECTION_RATES[0];
  const tdsCalc = calculateTdsDeduction(
    Number(tdsGross.replace(/[^\d]/g, '')) || 0,
    selectedTdsSection.rate,
    tdsHasTin
  );

  const filteredReps = DEMO_REPRESENTATIVES.filter((rep) => {
    const q = repQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      rep.name.toLowerCase().includes(q) ||
      rep.licenseNo.toLowerCase().includes(q) ||
      rep.zone.toLowerCase().includes(q)
    );
  });

  const handleTinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTinRegistration(tinForm);
    setTinErrors(res.errors);
    if (res.valid) {
      const suffix = tinForm.nidNumber.slice(-6).padStart(6, '0');
      setGeneratedTin(`781024${suffix}`);
    }
  };

  const handlePsrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPsrResult(verifyPsrRecord(psrTin, psrYear));
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateSupportTicket(ticketForm);
    setTicketErrors(res.errors);
    if (res.valid) {
      setTicketRef(`NBR-DESK-${Math.floor(100000 + Math.random() * 900000)}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B1E15]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-service-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#DCE2DB] rounded-2xl shadow-xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white px-6 py-5 border-b border-[#EDF1EC] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#006A4E]">
              {language === 'bn' ? serviceMeta.bnMeta : serviceMeta.meta}
            </p>
            <h2
              id="modal-service-title"
              className="mt-1 text-xl font-bold font-display text-[#0F291E]"
            >
              {language === 'bn' ? serviceMeta.bnTitle : serviceMeta.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service dialog"
            className="w-10 h-10 rounded-lg border border-[#DCE2DB] flex items-center justify-center text-[#3B5247] hover:bg-[#F3F6F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006A4E] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {activeService === 'ereturn' && (
            <div className="space-y-5">
              <div className="inline-flex p-1 bg-[#F1F5F2] rounded-lg border border-[#DCE2DB]">
                <button
                  type="button"
                  onClick={() => setEReturnTab('file')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    eReturnTab === 'file'
                      ? 'bg-white text-[#0F291E] shadow-xs'
                      : 'text-[#4A6155] hover:text-[#0F291E]'
                  }`}
                >
                  File Tax Return
                </button>
                <button
                  type="button"
                  onClick={() => setEReturnTab('express')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    eReturnTab === 'express'
                      ? 'bg-white text-[#0F291E] shadow-xs'
                      : 'text-[#4A6155] hover:text-[#0F291E]'
                  }`}
                >
                  Download Express Certificate
                </button>
              </div>

              {eReturnTab === 'file' ? (
                <div className="space-y-4">
                  <p className="text-sm text-[#3B5247] leading-relaxed">
                    Enter your 12-digit eTIN to start an online Individual Return for Assessment Year 2026–2027.
                  </p>
                  <div>
                    <label
                      htmlFor="ereturn-tin"
                      className="block text-sm font-medium text-[#213B2E] mb-1.5"
                    >
                      Taxpayer eTIN
                    </label>
                    <input
                      id="ereturn-tin"
                      type="text"
                      value={eReturnTin}
                      onChange={(e) => setEReturnTin(e.target.value)}
                      className="w-full h-11 px-3.5 font-mono text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setEReturnStarted(true)}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00553E] rounded-lg cursor-pointer"
                    >
                      Continue to Return Workspace
                    </button>
                  </div>

                  {eReturnStarted && (
                    <div className="p-4 rounded-xl bg-[#F2F7F4] border border-[#C3DBC9] text-sm text-[#0F291E] space-y-2">
                      <div className="flex items-center gap-2 font-semibold text-[#00553E]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Draft Session Initialized for TIN {eReturnTin}</span>
                      </div>
                      <p className="text-xs text-[#3B5247]">
                        Pre-filled salary & source tax schedules loaded for Assessment Year 2026–2027. Ready for income declaration & submission.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-5 rounded-xl bg-[#F8FAF8] border border-[#DCE2DB] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#006A4E]">
                        EXPRESS PSR CERTIFICATE PREVIEW
                      </span>
                      <span className="font-mono text-xs text-[#546B5F]">AY 2025–2026</span>
                    </div>
                    <p className="text-sm font-semibold text-[#0F291E]">
                      Tariqul Islam Chowdhury · eTIN 482910384756
                    </p>
                    <p className="text-xs text-[#4A6155] font-mono">
                      Ref: NBR-PSR-2025-8841209 · Circle-042 · Taxes Zone-02, Dhaka
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00553E] rounded-lg cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Print / Save Express Certificate</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {activeService === 'etin' && (
            <form onSubmit={handleTinSubmit} className="space-y-4" noValidate>
              <p className="text-sm text-[#3B5247]">
                Register as a new taxpayer with your National ID (NID) to receive a 12-digit eTIN.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Full Name (as per NID)
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={tinForm.fullName}
                    onChange={(e) => setTinForm({ ...tinForm, fullName: e.target.value })}
                    placeholder="Anisur Rahman"
                    className="w-full h-11 px-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                  {tinErrors.fullName && (
                    <p className="mt-1 text-xs text-[#8F1D2C]">{tinErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-nid" className="block text-sm font-medium text-[#213B2E] mb-1">
                    NID Number (10, 13, or 17 digits)
                  </label>
                  <input
                    id="reg-nid"
                    type="text"
                    value={tinForm.nidNumber}
                    onChange={(e) => setTinForm({ ...tinForm, nidNumber: e.target.value })}
                    placeholder="1992261234567"
                    className="w-full h-11 px-3 font-mono text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                  {tinErrors.nidNumber && (
                    <p className="mt-1 text-xs text-[#8F1D2C]">{tinErrors.nidNumber}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-mobile" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="reg-mobile"
                    type="tel"
                    value={tinForm.mobileNumber}
                    onChange={(e) => setTinForm({ ...tinForm, mobileNumber: e.target.value })}
                    placeholder="01711223344"
                    className="w-full h-11 px-3 font-mono text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                  {tinErrors.mobileNumber && (
                    <p className="mt-1 text-xs text-[#8F1D2C]">{tinErrors.mobileNumber}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-dob" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Date of Birth
                  </label>
                  <input
                    id="reg-dob"
                    type="date"
                    value={tinForm.dateOfBirth}
                    onChange={(e) => setTinForm({ ...tinForm, dateOfBirth: e.target.value })}
                    className="w-full h-11 px-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                  {tinErrors.dateOfBirth && (
                    <p className="mt-1 text-xs text-[#8F1D2C]">{tinErrors.dateOfBirth}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00553E] rounded-lg cursor-pointer"
              >
                Verify NID & Generate eTIN
              </button>

              {generatedTin && (
                <div className="p-4 rounded-xl bg-[#F2F7F4] border border-[#C3DBC9] space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#00553E]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>eTIN Registration Validated</span>
                  </div>
                  <p className="text-sm text-[#0F291E]">
                    Assigned 12-Digit eTIN:{' '}
                    <span className="font-mono font-bold tabular-nums">{generatedTin}</span>
                  </p>
                </div>
              )}
            </form>
          )}

          {activeService === 'psr' && (
            <form onSubmit={handlePsrSubmit} className="space-y-4" noValidate>
              <p className="text-sm text-[#3B5247]">
                Verify a taxpayer&apos;s Proof of Submission of Return (PSR) for banking, passport, or trade license compliance.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="modal-psr-tin" className="block text-sm font-medium text-[#213B2E] mb-1">
                    12-Digit eTIN
                  </label>
                  <input
                    id="modal-psr-tin"
                    type="text"
                    value={psrTin}
                    onChange={(e) => setPsrTin(e.target.value)}
                    placeholder="482910384756"
                    className="w-full h-11 px-3 font-mono text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                </div>
                <div>
                  <label htmlFor="modal-psr-ay" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Assessment Year
                  </label>
                  <select
                    id="modal-psr-ay"
                    value={psrYear}
                    onChange={(e) => setPsrYear(e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  >
                    <option value="2025-2026">2025–2026</option>
                    <option value="2024-2025">2024–2025</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00553E] rounded-lg cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Check PSR Authenticity</span>
              </button>

              {psrResult && !psrResult.valid && (
                <div className="p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F2C6C8] flex items-start gap-2 text-sm text-[#8F1D2C]">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{psrResult.error}</span>
                </div>
              )}

              {psrResult?.valid && psrResult.record && (
                <div className="p-4 rounded-xl bg-[#F2F7F4] border border-[#C3DBC9] space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#00553E]">
                      Verified · {psrResult.record.taxpayerName}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#006A4E] hover:underline cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                  </div>
                  <p className="font-mono text-xs text-[#3B5247]">
                    {psrResult.record.acknowledgementNo} · {psrResult.record.circle} ·{' '}
                    {psrResult.record.zone}
                  </p>
                </div>
              )}
            </form>
          )}

          {activeService === 'trms' && (
            <div className="space-y-4">
              <p className="text-sm text-[#3B5247]">
                Authorize or revoke licensed Income Tax Practitioners (ITP) and Chartered Accountants to manage your eReturn filings.
              </p>
              <div>
                <label htmlFor="trms-search" className="block text-sm font-medium text-[#213B2E] mb-1">
                  Search Licensed Tax Representatives
                </label>
                <input
                  id="trms-search"
                  type="text"
                  value={repQuery}
                  onChange={(e) => setRepQuery(e.target.value)}
                  placeholder="Search by name, license number, or zone..."
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                />
              </div>

              <div className="divide-y divide-[#EDF1EC] border border-[#DCE2DB] rounded-xl">
                {filteredReps.map((rep) => {
                  const isAuth = Boolean(authorizedReps[rep.id]);
                  return (
                    <div
                      key={rep.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0F291E]">{rep.name}</p>
                        <p className="text-xs text-[#546B5F] mt-0.5">
                          {rep.designation} · <span className="font-mono">{rep.licenseNo}</span> ·{' '}
                          {rep.zone}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAuthorizedReps((prev) => ({ ...prev, [rep.id]: !isAuth }))
                        }
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          isAuth
                            ? 'bg-[#F2F7F4] border-[#006A4E] text-[#006A4E]'
                            : 'bg-white border-[#CFD8CE] text-[#213B2E] hover:bg-[#F8FAF8]'
                        }`}
                      >
                        {isAuth ? 'Authorized' : 'Grant Mandate'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeService === 'etds' && (
            <div className="space-y-4">
              <p className="text-sm text-[#3B5247]">
                Compute withholding Tax Deducted at Source (TDS) by Income Tax Act section and generate an eTDS Challan summary.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tds-section" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Deduction Section
                  </label>
                  <select
                    id="tds-section"
                    value={tdsSectionIdx}
                    onChange={(e) => setTdsSectionIdx(Number(e.target.value))}
                    className="w-full h-11 px-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  >
                    {TDS_SECTION_RATES.map((sec, idx) => (
                      <option key={sec.code} value={idx}>
                        {sec.code} — {sec.label} ({sec.rate}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tds-gross" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Gross Bill / Payment Amount (BDT)
                  </label>
                  <input
                    id="tds-gross"
                    type="text"
                    inputMode="numeric"
                    value={tdsGross}
                    onChange={(e) => setTdsGross(e.target.value.replace(/[^\d]/g, ''))}
                    className="w-full h-11 px-3 font-mono text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-[#213B2E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={tdsHasTin}
                  onChange={(e) => setTdsHasTin(e.target.checked)}
                  className="w-4 h-4 accent-[#006A4E] rounded"
                />
                <span>Payee holds valid 12-digit eTIN & PSR (prevents 1.5x withholding surcharge)</span>
              </label>

              <div className="p-4 rounded-xl bg-[#F8FAF8] border border-[#DCE2DB] grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-[#546B5F]">Applied TDS Rate</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#0F291E]">
                    {tdsCalc.ratePercent}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#546B5F]">TDS Withheld</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#006A4E]">
                    ৳{formatBdtNumber(tdsCalc.tdsAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#546B5F]">Net Vendor Payable</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#0F291E]">
                    ৳{formatBdtNumber(tdsCalc.netPayable)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setChallanCreated(true)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00553E] rounded-lg cursor-pointer"
              >
                Prepare Automated eTDS Challan
              </button>

              {challanCreated && (
                <div className="p-3.5 rounded-xl bg-[#F2F7F4] border border-[#C3DBC9] text-sm text-[#00553E] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    eTDS Challan draft ready for ৳{formatBdtNumber(tdsCalc.tdsAmount)} under{' '}
                    {selectedTdsSection.code}.
                  </span>
                </div>
              )}
            </div>
          )}

          {activeService === 'etaxservice' && (
            <form onSubmit={handleTicketSubmit} className="space-y-4" noValidate>
              <p className="text-sm text-[#3B5247]">
                Submit a direct support request to the National Board of Revenue online tax service team.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sup-tin" className="block text-sm font-medium text-[#213B2E] mb-1">
                    eTIN (Optional)
                  </label>
                  <input
                    id="sup-tin"
                    type="text"
                    value={ticketForm.tin}
                    onChange={(e) => setTicketForm({ ...ticketForm, tin: e.target.value })}
                    placeholder="482910384756"
                    className="w-full h-11 px-3 font-mono text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                  {ticketErrors.tin && (
                    <p className="mt-1 text-xs text-[#8F1D2C]">{ticketErrors.tin}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="sup-email" className="block text-sm font-medium text-[#213B2E] mb-1">
                    Email Address
                  </label>
                  <input
                    id="sup-email"
                    type="email"
                    value={ticketForm.email}
                    onChange={(e) => setTicketForm({ ...ticketForm, email: e.target.value })}
                    placeholder="taxpayer@example.com"
                    className="w-full h-11 px-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                  />
                  {ticketErrors.email && (
                    <p className="mt-1 text-xs text-[#8F1D2C]">{ticketErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="sup-cat" className="block text-sm font-medium text-[#213B2E] mb-1">
                  Support Topic
                </label>
                <select
                  id="sup-cat"
                  value={ticketForm.category}
                  onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                  className="w-full h-11 px-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                >
                  <option value="eReturn Filing Assistance">eReturn Filing Assistance</option>
                  <option value="eTIN Zone / Circle Transfer">eTIN Zone / Circle Transfer</option>
                  <option value="PSR Verification Discrepancy">PSR Verification Discrepancy</option>
                  <option value="eTDS Challan Reconciliation">eTDS Challan Reconciliation</option>
                </select>
              </div>

              <div>
                <label htmlFor="sup-msg" className="block text-sm font-medium text-[#213B2E] mb-1">
                  Query Details
                </label>
                <textarea
                  id="sup-msg"
                  rows={3}
                  value={ticketForm.message}
                  onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                  placeholder="Describe your question or technical issue..."
                  className="w-full p-3 text-sm bg-[#F8FAF8] border border-[#CFD8CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#006A4E]"
                />
                {ticketErrors.message && (
                  <p className="mt-1 text-xs text-[#8F1D2C]">{ticketErrors.message}</p>
                )}
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00553E] rounded-lg cursor-pointer"
              >
                Submit Support Ticket
              </button>

              {ticketRef && (
                <div className="p-4 rounded-xl bg-[#F2F7F4] border border-[#C3DBC9] flex items-center gap-2 text-sm text-[#00553E]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Ticket logged successfully. Reference:{' '}
                    <strong className="font-mono">{ticketRef}</strong>
                  </span>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
