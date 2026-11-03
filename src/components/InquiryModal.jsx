import React, { useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../context/AuthContext';

// Digits only: country code + number, no "+". Change to your UniGlobe WhatsApp number.
const WHATSAPP_NUMBER = '916364590689';

export default function InquiryModal({
  isOpen,
  university,
  onClose,
}) {
  const { user } = useAuth();

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (!isOpen || !university) return null;

  const universityId = university.id;
  const canSendWhatsApp = Boolean(subject.trim() && message.trim());

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({
        type: 'error',
        text: 'Please sign in before sending an inquiry.',
      });
      return;
    }

    if (!universityId) {
      setFeedback({
        type: 'error',
        text: 'This university has no database ID. Please select a university saved in Supabase.',
      });
      return;
    }

    if (!subject.trim() || !message.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please complete both fields.',
      });
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase
        .from('inquiries')
        .insert({
          student_id: user.id,
          university_id: universityId,
          subject: subject.trim(),
          message: message.trim(),
          status: 'pending',
        });

      if (error) throw error;

      setFeedback({
        type: 'success',
        text: 'Your inquiry has been submitted successfully!',
      });

      setSubject('');
      setMessage('');
    } catch (error) {
      console.error('Inquiry submission failed:', error);

      setFeedback({
        type: 'error',
        text: error.message || 'Unable to submit your inquiry. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Opens WhatsApp with the inquiry text ready; the user taps Send.
  const sendWhatsApp = () => {
    if (!canSendWhatsApp) return;

    const text = encodeURIComponent(
      `Hello UniGlobe, I have an inquiry about ${university.name}.\nSubject: ${subject.trim()}\n${message.trim()}`
    );

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${text}`, '_blank');
  };

  return (
    <div
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose?.();
        }
      }}
      style={styles.overlay}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-title"
        style={styles.modal}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close inquiry form"
          style={styles.closeButton}
        >
          ×
        </button>

        <div style={styles.icon}>✉</div>

        <h2 id="inquiry-title" style={styles.title}>
          Send an Inquiry
        </h2>

        <p style={styles.subtitle}>
          Ask a question about {university.name}.
        </p>

        {!user && (
          <p style={styles.notice}>
            Sign in to your UniGlobe account before submitting.
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="inquiry-subject" style={styles.label}>
            Subject
          </label>

          <input
            id="inquiry-subject"
            type="text"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="e.g. Admission requirements"
            maxLength={150}
            required
            style={styles.input}
          />

          <label htmlFor="inquiry-message" style={styles.label}>
            Your message
          </label>

          <textarea
            id="inquiry-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write your question here..."
            rows={5}
            maxLength={5000}
            required
            style={styles.textarea}
          />

          {feedback && (
            <div
              role="status"
              style={{
                ...styles.feedback,
                ...(feedback.type === 'success'
                  ? styles.success
                  : styles.error),
              }}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !user}
            style={{
              ...styles.submitButton,
              opacity: submitting || !user ? 0.6 : 1,
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Inquiry'}
          </button>

          <button
            type="button"
            onClick={sendWhatsApp}
            disabled={!canSendWhatsApp}
            style={{
              ...styles.submitButton,
              ...styles.whatsappButton,
              opacity: canSendWhatsApp ? 1 : 0.6,
            }}
          >
            Send via WhatsApp
          </button>
        </form>
      </section>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 10000,
    background: 'rgba(15, 23, 42, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    overflowY: 'auto',
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: '520px',
    maxHeight: '90vh',
    overflowY: 'auto',
    background: '#ffffff',
    color: '#172033',
    borderRadius: '20px',
    padding: '32px',
    boxShadow: '0 24px 80px rgba(0,0,0,0.2)',
  },
  closeButton: {
    position: 'absolute',
    top: '12px',
    right: '16px',
    border: 0,
    background: 'transparent',
    fontSize: '30px',
    cursor: 'pointer',
    color: '#64748b',
  },
  icon: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    background: '#e8efff',
    color: '#3459d1',
    display: 'grid',
    placeItems: 'center',
    fontSize: '25px',
    marginBottom: '16px',
  },
  title: {
    margin: '0 0 8px',
    fontSize: '26px',
    fontWeight: 750,
  },
  subtitle: {
    color: '#64748b',
    lineHeight: 1.6,
    marginBottom: '24px',
  },
  notice: {
    background: '#fff7ed',
    color: '#9a3412',
    padding: '12px',
    borderRadius: '10px',
    fontSize: '14px',
  },
  label: {
    display: 'block',
    fontWeight: 650,
    margin: '18px 0 8px',
    fontSize: '14px',
  },
  input: {
    boxSizing: 'border-box',
    width: '100%',
    padding: '13px 14px',
    border: '1px solid #d8deea',
    borderRadius: '10px',
    fontSize: '15px',
    outlineColor: '#3459d1',
  },
  textarea: {
    boxSizing: 'border-box',
    width: '100%',
    padding: '13px 14px',
    border: '1px solid #d8deea',
    borderRadius: '10px',
    fontSize: '15px',
    fontFamily: 'inherit',
    resize: 'vertical',
    outlineColor: '#3459d1',
  },
  feedback: {
    marginTop: '16px',
    padding: '12px',
    borderRadius: '10px',
    fontSize: '14px',
    lineHeight: 1.5,
  },
  success: {
    background: '#ecfdf5',
    color: '#065f46',
  },
  error: {
    background: '#fef2f2',
    color: '#991b1b',
  },
  submitButton: {
    width: '100%',
    border: 0,
    borderRadius: '10px',
    padding: '14px',
    marginTop: '20px',
    background: '#3459d1',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '15px',
    cursor: 'pointer',
  },
  whatsappButton: {
    marginTop: '12px',
    background: '#128c4a',
  },
};
