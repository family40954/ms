
import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, ClipboardList, Printer, Trash2, 
  Download, FileText, ChevronRight, User
} from 'lucide-react';
import { Student, Jamat, Subject, Exam, ResultRecord, MadrasaProfile } from '../types';

interface ResultProps {
  students: Student[];
  classes: Jamat[];
  subjects: Subject[];
  exams: Exam[];
  setExams: React.Dispatch<React.SetStateAction<Exam[]>>;
  results: ResultRecord[];
  setResults: React.Dispatch<React.SetStateAction<ResultRecord[]>>;
  profile: MadrasaProfile;
}

const ResultManagement: React.FC<ResultProps> = ({ 
  students, classes, subjects, exams, setExams, results, setResults, profile 
}) => {
  const [activeTab, setActiveTab] = useState<'entry' | 'reports' | 'exams' | 'marksheet'>('entry');
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [selectedJamat, setSelectedJamat] = useState<string>('');
  const [newExamName, setNewExamName] = useState('');
  const [searchRoll, setSearchRoll] = useState('');
  const [marksheetStudent, setMarksheetStudent] = useState<Student | null>(null);
  
  const reportRef = useRef<HTMLDivElement>(null);
  const marksheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (exams.length > 0 && !selectedExam) setSelectedExam(exams[0].id);
    if (classes.length > 0 && !selectedJamat) setSelectedJamat(classes[0].name);
  }, [exams, classes]);

  const getFullStatus = (studentId: string, examId: string, totalSubjects: number) => {
    const res = results.find(r => r.studentId === studentId && r.examId === examId);
    if (!res || !res.marks || res.marks.length === 0) return { name: 'অনুপস্থিত', color: 'text-gray-400' };
    
    const marksWithValues = res.marks.filter(m => m.obtainedMarks !== undefined && m.obtainedMarks !== null);
    if (marksWithValues.length === 0) return { name: 'অনুপস্থিত', color: 'text-gray-400' };
    if (marksWithValues.length < totalSubjects) return { name: 'স্থগিত', color: 'text-orange-500' };
    
    const totalMarks = marksWithValues.reduce((acc, m) => acc + (Number(m.obtainedMarks) || 0), 0);
    const avg = totalMarks / totalSubjects;

    if (avg >= 80) return { name: 'মুমতাজ (A+)', color: 'text-emerald-700' };
    if (avg >= 65) return { name: 'জায়্যিদ জিদ্দান (A)', color: 'text-blue-700' };
    if (avg >= 50) return { name: 'জায়্যিদ (B)', color: 'text-indigo-700' };
    if (avg >= 33) return { name: 'মাকবুল (C)', color: 'text-orange-700' };
    return { name: 'রাসিব (F)', color: 'text-rose-700' };
  };

  const handleSaveMarks = (studentId: string, subjectId: string, value: string) => {
    if (!selectedExam) return alert('আগে একটি পরীক্ষা নির্বাচন করুন');
    let marks = value === '' ? 0 : parseInt(value);
    if (isNaN(marks)) marks = 0;
    if (marks > 100) marks = 100;
    
    setResults(prev => {
      const existing = prev.find(r => r.studentId === studentId && r.examId === selectedExam);
      if (existing) {
        const newMarks = [...existing.marks];
        const idx = newMarks.findIndex(m => m.subjectId === subjectId);
        if (idx > -1) newMarks[idx].obtainedMarks = marks;
        else newMarks.push({ subjectId, obtainedMarks: marks });
        return prev.map(r => r.id === existing.id ? { ...r, marks: newMarks } : r);
      }
      return [...prev, { id: Date.now().toString(), studentId, examId: selectedExam, marks: [{ subjectId, obtainedMarks: marks }] }];
    });
  };

  const getMarkForSubject = (studentId: string, subjectId: string) => {
    const res = results.find(r => r.studentId === studentId && r.examId === selectedExam);
    const m = res?.marks.find(m => m.subjectId === subjectId);
    return m ? m.obtainedMarks : '-';
  };

  const calculateTotal = (studentId: string) => {
    const res = results.find(r => r.studentId === studentId && r.examId === selectedExam);
    return res?.marks.reduce((acc, m) => acc + (Number(m.obtainedMarks) || 0), 0) || 0;
  };

  const downloadPDF = (elementRef: React.RefObject<HTMLDivElement>, fileName: string, orientation: 'p' | 'l' = 'p') => {
    if (!elementRef.current) return;
    const element = elementRef.current;
    const opt = {
      margin: 0, 
      filename: `${fileName}.pdf`,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { 
        scale: 3, 
        useCORS: true, 
        letterRendering: true,
        logging: false,
        width: orientation === 'l' ? 1122 : 793,
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: orientation, compress: true }
    };
    // @ts-ignore
    window.html2pdf().from(element).set(opt).save();
  };

  const currentJamatId = classes.find(c => c.name === selectedJamat)?.id;
  const currentSubjects = subjects.filter(s => s.jamatId === currentJamatId);
  const currentStudents = students.filter(s => s.class === selectedJamat);

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 print-hidden">
        <h2 className="text-2xl font-black text-slate-800">পরীক্ষা ও ফলাফল</h2>
        <div className="flex bg-white p-1 rounded-2xl shadow-sm border overflow-x-auto w-full md:w-auto">
          {[
            { id: 'entry', label: 'নম্বর এন্ট্রি' },
            { id: 'reports', label: 'রেজাল্ট শিট' },
            { id: 'marksheet', label: 'মার্কশীট' },
            { id: 'exams', label: 'সেটআপ' }
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)} className={`px-5 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === t.id ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'entry' && (
        <div className="space-y-4 animate-in fade-in duration-300 print-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <select value={selectedExam} onChange={e => setSelectedExam(e.target.value)} className="p-4 rounded-2xl bg-white border border-slate-200 font-bold outline-none focus:border-emerald-500">{exams.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            <select value={selectedJamat} onChange={e => setSelectedJamat(e.target.value)} className="p-4 rounded-2xl bg-white border border-slate-200 font-bold outline-none focus:border-emerald-500">{classes.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}</select>
          </div>
          
          <div className="entry-table-wrapper shadow-sm scroll-wrapper">
            <table className="flexible-table text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-4 text-xs font-black text-slate-500 uppercase sticky left-0 bg-slate-50 z-20 border-r min-w-[180px]">রোল ও নাম</th>
                  {currentSubjects.map(s => <th key={s.id} className="p-4 text-center text-xs font-black text-slate-500 uppercase min-w-[100px]">{s.name}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentStudents.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="p-4 sticky left-0 bg-white z-10 border-r shadow-sm">
                       <p className="font-black text-slate-800 truncate leading-tight">{s.name}</p>
                       <p className="text-[10px] font-bold text-emerald-600">রোল: {s.roll}</p>
                    </td>
                    {currentSubjects.map(sub => (
                    <td key={sub.id} className="p-2 text-center">
                      <input 
                        type="text" 
                        inputMode="numeric"
                        value={results.find(r => r.studentId === s.id && r.examId === selectedExam)?.marks.find(m => m.subjectId === sub.id)?.obtainedMarks ?? ''} 
                        onChange={e => handleSaveMarks(s.id, sub.id, e.target.value.replace(/[^0-9]/g, ''))} 
                        className="w-16 h-12 bg-slate-100 rounded-xl text-center font-black text-lg focus:bg-white focus:border-emerald-500 border-2 border-transparent outline-none transition-all" 
                      />
                    </td>
                  ))}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6 animate-in fade-in duration-300">
           <div className="flex flex-col sm:flex-row gap-4 print-hidden">
              <button onClick={() => window.print()} className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-black shadow-lg"><Printer size={20} /> প্রিন্ট</button>
              <button onClick={() => downloadPDF(reportRef, `Result_Sheet_${selectedJamat}`, 'l')} className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-emerald-700 shadow-lg"><Download size={20} /> PDF ডাউনলোড</button>
           </div>
           
           <div className="preview-box">
              <div ref={reportRef} className="a4-container a4-landscape print-content-container">
                 {profile.logo && <div className="watermark-overlay"><img src={profile.logo} className="w-[400px]" alt="logo" /></div>}
                 <div className="content-inner">
                    <div className="text-center border-b-2 border-emerald-900 pb-4 mb-6">
                       <h1 className="text-3xl font-black report-header-title solaiman-font">{profile.name}</h1>
                       <p className="text-slate-600 font-bold text-sm solaiman-font">{profile.address}</p>
                       <div className="mt-3 bg-emerald-900 text-white px-6 py-1.5 rounded-full font-black text-[11px] inline-block solaiman-font uppercase">ফলাফল বিবরণী: {exams.find(e => e.id === selectedExam)?.name || '---'}</div>
                       <p className="mt-2 text-emerald-700 font-black text-xl underline underline-offset-4 solaiman-font">জামাত: {selectedJamat}</p>
                    </div>

                    <div className="flex-1 scroll-wrapper">
                       <table className="flexible-table border-collapse border border-slate-400 text-[11px]">
                          <thead className="bg-emerald-900 text-white">
                             <tr>
                                <th className="border border-slate-400 p-2 text-center">রোল</th>
                                <th className="border border-slate-400 p-2 text-left">নাম</th>
                                {currentSubjects.map(sub => (
                                   <th key={sub.id} className="border border-slate-400 p-2 text-center">{sub.name}</th>
                                ))}
                                <th className="border border-slate-400 p-2 text-center bg-emerald-800">মোট</th>
                                <th className="border border-slate-400 p-2 text-center bg-emerald-800">ফলাফল</th>
                             </tr>
                          </thead>
                          <tbody className="font-bold text-slate-800 solaiman-font">
                             {currentStudents.map(s => {
                                const total = calculateTotal(s.id);
                                const status = getFullStatus(s.id, selectedExam, currentSubjects.length);
                                return (
                                   <tr key={s.id}>
                                      <td className="border border-slate-400 p-2 text-center">{s.roll}</td>
                                      <td className="border border-slate-400 p-2">{s.name}</td>
                                      {currentSubjects.map(sub => (
                                         <td key={sub.id} className="border border-slate-400 p-2 text-center">{getMarkForSubject(s.id, sub.id)}</td>
                                      ))}
                                      <td className="border border-slate-400 p-2 text-center text-emerald-800 font-black">{total}</td>
                                      <td className={`border border-slate-400 p-2 text-center whitespace-nowrap ${status.color}`}>{status.name}</td>
                                   </tr>
                                );
                             })}
                          </tbody>
                       </table>
                    </div>

                    <div className="sig-container">
                       <div className="sig-box solaiman-font">নাজেম-এ-তা'লীমাত</div>
                       <div className="sig-box solaiman-font" style={{color: '#064e3b', borderColor: '#064e3b'}}>মুহতামিম / অধ্যক্ষ</div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {activeTab === 'marksheet' && (
        <div className="space-y-6 animate-in fade-in duration-300">
           <div className="bg-white p-8 rounded-[32px] border shadow-sm print-hidden">
              <h3 className="text-xl font-black mb-6 flex items-center gap-2 solaiman-font"><Search className="text-emerald-600" /> মার্কশীট অনুসন্ধান</h3>
              <div className="flex gap-4">
                 <input type="text" placeholder="রোল লিখুন..." value={searchRoll} onChange={e => setSearchRoll(e.target.value.replace(/[^0-9]/g, ''))} className="flex-1 p-5 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-emerald-500 font-black text-2xl outline-none" />
                 <button onClick={() => {const found = students.find(s => s.roll.toString() === searchRoll); if(found) setMarksheetStudent(found); else alert('পাওয়া যায়নি');}} className="bg-emerald-600 text-white px-10 rounded-2xl font-black hover:bg-emerald-700">খুঁজুন</button>
              </div>
           </div>

           {marksheetStudent && (
             <div className="space-y-6">
                <div className="flex gap-4 print-hidden justify-center max-w-[210mm] mx-auto">
                   <button onClick={() => window.print()} className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-black"><Printer size={20} /> প্রিন্ট</button>
                   <button onClick={() => downloadPDF(marksheetRef, `Marksheet_${marksheetStudent.roll}`, 'p')} className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-emerald-700"><FileText size={20} /> PDF ডাউনলোড</button>
                </div>

                <div className="preview-box">
                   <div ref={marksheetRef} className="a4-container a4-portrait print-content-container">
                      <div className="content-inner border-[12px] border-emerald-900/5 p-8 flex flex-col">
                         <div className="text-center mb-8 border-b-2 border-emerald-900 pb-6">
                            <h2 className="text-4xl font-black report-header-title solaiman-font">{profile.name}</h2>
                            <p className="font-bold text-slate-500 text-sm solaiman-font uppercase">{profile.address}</p>
                            <div className="mt-5 border border-emerald-200 px-8 py-2 rounded-xl text-xs font-black uppercase text-slate-400 solaiman-font">Academic Transcript</div>
                         </div>

                         <div className="grid grid-cols-2 gap-8 mb-8 bg-emerald-50/50 p-8 rounded-[32px] border border-emerald-100">
                            <div>
                               <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest solaiman-font">ছাত্রের তথ্য</p>
                               <p className="text-2xl font-black text-slate-800 solaiman-font">{marksheetStudent.name}</p>
                               <p className="text-sm font-bold text-slate-500 solaiman-font">জামাত: {marksheetStudent.class}</p>
                            </div>
                            <div className="text-right">
                               <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest solaiman-font">রোল নম্বর</p>
                               <p className="text-5xl font-black text-emerald-900 leading-none">{marksheetStudent.roll}</p>
                               <p className="text-[12px] font-bold text-slate-400 mt-2 solaiman-font uppercase">{exams.find(e => e.id === selectedExam)?.name || '---'}</p>
                            </div>
                         </div>

                         <div className="flex-1 scroll-wrapper">
                            <table className="flexible-table border-2 border-emerald-900/10 rounded-2xl overflow-hidden shadow-sm">
                               <thead className="bg-emerald-900 text-white text-[12px] font-black uppercase">
                                  <tr>
                                     <th className="p-5 text-left">বিষয় / কিতাব</th>
                                     <th className="p-5 text-center">পূর্ণ নম্বর</th>
                                     <th className="p-5 text-right">প্রাপ্ত নম্বর</th>
                                  </tr>
                               </thead>
                               <tbody className="font-bold text-slate-700 text-lg solaiman-font">
                                  {subjects.filter(s => s.jamatId === classes.find(c => c.name === marksheetStudent.class)?.id).map((sub, idx) => {
                                     const mark = getMarkForSubject(marksheetStudent.id, sub.id);
                                     return (
                                        <tr key={sub.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}>
                                           <td className="p-5 border-b border-slate-100">{sub.name}</td>
                                           <td className="p-5 text-center border-b border-slate-100 text-slate-300">১০০</td>
                                           <td className="p-5 text-right border-b border-slate-100 text-emerald-800 font-black">{mark}</td>
                                        </tr>
                                     );
                                  })}
                               </tbody>
                            </table>
                         </div>

                         <div className="mt-10 flex justify-between items-center bg-emerald-900 text-white p-8 rounded-[40px] shadow-xl">
                            <div>
                               <p className="text-[11px] opacity-70 font-black uppercase solaiman-font">মোট প্রাপ্ত নম্বর</p>
                               <p className="text-6xl font-black leading-none">{calculateTotal(marksheetStudent.id)}</p>
                            </div>
                            <div className="text-right">
                               <p className="text-[11px] opacity-70 font-black uppercase solaiman-font">চূড়ান্ত ফলাফল</p>
                               <p className="text-3xl font-black bg-white/10 px-6 py-2 rounded-2xl solaiman-font border border-white/20">
                                 {getFullStatus(marksheetStudent.id, selectedExam, subjects.filter(s => s.jamatId === classes.find(c => c.name === marksheetStudent.class)?.id).length).name}
                               </p>
                            </div>
                         </div>

                         <div className="sig-container mt-16">
                            <div className="sig-box solaiman-font">পরীক্ষা নিয়ন্ত্রক</div>
                            <div className="sig-box solaiman-font" style={{color: '#064e3b', borderColor: '#064e3b'}}>মুহতামিম / অধ্যক্ষ</div>
                         </div>
                      </div>
                   </div>
                </div>
             </div>
           )}
        </div>
      )}

      {activeTab === 'exams' && (
        <div className="bg-white p-8 rounded-[32px] border shadow-sm print-hidden animate-in fade-in duration-300">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2 solaiman-font"><ClipboardList className="text-emerald-600" /> পরীক্ষার তালিকা</h3>
          <div className="flex gap-2 mb-8">
            <input type="text" value={newExamName} onChange={e => setNewExamName(e.target.value)} placeholder="নতুন পরীক্ষার নাম..." className="flex-1 p-4 bg-slate-50 rounded-2xl border-2 border-transparent outline-none focus:border-emerald-500 font-bold solaiman-font" />
            <button onClick={() => {if(newExamName) setExams([...exams, {id: Date.now().toString(), name: newExamName}]); setNewExamName('')}} className="bg-emerald-600 text-white px-8 rounded-2xl font-black hover:bg-emerald-700 shadow-lg">যোগ করুন</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {exams.map(ex => (
              <div key={ex.id} className="p-5 bg-slate-50 rounded-2xl border flex justify-between items-center solaiman-font">
                <span className="font-black text-slate-700">{ex.name}</span>
                <button onClick={() => setExams(exams.filter(e => e.id !== ex.id))} className="text-rose-400 hover:text-rose-600 transition-colors"><Trash2 size={18}/></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultManagement;
