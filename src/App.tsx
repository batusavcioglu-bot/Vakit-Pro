import React, { useState, useEffect } from 'react';
import { Bell, MapPin, Clock } from 'lucide-react';

// Diyanet ile eÅŸleÅŸen dakika dÃ¼zeltmeleri (Senin verdiÄŸin rakamlar)
const OFFSETS = {
  Imsak: -1,
  Gunes: 3, // 08:11 - 08:16 farkÄ± iÃ§in toplam +3 (5 dk geri Ã§ekilmiÅŸ hali)
  Ogle: 2,  // 13:16 - 13:17 farkÄ± iÃ§in toplam +2 (1 dk geri Ã§ekilmiÅŸ hali)
  Ikindi: 3,
  Aksam: 4,
  Yatsi: 3
};

const PRAYER_NAMES: Record<string, string> = {
  Imsak: 'Ä°msak',
  Gunes: 'GÃ¼neÅŸ',
  Ogle: 'Ã–ÄŸle',
  Ikindi: 'Ä°kindi',
  Aksam: 'AkÅŸam',
  Yatsi: 'YatsÄ±'
};

export default function App() {
  const [vakitler, setVakitler] = useState<any>(null);
  const [nextVakit, setNextVakit] = useState<any>(null);
  const [countdown, setCountdown] = useState('');
  const [showNotification, setShowNotification] = useState(false);

  // 1. Veri Ã‡ekme ve Ofset Uygulama
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('https://ezanvakti.emushaf.net/vakitler/9541'); // Ã–rnek Kayseri ID
        const data = await res.json();
        const today = data[0];

        // Ofsetleri uygula
        const adjusted = {
          Imsak: adjustTime(today.Imsak, OFFSETS.Imsak),
          Gunes: adjustTime(today.Gunes, OFFSETS.Gunes),
          Ogle: adjustTime(today.Ogle, OFFSETS.Ogle),
          Ikindi: adjustTime(today.Ikindi, OFFSETS.Ikindi),
          Aksam: adjustTime(today.Aksam, OFFSETS.Aksam),
          Yatsi: adjustTime(today.Yatsi, OFFSETS.Yatsi)
        };
        setVakitler(adjusted);
      } catch (err) {
        console.error("Veri Ã§ekilemedi");
      }
    };
    fetchData();
  }, []);

  // 2. Geri SayÄ±m ve 45 Dakika KontrolÃ¼
  useEffect(() => {
    const timer = setInterval(() => {
      if (!vakitler) return;

      const now = new Date();
      let targetVakit = null;
      let targetName = "";

      // SÄ±radaki vakti bul
      const order = ['Imsak', 'Gunes', 'Ogle', 'Ikindi', 'Aksam', 'Yatsi'];
      for (let v of order) {
        const [h, m] = vakitler[v].split(':');
        const vDate = new Date();
        vDate.setHours(h, m, 0);

        if (vDate > now) {
          targetVakit = vDate;
          targetName = PRAYER_NAMES[v];
          break;
        }
      }

      // Gece yarÄ±sÄ±ndan sonra Ä°msak kontrolÃ¼
      if (!targetVakit) {
        const [h, m] = vakitler.Imsak.split(':');
        targetVakit = new Date();
        targetVakit.setDate(targetVakit.getDate() + 1);
        targetVakit.setHours(h, m, 0);
        targetName = "Ä°msak";
      }

      const diff = targetVakit.getTime() - now.getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      setCountdown(`${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
      setNextVakit(targetName);

      // 45 Dakika Bildirimi KontrolÃ¼ (Tam 45:00 olduÄŸunda tetiklenir)
      if (hours === 0 && mins === 45 && secs === 0) {
        setShowNotification(true);
        playBeep();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [vakitler]);

  const adjustTime = (timeStr: string, offsetMin: number) => {
    const [h, m] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m + offsetMin, 0);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };

  const playBeep = () => {
    const context = new AudioContext();
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, context.currentTime);
    osc.connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + 0.5);
  };

  if (!vakitler) return <div className="flex items-center justify-center h-screen bg-emerald-900 text-white">YÃ¼kleniyor...</div>;

  return (
    <div className="min-h-screen bg-emerald-950 text-white font-sans p-4">
      {/* ÃœST BÄ°LGÄ° VE GERÄ° SAYIM */}
      <div className="text-center my-8 bg-emerald-900/50 p-6 rounded-3xl border border-emerald-800 shadow-2xl">
        <p className="text-emerald-300 text-sm font-medium mb-1 uppercase tracking-widest">
          {nextVakit} Vaktine Kalan SÃ¼re
        </p>
        <h1 className="text-6xl font-black tracking-tighter mb-2 font-mono">
          {countdown}
        </h1>
        <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm">
          <MapPin size={14} />
          <span>Kayseri, TÃ¼rkiye</span>
        </div>
      </div>

      {/* VAKÄ°T KARTLARI */}
      <div className="grid gap-3">
        {Object.entries(vakitler).map(([key, value]) => (
          <div key={key} className={`flex items-center justify-between p-5 rounded-2xl border ${nextVakit === PRAYER_NAMES[key] ? 'bg-emerald-500 border-white/20 shadow-lg scale-[1.02]' : 'bg-emerald-900/30 border-emerald-800'}`}>
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${nextVakit === PRAYER_NAMES[key] ? 'bg-white/20' : 'bg-emerald-800/50'}`}>
                <Clock size={20} />
              </div>
              <span className="font-bold text-lg">{PRAYER_NAMES[key]}</span>
            </div>
            <span className="text-2xl font-mono font-bold tracking-tighter">{value as string}</span>
          </div>
        ))}
      </div>

      {/* 45 DK BÄ°LDÄ°RÄ°M MODALI */}
      {showNotification && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-emerald-900 border-2 border-emerald-400 p-8 rounded-[40px] text-center max-w-sm shadow-[0_0_50px_rgba(16,185,129,0.4)]">
            <div className="bg-emerald-400 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Bell size={40} className="text-emerald-950 animate-bounce" />
            </div>
            <h2 className="text-2xl font-bold mb-4">{nextVakit} Vaktine 45 Dakika KaldÄ±</h2>
            <p className="text-emerald-100 italic leading-relaxed text-sm mb-8">
              "Namaz, bir ziyÃ¢fettir! Allah-Ã¼ TeÃ¢lÃ¢, mÃ¼minlere merhamet ederek; onlarÄ± namaza davet eder. Ve namaz esnasÄ±nda, Ã¶nlerine, 'Rahmet sofrasÄ±nÄ±' yayar! Nimetlerini bol bol daÄŸÄ±tÄ±r. SevdiÄŸi kullarÄ±n, bu nimetlere nail olmasÄ±nÄ± diler." <br/>
              <span className="font-bold mt-2 block">(Hz. Tirmizi)</span>
            </p>
            <button 
              onClick={() => setShowNotification(false)}
              className="w-full bg-emerald-400 text-emerald-950 font-bold py-4 rounded-2xl hover:bg-emerald-300 transition-colors"
            >
              AnladÄ±m, Allah Kabul Etsin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
