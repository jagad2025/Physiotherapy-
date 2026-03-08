import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { 
  Activity, 
  User, 
  Stethoscope, 
  PlayCircle, 
  ClipboardList, 
  TrendingUp, 
  Mic, 
  Video, 
  Send,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Plus,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeCondition, DiagnosisResult } from './services/geminiService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false }: any) => {
  const variants: any = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md',
    secondary: 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50',
    outline: 'bg-transparent border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50',
    danger: 'bg-red-500 text-white hover:bg-red-600',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-6 py-3 rounded-2xl font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Card = ({ children, className = '' }: any) => (
  <div className={`bg-white rounded-3xl p-6 shadow-sm border border-slate-100 ${className}`}>
    {children}
  </div>
);

// --- Pages ---

const LandingPage = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8"
      >
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center text-emerald-600">
            <Activity size={48} />
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight">PhysioAI</h1>
          <p className="text-slate-500 text-lg">আপনার রিকভারি এবং চলাফেরার জন্য বুদ্ধিমান সঙ্গী।</p>
        </div>
        
        <div className="grid gap-4">
          <Button onClick={() => navigate('/patient')} className="w-full py-6 text-xl">
            <User size={24} /> আমি একজন রোগী
          </Button>
          <Button onClick={() => navigate('/doctor')} variant="secondary" className="w-full py-6 text-xl">
            <Stethoscope size={24} /> আমি একজন থেরাপিস্ট
          </Button>
        </div>

        <p className="text-xs text-slate-400 mt-8">
          AI-চালিত রোগ নির্ণয় শুধুমাত্র নির্দেশনার জন্য। সর্বদা একজন পেশাদারের সাথে পরামর্শ করুন।
        </p>
      </motion.div>
    </div>
  );
};

const PatientDashboard = () => {
  const [activeTab, setActiveTab] = useState('assess');
  const [patient, setPatient] = useState<any>(null);

  useEffect(() => {
    // Mocking patient login
    fetch('/api/patients').then(res => res.json()).then(data => setPatient(data[0]));
  }, []);

  if (!patient) return <div className="p-10 text-center">লোড হচ্ছে...</div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <header className="bg-white p-6 border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">আবার স্বাগতম</h2>
            <h1 className="text-2xl font-bold text-slate-900">{patient.name}</h1>
          </div>
          <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
            <User size={24} />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {activeTab === 'assess' && <AssessmentView patientId={patient.id} />}
        {activeTab === 'exercises' && <ExercisesView patientId={patient.id} />}
        {activeTab === 'progress' && <ProgressView patientId={patient.id} />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 p-4 flex justify-around items-center z-20">
        <button 
          onClick={() => setActiveTab('assess')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'assess' ? 'text-emerald-600' : 'text-slate-400'}`}
        >
          <Stethoscope size={24} />
          <span className="text-xs font-medium">পরীক্ষা</span>
        </button>
        <button 
          onClick={() => setActiveTab('exercises')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'exercises' ? 'text-emerald-600' : 'text-slate-400'}`}
        >
          <PlayCircle size={24} />
          <span className="text-xs font-medium">ব্যায়াম</span>
        </button>
        <button 
          onClick={() => setActiveTab('progress')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'progress' ? 'text-emerald-600' : 'text-slate-400'}`}
        >
          <TrendingUp size={24} />
          <span className="text-xs font-medium">উন্নতি</span>
        </button>
      </nav>
    </div>
  );
};

const AssessmentView = ({ patientId }: { patientId: number }) => {
  const [step, setStep] = useState(1);
  const [symptoms, setSymptoms] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const res = await analyzeCondition(symptoms);
      setResult(res);
      
      await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          symptoms,
          diagnosis: res.condition,
          exercisePlan: JSON.stringify(res.exercises)
        })
      });

      setStep(4);
    } catch (error) {
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div 
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <h3 className="text-xl font-bold mb-4">আপনার কেমন লাগছে?</h3>
              <p className="text-slate-500 mb-6">আপনার ব্যথা, শক্ত ভাব বা চলাফেরার কোনো সমস্যার কথা বলুন।</p>
              <textarea 
                className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-emerald-500 min-h-[150px]"
                placeholder="যেমন: আমার কোমরে তীব্র ব্যথা হয় যখন আমি দাঁড়াই..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
              />
              <div className="mt-4 flex gap-2">
                <Button 
                  variant="secondary" 
                  className="flex-1"
                  onClick={() => setIsRecording(!isRecording)}
                >
                  <Mic size={20} className={isRecording ? 'text-red-500 animate-pulse' : ''} />
                  {isRecording ? 'শুনছি...' : 'ভয়েস ইনপুট'}
                </Button>
                <Button 
                  className="flex-1"
                  disabled={!symptoms}
                  onClick={() => setStep(2)}
                >
                  পরবর্তী <ChevronRight size={20} />
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div 
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card>
              <h3 className="text-xl font-bold mb-4">চলাফেরার বিশ্লেষণ</h3>
              <p className="text-slate-500 mb-6">আক্রান্ত অংশের চলাফেরার একটি ছোট ভিডিও আপলোড করুন (যেমন হাঁটা, হাত তোলা)।</p>
              
              <div className="border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center gap-4 bg-slate-50">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-slate-400 shadow-sm">
                  <Video size={32} />
                </div>
                <div className="text-center">
                  <p className="font-medium">রেকর্ড বা ভিডিও আপলোড করুন</p>
                  <p className="text-sm text-slate-400">সর্বোচ্চ ৩০ সেকেন্ড</p>
                </div>
                <input 
                  type="file" 
                  accept="video/*" 
                  className="hidden" 
                  id="video-upload" 
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                />
                <label htmlFor="video-upload" className="cursor-pointer">
                  <Button variant="secondary" onClick={() => document.getElementById('video-upload')?.click()}>
                    ফাইল নির্বাচন করুন
                  </Button>
                </label>
                {videoFile && <p className="text-emerald-600 font-medium">নির্বাচিত: {videoFile.name}</p>}
              </div>

              <div className="mt-8 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  পিছনে
                </Button>
                <Button className="flex-1" onClick={() => setStep(3)}>
                  চালিয়ে যান
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div 
            key="step3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8 py-12"
          >
            <div className="relative">
              <div className="w-24 h-24 bg-emerald-100 rounded-full mx-auto flex items-center justify-center text-emerald-600 animate-pulse">
                <Activity size={48} />
              </div>
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-24 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <div>
              <h3 className="text-2xl font-bold">আপনার তথ্য বিশ্লেষণ করা হচ্ছে...</h3>
              <p className="text-slate-500 mt-2">আমাদের AI আপনার লক্ষণ এবং চলাফেরার ধরণ বিশ্লেষণ করছে।</p>
            </div>
            <Button className="mx-auto" onClick={handleAnalyze} disabled={isAnalyzing}>
              {isAnalyzing ? 'প্রসেসিং হচ্ছে...' : 'রোগ নির্ণয় শুরু করুন'}
            </Button>
          </motion.div>
        )}

        {step === 4 && result && (
          <motion.div 
            key="step4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card className="border-l-4 border-l-emerald-500">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">সম্ভাব্য অবস্থা</h3>
                  <h2 className="text-2xl font-bold text-slate-900">{result.condition}</h2>
                </div>
                <div className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm font-bold">
                  {result.confidence} মিল
                </div>
              </div>
              <p className="text-slate-600 leading-relaxed">{result.explanation}</p>
              
              <div className="mt-6 p-4 bg-amber-50 rounded-2xl flex gap-3 text-amber-800 text-sm">
                <AlertCircle size={20} className="shrink-0" />
                <p>{result.disclaimer}</p>
              </div>
            </Card>

            <div className="space-y-4">
              <h3 className="text-xl font-bold px-2">প্রস্তাবিত ব্যায়াম</h3>
              {result.exercises.map((ex, idx) => (
                <Card key={idx} className="flex gap-4 items-center">
                  <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 shrink-0">
                    <PlayCircle size={32} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg">{ex.name}</h4>
                    <p className="text-sm text-slate-500">{ex.repetitions} • {ex.duration}</p>
                  </div>
                  <ChevronRight size={20} className="text-slate-300" />
                </Card>
              ))}
            </div>

            <Button className="w-full py-4 text-lg" onClick={() => setStep(1)}>
              নতুন পরীক্ষা শুরু করুন
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ExercisesView = ({ patientId }: { patientId: number }) => {
  const [exercises, setExercises] = useState<any[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/assessments/${patientId}`)
      .then(res => res.json())
      .then(data => {
        if (data.length > 0) {
          setExercises(JSON.parse(data[0].exercise_plan));
        }
      });
  }, [patientId]);

  if (selectedExercise) {
    return (
      <div className="space-y-6">
        <button onClick={() => setSelectedExercise(null)} className="flex items-center gap-2 text-slate-500 font-medium">
          <ArrowLeft size={20} /> তালিকায় ফিরে যান
        </button>
        <Card className="overflow-hidden p-0">
          <div className="aspect-video bg-slate-900 flex items-center justify-center text-white relative">
             <Video size={64} className="opacity-20" />
             <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center">
                  <PlayCircle size={40} />
                </div>
             </div>
          </div>
          <div className="p-6 space-y-4">
            <h2 className="text-2xl font-bold">{selectedExercise.name}</h2>
            <div className="flex gap-4">
              <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold">
                {selectedExercise.repetitions}
              </div>
              <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-xl text-sm font-bold">
                {selectedExercise.duration}
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="font-bold text-slate-900">নির্দেশনা</h3>
              <p className="text-slate-600 leading-relaxed">{selectedExercise.instructions}</p>
            </div>
            <Button className="w-full py-4">
              <CheckCircle2 size={20} /> সম্পন্ন হিসেবে চিহ্নিত করুন
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center px-2">
        <h2 className="text-2xl font-bold">দৈনিক পরিকল্পনা</h2>
        <div className="text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
          আজ
        </div>
      </div>

      {exercises.length === 0 ? (
        <Card className="text-center py-12 space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full mx-auto flex items-center justify-center text-slate-400">
            <ClipboardList size={32} />
          </div>
          <p className="text-slate-500">এখনও কোনো ব্যায়াম বরাদ্দ করা হয়নি। প্রথমে একটি পরীক্ষা সম্পন্ন করুন।</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {exercises.map((ex, idx) => (
            <Card key={idx} className="flex gap-4 items-center cursor-pointer hover:border-emerald-200 transition-colors" onClick={() => setSelectedExercise(ex)}>
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 shrink-0">
                <PlayCircle size={24} />
              </div>
              <div className="flex-1">
                <h4 className="font-bold">{ex.name}</h4>
                <p className="text-xs text-slate-500 uppercase tracking-wider">{ex.repetitions} • {ex.duration}</p>
              </div>
              <div className="w-8 h-8 rounded-full border-2 border-slate-100 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-slate-100"></div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const ProgressView = ({ patientId }: { patientId: number }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [showLogModal, setShowLogModal] = useState(false);
  const [pain, setPain] = useState(5);
  const [mobility, setMobility] = useState(5);

  useEffect(() => {
    fetch(`/api/progress/${patientId}`).then(res => res.json()).then(setHistory);
  }, [patientId]);

  const handleLog = async () => {
    await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId, painLevel: pain, mobilityScore: mobility, notes: '' })
    });
    setShowLogModal(false);
    fetch(`/api/progress/${patientId}`).then(res => res.json()).then(setHistory);
  };

  const chartData = [...history].reverse().map(h => ({
    date: new Date(h.date).toLocaleDateString('bn-BD', { month: 'short', day: 'numeric' }),
    pain: h.pain_level,
    mobility: h.mobility_score
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center px-2">
        <h2 className="text-2xl font-bold">সুস্থতার যাত্রা</h2>
        <Button onClick={() => setShowLogModal(true)} className="py-2 px-4 text-sm">
          <Plus size={18} /> দৈনিক লগ
        </Button>
      </div>

      <Card className="p-4">
        <h3 className="font-bold mb-6 text-slate-700">চলাফেরা বনাম ব্যথা স্কেল</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} domain={[0, 10]} />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
              />
              <Line type="monotone" dataKey="mobility" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981' }} />
              <Line type="monotone" dataKey="pain" stroke="#ef4444" strokeWidth={3} dot={{ r: 4, fill: '#ef4444' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-6 mt-4">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div> চলাফেরা
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-red-600">
            <div className="w-3 h-3 rounded-full bg-red-500"></div> ব্যথা
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        <h3 className="font-bold px-2">সাম্প্রতিক লগ</h3>
        {history.map((h, idx) => (
          <Card key={idx} className="flex justify-between items-center">
            <div>
              <p className="font-bold">{new Date(h.date).toLocaleDateString('bn-BD', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
              <p className="text-sm text-slate-500">চলাফেরা: {h.mobility_score}/১০ • ব্যথা: {h.pain_level}/১০</p>
            </div>
            <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
              <Calendar size={20} />
            </div>
          </Card>
        ))}
      </div>

      {showLogModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-8 space-y-8"
          >
            <h3 className="text-2xl font-bold">দৈনিক চেক-ইন</h3>
            
            <div className="space-y-4">
              <label className="block font-bold">ব্যথার মাত্রা (১-১০)</label>
              <input 
                type="range" min="1" max="10" 
                className="w-full accent-red-500" 
                value={pain} onChange={(e) => setPain(parseInt(e.target.value))}
              />
              <div className="flex justify-between text-xs text-slate-400 font-bold">
                <span>ব্যথা নেই</span>
                <span>তীব্র ব্যথা</span>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block font-bold">চলাফেরার স্কোর (১-১০)</label>
              <input 
                type="range" min="1" max="10" 
                className="w-full accent-emerald-500" 
                value={mobility} onChange={(e) => setMobility(parseInt(e.target.value))}
              />
              <div className="flex justify-between text-xs text-slate-400 font-bold">
                <span>শক্ত ভাব</span>
                <span>স্বাভাবিক</span>
              </div>
            </div>

            <div className="flex gap-4">
              <Button variant="secondary" className="flex-1" onClick={() => setShowLogModal(false)}>বাতিল</Button>
              <Button className="flex-1" onClick={handleLog}>সংরক্ষণ করুন</Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const DoctorDashboard = () => {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [assessments, setAssessments] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/patients').then(res => res.json()).then(setPatients);
  }, []);

  const handleSelectPatient = async (p: any) => {
    setSelectedPatient(p);
    const res = await fetch(`/api/assessments/${p.id}`);
    const data = await res.json();
    setAssessments(data);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-80 bg-white border-r border-slate-100 hidden md:flex flex-col">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-2xl font-bold text-emerald-600 flex items-center gap-2">
            <Stethoscope /> PhysioAI
          </h1>
        </div>
        <div className="p-4 flex-1 overflow-y-auto space-y-2">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-4 mb-4">আমার রোগী</h3>
          {patients.map(p => (
            <button 
              key={p.id}
              onClick={() => handleSelectPatient(p)}
              className={`w-full text-left p-4 rounded-2xl transition-all flex items-center gap-3 ${selectedPatient?.id === p.id ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-slate-50 text-slate-600'}`}
            >
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100">
                <User size={20} />
              </div>
              <span className="font-bold">{p.name}</span>
            </button>
          ))}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        {selectedPatient ? (
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold">{selectedPatient.name}</h1>
                <p className="text-slate-500">{selectedPatient.email}</p>
              </div>
              <Button variant="secondary">
                <Video size={20} /> পরামর্শ শুরু করুন
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-emerald-600 text-white">
                <p className="text-emerald-100 text-sm font-bold uppercase tracking-wider">চলাফেরার স্কোর</p>
                <p className="text-4xl font-bold mt-2">৮.২/১০</p>
                <p className="text-emerald-100 text-xs mt-2">গত সপ্তাহ থেকে +১২%</p>
              </Card>
              <Card>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">ব্যথার সূচক</p>
                <p className="text-4xl font-bold mt-2 text-red-500">৩/১০</p>
                <p className="text-slate-400 text-xs mt-2">-২ পয়েন্ট উন্নতি</p>
              </Card>
              <Card>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">ব্যায়াম সম্পন্ন</p>
                <p className="text-4xl font-bold mt-2 text-slate-900">১৪/২০</p>
                <p className="text-slate-400 text-xs mt-2 ৭০% সম্পন্ন</p>
              </Card>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-bold">পরীক্ষার ইতিহাস</h3>
              {assessments.map((a, idx) => (
                <Card key={idx} className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="bg-slate-100 p-2 rounded-xl">
                        <Calendar size={20} className="text-slate-500" />
                      </div>
                      <span className="font-bold">{new Date(a.created_at).toLocaleDateString('bn-BD')}</span>
                    </div>
                    <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase">
                      {a.status}
                    </span>
                  </div>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-400 uppercase">লক্ষণসমূহ</h4>
                      <p className="text-slate-700 bg-slate-50 p-3 rounded-xl text-sm">{a.symptoms}</p>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-400 uppercase">AI রোগ নির্ণয়</h4>
                      <p className="text-slate-900 font-bold bg-emerald-50 p-3 rounded-xl text-sm border border-emerald-100">{a.diagnosis}</p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                    <Button variant="secondary" className="py-2 px-4 text-sm">ভিডিও দেখুন</Button>
                    <Button className="py-2 px-4 text-sm">ব্যায়াম পরিকল্পনা পরিবর্তন করুন</Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center">
              <User size={40} />
            </div>
            <p className="text-xl font-medium">রেকর্ড দেখতে একজন রোগী নির্বাচন করুন</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/patient" element={<PatientDashboard />} />
        <Route path="/doctor" element={<DoctorDashboard />} />
      </Routes>
    </Router>
  );
}
