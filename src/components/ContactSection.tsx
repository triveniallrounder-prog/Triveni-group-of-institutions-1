import React, { useState, useEffect, useMemo } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  PhoneCall,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TRIVENI_CONTACT, SERVICES_LIST } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';

interface FieldErrors {
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
}

export const ContactSection: React.FC = () => {
  const { selectedEnquiryService, siteData } = useApp();

  const business = siteData?.businessInfo;
  const phones = business?.phones?.length ? business.phones : TRIVENI_CONTACT.phones;
  const email = business?.email || TRIVENI_CONTACT.email;
  const address = business?.address || TRIVENI_CONTACT.address;
  const landmark = business?.landmark || TRIVENI_CONTACT.gunturLandmark;
  const hours = business?.hours || TRIVENI_CONTACT.hours;
  const whatsappNumber = business?.whatsappNumber || TRIVENI_CONTACT.whatsappNumber;
  const mapEmbedUrl =
    business?.googleMapEmbedUrl ||
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3829.414406085189!2d80.4435!3d16.3067!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a4a755d9d9fbf1b%3A0x6e6e28f11ecdc99!2sGuntur%2C%20Andhra%20Pradesh!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin';
  const mapLink = business?.googleMapLink || 'https://maps.google.com/?q=Gunturuvarithota+Guntur';

  const contactSection = siteData?.sections?.find((s) => s.sectionKey === 'main-contact');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    service: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (selectedEnquiryService) {
      setFormData((prev) => ({ ...prev, service: selectedEnquiryService }));
      setFieldErrors((prev) => ({ ...prev, service: undefined }));
    }
  }, [selectedEnquiryService]);

  const serviceOptions = useMemo(() => {
    const cmsMain = (siteData?.services || []).filter((s) => s.siteScope === 'main' && s.isVisible);
    if (cmsMain.length > 0) {
      return cmsMain.map((s) => ({ id: s.id, title: s.title, subtitle: s.subtitle }));
    }
    return SERVICES_LIST.map((s) => ({ id: s.id, title: s.title, subtitle: s.subtitle }));
  }, [siteData?.services]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: FieldErrors = {};

    if (!formData.name.trim()) {
      errors.name = 'Full name is required.';
    }

    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Enter a valid 10-digit mobile number.';
    }

    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!formData.service) {
      errors.service = 'Please select a service.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMsg('Please review the highlighted fields below.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/public/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteScope: 'main',
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          service: formData.service,
          message: formData.message.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not submit enquiry. Please try again.');
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error submitting enquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello Triveni Groups,\n\nI would like to inquire about your services.\n*Name*: ${
      formData.name || 'Student'
    }\n*Phone*: ${formData.phone || 'N/A'}\n*Service*: ${
      formData.service || 'General Consultation'
    }\n*Message*: ${formData.message || 'Please contact me.'}`
  )}`;

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative py-20 lg:py-28 bg-[#f8fafc] dark:bg-black overflow-hidden"
    >
      <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-[#0a2463]/5 dark:bg-[#0a2463]/20 rounded-full blur-3xl animate-aurora pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <span className="text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
            {contactSection?.subtitle || 'Get in Touch'}
          </span>
          <h2
            id="contact-heading"
            className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
          >
            {contactSection?.title || 'Contact Triveni Groups'}
          </h2>
          <p className="text-slate-600 dark:text-white/75 mt-2 text-sm sm:text-base">
            {contactSection?.content?.description ||
              'Visit our Guntur office, call our counselors directly, or submit the form for a free, no-obligation consultation.'}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Contact Details & Free Consultation Card (5 Cols) */}
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-6"
          >
            {/* Free Consultation Card */}
            <div className="relative overflow-hidden bg-[#d4af37] text-[#0a2463] rounded-2xl p-6 sm:p-8 shadow-lg">
              <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/25 blur-2xl animate-aurora pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-[#0a2463]" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-wider">Free Consultation</span>
                </div>
                <h3 className="font-heading font-extrabold text-2xl text-[#0a2463] mb-2">
                  Need immediate guidance?
                </h3>
                <p className="text-[#0a2463]/90 text-sm leading-relaxed mb-6 font-medium">
                  Get expert advice at no cost. Call us now or fill in the enquiry form.
                </p>
                <div className="flex flex-wrap gap-3">
                  <motion.a
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    href={`tel:${phones[0]?.raw || TRIVENI_CONTACT.phones[0].raw}`}
                    className="btn-shimmer inline-flex items-center gap-2 py-3 px-5 rounded-lg bg-[#0a2463] hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors shadow-md tabular-nums whitespace-nowrap"
                  >
                    <PhoneCall className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                    <span>Call Now: {phones[0]?.label || TRIVENI_CONTACT.phones[0].label}</span>
                  </motion.a>
                </div>
              </div>
            </div>

            {/* Structured Contact Cards */}
            <div className="bg-white dark:bg-[#091124] rounded-2xl p-6 sm:p-8 border border-[#e5e7eb] dark:border-white/15 shadow-sm space-y-6">
              {/* Phones */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#0a2463]/5 dark:bg-white/10 text-[#0a2463] dark:text-[#d4af37] flex items-center justify-center shrink-0 mt-0.5">
                  <Phone className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-heading font-semibold text-xs text-slate-600 dark:text-white/70 uppercase tracking-wider">
                    Phone Numbers
                  </h4>
                  <div className="mt-1 flex flex-col gap-1 tabular-nums">
                    {phones.map((p, idx) => (
                      <a
                        key={`${p.raw}-${idx}`}
                        href={`tel:${p.raw}`}
                        className="font-semibold text-sm text-[#0a2463] dark:text-white hover:text-[#d4af37] transition-colors"
                      >
                        {p.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#047857]/10 dark:bg-emerald-500/15 text-[#047857] dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-heading font-semibold text-xs text-slate-600 dark:text-white/70 uppercase tracking-wider">
                    Official Email
                  </h4>
                  <a
                    href={`mailto:${email}`}
                    className="font-semibold text-sm text-[#0a2463] dark:text-white hover:text-[#d4af37] transition-colors break-all"
                  >
                    {email}
                  </a>
                </div>
              </div>

              {/* Address */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#d4af37]/15 text-[#0a2463] dark:text-[#d4af37] flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-heading font-semibold text-xs text-slate-600 dark:text-white/70 uppercase tracking-wider">
                    Consultancy Address
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-white/85 mt-1 leading-relaxed">
                    {address}
                  </p>
                </div>
              </div>

              {/* Hours */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#0a2463]/5 dark:bg-white/10 text-[#0a2463] dark:text-[#d4af37] flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-heading font-semibold text-xs text-slate-600 dark:text-white/70 uppercase tracking-wider">
                    Office Hours
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-white/85 mt-1">
                    {hours}
                  </p>
                </div>
              </div>
            </div>

            {/* Google Maps Embed */}
            <div className="bg-white dark:bg-[#091124] rounded-2xl p-3 border border-[#e5e7eb] dark:border-white/15 shadow-sm overflow-hidden">
              <iframe
                title="Triveni Groups Location"
                src={mapEmbedUrl}
                className="w-full h-52 rounded-xl border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="px-3 py-2 text-[11px] text-slate-600 dark:text-white/75 flex items-center justify-between gap-2">
                <span className="truncate">{landmark}</span>
                <a
                  href={mapLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0a2463] dark:text-[#d4af37] hover:underline font-semibold whitespace-nowrap shrink-0"
                >
                  Open in Google Maps
                </a>
              </div>
            </div>
          </motion.div>

          {/* Enquiry Form (7 Cols) */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white dark:bg-[#091124] rounded-2xl p-8 sm:p-10 border border-[#e5e7eb] dark:border-white/15 shadow-sm relative overflow-hidden"
          >
            <AnimatePresence>
              {isSubmitting && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: 'easeInOut' }}
                  style={{ transformOrigin: 'left' }}
                  className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-[#047857]"
                />
              )}
            </AnimatePresence>

            <div className="mb-8">
              <h3 className="font-heading font-bold text-2xl text-[#0a2463] dark:text-white">
                Book an Appointment or Send Enquiry
              </h3>
              <p className="text-slate-600 dark:text-white/75 text-sm mt-1.5">
                Fill in the form below and our team will get back to you within 24 hours.
              </p>
            </div>

            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="submitted-success"
                  initial={{ opacity: 0, scale: 0.94, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  role="status"
                  className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 rounded-xl p-8 text-center"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 20, delay: 0.1 }}
                    className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto mb-4"
                  >
                    <CheckCircle className="w-8 h-8" aria-hidden="true" />
                  </motion.div>
                  <h4 className="font-heading font-bold text-xl text-emerald-950 dark:text-emerald-100 mb-2">
                    Enquiry Submitted Successfully!
                  </h4>
                  <p className="text-emerald-900 dark:text-emerald-200 text-sm max-w-md mx-auto mb-6">
                    Thank you, <strong>{formData.name}</strong>. Our senior counselor will call you on{' '}
                    <strong className="tabular-nums">{formData.phone}</strong> regarding{' '}
                    <strong>{formData.service}</strong>.
                  </p>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <motion.a
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] hover:bg-[#065f46] text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-sm whitespace-nowrap"
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      <span>Send Copy via WhatsApp</span>
                    </motion.a>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setSubmitted(false);
                        setFormData({ name: '', phone: '', email: '', service: '', message: '' });
                        setFieldErrors({});
                      }}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-white dark:bg-white/10 text-[#0a2463] dark:text-white border border-[#e5e7eb] dark:border-white/20 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/20 transition-colors whitespace-nowrap"
                    >
                      Submit Another Enquiry
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="enquiry-form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-5"
                >
                  <AnimatePresence>
                    {errorMsg && (
                      <motion.div
                        role="alert"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="flex items-center gap-2 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-medium"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{errorMsg}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Name */}
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                    >
                      Full Name <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                      disabled={isSubmitting}
                      className={`w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border text-[#0a2463] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 text-sm transition-all disabled:opacity-60 ${
                        fieldErrors.name
                          ? 'border-rose-500 focus:ring-rose-500'
                          : 'border-[#e5e7eb] dark:border-white/20 focus:ring-[#d4af37]'
                      }`}
                      required
                    />
                    {fieldErrors.name && (
                      <p id="name-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Phone & Email Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="phone"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                      >
                        Phone Number <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="e.g. 9876543210"
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                        disabled={isSubmitting}
                        className={`w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border text-[#0a2463] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 text-sm transition-all tabular-nums disabled:opacity-60 ${
                          fieldErrors.phone
                            ? 'border-rose-500 focus:ring-rose-500'
                            : 'border-[#e5e7eb] dark:border-white/20 focus:ring-[#d4af37]'
                        }`}
                        required
                      />
                      {fieldErrors.phone && (
                        <p id="phone-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="yourname@gmail.com"
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                        disabled={isSubmitting}
                        className={`w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border text-[#0a2463] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 text-sm transition-all disabled:opacity-60 ${
                          fieldErrors.email
                            ? 'border-rose-500 focus:ring-rose-500'
                            : 'border-[#e5e7eb] dark:border-white/20 focus:ring-[#d4af37]'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p id="email-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Service Interested In */}
                  <div>
                    <label
                      htmlFor="service"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                    >
                      Service Interested In <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
                    </label>
                    <select
                      id="service"
                      name="service"
                      value={formData.service}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.service)}
                      aria-describedby={fieldErrors.service ? 'service-error' : undefined}
                      disabled={isSubmitting}
                      className={`w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-[#050a18] border text-[#0a2463] dark:text-white focus:outline-none focus:ring-2 text-sm transition-all disabled:opacity-60 ${
                        fieldErrors.service
                          ? 'border-rose-500 focus:ring-rose-500'
                          : 'border-[#e5e7eb] dark:border-white/20 focus:ring-[#d4af37]'
                      }`}
                      required
                    >
                      <option value="">-- Please Select Service --</option>
                      <optgroup label="Triveni Groups Services">
                        {serviceOptions.map((s) => (
                          <option key={s.id} value={s.title}>
                            {s.title} {s.subtitle ? `(${s.subtitle})` : ''}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Triveni Overseas Programs">
                        <option value="Triveni Overseas - USA Admissions">Triveni Overseas - USA Admissions</option>
                        <option value="Triveni Overseas - UK Admissions">Triveni Overseas - UK Admissions</option>
                        <option value="Triveni Overseas - Canada Admissions">Triveni Overseas - Canada Admissions</option>
                        <option value="Triveni Overseas - Australia Admissions">Triveni Overseas - Australia Admissions</option>
                        <option value="Triveni Overseas - Germany & Europe">Triveni Overseas - Germany & Europe Admissions</option>
                        <option value="Triveni Overseas - Ireland Admissions">Triveni Overseas - Ireland Admissions</option>
                        <option value="Triveni Overseas - Visa Guidance Only">Triveni Overseas - Visa Guidance Only</option>
                      </optgroup>
                    </select>
                    {fieldErrors.service && (
                      <p id="service-error" className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                        {fieldErrors.service}
                      </p>
                    )}
                  </div>

                  {/* Message */}
                  <div>
                    <label
                      htmlFor="message"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                    >
                      Your Message / Query
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      value={formData.message}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      placeholder="Tell us about your qualification, preferred course, target college, or any questions..."
                      className="w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-[#0a2463] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#d4af37] text-sm transition-all disabled:opacity-60"
                    />
                  </div>

                  {/* Submit Buttons */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                    <motion.button
                      whileHover={isSubmitting ? undefined : { y: -2, scale: 1.01 }}
                      whileTap={isSubmitting ? undefined : { scale: 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-shimmer w-full sm:flex-1 py-3.5 px-6 rounded-lg font-bold text-xs uppercase tracking-wider bg-[#0a2463] hover:bg-[#081d4f] disabled:opacity-70 text-white border border-[#d4af37]/30 shadow-md transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-[#d4af37]" aria-hidden="true" />
                          <span>Dispatching Enquiry...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                          <span>Submit Enquiry</span>
                        </>
                      )}
                    </motion.button>

                    <motion.a
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-shimmer w-full sm:w-auto py-3.5 px-5 rounded-lg font-bold text-xs uppercase tracking-wider bg-[#047857] hover:bg-[#065f46] text-white shadow-md transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      <span>WhatsApp Us</span>
                    </motion.a>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-white/65 text-center">
                    Your information is kept strictly confidential according to Triveni privacy standards.
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
