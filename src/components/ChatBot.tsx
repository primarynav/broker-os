import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, HelpCircle, Bot } from 'lucide-react';
import { brokers, bms, alerts } from '../data/mockData';
import { SEGMENT_CONFIG, JOURNEY_STAGE_CONFIG, RISK_CONFIG } from '../data/mockData';
import type { Broker } from '../types/index';

interface Message {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  'Who are my top performing brokers?',
  'Which brokers need immediate attention?',
  "What's the team retention rate?",
  "Show me today's focus priorities",
];

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm your BPI Assistant. I can help you understand broker performance, identify priorities, and surface insights from your data.\n\nTry asking me about your brokers, pipeline, retention trends, or what to focus on today!",
  timestamp: new Date(),
};

function generateResponse(query: string): string {
  const q = query.toLowerCase().trim();

  if (q.includes('top perform') || q.includes('best broker') || q.includes('top broker')) {
    const top = [...brokers]
      .sort((a, b) => b.kpis.avgNewSales.current - a.kpis.avgNewSales.current)
      .slice(0, 5);
    const lines = top.map((b, i) =>
      `${i + 1}. **${b.name}** — Segment ${b.segment}, ${b.kpis.avgNewSales.current} avg new sales, ${b.kpis.bookSize.current} book size`
    );
    return `Here are your **top 5 performing brokers** by new sales:\n\n${lines.join('\n')}\n\nAll five are exceeding their segment benchmarks. Consider them for mentorship roles or lead allocation priority.`;
  }

  if (q.includes('immediate attention') || q.includes('need attention') || q.includes('at risk') || q.includes('critical')) {
    const critical = brokers
      .filter(b => b.riskSignals.retentionRisk === 'critical' || b.riskSignals.salesLagRisk === 'critical')
      .sort((a, b) => a.riskSignals.overallScore - b.riskSignals.overallScore)
      .slice(0, 5);

    if (critical.length === 0) {
      const high = brokers
        .filter(b => b.riskSignals.retentionRisk === 'high' || b.riskSignals.salesLagRisk === 'high')
        .sort((a, b) => a.riskSignals.overallScore - b.riskSignals.overallScore)
        .slice(0, 5);
      const lines = high.map((b, i) =>
        `${i + 1}. **${b.name}** — Risk score: ${b.riskSignals.overallScore}, ${RISK_CONFIG[b.riskSignals.retentionRisk].label} retention risk, Stage: ${JOURNEY_STAGE_CONFIG[b.journeyStage].label}`
      );
      return `No brokers are at critical risk right now, but here are **${high.length} high-risk brokers** that need attention:\n\n${lines.join('\n')}\n\nI'd recommend scheduling coaching calls this week.`;
    }

    const lines = critical.map((b, i) =>
      `${i + 1}. **${b.name}** — Risk score: ${b.riskSignals.overallScore}, Retention: ${RISK_CONFIG[b.riskSignals.retentionRisk].label}, Sales: ${RISK_CONFIG[b.riskSignals.salesLagRisk].label}`
    );
    return `⚠️ **${critical.length} brokers need immediate attention:**\n\n${lines.join('\n')}\n\nThese brokers have critical risk signals. Prioritize direct outreach and schedule coaching sessions this week.`;
  }

  if (q.includes('retention rate') || q.includes('lapse rate') || q.includes('retention')) {
    const avgLapse = brokers.reduce((s, b) => s + b.kpis.lapseRate.current, 0) / brokers.length;
    const benchmark = 8;
    const aboveBench = brokers.filter(b => b.kpis.lapseRate.current > benchmark).length;
    const critical = brokers.filter(b => b.kpis.lapseRate.current > 15).length;
    const trending = avgLapse > benchmark ? 'above' : 'below';

    return `**Team Retention Overview:**\n\n• Average lapse rate: **${avgLapse.toFixed(1)}%** (benchmark: ${benchmark}%)\n• ${aboveBench} of ${brokers.length} brokers are ${trending} the benchmark\n• ${critical} brokers have lapse rates above 15% (critical threshold)\n\nRetention is ${avgLapse > benchmark ? 'a concern — consider a focused retention initiative for the highest-lapse brokers' : 'trending well overall, but keep monitoring the outliers'}.`;
  }

  if (q.includes('focus priorities') || q.includes('focus today') || q.includes('today') || q.includes('priorities')) {
    const critAlerts = alerts.filter(a => a.severity === 'critical' && !a.dismissed);
    const highRisk = brokers.filter(b => b.riskSignals.retentionRisk === 'critical' || b.riskSignals.salesLagRisk === 'critical').length;
    const declining = brokers.filter(b => b.journeyStage === 'declining').length;
    const stalled = brokers.filter(b => b.journeyStage === 'ramping' && b.kpis.avgNewSales.current < 15).length;

    let priorities = "**Today's Focus Priorities:**\n\n";
    priorities += `1. **Critical Alerts (${critAlerts.length})** — ${critAlerts.map(a => a.title).join(', ') || 'None'}\n`;
    priorities += `2. **High-Risk Brokers (${highRisk})** — Schedule immediate outreach\n`;
    priorities += `3. **Declining Brokers (${declining})** — Review intervention plans\n`;
    priorities += `4. **Stalled Ramping Brokers (${stalled})** — Check if they need additional training\n`;
    priorities += `\nStart with the critical alerts, then work through the high-risk broker list.`;
    return priorities;
  }

  if (q.includes('segment') && (q.includes('breakdown') || q.includes('distribution') || q.includes('overview'))) {
    const segCounts: Record<string, number> = {};
    brokers.forEach(b => { segCounts[b.segment] = (segCounts[b.segment] || 0) + 1; });
    const lines = Object.entries(SEGMENT_CONFIG).map(([seg, cfg]) =>
      `• **${cfg.label}**: ${segCounts[seg] || 0} brokers (benchmark: ${cfg.benchmarks.avgNewSales} avg new sales)`
    );
    return `**Portfolio Segment Breakdown:**\n\n${lines.join('\n')}\n\nTotal: ${brokers.length} brokers across 6 regions.`;
  }

  if (q.includes('coaching') || q.includes('coach')) {
    const needCoaching = brokers
      .filter(b => b.riskSignals.salesLagRisk !== 'low' || b.riskSignals.retentionRisk === 'high' || b.riskSignals.retentionRisk === 'critical')
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 5);
    const lines = needCoaching.map((b, i) =>
      `${i + 1}. **${b.name}** (Priority: ${b.priorityScore}) — ${b.coachingPrompts[0]?.topic}: ${b.coachingPrompts[0]?.prompt.slice(0, 80)}…`
    );
    return `**Top coaching priorities this week:**\n\n${lines.join('\n')}\n\nClick into each broker's profile for detailed coaching prompts and supporting data.`;
  }

  if (q.includes('pipeline') || q.includes('sales') || q.includes('new sales')) {
    const totalSales = brokers.reduce((s, b) => s + b.kpis.avgNewSales.current, 0);
    const avgSales = totalSales / brokers.length;
    const aboveBench = brokers.filter(b => b.kpis.avgNewSales.current > SEGMENT_CONFIG[b.segment].benchmarks.avgNewSales).length;
    const declining = brokers.filter(b => b.kpis.avgNewSales.trend.mom < -10).length;

    return `**Sales Pipeline Overview:**\n\n• Average new sales across portfolio: **${avgSales.toFixed(1)}**\n• ${aboveBench} of ${brokers.length} brokers are above their segment benchmark\n• ${declining} brokers showing declining sales (>10% MoM drop)\n\n${declining > 5 ? 'The number of declining brokers is concerning — consider a pipeline review session.' : 'Pipeline looks healthy overall. Focus on supporting the declining brokers.'}`;
  }

  if (q.includes('region') || q.includes('geography') || q.includes('geo')) {
    const geoCounts: Record<string, { count: number; avgSales: number }> = {};
    brokers.forEach(b => {
      const geo = b.geos[0];
      if (!geoCounts[geo]) geoCounts[geo] = { count: 0, avgSales: 0 };
      geoCounts[geo].count++;
      geoCounts[geo].avgSales += b.kpis.avgNewSales.current;
    });
    const lines = Object.entries(geoCounts).map(([geo, d]) =>
      `• **${geo}**: ${d.count} brokers, avg sales: ${(d.avgSales / d.count).toFixed(1)}`
    );
    return `**Regional Breakdown:**\n\n${lines.join('\n')}\n\nTotal: ${brokers.length} brokers across ${Object.keys(geoCounts).length} regions.`;
  }

  if (q.includes('alert') || q.includes('notification')) {
    const active = alerts.filter(a => !a.dismissed);
    const bySev = { critical: 0, warning: 0, info: 0 };
    active.forEach(a => { bySev[a.severity]++; });
    const lines = active.slice(0, 5).map(a =>
      `• [${a.severity.toUpperCase()}] **${a.title}** — ${a.description.slice(0, 80)}…`
    );
    return `**Active Alerts (${active.length}):**\n\nCritical: ${bySev.critical} | Warning: ${bySev.warning} | Info: ${bySev.info}\n\n${lines.join('\n')}\n\nAddress critical alerts first, then work through warnings.`;
  }

  const brokerMatch = findBrokerByName(q);
  if (brokerMatch) {
    const b = brokerMatch;
    return `**${b.name}** — Broker Profile:\n\n• Segment: ${b.segment} | Stage: ${JOURNEY_STAGE_CONFIG[b.journeyStage].label}\n• Region: ${b.geos.join(', ')}\n• New Sales: ${b.kpis.avgNewSales.current} (benchmark: ${SEGMENT_CONFIG[b.segment].benchmarks.avgNewSales})\n• Book Size: ${b.kpis.bookSize.current}\n• Lapse Rate: ${b.kpis.lapseRate.current}%\n• Risk Score: ${b.riskSignals.overallScore}\n• Retention Risk: ${RISK_CONFIG[b.riskSignals.retentionRisk].label}\n• Priority Score: ${b.priorityScore}\n\nLast contact: ${b.lastContactDate}`;
  }

  if (q.includes('how many') || q.includes('total') || q.includes('count')) {
    return `Your portfolio currently has **${brokers.length} brokers** managed by **${bms.length} broker managers** across 6 regions.\n\nWould you like a breakdown by segment, region, or risk level?`;
  }

  return `I can help you with questions about:\n\n• **Broker performance** — top performers, at-risk brokers, individual profiles\n• **Retention & sales** — lapse rates, pipeline trends, benchmarks\n• **Priorities** — today's focus areas, coaching needs, alerts\n• **Portfolio overview** — segments, regions, risk distribution\n\nTry asking something like "Who are my top performing brokers?" or "Which brokers need immediate attention?"`;
}

function findBrokerByName(query: string): Broker | undefined {
  const words = query.toLowerCase();
  return brokers.find(b => {
    const parts = b.name.toLowerCase().split(' ');
    return parts.some(p => p.length > 2 && words.includes(p));
  });
}

function renderMarkdown(text: string) {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g).map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
    return (
      <span key={i}>
        {i > 0 && <br />}
        {parts}
      </span>
    );
  });
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing, scrollToBottom]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const handleSend = useCallback((text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: msg,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    setTimeout(() => {
      const response = generateResponse(msg);
      const botMsg: Message = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMsg]);
      setTyping(false);
    }, 600 + Math.random() * 800);
  }, [input]);

  const showSuggestions = messages.length <= 1 && !typing;

  return (
    <>
      {/* Floating chat panel */}
      {open && (
        <div className="fixed bottom-6 right-6 z-[999] w-[380px] max-h-[600px] flex flex-col bg-surface-primary rounded-2xl shadow-2xl border border-line-subtle overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#00599c] text-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[13px] font-bold leading-tight">BPI Assistant</div>
                <div className="text-[10px] opacity-80 leading-tight">Ask about broker performance &amp; data</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-md hover:bg-white/20 transition-colors"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px] max-h-[360px] bg-surface-secondary">
            {messages.map(msg => (
              <div key={msg.id} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-md bg-[#00599c] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-xl text-[12px] leading-relaxed
                    ${msg.role === 'user'
                      ? 'bg-cvs-purple-600 text-white rounded-br-sm'
                      : 'bg-surface-primary text-ink-primary border border-line-subtle rounded-bl-sm shadow-xs'
                    }`}
                >
                  {msg.role === 'assistant' ? renderMarkdown(msg.text) : msg.text}
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex gap-2 justify-start">
                <div className="w-6 h-6 rounded-md bg-[#00599c] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-surface-primary border border-line-subtle rounded-xl rounded-bl-sm px-3 py-2 shadow-xs">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-ink-placeholder rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-ink-placeholder rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-ink-placeholder rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Suggested questions */}
          {showSuggestions && (
            <div className="px-4 py-2.5 border-t border-line-subtle bg-surface-primary">
              <p className="text-[11px] font-semibold text-ink-secondary mb-2">Suggested questions</p>
              <div className="flex flex-col gap-1.5">
                {SUGGESTED_QUESTIONS.map(q => (
                  <button
                    key={q}
                    onClick={() => handleSend(q)}
                    className="text-left px-3 py-1.5 text-[11px] text-ink-primary bg-surface-secondary hover:bg-surface-hover border border-line-subtle rounded-full transition-colors truncate"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input area */}
          <div className="px-3 py-2.5 border-t border-line-subtle bg-surface-primary shrink-0">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
                placeholder="Ask about your brokers, pipeline, retention..."
                className="flex-1 px-3 py-2 text-[12px] bg-surface-secondary border border-line-subtle rounded-full outline-none focus:border-cvs-purple-400 focus:ring-1 focus:ring-cvs-purple-200 transition-all text-ink-primary placeholder:text-ink-placeholder"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className="w-8 h-8 rounded-full bg-cvs-purple-600 text-white flex items-center justify-center shrink-0 hover:bg-cvs-purple-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[9px] text-ink-placeholder text-center mt-1.5">
              BPI Assistant uses your dashboard data to generate insights
            </p>
          </div>
        </div>
      )}

      {/* Floating trigger button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-[999] w-12 h-12 rounded-full bg-[#00599c] text-white shadow-lg hover:shadow-xl hover:scale-105 flex items-center justify-center transition-all duration-200"
          aria-label="Open BPI Assistant"
        >
          <HelpCircle className="w-6 h-6" />
        </button>
      )}
    </>
  );
}
