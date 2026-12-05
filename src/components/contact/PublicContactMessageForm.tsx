'use client';

import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import {
  CONTACT_FORM_TEXT,
  firstContactFormError,
  submitContactForm,
  validateContactForm,
} from '@adwiise/site-features/contact-form';
import { useTenantSettings } from '@/components/TenantSettingsProvider';
import { CopyFieldButton } from '@/components/CopyFieldButton';

/** Inbox that receives every public contact submission. */
const SALES_INBOX = 'sales@giventa.com';

const FALLBACK_PHONE = '(908) 516-8781';
const FALLBACK_EMAIL = 'Contactus@mcefee.org';

/**
 * Public contact details plus a message form.
 * The submission is emailed to sales@giventa.com and a confirmation is sent
 * to the address entered on the form (CONTACT email type).
 */
export function PublicContactMessageForm() {
  const { settings } = useTenantSettings();
  const phone = settings?.phoneNumber?.trim() || FALLBACK_PHONE;
  const publicEmail = settings?.email?.trim() || FALLBACK_EMAIL;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [submitMessage, setSubmitMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const values = { name: fullName, email: email, phone: phoneNumber, message, consent };
    const invalid = firstContactFormError(validateContactForm(values));
    if (invalid) {
      setSubmitStatus('error');
      setSubmitMessage(invalid);
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setSubmitMessage('');
    const result = await submitContactForm(values, { toEmail: SALES_INBOX });
    setIsSubmitting(false);
    if (!result.ok) {
      console.error('[PublicContactMessageForm] Contact send failed', result);
      setSubmitStatus('error');
      setSubmitMessage(CONTACT_FORM_TEXT.sendFailed);
      return;
    }
    setSubmitStatus('success');
    setSubmitMessage(CONTACT_FORM_TEXT.sent);
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setMessage('');
    setConsent(false);
  };

  return (
    <div className="mh-contact-layout">
      <div className="mh-contact-details">
        <p className="mh-eyebrow">Contact</p>
        <h2>Get in touch</h2>
        <p>
          Questions about events, membership, or the foundation — send a note and we will reply to
          the email you enter.
        </p>
        <ul className="mh-contact-facts">
          <li>
            <span className="mh-contact-fact-label">
              <Building2 aria-hidden="true" />
              Organization
            </span>
            <strong>Malayali Cultural Exchange Foundation for Education and Events</strong>
          </li>
          <li>
            <span className="mh-contact-fact-label">
              <MapPin aria-hidden="true" />
              Address
            </span>
            <strong className="inline-flex items-center gap-2 flex-wrap">
              New Jersey, USA
              <CopyFieldButton value="New Jersey, USA" label="address" />
            </strong>
          </li>
          <li>
            <span className="mh-contact-fact-label">
              <Phone aria-hidden="true" />
              Phone
            </span>
            <span className="inline-flex items-center gap-2 flex-wrap">
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
              <CopyFieldButton value={phone} label="phone number" />
            </span>
          </li>
          <li>
            <span className="mh-contact-fact-label">
              <Mail aria-hidden="true" />
              Email
            </span>
            <span className="inline-flex items-center gap-2 flex-wrap">
              <a href={`mailto:${publicEmail}`}>{publicEmail}</a>
              <CopyFieldButton value={publicEmail} label="email address" />
            </span>
          </li>
        </ul>
      </div>

      <form className="mh-contact-form" onSubmit={handleSubmit} noValidate>
        <h2>Send a message</h2>
        <p>We send this to our team and a confirmation to the address you enter below.</p>
        <div className="mh-contact-fields">
          <label>
            Name *
            <input
              type="text"
              name="full_name"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>
          <label>
            Email *
            <span className="mh-contact-input-icon">
              <Mail aria-hidden="true" />
              <input
                type="email"
                name="email_address"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </span>
          </label>
          <label className="mh-contact-span">
            Phone
            <span className="mh-contact-input-icon">
              <Phone aria-hidden="true" />
              <input
                type="tel"
                name="phone_number"
                autoComplete="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </span>
          </label>
          <label className="mh-contact-span">
            Message *
            <textarea
              name="feedback"
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </label>
        </div>
        <label className="mh-contact-consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>I agree that my submitted data is being collected and stored.</span>
        </label>
        {submitMessage ? (
          <div
            className={`mh-contact-status ${submitStatus === 'success' ? 'mh-contact-status--ok' : 'mh-contact-status--err'}`}
            role={submitStatus === 'success' ? 'status' : 'alert'}
          >
            {submitStatus === 'success' ? (
              <CheckCircle2 className="mh-contact-status-icon" aria-hidden="true" />
            ) : (
              <AlertCircle className="mh-contact-status-icon" aria-hidden="true" />
            )}
            <div>
              <strong className="mh-contact-status-title">
                {submitStatus === 'success' ? 'Message sent' : 'Please check the form'}
              </strong>
              <p>{submitMessage}</p>
            </div>
          </div>
        ) : null}
        <button type="submit" className="mh-btn mh-btn-primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="mh-contact-spin" aria-hidden="true" />
          ) : (
            <Send aria-hidden="true" />
          )}
          {isSubmitting ? 'Sending…' : 'Send your message'}
        </button>
      </form>
    </div>
  );
}
