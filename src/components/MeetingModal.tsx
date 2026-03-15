import { useState, useEffect, useRef } from 'react';
import {
  X, Send, MapPin, Clock, CalendarDays, Users,
  Trash2, ChevronDown, Paperclip, Bold, Italic,
  List, CheckCircle2,
} from 'lucide-react';
import type { Broker } from '../types';
import type { AetnaOffice } from '../data/aetnaOffices';
import {
  buildSubject, buildAgenda, buildLocation,
  getDefaultDateTime, getDurationMins,
  type MeetingParams,
} from '../utils/calendarInvite';

interface Props {
  brokers: Broker[];
  office: AetnaOffice;
  region: string;
  onClose: () => void;
}

const DURATION_OPTIONS = [
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '1.5 hours', value: 90 },
  { label: '2 hours', value: 120 },
  { label: '2.5 hours', value: 150 },
  { label: '3 hours', value: 180 },
];

function RecipientChip({ name, email, onRemove }: { name: string; email: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cvs-purple-50 text-cvs-purple-700 rounded-full text-[11px] font-medium border border-cvs-purple-200 group">
      <span className="max-w-[140px] truncate" title={`${name} <${email}>`}>{name}</span>
      <button onClick={onRemove} className="opacity-50 group-hover:opacity-100 hover:text-status-danger transition-opacity">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

export default function MeetingModal({ brokers: initialBrokers, office, region, onClose }: Props) {
  const params: MeetingParams = { brokersList: initialBrokers, office, region };
  const defaults = getDefaultDateTime();

  const [recipients, setRecipients] = useState(initialBrokers.map(b => ({ id: b.id, name: b.name, email: b.email })));
  const [subject, setSubject] = useState(buildSubject(params));
  const [location, setLocation] = useState(buildLocation(office));
  const [date, setDate] = useState(defaults.date);
  const [time, setTime] = useState(defaults.time);
  const [duration, setDuration] = useState(getDurationMins(initialBrokers.length));
  const [body, setBody] = useState(buildAgenda(params));
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const backdropRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  function removeRecipient(id: string) {
    setRecipients(prev => prev.filter(r => r.id !== id));
  }

  function handleSend() {
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSent(true);
    }, 1200);
  }

  function handleBackdrop(e: React.MouseEvent) {
    if (e.target === backdropRef.current) onClose();
  }

  const endTime = (() => {
    const [h, m] = time.split(':').map(Number);
    const total = h * 60 + m + duration;
    return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  })();

  if (sent) {
    return (
      <div ref={backdropRef} onClick={handleBackdrop}
        className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-surface-primary rounded-2xl shadow-lg w-full max-w-[480px] p-8 text-center animate-in fade-in zoom-in-95">
          <div className="w-14 h-14 rounded-full bg-status-success-bg flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7 text-status-success" />
          </div>
          <h2 className="text-[16px] font-bold text-ink-primary mb-1">Meeting Invitation Sent</h2>
          <p className="text-[12px] text-ink-secondary mb-1">
            Sent to {recipients.length} recipient{recipients.length !== 1 ? 's' : ''}
          </p>
          <p className="text-[11px] text-ink-placeholder mb-5">
            {subject}
          </p>
          <div className="bg-surface-tertiary rounded-lg p-3 text-[11px] text-ink-secondary mb-5 text-left space-y-1">
            <div className="flex gap-2"><CalendarDays className="w-3.5 h-3.5 shrink-0 mt-0.5 text-ink-placeholder" /><span>{date} at {time} – {endTime}</span></div>
            <div className="flex gap-2"><MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-ink-placeholder" /><span>{location}</span></div>
            <div className="flex gap-2"><Users className="w-3.5 h-3.5 shrink-0 mt-0.5 text-ink-placeholder" /><span>{recipients.map(r => r.name).join(', ')}</span></div>
          </div>
          <button onClick={onClose}
            className="focus-ring px-6 py-2.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700 transition-colors">
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={backdropRef} onClick={handleBackdrop}
      className="fixed inset-0 z-[1000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-primary rounded-2xl shadow-lg w-full max-w-[720px] max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">

        {/* Title bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-line-subtle bg-gradient-to-r from-cvs-purple-600 to-cvs-purple-700 rounded-t-2xl">
          <div className="flex items-center gap-2 text-white">
            <CalendarDays className="w-4 h-4" />
            <span className="text-[13px] font-semibold">New Meeting Invitation</span>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors">
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Compose body */}
        <div className="flex-1 overflow-y-auto">

          {/* Action bar */}
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-line-subtle bg-surface-secondary">
            <div className="flex items-center gap-2">
              <button onClick={handleSend} disabled={sending || recipients.length === 0}
                className="focus-ring inline-flex items-center gap-1.5 px-4 py-1.5 bg-cvs-purple-600 text-white rounded-lg text-[12px] font-semibold hover:bg-cvs-purple-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <Send className="w-3.5 h-3.5" />
                {sending ? 'Sending…' : 'Send Invite'}
              </button>
              <button onClick={onClose}
                className="focus-ring inline-flex items-center gap-1 px-3 py-1.5 text-ink-secondary rounded-lg text-[11px] font-medium hover:bg-surface-hover transition-colors">
                <Trash2 className="w-3.5 h-3.5" /> Discard
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-ink-placeholder">
              <Paperclip className="w-3 h-3" />
              <span>Agenda attached</span>
            </div>
          </div>

          {/* Fields */}
          <div className="px-5 py-3 space-y-0 divide-y divide-line-subtle">

            {/* To */}
            <div className="flex items-start gap-3 py-2.5">
              <label className="text-[11px] font-semibold text-ink-secondary w-16 pt-1 shrink-0">To</label>
              <div className="flex-1 flex flex-wrap gap-1.5 min-h-[28px]">
                {recipients.map(r => (
                  <RecipientChip key={r.id} name={r.name} email={r.email} onRemove={() => removeRecipient(r.id)} />
                ))}
                {recipients.length === 0 && (
                  <span className="text-[11px] text-status-danger">No recipients — add brokers to send</span>
                )}
              </div>
            </div>

            {/* Subject */}
            <div className="flex items-center gap-3 py-2.5">
              <label className="text-[11px] font-semibold text-ink-secondary w-16 shrink-0">Subject</label>
              <input type="text" value={subject} onChange={e => setSubject(e.target.value)}
                className="focus-ring flex-1 px-2 py-1.5 text-[12px] border border-line-subtle rounded-lg bg-surface-primary" />
            </div>

            {/* Location */}
            <div className="flex items-center gap-3 py-2.5">
              <label className="text-[11px] font-semibold text-ink-secondary w-16 shrink-0 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Location
              </label>
              <input type="text" value={location} onChange={e => setLocation(e.target.value)}
                className="focus-ring flex-1 px-2 py-1.5 text-[12px] border border-line-subtle rounded-lg bg-cvs-purple-50 text-cvs-purple-700 font-medium" />
            </div>

            {/* Date / Time / Duration */}
            <div className="flex items-center gap-3 py-2.5">
              <label className="text-[11px] font-semibold text-ink-secondary w-16 shrink-0 flex items-center gap-1">
                <Clock className="w-3 h-3" /> When
              </label>
              <div className="flex items-center gap-2 flex-wrap flex-1">
                <input type="date" value={date} onChange={e => setDate(e.target.value)}
                  className="focus-ring px-2 py-1.5 text-[12px] border border-line-subtle rounded-lg bg-surface-primary" />
                <input type="time" value={time} onChange={e => setTime(e.target.value)}
                  className="focus-ring px-2 py-1.5 text-[12px] border border-line-subtle rounded-lg bg-surface-primary" />
                <span className="text-[11px] text-ink-placeholder">to {endTime}</span>
                <div className="relative">
                  <select value={duration} onChange={e => setDuration(Number(e.target.value))}
                    className="focus-ring appearance-none pl-2 pr-6 py-1.5 text-[11px] border border-line-subtle rounded-lg bg-surface-primary text-ink-secondary font-medium cursor-pointer">
                    {DURATION_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-ink-placeholder pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Formatting toolbar */}
          <div className="flex items-center gap-1 px-5 py-1.5 border-t border-b border-line-subtle bg-surface-secondary">
            <ToolbarBtn icon={Bold} />
            <ToolbarBtn icon={Italic} />
            <div className="w-px h-4 bg-line-subtle mx-1" />
            <ToolbarBtn icon={List} />
            <div className="flex-1" />
            <span className="text-[10px] text-ink-placeholder">
              {body.split('\n').length} lines
            </span>
          </div>

          {/* Body */}
          <div className="px-5 py-3">
            <textarea ref={bodyRef} value={body} onChange={e => setBody(e.target.value)}
              rows={16}
              className="focus-ring w-full px-3 py-2.5 text-[11.5px] leading-[1.6] font-mono border border-line-subtle rounded-lg bg-surface-primary resize-y min-h-[200px]"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-line-subtle bg-surface-secondary rounded-b-2xl">
          <div className="flex items-center gap-3 text-[10px] text-ink-placeholder">
            <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {recipients.length} recipient{recipients.length !== 1 ? 's' : ''}</span>
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {office.city}, {office.state}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {DURATION_OPTIONS.find(o => o.value === duration)?.label}</span>
          </div>
          <span className="text-[10px] text-ink-placeholder">From: broker.manager@aetna.com</span>
        </div>
      </div>
    </div>
  );
}

function ToolbarBtn({ icon: Icon }: { icon: React.FC<{ className?: string }> }) {
  return (
    <button className="p-1 rounded hover:bg-surface-hover text-ink-placeholder hover:text-ink-secondary transition-colors">
      <Icon className="w-3.5 h-3.5" />
    </button>
  );
}
