import confetti from 'canvas-confetti';
import { BookOpen, Sparkles, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { CITIES, type CityInfo, type StationNode, type TransitLine } from '../data/cities.ts';
import { makeStationKey } from '../game/stationSim.ts';
import { playSuccessFanfare, speakStation } from '../utils/audio.ts';

interface StationAtlasProps {
  unlockedKeys: string[];
  cantoneseEnabled: boolean;
  onEarnStar: () => void;
}

interface FlashCardItem {
  city: CityInfo;
  line: TransitLine;
  station: StationNode;
}

function pickQuizRound(city: CityInfo): { target: FlashCardItem; choices: FlashCardItem[] } {
  const pool: FlashCardItem[] = [];
  const seen = new Set<string>();
  for (const line of city.lines) {
    for (const station of line.stations) {
      if (!seen.has(station.name)) {
        seen.add(station.name);
        pool.push({ city, line, station });
      }
    }
  }
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const choices = shuffled.slice(0, 3);
  const target = choices[Math.floor(Math.random() * choices.length)];
  return { target, choices };
}

export function StationAtlas({ unlockedKeys, cantoneseEnabled, onEarnStar }: StationAtlasProps) {
  const [selectedCityId, setSelectedCityId] = useState<CityInfo['id']>(CITIES[0].id);
  const [flashCard, setFlashCard] = useState<FlashCardItem | null>(null);
  const [quizMode, setQuizMode] = useState(false);
  const [quizRound, setQuizRound] = useState(() => pickQuizRound(CITIES[0]));
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'wrong' | 'right'>('idle');

  const city = CITIES.find((c) => c.id === selectedCityId) ?? CITIES[0];

  const speakNode = (c: CityInfo, st: StationNode) => {
    speakStation(`${st.name}站`, st.en, { cantonese: cantoneseEnabled && c.supportsCantonese });
  };

  const startQuiz = (c: CityInfo) => {
    const next = pickQuizRound(c);
    setQuizRound(next);
    setQuizFeedback('idle');
    setQuizMode(true);
    speakStation(`请找一找，${next.target.station.name}`, `Find ${next.target.station.en}`, {
      cantonese: false,
    });
  };

  const handleQuizPick = (item: FlashCardItem) => {
    if (item.station.name === quizRound.target.station.name) {
      setQuizFeedback('right');
      playSuccessFanfare();
      void confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 } });
      onEarnStar();
      speakStation(`答对啦，${item.station.name}`, item.station.en, {
        cantonese: cantoneseEnabled && item.city.supportsCantonese,
      });
      window.setTimeout(() => {
        const next = pickQuizRound(city);
        setQuizRound(next);
        setQuizFeedback('idle');
        speakStation(`下一题，找一找 ${next.target.station.name}`, next.target.station.en, {
          cantonese: false,
        });
      }, 1400);
    } else {
      setQuizFeedback('wrong');
      speakStation(`这是${item.station.name}`, item.station.en, { cantonese: false });
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50">
      {/* City Tabs + Quiz Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {CITIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedCityId(c.id);
                if (quizMode) startQuiz(c);
              }}
              className={`rounded-full px-3.5 py-1.5 text-sm font-black transition active:scale-95 ${
                c.id === city.id ? 'bg-slate-900 text-white shadow' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {c.emoji} {c.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => (quizMode ? setQuizMode(false) : startQuiz(city))}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-black shadow transition active:scale-95 ${
            quizMode ? 'bg-slate-800 text-white' : 'bg-amber-400 text-slate-900'
          }`}
        >
          {quizMode ? <BookOpen className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          <span>{quizMode ? '返回图鉴' : '听音找站名'}</span>
        </button>
      </div>

      {quizMode ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
          <button
            type="button"
            onClick={() =>
              speakStation(`请找一找，${quizRound.target.station.name}`, quizRound.target.station.en, {
                cantonese: false,
              })
            }
            className="flex items-center gap-3 rounded-full bg-sky-500 px-8 py-4 text-xl font-black text-white shadow-xl active:scale-95"
          >
            <Volume2 className="h-7 w-7" />
            <span>请找站牌：{quizRound.target.station.name}</span>
          </button>

          <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
            {quizRound.choices.map((item) => (
              <button
                key={item.station.name}
                type="button"
                onClick={() => handleQuizPick(item)}
                style={{ borderColor: item.line.color }}
                className="flex flex-col items-center justify-center gap-2 rounded-3xl border-4 bg-white p-6 shadow-lg transition hover:scale-105 active:scale-95"
              >
                <span
                  style={{ backgroundColor: item.line.color, color: item.line.textColor ?? '#ffffff' }}
                  className="rounded-full px-3 py-0.5 text-xs font-black"
                >
                  {item.line.code}
                </span>
                <span className="text-3xl font-black text-slate-900">{item.station.name}</span>
                <span className="text-xs font-bold text-slate-400">{item.station.pinyin}</span>
              </button>
            ))}
          </div>

          {quizFeedback === 'right' && (
            <div className="text-xl font-black text-emerald-600">🎉 太棒了，认出这个站名啦！</div>
          )}
          {quizFeedback === 'wrong' && (
            <div className="text-base font-bold text-amber-600">再听一遍声音找找看哦</div>
          )}
        </div>
      ) : (
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {city.lines.map((line) => (
            <div key={line.id} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className="mb-3 flex items-center gap-2">
                <span
                  style={{ backgroundColor: line.color, color: line.textColor ?? '#ffffff' }}
                  className="rounded-xl px-3 py-1 text-sm font-black"
                >
                  {line.kind === 'metro' ? '🚇' : '🚌'} {line.name}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {line.stations.map((st) => {
                  const visited = unlockedKeys.includes(makeStationKey(city.id, st.name));
                  return (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => {
                        setFlashCard({ city, line, station: st });
                        speakNode(city, st);
                      }}
                      className={`flex items-center justify-between rounded-2xl border-2 p-3 text-left transition active:scale-95 ${
                        visited ? 'border-amber-300 bg-amber-50/70' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="text-lg font-black text-slate-900">{st.name}</div>
                        <div className="text-xs font-bold text-slate-400">{st.pinyin}</div>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-2xl">{st.emoji}</span>
                        {visited && <span className="text-xs font-black text-amber-500">⭐ 已打卡</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Giant Chinese Character Flashcard Modal */}
      {flashCard && (
        <div
          onClick={() => setFlashCard(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              speakNode(flashCard.city, flashCard.station);
            }}
            style={{ borderColor: flashCard.line.color }}
            className="relative flex w-full max-w-md cursor-pointer flex-col items-center rounded-3xl border-8 bg-white p-8 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setFlashCard(null);
              }}
              aria-label="关闭卡片"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <span
              style={{ backgroundColor: flashCard.line.color, color: flashCard.line.textColor ?? '#ffffff' }}
              className="mb-4 rounded-full px-4 py-1 text-sm font-black"
            >
              {flashCard.city.name} · {flashCard.line.name}
            </span>

            <span className="mb-2 text-6xl">{flashCard.station.emoji}</span>
            <div className="text-5xl font-black tracking-widest text-slate-900 sm:text-6xl">
              {flashCard.station.name}
            </div>
            <div className="mt-2 text-lg font-bold text-slate-500">
              {flashCard.station.pinyin} · {flashCard.station.en}
            </div>
            <p className="mt-4 rounded-2xl bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700">
              {flashCard.station.fact}
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-sm font-black text-sky-600">
              <Volume2 className="h-5 w-5" />
              <span>点卡片再听一次</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
