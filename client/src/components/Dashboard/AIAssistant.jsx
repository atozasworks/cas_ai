import React, { useState, useRef, useEffect } from 'react';
import { aiAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { FiSend, FiCpu } from 'react-icons/fi';
import robot from './asset/dash-robot.svg';

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hello! I\'m CAS-AI, your driving safety assistant. Ask me anything about road safety or your current driving conditions.' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { riskData, lastPosition } = useSocket();
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const drivingContext = lastPosition ? {
        speed: lastPosition.speed,
        riskLevel: riskData?.riskLevel,
        nearbyCount: riskData?.nearbyVehicles?.length || 0,
      } : null;

      const data = await aiAPI.chat(userMsg, drivingContext);
      setMessages((prev) => [...prev, {
        role: 'assistant',
        text: data.reply,
        provider: data.provider,
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        text: 'Sorry, I could not process your request. Please try again.',
      }]);
    }
    setLoading(false);
  };

  // A card of the home page; its look is in DashboardPage.css.
  return (
    <div className="ai">
      <div className="ai__head">
        <FiCpu />
        <h4 className="ai__title">AI Safety Assistant</h4>
      </div>

      <div className="ai__body">
        <div ref={listRef} className="ai__messages scroll-y">
          {messages.map((msg, i) => (
            <div key={i} className={`ai__msg${msg.role === 'user' ? ' ai__msg--user' : ''}`}>
              {msg.text}
            </div>
          ))}
          {loading && (
            <div className="ai__msg">
              <span style={{ animation: 'pulse 1s ease infinite' }}>Thinking...</span>
            </div>
          )}
        </div>
        <img className="ai__robot" src={robot} alt="" width="92" height="101" />
      </div>

      <form onSubmit={handleSend} className="ai__form">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about road safety..."
          className="ai__input"
        />
        <button type="submit" disabled={loading || !input.trim()} className="ai__send">
          <FiSend />
        </button>
      </form>
    </div>
  );
}
