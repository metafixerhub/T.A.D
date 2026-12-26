import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  Search,
  ShieldCheck,
  Building2,
  Calendar,
  CalendarClock,
  Clock3,
  GraduationCap,
  User,
  Hash,
  Award,
  Download,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  FileText,
  Users,
  Sparkles,
  StickyNote,
  HeartHandshake,
  Info,
  AlertCircle,
  XCircle,
  Loader2
} from 'lucide-react';
import {
  verifyPublicCertificate,
  getPublicCertificateImageUrl,
  isPdfContentType
} from '../certificateApi';
import {
  CERTIFICATE_STATUS_META,
  formatCertificateDate,
  hasAnyBeneficiaryField
} from '../certificateHelpers';
import '../certificate-verification.css';

const NOT_FOUND_FALLBACK = 'Certificate Not Found. Please check the certificate number and try again.';

const LightSpinner = () => <Loader2 size={17} className="cv-spin" />;

const PublicCertificateVerify = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [numberInput, setNumberInput] = useState(() => searchParams.get('number') || '');
  const [loading, setLoading] = useState(false);
  const [certificate, setCertificate] = useState(null);
  const [notFound, setNotFound] = useState(null);
  const [error, setError] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const resultRef = useRef(null);
  const autoVerifiedRef = useRef(false);

  const runVerification = useCallback(async (rawNumber, { syncUrl = true } = {}) => {
    const trimmed = String(rawNumber || '').trim();
    if (!trimmed) {
      setError('Please enter a certificate number to verify.');
      setNotFound(null);
      setCertificate(null);
      return;
    }
    setError(null);
    setNotFound(null);
    setCertificate(null);
    setPreviewOpen(false);
    setZoom(1);
    setLoading(true);
    if (syncUrl) {
      setSearchParams({ number: trimmed }, { replace: false });
    }
    try {
      const data = await verifyPublicCertificate(trimmed);
      if (data?.found && data.certificate) {
        setCertificate(data.certificate);
        setTimeout(() => {
          resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      } else {
        setNotFound(data?.message || NOT_FOUND_FALLBACK);
      }
    } catch (err) {
      setError(err.message || 'Unable to verify the certificate right now. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [setSearchParams]);

  useEffect(() => {
    if (autoVerifiedRef.current) return;
    autoVerifiedRef.current = true;
    const initialNumber = searchParams.get('number');
    if (initialNumber && initialNumber.trim()) {
      runVerification(initialNumber, { syncUrl: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!previewOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPreviewOpen(false);
      if (event.key === '+' || event.key === '=') setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)));
      if (event.key === '-') setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
      if (event.key === '0') setZoom(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [previewOpen]);

  const handleSubmit = (event) => {
    event.preventDefault();
    runVerification(numberInput);
  };

  const openPreview = () => {
    setZoom(1);
    setPreviewOpen(true);
  };

  const statusMeta = certificate
    ? (CERTIFICATE_STATUS_META[certificate.status] || CERTIFICATE_STATUS_META.Pending)
    : CERTIFICATE_STATUS_META.Pending;
  const StatusIcon = statusMeta.Icon;
  const isPdf = certificate ? isPdfContentType(certificate.imageContentType) : false;
  const imageUrl = certificate ? getPublicCertificateImageUrl(certificate) : '';
  const downloadUrl = certificate ? getPublicCertificateImageUrl(certificate, { download: true }) : '';
  const beneficiary = certificate?.beneficiary;
  const showBeneficiary = Boolean(beneficiary && hasAnyBeneficiaryField(beneficiary));
  const instructors = Array.isArray(certificate?.instructorNames) ? certificate.instructorNames : [];
  const skills = Array.isArray(certificate?.specialSkills) ? certificate.specialSkills : [];
  const safeDownloadName = certificate
    ? `Certificate-${String(certificate.certificateNumber || 'original').replace(/[^a-z0-9-_]+/gi, '-')}${isPdf ? '.pdf' : certificate.imageContentType === 'image/png' ? '.png' : '.jpg'}`
    : 'certificate';

  return (
    <div className="cv-page">
      <section className="cv-hero">
        <div className="cv-container">
          <div className="cv-eyebrow">
            <ShieldCheck size={14} /> Official Certificate Verification
          </div>
          <h1>Verify a HAITED Certificate</h1>
          <p>
            Enter the certificate number printed on the certificate to confirm its authenticity,
            view its current verification status, and inspect the original uploaded document.
          </p>
        </div>
      </section>

      <div className="cv-container">
        <div className="cv-search-card">
          <form className="cv-search-form" onSubmit={handleSubmit}>
            <div className="cv-input-wrap">
              <Hash size={18} />
              <input
                type="text"
                className="cv-input"
                value={numberInput}
                onChange={(e) => setNumberInput(e.target.value)}
                placeholder="Enter Certificate Number (e.g. HAITED-2026-001)"
                aria-label="Certificate Number"
                autoComplete="off"
                maxLength={120}
              />
            </div>
            <button type="submit" className="cv-btn cv-btn-primary" disabled={loading}>
              {loading ? <LightSpinner /> : <Search size={17} />}
              {loading ? 'Verifying...' : 'Verify Certificate'}
            </button>
          </form>
        </div>

        {error && (
          <div className="cv-alert cv-alert--error cv-not-found" role="alert">
            <AlertCircle size={20} />
            <div>
              <span>{error}</span>
            </div>
          </div>
        )}

        {notFound && !loading && (
          <div className="cv-alert cv-alert--error cv-not-found" role="alert" ref={resultRef}>
            <XCircle size={20} />
            <div>
              <span>{notFound}</span>
            </div>
          </div>
        )}

        {certificate && !loading && (
          <div className="cv-result" ref={resultRef}>
            <div className="cv-card">
              <div className="cv-result-header">
                <div>
                  <div className="cv-eyebrow" style={{ marginBottom: '10px' }}>
                    <BadgeCheck size={14} /> Certificate Record Found
                  </div>
                  <h2>{certificate.courseName}</h2>
                  <p>{certificate.issuingOrganization}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="cv-info-label" style={{ justifyContent: 'flex-end', marginBottom: '8px' }}>
                    Current Verification Status
                  </div>
                  <span className={`cv-badge cv-badge-lg ${statusMeta.className}`}>
                    <StatusIcon size={17} />
                    {statusMeta.label}
                  </span>
                  <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
                    {statusMeta.description}
                  </p>
                </div>
              </div>

              <div className="cv-result-body">
                <div>
                  <h3 className="cv-section-title">
                    <FileText size={18} /> Certificate Information
                  </h3>
                  <div className="cv-info-grid">
                    <div className="cv-info-item">
                      <div className="cv-info-label"><User size={12} /> Certificate Holder Name</div>
                      <div className="cv-info-value">{certificate.holderName}</div>
                    </div>
                    <div className="cv-info-item">
                      <div className="cv-info-label"><Hash size={12} /> Certificate Number</div>
                      <div className="cv-info-value cv-info-value--mono">{certificate.certificateNumber}</div>
                    </div>
                    <div className="cv-info-item">
                      <div className="cv-info-label"><GraduationCap size={12} /> Course Name</div>
                      <div className="cv-info-value">{certificate.courseName}</div>
                    </div>
                    <div className="cv-info-item">
                      <div className="cv-info-label"><Building2 size={12} /> Issuing Organization</div>
                      <div className="cv-info-value">{certificate.issuingOrganization}</div>
                    </div>
                    <div className="cv-info-item">
                      <div className="cv-info-label"><Calendar size={12} /> Issue Date</div>
                      <div className="cv-info-value">{formatCertificateDate(certificate.issueDate)}</div>
                    </div>
                    {certificate.expiryDate && (
                      <div className="cv-info-item">
                        <div className="cv-info-label"><CalendarClock size={12} /> Expiry Date</div>
                        <div className="cv-info-value">{formatCertificateDate(certificate.expiryDate)}</div>
                      </div>
                    )}
                    {certificate.totalCourseHours !== null && certificate.totalCourseHours !== undefined && (
                      <div className="cv-info-item">
                        <div className="cv-info-label"><Clock3 size={12} /> Total Course Hours</div>
                        <div className="cv-info-value">{certificate.totalCourseHours} hours</div>
                      </div>
                    )}
                    {certificate.grade && (
                      <div className="cv-info-item">
                        <div className="cv-info-label"><Award size={12} /> Grade / Achievement</div>
                        <div className="cv-info-value">{certificate.grade}</div>
                      </div>
                    )}
                    {instructors.length > 0 && (
                      <div className="cv-info-item cv-info-item--wide">
                        <div className="cv-info-label"><Users size={12} /> Instructor Names</div>
                        <div className="cv-chip-list">
                          {instructors.map((name, idx) => (
                            <span className="cv-chip" key={`${name}-${idx}`}>{name}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {skills.length > 0 && (
                      <div className="cv-info-item cv-info-item--wide">
                        <div className="cv-info-label"><Sparkles size={12} /> Special Skills Covered</div>
                        <div className="cv-chip-list">
                          {skills.map((skill, idx) => (
                            <span className="cv-chip" key={`${skill}-${idx}`}>{skill}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {certificate.courseDescription && (
                      <div className="cv-info-item cv-info-item--wide">
                        <div className="cv-info-label"><Info size={12} /> Course Description</div>
                        <div className="cv-info-value">{certificate.courseDescription}</div>
                      </div>
                    )}
                    {certificate.additionalNotes && (
                      <div className="cv-info-item cv-info-item--wide">
                        <div className="cv-info-label"><StickyNote size={12} /> Additional Notes</div>
                        <div className="cv-info-value">{certificate.additionalNotes}</div>
                      </div>
                    )}
                  </div>
                </div>

                {showBeneficiary && (
                  <div className="cv-beneficiary-card">
                    <h3 className="cv-section-title" style={{ color: '#a7f3d0' }}>
                      <HeartHandshake size={18} color="#34d399" /> Beneficiary Information
                    </h3>
                    <div className="cv-info-grid">
                      {beneficiary.beneficiaryName && (
                        <div className="cv-info-item">
                          <div className="cv-info-label"><User size={12} /> Beneficiary Name</div>
                          <div className="cv-info-value">{beneficiary.beneficiaryName}</div>
                        </div>
                      )}
                      {beneficiary.beneficiaryId && (
                        <div className="cv-info-item">
                          <div className="cv-info-label"><Hash size={12} /> Beneficiary ID</div>
                          <div className="cv-info-value cv-info-value--mono">{beneficiary.beneficiaryId}</div>
                        </div>
                      )}
                      {beneficiary.programName && (
                        <div className="cv-info-item">
                          <div className="cv-info-label"><GraduationCap size={12} /> Program / Scholarship Name</div>
                          <div className="cv-info-value">{beneficiary.programName}</div>
                        </div>
                      )}
                      {beneficiary.sponsoringOrganization && (
                        <div className="cv-info-item">
                          <div className="cv-info-label"><Building2 size={12} /> Sponsoring Organization</div>
                          <div className="cv-info-value">{beneficiary.sponsoringOrganization}</div>
                        </div>
                      )}
                      {beneficiary.supportProvided && (
                        <div className="cv-info-item cv-info-item--wide">
                          <div className="cv-info-label"><HeartHandshake size={12} /> Support or Benefits Provided</div>
                          <div className="cv-info-value">{beneficiary.supportProvided}</div>
                        </div>
                      )}
                      {beneficiary.additionalInfo && (
                        <div className="cv-info-item cv-info-item--wide">
                          <div className="cv-info-label"><Info size={12} /> Additional Information</div>
                          <div className="cv-info-value">{beneficiary.additionalInfo}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="cv-section-title">
                    <BadgeCheck size={18} /> Original Uploaded Certificate
                  </h3>
                  <div className="cv-doc-panel">
                    <div className="cv-doc-toolbar">
                      <div className="cv-doc-toolbar-label">
                        <FileText size={17} color="#60a5fa" />
                        {isPdf ? 'Original Certificate (PDF)' : 'Original Certificate Image'}
                      </div>
                      <div className="cv-doc-toolbar-actions">
                        {certificate.hasImage && (
                          <button type="button" className="cv-btn cv-btn-secondary cv-btn-sm" onClick={openPreview}>
                            <Maximize2 size={14} /> Full Screen Preview
                          </button>
                        )}
                        {certificate.hasImage && !isPdf && (
                          <button type="button" className="cv-btn cv-btn-secondary cv-btn-sm" onClick={openPreview}>
                            <ZoomIn size={14} /> Zoom In
                          </button>
                        )}
                        {certificate.hasImage && certificate.allowDownload && (
                          <a
                            className="cv-btn cv-btn-primary cv-btn-sm"
                            href={downloadUrl}
                            download={safeDownloadName}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download size={14} /> Download Original
                          </a>
                        )}
                      </div>
                    </div>

                    {certificate.hasImage ? (
                      isPdf ? (
                        <div className="cv-doc-frame">
                          <iframe src={imageUrl} title={`Original certificate PDF for ${certificate.certificateNumber}`} />
                        </div>
                      ) : (
                        <div className="cv-doc-frame">
                          <img
                            src={imageUrl}
                            alt={`Original uploaded certificate for ${certificate.holderName}`}
                            onClick={openPreview}
                          />
                        </div>
                      )
                    ) : (
                      <div className="cv-alert cv-alert--warning">
                        <AlertCircle size={18} />
                        <span>The original certificate document is not available.</span>
                      </div>
                    )}

                    {certificate.hasImage && !isPdf && (
                      <p style={{ margin: '10px 2px 0', fontSize: '0.78rem', color: '#7c8da6' }}>
                        Click the certificate to open a full-screen preview with zoom controls.
                        {!certificate.allowDownload && ' Downloading the original file has been disabled by the administrator.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {previewOpen && certificate && createPortal(
        <div
          className="cv-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Certificate full screen preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
        >
          <div className="cv-preview-modal">
            <div className="cv-modal-header">
              <div className="cv-modal-title">
                <BadgeCheck size={18} color="#60a5fa" />
                <span>Original Certificate — {certificate.certificateNumber}</span>
              </div>
              <div className="cv-modal-controls">
                {!isPdf && (
                  <>
                    <button
                      type="button"
                      className="cv-btn cv-btn-secondary cv-btn-icon"
                      onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                      title="Zoom out"
                      aria-label="Zoom out"
                    >
                      <ZoomOut size={16} />
                    </button>
                    <span className="cv-zoom-readout">{Math.round(zoom * 100)}%</span>
                    <button
                      type="button"
                      className="cv-btn cv-btn-secondary cv-btn-icon"
                      onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                      title="Zoom in"
                      aria-label="Zoom in"
                    >
                      <ZoomIn size={16} />
                    </button>
                    <button
                      type="button"
                      className="cv-btn cv-btn-secondary cv-btn-icon"
                      onClick={() => setZoom(1)}
                      title="Reset zoom"
                      aria-label="Reset zoom"
                    >
                      <RotateCcw size={16} />
                    </button>
                  </>
                )}
                {certificate.allowDownload && (
                  <a
                    className="cv-btn cv-btn-primary cv-btn-sm"
                    href={downloadUrl}
                    download={safeDownloadName}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download size={14} /> Download
                  </a>
                )}
                <button
                  type="button"
                  className="cv-btn cv-btn-secondary cv-btn-icon"
                  onClick={() => setPreviewOpen(false)}
                  title="Close preview"
                  aria-label="Close preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className={`cv-modal-body${isPdf ? '' : ' cv-modal-body--image'}`}>
              {isPdf ? (
                <iframe src={imageUrl} title={`Certificate PDF ${certificate.certificateNumber}`} />
              ) : (
                <div
                  className="cv-zoom-stage"
                  style={{ justifyContent: zoom > 1 ? 'flex-start' : 'center' }}
                >
                  <img
                    src={imageUrl}
                    alt={`Full size certificate for ${certificate.holderName}`}
                    style={{ width: `${zoom * 100}%`, maxWidth: 'none', height: 'auto' }}
                    draggable="false"
                  />
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default PublicCertificateVerify;
