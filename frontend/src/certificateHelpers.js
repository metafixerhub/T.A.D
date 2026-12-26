import { CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

export const CERTIFICATE_STATUS_OPTIONS = ['Verified', 'Pending', 'Revoked', 'Expired'];

export const CERTIFICATE_STATUS_META = {
  Verified: {
    label: 'Verified',
    Icon: CheckCircle2,
    className: 'cv-badge--verified',
    description: 'This certificate is valid and officially verified.'
  },
  Pending: {
    label: 'Pending',
    Icon: Clock,
    className: 'cv-badge--pending',
    description: 'This certificate is pending verification.'
  },
  Revoked: {
    label: 'Revoked',
    Icon: XCircle,
    className: 'cv-badge--revoked',
    description: 'This certificate has been revoked and is no longer valid.'
  },
  Expired: {
    label: 'Expired',
    Icon: AlertCircle,
    className: 'cv-badge--expired',
    description: 'This certificate has expired.'
  }
};

export function formatCertificateDate(value, short = false) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: short ? 'short' : 'long',
    day: 'numeric'
  });
}

export function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function hasAnyBeneficiaryField(beneficiary) {
  if (!beneficiary) return false;
  return Boolean(
    beneficiary.beneficiaryName ||
    beneficiary.beneficiaryId ||
    beneficiary.programName ||
    beneficiary.sponsoringOrganization ||
    beneficiary.supportProvided ||
    beneficiary.additionalInfo
  );
}
