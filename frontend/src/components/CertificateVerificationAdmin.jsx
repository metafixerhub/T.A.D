import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  BadgeCheck,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  Download,
  X,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  LayoutDashboard,
  LockKeyhole,
  FileText,
  Image as ImageIcon,
  Users,
  HeartHandshake,
  GraduationCap,
  Building2,
  Calendar,
  CalendarClock,
  Clock3,
  Award,
  Hash,
  User,
  Sparkles,
  StickyNote,
  Loader2,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';
import {
  ADMIN_PASSCODE_FALLBACK,
  adminLogin,
  verifyAdminSession,
  fetchAdminCertificates,
  createAdminCertificate,
  updateAdminCertificate,
  updateAdminCertificateStatus,
  deleteAdminCertificate,
  downloadAdminCertificateImage,
  getPublicCertificateImageUrl,
  isPdfContentType,
  getAdminToken,
  clearAdminToken
} from '../certificateApi';
import {
  CERTIFICATE_STATUS_OPTIONS,
  CERTIFICATE_STATUS_META,
  formatCertificateDate,
  toDateInputValue
} from '../certificateHelpers';
import '../certificate-verification.css';

const MAX_CERT_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_FILE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.pdf'];

const EMPTY_FORM = {
  certificateNumber: '',
  holderName: '',
  status: 'Pending',
  courseName: '',
  courseDescription: '',
  issuingOrganization: '',
  issueDate: '',
  expiryDate: '',
  totalCourseHours: '',
  instructorNames: '',
  specialSkills: '',
  grade: '',
  additionalNotes: '',
  allowDownload: false,
  beneficiaryName: '',
  beneficiaryId: '',
  programName: '',
  sponsoringOrganization: '',
  supportProvided: '',
  additionalInfo: '',
  beneficiaryIsPublic: false
};

function certificateToForm(certificate) {
  if (!certificate) return { ...EMPTY_FORM };
  const beneficiary = certificate.beneficiary || {};
  return {
    certificateNumber: certificate.certificateNumber || '',
    holderName: certificate.holderName || '',
    status: certificate.status || 'Pending',
    courseName: certificate.courseName || '',
    courseDescription: certificate.courseDescription || '',
    issuingOrganization: certificate.issuingOrganization || '',
    issueDate: toDateInputValue(certificate.issueDate),
    expiryDate: toDateInputValue(certificate.expiryDate),
    totalCourseHours: certificate.totalCourseHours ?? '',
    instructorNames: Array.isArray(certificate.instructorNames) ? certificate.instructorNames.join(', ') : '',
    specialSkills: Array.isArray(certificate.specialSkills) ? certificate.specialSkills.join(', ') : '',
    grade: certificate.grade || '',
    additionalNotes: certificate.additionalNotes || '',
    allowDownload: !!certificate.allowDownload,
    beneficiaryName: beneficiary.beneficiaryName || '',
    beneficiaryId: beneficiary.beneficiaryId || '',
    programName: beneficiary.programName || '',
    sponsoringOrganization: beneficiary.sponsoringOrganization || '',
    supportProvided: beneficiary.supportProvided || '',
    additionalInfo: beneficiary.additionalInfo || '',
    beneficiaryIsPublic: !!beneficiary.isPublic
  };
}

function validateSelectedFile(file) {
  if (!file) return '';
  const name = file.name || '';
  const dotIndex = name.lastIndexOf('.');
  const ext = dotIndex >= 0 ? name.slice(dotIndex).toLowerCase() : '';
  if (!ALLOWED_FILE_EXTENSIONS.includes(ext)) {
    return 'Invalid file type. Only PNG, JPG, JPEG, and PDF files are allowed.';
  }
  if (file.size > MAX_CERT_FILE_BYTES) {
    return 'File is too large. Maximum allowed size is 10 MB.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  return '';
}

function StatusBadge({ status, large = false }) {
  const meta = CERTIFICATE_STATUS_META[status] || CERTIFICATE_STATUS_META.Pending;
  const Icon = meta.Icon;
  return (
    <span className={`cv-badge ${meta.className}${large ? ' cv-badge-lg' : ''}`}>
      <Icon size={large ? 17 : 13} />
      {meta.label}
    </span>
  );
}

/* --------------------------------------------------------------------------
   Copyable info block for admin preview
   -------------------------------------------------------------------------- */
const InfoItem = ({ icon: Icon, label, children, wide = false }) => (
  <div className={`cv-info-item${wide ? ' cv-info-item--wide' : ''}`}>
    <div className="cv-info-label">{Icon && <Icon size={12} />} {label}</div>
    <div className="cv-info-value">{children}</div>
  </div>
);

/* --------------------------------------------------------------------------
   Add / Edit Certificate Modal
   -------------------------------------------------------------------------- */
function CertificateFormModal({ mode, certificate, onClose, onSaved, onSessionExpired }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState(() => (isEdit ? certificateToForm(certificate) : { ...EMPTY_FORM }));
  const [file, setFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, submitting]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] || null;
    const validationMessage = validateSelectedFile(selected);
    if (validationMessage) {
      setFormError(validationMessage);
      setFile(null);
      setFileInputKey((k) => k + 1);
      return;
    }
    setFormError('');
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const requiredFields = [
      ['certificateNumber', 'Certificate Number'],
      ['holderName', 'Certificate Holder Name'],
      ['status', 'Certificate Status'],
      ['courseName', 'Course Name'],
      ['courseDescription', 'Course Description'],
      ['issuingOrganization', 'Issuing Organization'],
      ['issueDate', 'Issue Date']
    ];
    for (const [key, label] of requiredFields) {
      if (!String(form[key] || '').trim()) {
        setFormError(`Please enter ${label}.`);
        return;
      }
    }
    if (!isEdit && !file) {
      setFormError('Please upload the original certificate image (PNG, JPG, JPEG, or PDF).');
      return;
    }
    const fileValidation = validateSelectedFile(file);
    if (fileValidation) {
      setFormError(fileValidation);
      return;
    }
    if (form.expiryDate && form.issueDate && form.expiryDate < form.issueDate) {
      setFormError('Expiry Date cannot be earlier than Issue Date.');
      return;
    }
    if (form.totalCourseHours !== '' && form.totalCourseHours !== null) {
      const hours = Number(form.totalCourseHours);
      if (!Number.isFinite(hours) || hours < 0) {
        setFormError('Total Course Hours must be a valid non-negative number.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      const textFields = [
        'certificateNumber',
        'holderName',
        'status',
        'courseName',
        'courseDescription',
        'issuingOrganization',
        'issueDate',
        'expiryDate',
        'totalCourseHours',
        'instructorNames',
        'specialSkills',
        'grade',
        'additionalNotes',
        'beneficiaryName',
        'beneficiaryId',
        'programName',
        'sponsoringOrganization',
        'supportProvided',
        'additionalInfo'
      ];
      textFields.forEach((key) => {
        const value = form[key] ?? '';
        formData.append(key, String(value));
      });
      formData.append('allowDownload', form.allowDownload ? 'true' : 'false');
      formData.append('beneficiaryIsPublic', form.beneficiaryIsPublic ? 'true' : 'false');
      if (file) formData.append('certificateImage', file);

      if (isEdit && certificate?._id) {
        await updateAdminCertificate(certificate._id, formData);
        onSaved('Certificate updated successfully.');
      } else {
        await createAdminCertificate(formData);
        onSaved('Certificate added successfully.');
      }
    } catch (err) {
      if (err?.status === 401) {
        clearAdminToken();
        onSessionExpired?.();
        return;
      }
      if (!err?.status) {
        setFormError('Unable to reach the server. Please check your connection and try again.');
      } else {
        setFormError(err.message || 'Failed to save certificate. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const existingImage = isEdit ? certificate?.certificateImage : null;
  const existingIsPdf = isPdfContentType(existingImage?.contentType);
  const existingImageUrl = isEdit && certificate ? getPublicCertificateImageUrl(certificate) : '';

  return createPortal(
    <div
      className="cv-form-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit certificate' : 'Add new certificate'}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div className="cv-form-modal">
        <div className="cv-form-header">
          <h2>
            {isEdit ? <Pencil size={20} /> : <Plus size={20} />}
            {isEdit ? 'Edit Certificate' : 'Add New Certificate'}
          </h2>
          <button
            type="button"
            className="cv-btn cv-btn-secondary cv-btn-icon"
            onClick={onClose}
            disabled={submitting}
            title="Close form"
            aria-label="Close form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="cv-form-body">
            {formError && (
              <div className="cv-alert cv-alert--error" role="alert">
                <AlertCircle size={19} />
                <span>{formError}</span>
              </div>
            )}

            <div className="cv-form-section">
              <div className="cv-form-section-head">
                <h3><BadgeCheck size={17} /> Certificate Details</h3>
                <p className="cv-form-section-hint">Fields marked <span className="cv-required-star">*</span> are required.</p>
              </div>
              <div className="cv-form-grid">
                <div className="cv-form-field">
                  <label htmlFor="cert-number">Certificate Number <span className="cv-required-star">*</span></label>
                  <input
                    id="cert-number"
                    type="text"
                    className="cv-input"
                    value={form.certificateNumber}
                    onChange={(e) => updateField('certificateNumber', e.target.value)}
                    placeholder="e.g. HAITED-2026-001"
                    maxLength={120}
                    disabled={submitting}
                    required
                  />
                  <small>Must be unique. Verification is not case-sensitive.</small>
                </div>

                <div className="cv-form-field">
                  <label htmlFor="cert-holder">Certificate Holder Name <span className="cv-required-star">*</span></label>
                  <input
                    id="cert-holder"
                    type="text"
                    className="cv-input"
                    value={form.holderName}
                    onChange={(e) => updateField('holderName', e.target.value)}
                    placeholder="Full name of the certificate holder"
                    maxLength={200}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="cert-status">Certificate Status <span className="cv-required-star">*</span></label>
                  <select
                    id="cert-status"
                    className="cv-select"
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value)}
                    disabled={submitting}
                    required
                  >
                    {CERTIFICATE_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="cv-form-field">
                  <label htmlFor="cert-org">Issuing Organization <span className="cv-required-star">*</span></label>
                  <input
                    id="cert-org"
                    type="text"
                    className="cv-input"
                    value={form.issuingOrganization}
                    onChange={(e) => updateField('issuingOrganization', e.target.value)}
                    placeholder="e.g. HAITED"
                    maxLength={250}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="cert-course">Course Name / Title <span className="cv-required-star">*</span></label>
                  <input
                    id="cert-course"
                    type="text"
                    className="cv-input"
                    value={form.courseName}
                    onChange={(e) => updateField('courseName', e.target.value)}
                    placeholder="e.g. Full-Stack Web Development"
                    maxLength={250}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="cert-issue-date">Issue Date <span className="cv-required-star">*</span></label>
                  <input
                    id="cert-issue-date"
                    type="date"
                    className="cv-input"
                    value={form.issueDate}
                    onChange={(e) => updateField('issueDate', e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="cert-expiry-date">Expiry Date <span style={{ color: '#64748b', fontWeight: 500 }}>(Optional)</span></label>
                  <input
                    id="cert-expiry-date"
                    type="date"
                    className="cv-input"
                    value={form.expiryDate}
                    onChange={(e) => updateField('expiryDate', e.target.value)}
                    disabled={submitting}
                  />
                  <small>Leave blank if the certificate does not expire.</small>
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="cert-description">Course Description <span className="cv-required-star">*</span></label>
                  <textarea
                    id="cert-description"
                    className="cv-textarea"
                    value={form.courseDescription}
                    onChange={(e) => updateField('courseDescription', e.target.value)}
                    placeholder="Describe the course, learning outcomes, and scope..."
                    maxLength={5000}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="cert-file">Upload Original Certificate Image <span className="cv-required-star">*</span></label>
                  {isEdit && existingImage && (
                    <div className="cv-image-current">
                      <div className="cv-image-current-preview">
                        {existingIsPdf ? (
                          <FileText size={24} />
                        ) : (
                          <img src={existingImageUrl} alt="Current certificate" />
                        )}
                      </div>
                      <div className="cv-image-current-info">
                        <strong>{existingImage.originalName || existingImage.filename}</strong>
                        <span>
                          Current file • {existingIsPdf ? 'PDF' : 'Image'} • {existingImage.size ? `${(existingImage.size / 1024).toFixed(1)} KB` : ''}
                        </span>
                      </div>
                    </div>
                  )}
                  <input
                    key={fileInputKey}
                    id="cert-file"
                    type="file"
                    className="cv-file-input"
                    accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                    onChange={handleFileChange}
                    disabled={submitting}
                  />
                  <small>
                    PNG, JPG, JPEG, or PDF • Maximum 10 MB{isEdit ? ' • Leave empty to keep the current file' : ''}.
                    {file ? ` Selected: ${file.name} (${(file.size / 1024).toFixed(1)} KB)` : ''}
                  </small>
                </div>
              </div>
            </div>

            <div className="cv-form-section">
              <div className="cv-form-section-head">
                <h3><Sparkles size={17} /> Optional Certificate Details</h3>
              </div>
              <div className="cv-form-grid">
                <div className="cv-form-field">
                  <label htmlFor="cert-hours">Total Course Hours</label>
                  <input
                    id="cert-hours"
                    type="number"
                    min="0"
                    step="0.5"
                    className="cv-input"
                    value={form.totalCourseHours}
                    onChange={(e) => updateField('totalCourseHours', e.target.value)}
                    placeholder="e.g. 40"
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="cert-grade">Grade / Achievement</label>
                  <input
                    id="cert-grade"
                    type="text"
                    className="cv-input"
                    value={form.grade}
                    onChange={(e) => updateField('grade', e.target.value)}
                    placeholder="e.g. A+ / Distinction"
                    maxLength={120}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="cert-instructors">Teacher / Instructor Names</label>
                  <input
                    id="cert-instructors"
                    type="text"
                    className="cv-input"
                    value={form.instructorNames}
                    onChange={(e) => updateField('instructorNames', e.target.value)}
                    placeholder="Separate multiple names with commas"
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="cert-skills">Special Skills Covered</label>
                  <input
                    id="cert-skills"
                    type="text"
                    className="cv-input"
                    value={form.specialSkills}
                    onChange={(e) => updateField('specialSkills', e.target.value)}
                    placeholder="e.g. React, Node.js, MongoDB, API Security (comma-separated)"
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="cert-notes">Additional Notes</label>
                  <textarea
                    id="cert-notes"
                    className="cv-textarea"
                    value={form.additionalNotes}
                    onChange={(e) => updateField('additionalNotes', e.target.value)}
                    placeholder="Any additional public notes about this certificate..."
                    maxLength={5000}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label className="cv-check-row">
                    <input
                      type="checkbox"
                      checked={form.allowDownload}
                      onChange={(e) => updateField('allowDownload', e.target.checked)}
                      disabled={submitting}
                    />
                    <span>
                      Allow public download of the original certificate
                      <small>When enabled, visitors who verify this certificate can download the original uploaded file.</small>
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="cv-form-section cv-form-section--beneficiary">
              <div className="cv-form-section-head">
                <h3><HeartHandshake size={17} /> Beneficiary Information (Optional)</h3>
                <p className="cv-form-section-hint">Stored privately by default. Only shown publicly when explicitly enabled below.</p>
              </div>
              <div className="cv-form-grid">
                <div className="cv-form-field">
                  <label htmlFor="ben-name">Beneficiary Name</label>
                  <input
                    id="ben-name"
                    type="text"
                    className="cv-input"
                    value={form.beneficiaryName}
                    onChange={(e) => updateField('beneficiaryName', e.target.value)}
                    placeholder="Beneficiary full name"
                    maxLength={200}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="ben-id">Beneficiary ID</label>
                  <input
                    id="ben-id"
                    type="text"
                    className="cv-input"
                    value={form.beneficiaryId}
                    onChange={(e) => updateField('beneficiaryId', e.target.value)}
                    placeholder="e.g. BEN-2026-0142"
                    maxLength={120}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="ben-program">Program / Scholarship Name</label>
                  <input
                    id="ben-program"
                    type="text"
                    className="cv-input"
                    value={form.programName}
                    onChange={(e) => updateField('programName', e.target.value)}
                    placeholder="Program or scholarship name"
                    maxLength={250}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field">
                  <label htmlFor="ben-sponsor">Sponsoring Organization</label>
                  <input
                    id="ben-sponsor"
                    type="text"
                    className="cv-input"
                    value={form.sponsoringOrganization}
                    onChange={(e) => updateField('sponsoringOrganization', e.target.value)}
                    placeholder="Sponsoring organization"
                    maxLength={250}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="ben-support">Support or Benefits Provided</label>
                  <textarea
                    id="ben-support"
                    className="cv-textarea"
                    value={form.supportProvided}
                    onChange={(e) => updateField('supportProvided', e.target.value)}
                    placeholder="Describe the support, scholarship, or benefits provided..."
                    maxLength={2000}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label htmlFor="ben-additional">Additional Information</label>
                  <textarea
                    id="ben-additional"
                    className="cv-textarea"
                    value={form.additionalInfo}
                    onChange={(e) => updateField('additionalInfo', e.target.value)}
                    placeholder="Any other beneficiary details..."
                    maxLength={2000}
                    disabled={submitting}
                  />
                </div>

                <div className="cv-form-field cv-form-field--full">
                  <label className="cv-check-row">
                    <input
                      type="checkbox"
                      checked={form.beneficiaryIsPublic}
                      onChange={(e) => updateField('beneficiaryIsPublic', e.target.checked)}
                      disabled={submitting}
                    />
                    <span>
                      Mark beneficiary information as public
                      <small>Only when checked will the beneficiary details above appear on the public /verify-certificate page.</small>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="cv-form-footer">
            <button type="button" className="cv-btn cv-btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="cv-btn cv-btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={17} className="cv-spin" /> : isEdit ? <Pencil size={16} /> : <Plus size={17} />}
              {submitting ? 'Saving...' : isEdit ? 'Update Certificate' : 'Save Certificate'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* --------------------------------------------------------------------------
   Admin Certificate Preview Modal
   -------------------------------------------------------------------------- */
function CertificatePreviewModal({ certificate, onClose, onEdit, onSessionExpired }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const meta = CERTIFICATE_STATUS_META[certificate.status] || CERTIFICATE_STATUS_META.Pending;
  const isPdf = isPdfContentType(certificate.certificateImage?.contentType);
  const imageUrl = getPublicCertificateImageUrl(certificate);
  const beneficiary = certificate.beneficiary || {};
  const instructors = Array.isArray(certificate.instructorNames) ? certificate.instructorNames : [];
  const skills = Array.isArray(certificate.specialSkills) ? certificate.specialSkills : [];

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError('');
    try {
      const ext = isPdf ? '.pdf' : certificate.certificateImage?.contentType === 'image/png' ? '.png' : '.jpg';
      const filename = `Certificate-${String(certificate.certificateNumber || 'original').replace(/[^a-z0-9-_]+/gi, '-')}${ext}`;
      await downloadAdminCertificateImage(certificate._id, filename);
    } catch (err) {
      if (err?.status === 401) {
        clearAdminToken();
        onSessionExpired?.();
        return;
      }
      setDownloadError(err.message || 'Failed to download certificate image.');
    } finally {
      setDownloading(false);
    }
  };

  return createPortal(
    <div
      className="cv-form-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Certificate preview"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="cv-form-modal cv-form-modal--preview">
        <div className="cv-form-header">
          <h2><Eye size={20} /> Certificate Preview</h2>
          <button
            type="button"
            className="cv-btn cv-btn-secondary cv-btn-icon"
            onClick={onClose}
            title="Close preview"
            aria-label="Close preview"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cv-preview-summary">
          {downloadError && (
            <div className="cv-alert cv-alert--error">
              <AlertCircle size={18} />
              <span>{downloadError}</span>
            </div>
          )}

          <div className="cv-preview-badges">
            <StatusBadge status={certificate.status} large />
            <span style={{ color: '#94a3b8', fontSize: '0.84rem' }}>{meta.description}</span>
          </div>

          <div className="cv-info-grid">
            <InfoItem icon={User} label="Certificate Holder Name">{certificate.holderName}</InfoItem>
            <InfoItem icon={Hash} label="Certificate Number">
              <span className="cv-info-value--mono">{certificate.certificateNumber}</span>
            </InfoItem>
            <InfoItem icon={GraduationCap} label="Course Name">{certificate.courseName}</InfoItem>
            <InfoItem icon={Building2} label="Issuing Organization">{certificate.issuingOrganization}</InfoItem>
            <InfoItem icon={Calendar} label="Issue Date">{formatCertificateDate(certificate.issueDate)}</InfoItem>
            <InfoItem icon={CalendarClock} label="Expiry Date">
              {certificate.expiryDate ? formatCertificateDate(certificate.expiryDate) : 'No expiry date'}
            </InfoItem>
            <InfoItem icon={Clock3} label="Total Course Hours">
              {certificate.totalCourseHours !== null && certificate.totalCourseHours !== undefined
                ? `${certificate.totalCourseHours} hours`
                : 'Not specified'}
            </InfoItem>
            <InfoItem icon={Award} label="Grade / Achievement">{certificate.grade || 'Not specified'}</InfoItem>
            <InfoItem icon={Users} label="Instructor Names" wide>
              {instructors.length > 0 ? (
                <div className="cv-chip-list">
                  {instructors.map((name, idx) => <span className="cv-chip" key={`${name}-${idx}`}>{name}</span>)}
                </div>
              ) : 'Not specified'}
            </InfoItem>
            <InfoItem icon={Sparkles} label="Special Skills Covered" wide>
              {skills.length > 0 ? (
                <div className="cv-chip-list">
                  {skills.map((skill, idx) => <span className="cv-chip" key={`${skill}-${idx}`}>{skill}</span>)}
                </div>
              ) : 'Not specified'}
            </InfoItem>
            <InfoItem icon={FileText} label="Course Description" wide>
              {certificate.courseDescription}
            </InfoItem>
            <InfoItem icon={StickyNote} label="Additional Notes" wide>
              {certificate.additionalNotes || 'None'}
            </InfoItem>
            <InfoItem icon={Download} label="Public Download Option" wide>
              {certificate.allowDownload
                ? 'Enabled — visitors can download the original file from the public verification page.'
                : 'Disabled — public download is not offered.'}
            </InfoItem>
          </div>

          {(beneficiary.beneficiaryName || beneficiary.beneficiaryId || beneficiary.programName || beneficiary.sponsoringOrganization || beneficiary.supportProvided || beneficiary.additionalInfo) && (
            <div className="cv-beneficiary-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                <h3 className="cv-section-title" style={{ margin: 0, color: '#a7f3d0' }}>
                  <HeartHandshake size={18} color="#34d399" /> Beneficiary Information
                </h3>
                <span className={`cv-badge ${beneficiary.isPublic ? 'cv-badge--verified' : 'cv-badge--expired'}`} style={{ padding: '4px 10px', fontSize: '0.68rem' }}>
                  {beneficiary.isPublic ? 'Public on verification page' : 'Private (admin only)'}
                </span>
              </div>
              <div className="cv-info-grid">
                {beneficiary.beneficiaryName && <InfoItem icon={User} label="Beneficiary Name">{beneficiary.beneficiaryName}</InfoItem>}
                {beneficiary.beneficiaryId && <InfoItem icon={Hash} label="Beneficiary ID"><span className="cv-info-value--mono">{beneficiary.beneficiaryId}</span></InfoItem>}
                {beneficiary.programName && <InfoItem icon={GraduationCap} label="Program / Scholarship Name">{beneficiary.programName}</InfoItem>}
                {beneficiary.sponsoringOrganization && <InfoItem icon={Building2} label="Sponsoring Organization">{beneficiary.sponsoringOrganization}</InfoItem>}
                {beneficiary.supportProvided && <InfoItem icon={HeartHandshake} label="Support or Benefits Provided" wide>{beneficiary.supportProvided}</InfoItem>}
                {beneficiary.additionalInfo && <InfoItem icon={StickyNote} label="Additional Information" wide>{beneficiary.additionalInfo}</InfoItem>}
              </div>
            </div>
          )}

          <div>
            <h3 className="cv-section-title">
              {isPdf ? <FileText size={18} /> : <ImageIcon size={18} />} Original Uploaded Certificate
            </h3>
            <div className="cv-preview-frame">
              {certificate.certificateImage?.fileId ? (
                isPdf ? (
                  <iframe src={imageUrl} title={`Certificate PDF ${certificate.certificateNumber}`} />
                ) : (
                  <a href={imageUrl} target="_blank" rel="noopener noreferrer" title="Open full image in new tab">
                    <img
                      src={imageUrl}
                      alt={`Original certificate for ${certificate.holderName}`}
                      className="cv-admin-preview-image"
                    />
                  </a>
                )
              ) : (
                <span style={{ color: '#94a3b8' }}>No original certificate file attached.</span>
              )}
            </div>
            <p style={{ margin: '10px 2px 0', fontSize: '0.78rem', color: '#7c8da6' }}>
              {isPdf ? 'PDF original file' : 'Click the certificate image to open the full-resolution original in a new tab.'}
            </p>
          </div>
        </div>

        <div className="cv-form-footer">
          <span style={{ marginRight: 'auto', fontSize: '0.78rem', color: '#7c8da6', alignSelf: 'center' }}>
            Created {formatCertificateDate(certificate.createdAt)} • Updated {formatCertificateDate(certificate.updatedAt)}
          </span>
          <button type="button" className="cv-btn cv-btn-secondary" onClick={onClose}>Close</button>
          <button type="button" className="cv-btn cv-btn-secondary" onClick={() => onEdit(certificate)}>
            <Pencil size={15} /> Edit
          </button>
          <button type="button" className="cv-btn cv-btn-primary" onClick={handleDownload} disabled={downloading || !certificate.certificateImage?.fileId}>
            {downloading ? <Loader2 size={16} className="cv-spin" /> : <Download size={16} />}
            {downloading ? 'Downloading...' : 'Download Original'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* --------------------------------------------------------------------------
   Main Admin Certificate Verification Dashboard
   -------------------------------------------------------------------------- */
const CertificateVerificationAdmin = () => {
  const location = useLocation();
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [certificates, setCertificates] = useState([]);
  const [stats, setStats] = useState({ total: 0, Verified: 0, Pending: 0, Revoked: 0, Expired: 0 });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [formModal, setFormModal] = useState(null);
  const [previewCertificate, setPreviewCertificate] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [statusBusyId, setStatusBusyId] = useState(null);

  const isPasskeyRoute = location.pathname.startsWith('/admin/passkey') || sessionStorage.getItem('isPasskey') === 'true';

  // Authenticate administrator session (server-signed token)
  useEffect(() => {
    let cancelled = false;
    const initializeAuth = async () => {
      setAuthChecking(true);
      try {
        if (getAdminToken()) {
          const valid = await verifyAdminSession().catch(() => false);
          if (!cancelled && valid) {
            setAuthenticated(true);
            setAuthChecking(false);
            return;
          }
        }
        if (isPasskeyRoute) {
          try {
            await adminLogin(ADMIN_PASSCODE_FALLBACK);
            const valid = await verifyAdminSession();
            if (!cancelled && valid) {
              sessionStorage.setItem('userRole', 'admin');
              setAuthenticated(true);
              setAuthChecking(false);
              return;
            }
          } catch {
            // Fall through to passcode gate
          }
        }
      } catch {
        // Fall through to passcode gate
      }
      if (!cancelled) {
        setAuthenticated(false);
        setAuthChecking(false);
      }
    };
    initializeAuth();
    return () => { cancelled = true; };
  }, [isPasskeyRoute]);

  // Load certificates whenever authenticated or reload requested
  useEffect(() => {
    if (!authenticated) return undefined;
    let cancelled = false;
    const load = async () => {
      if (certificates.length === 0) setLoading(true);
      else setRefreshing(true);
      try {
        const data = await fetchAdminCertificates();
        if (cancelled) return;
        setCertificates(Array.isArray(data?.certificates) ? data.certificates : []);
        if (data?.stats) {
          setStats(data.stats);
        } else {
          const computed = { total: 0, Verified: 0, Pending: 0, Revoked: 0, Expired: 0 };
          (data?.certificates || []).forEach((c) => {
            computed.total += 1;
            if (Object.prototype.hasOwnProperty.call(computed, c.status)) computed[c.status] += 1;
          });
          setStats(computed);
        }
        setLoadError('');
      } catch (err) {
        if (cancelled) return;
        if (err?.status === 401) {
          clearAdminToken();
          setAuthenticated(false);
          setAuthError('Your administrator session has expired. Please sign in again.');
        } else {
          setLoadError(err?.message || 'Failed to load certificates. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, reloadKey]);

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    if (!passcode.trim()) {
      setAuthError('Please enter the admin passcode.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError('');
    try {
      await adminLogin(passcode);
      const valid = await verifyAdminSession();
      if (!valid) throw new Error('Administrator session could not be verified.');
      sessionStorage.setItem('userRole', 'admin');
      window.dispatchEvent(new Event('haited-auth-changed'));
      setAuthenticated(true);
      setPasscode('');
    } catch (err) {
      if (!err?.status) {
        setAuthError('Unable to reach the server. Please check your connection and try again.');
      } else {
        setAuthError(err.message || 'Invalid admin passcode.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSessionExpired = () => {
    clearAdminToken();
    setAuthenticated(false);
    setFormModal(null);
    setPreviewCertificate(null);
    setAuthError('Your administrator session has expired. Please sign in again.');
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setReloadKey((k) => k + 1);
  };

  const handleDelete = async (certificate) => {
    const confirmed = window.confirm(
      `Delete certificate "${certificate.certificateNumber}" for ${certificate.holderName}?\n\nThis permanently removes the certificate record and its original uploaded file.`
    );
    if (!confirmed) return;
    setDeletingId(certificate._id);
    setNotice(null);
    try {
      await deleteAdminCertificate(certificate._id);
      setPreviewCertificate((current) => (current?._id === certificate._id ? null : current));
      setNotice({ type: 'success', text: `Certificate ${certificate.certificateNumber} was deleted successfully.` });
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err?.status === 401) {
        handleSessionExpired();
        return;
      }
      setNotice({ type: 'error', text: err?.message || 'Failed to delete certificate.' });
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (certificate, newStatus) => {
    if (newStatus === certificate.status) return;
    setStatusBusyId(certificate._id);
    setNotice(null);
    try {
      const data = await updateAdminCertificateStatus(certificate._id, newStatus);
      if (data?.certificate) {
        setCertificates((prev) => prev.map((item) => (item._id === certificate._id ? data.certificate : item)));
      }
      setNotice({ type: 'success', text: `Status for ${certificate.certificateNumber} updated to ${newStatus}.` });
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err?.status === 401) {
        handleSessionExpired();
        return;
      }
      setNotice({ type: 'error', text: err?.message || 'Failed to update certificate status.' });
    } finally {
      setStatusBusyId(null);
    }
  };

  const filteredCertificates = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return certificates.filter((cert) => {
      if (statusFilter !== 'All' && cert.status !== statusFilter) return false;
      if (!query) return true;
      return (
        String(cert.certificateNumber || '').toLowerCase().includes(query) ||
        String(cert.holderName || '').toLowerCase().includes(query)
      );
    });
  }, [certificates, searchTerm, statusFilter]);

  if (authChecking) {
    return (
      <div className="cv-admin-page">
        <div className="cv-admin-gate-wrap">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#94a3b8', fontSize: '0.95rem' }}>
            <Loader2 size={22} className="cv-spin" /> Checking administrator access...
          </div>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="cv-admin-page">
        <div className="cv-admin-gate-wrap">
          <div className="cv-admin-gate">
            <div className="cv-admin-gate-icon">
              <ShieldAlert size={28} />
            </div>
            <h2>Administrator Access Required</h2>
            <p>
              Enter the admin passcode to manage certificate verification records.
              Only authorized administrators can add, edit, revoke, or delete certificates.
            </p>
            <form onSubmit={handleAuthSubmit}>
              <input
                type="password"
                className="cv-input"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter Admin Passcode"
                autoComplete="current-password"
                disabled={authSubmitting}
                aria-label="Admin passcode"
              />
              <button type="submit" className="cv-btn cv-btn-primary cv-btn-block" disabled={authSubmitting}>
                {authSubmitting ? <Loader2 size={17} className="cv-spin" /> : <LockKeyhole size={17} />}
                {authSubmitting ? 'Unlocking...' : 'Unlock Certificate Management'}
              </button>
            </form>
            {authError && (
              <p style={{ color: '#fca5a5', marginTop: '14px', marginBottom: 0, fontSize: '0.86rem' }} role="alert">
                {authError}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Certificates', value: stats.total || 0, accent: '#3b82f6', icon: <LayoutDashboard size={20} /> },
    { label: 'Verified Certificates', value: stats.Verified || 0, accent: '#10b981', icon: <CheckCircle2 size={20} /> },
    { label: 'Pending Certificates', value: stats.Pending || 0, accent: '#f59e0b', icon: <Clock size={20} /> },
    { label: 'Revoked Certificates', value: stats.Revoked || 0, accent: '#ef4444', icon: <XCircle size={20} /> },
    { label: 'Expired Certificates', value: stats.Expired || 0, accent: '#64748b', icon: <AlertCircle size={20} /> }
  ];

  return (
    <div className="cv-admin-page">
      <div className="cv-admin-inner">
        <div className="cv-admin-topbar">
          <div className="cv-admin-heading">
            <div className="cv-admin-heading-icon">
              <BadgeCheck size={26} />
            </div>
            <div>
              <h1>Certificate Verification</h1>
              <p>Manage certificate records, statuses, original uploads, and public beneficiary details.</p>
            </div>
          </div>
          <div className="cv-admin-topbar-actions">
            <Link to="/verify-certificate" target="_blank" rel="noopener noreferrer" className="cv-btn cv-btn-secondary">
              <ExternalLink size={16} /> Public Verify Page
            </Link>
            <button type="button" className="cv-btn cv-btn-primary" onClick={() => setFormModal({ mode: 'create' })}>
              + Add New Certificate
            </button>
          </div>
        </div>

        <div className="cv-stats-grid">
          {statCards.map((card) => (
            <div className="cv-stat-card" key={card.label} style={{ '--stat-accent': card.accent }}>
              <div className="cv-stat-icon">{card.icon}</div>
              <div>
                <p className="cv-stat-label">{card.label}</p>
                <p className="cv-stat-value">{card.value}</p>
              </div>
            </div>
          ))}
        </div>

        {notice && (
          <div
            className={`cv-alert cv-alert--${notice.type === 'error' ? 'error' : 'info'}`}
            role="status"
            style={{ alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {notice.type === 'error' ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'flex' }}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {loadError && (
          <div className="cv-alert cv-alert--error" role="alert">
            <AlertCircle size={19} />
            <span>{loadError}</span>
          </div>
        )}

        <div className="cv-toolbar">
          <div className="cv-input-wrap">
            <Search size={17} />
            <input
              type="text"
              className="cv-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by certificate number or holder name..."
              aria-label="Search certificates"
            />
          </div>
          <select
            className="cv-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {CERTIFICATE_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <button type="button" className="cv-btn cv-btn-secondary" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={16} className={refreshing ? 'cv-spin' : ''} />
            Refresh
          </button>
          <span className="cv-toolbar-count">
            Showing {filteredCertificates.length} of {certificates.length} certificate{certificates.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="cv-empty-state">
            <Loader2 size={34} className="cv-spin" />
            <h3>Loading certificates...</h3>
          </div>
        ) : filteredCertificates.length === 0 ? (
          <div className="cv-empty-state">
            <BadgeCheck size={42} />
            <h3>{certificates.length === 0 ? 'No certificates added yet' : 'No matching certificates found'}</h3>
            <p>
              {certificates.length === 0
                ? 'Add your first certificate record to make it available for public verification.'
                : 'Try a different search term or status filter.'}
            </p>
            {certificates.length === 0 ? (
              <button type="button" className="cv-btn cv-btn-primary" onClick={() => setFormModal({ mode: 'create' })}>
                + Add New Certificate
              </button>
            ) : (
              <button
                type="button"
                className="cv-btn cv-btn-secondary"
                onClick={() => { setSearchTerm(''); setStatusFilter('All'); }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="cv-admin-list">
            {filteredCertificates.map((cert) => {
              const statusMeta = CERTIFICATE_STATUS_META[cert.status] || CERTIFICATE_STATUS_META.Pending;
              const StatusIcon = statusMeta.Icon;
              const isPdf = isPdfContentType(cert.certificateImage?.contentType);
              const thumbUrl = getPublicCertificateImageUrl(cert);
              return (
                <div className="cv-admin-row" key={cert._id}>
                  <div
                    className="cv-admin-thumb"
                    onClick={() => setPreviewCertificate(cert)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPreviewCertificate(cert); } }}
                    title="Preview certificate"
                  >
                    {isPdf ? (
                      <div className="cv-admin-thumb-pdf">
                        <FileText size={22} />
                        PDF
                      </div>
                    ) : (
                      <img src={thumbUrl} alt={`Certificate ${cert.certificateNumber}`} loading="lazy" />
                    )}
                  </div>

                  <div className="cv-admin-row-main">
                    <div className="cv-admin-row-title">
                      <h3>{cert.holderName}</h3>
                      <span className="cv-admin-row-certno">{cert.certificateNumber}</span>
                      <span className={`cv-badge ${statusMeta.className}`} style={{ padding: '4px 10px', fontSize: '0.67rem' }}>
                        <StatusIcon size={12} /> {cert.status}
                      </span>
                    </div>
                    <div className="cv-admin-row-meta">
                      <span><GraduationCap size={13} /> {cert.courseName}</span>
                      <span><Building2 size={13} /> {cert.issuingOrganization}</span>
                      <span><Calendar size={13} /> Issued {formatCertificateDate(cert.issueDate, true)}</span>
                      {cert.expiryDate && (
                        <span><CalendarClock size={13} /> Expires {formatCertificateDate(cert.expiryDate, true)}</span>
                      )}
                      {cert.beneficiary?.beneficiaryName && (
                        <span><HeartHandshake size={13} /> Beneficiary: {cert.beneficiary.beneficiaryName}{cert.beneficiary.isPublic ? ' (Public)' : ' (Private)'}</span>
                      )}
                    </div>
                  </div>

                  <div className="cv-admin-row-actions">
                    <select
                      className="cv-status-select"
                      value={cert.status}
                      onChange={(e) => handleStatusChange(cert, e.target.value)}
                      disabled={statusBusyId === cert._id}
                      title="Change verification status (select Revoked to revoke)"
                      aria-label={`Verification status for ${cert.certificateNumber}`}
                    >
                      {CERTIFICATE_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                    <button type="button" className="cv-btn cv-btn-secondary cv-btn-sm" onClick={() => setPreviewCertificate(cert)}>
                      <Eye size={14} /> Preview
                    </button>
                    <button type="button" className="cv-btn cv-btn-secondary cv-btn-sm" onClick={() => setFormModal({ mode: 'edit', certificate: cert })}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      className="cv-btn cv-btn-danger cv-btn-sm"
                      onClick={() => handleDelete(cert)}
                      disabled={deletingId === cert._id}
                    >
                      {deletingId === cert._id ? <Loader2 size={14} className="cv-spin" /> : <Trash2 size={14} />}
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {formModal && (
        <CertificateFormModal
          key={formModal.mode === 'edit' ? formModal.certificate?._id : 'new-certificate'}
          mode={formModal.mode}
          certificate={formModal.certificate}
          onClose={() => setFormModal(null)}
          onSessionExpired={handleSessionExpired}
          onSaved={(message) => {
            setFormModal(null);
            setNotice({ type: 'success', text: message });
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {previewCertificate && (
        <CertificatePreviewModal
          certificate={previewCertificate}
          onClose={() => setPreviewCertificate(null)}
          onEdit={(cert) => {
            setPreviewCertificate(null);
            setFormModal({ mode: 'edit', certificate: cert });
          }}
          onSessionExpired={handleSessionExpired}
        />
      )}
    </div>
  );
};

export default CertificateVerificationAdmin;
