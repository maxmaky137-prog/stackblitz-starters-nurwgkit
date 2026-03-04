'use client';
import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Save, FileText } from 'lucide-react';

export default function EvaluationPage() {
  const [user, setUser] = useState(null);
  const [evalType, setEvalType] = useState('assistant');
  const [staffList, setStaffList] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [period, setPeriod] = useState('1_month');
  const [scores, setScores] = useState({});
  const [comments, setComments] = useState('');
  const router = useRouter();

  // --- เกณฑ์จากไฟล์ Excel ---
  
  // 1. ผู้ช่วยนักกายภาพบำบัด (12 ข้อ)
  const assistantCriteria = [
    'เตรียมอุปกรณ์และพื้นที่บำบัดให้พร้อม',
    'ทำความสะอาดและฆ่าเชื้ออุปกรณ์/ห้องบำบัด',
    'ช่วยพยุง-เคลื่อนย้ายผู้ป่วยอย่างปลอดภัย',
    'ช่วยทำกิจกรรมบำบัดตามที่ PT สั่งอย่างเคร่งครัด',
    'สังเกตและรายงานอาการผู้ป่วยทันที',
    'สอนและช่วยผู้ป่วยฝึกท่าบริหารที่บ้าน',
    'บันทึกข้อมูลการรักษาในแบบฟอร์มให้ครบถ้วน',
    'จัดตารางนัดหมายและจัดการคิวผู้ป่วย',
    'ติดต่อสื่อสารกับผู้ป่วยและญาติอย่างสุภาพ',
    'ช่วยจัดเตรียมและดูแลเครื่องมือไฟฟ้า',
    'ช่วยฝึกการเดินและใช้ไม้เท้า/วอล์กเกอร์',
    'ปฏิบัติตามกฎความปลอดภัยและระเบียบหน่วยงาน'
  ];

  // 2. นักกายภาพบำบัดใหม่ (15 ข้อ)
  const newPtCriteria = [
    'ประเมินผู้ป่วยและซักประวัติอย่างเป็นระบบ',
    'ตรวจร่างกาย/Functional assessment',
    'วิเคราะห์ปัญหาและตั้งเป้าหมายการรักษา',
    'วางแผนการรักษา',
    'เทคนิคกายภาพบำบัดพื้นฐาน',
    'ติดตามผลและปรับแผน',
    'บันทึกเวชระเบียน (SOAP note)',
    'การสื่อสารผู้ป่วย/ญาติ',
    'ทำงานสหวิชาชีพ',
    'บริหารเวลา',
    'ความปลอดภัย/จริยธรรม',
    'พัฒนาตนเอง',
    'เฉพาะทาง MSK/Ortho',
    'เฉพาะทาง Neuro rehab',
    'เฉพาะทาง Cardio/Peds/Sports'
  ];

  // 3. ข้าราชการ (KPI 5 ข้อ + Competency 5 ข้อ)
  const civilKpiCriteria = [
    'อัตราการปวดลดลงหลังจากการรับบริการทางกายภาพบำบัดต่อเนื่อง',
    'ผู้ป่วยโรคหลอดเลือดสมองรายใหม่ได้รับการฟื้นฟูสภาพ ≥ 80%',
    'อัตราผู้ป่วยได้รับอุบัติเหตุหรือภาวะแทรกซ้อนจากการรับบริการ = 0',
    'ความพึงพอใจของผู้ป่วยและญาติ ≥ 80%',
    'ผู้พิการขาขาดได้รับกายอุปกรณ์และเข้าถึงบริการฟื้นฟู ≥ 80%'
  ];

  const civilCompCriteria = [
    'การมุ่งผลสัมฤทธิ์',
    'บริการที่ดี',
    'ความเชี่ยวชาญในงานอาชีพ',
    'จริยธรรม',
    'การทำงานเป็นทีม'
  ];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.push('/');
        return;
      }
      setUser(currentUser);
      loadStaffList();
    });
    return () => unsubscribe();
  }, [router]);

  const loadStaffList = async () => {
    const snap = await getDocs(collection(db, 'staff_profiles'));
    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setStaffList(list);
  };

  const handleScoreChange = (index, value) => {
    setScores(prev => ({ ...prev, [index]: parseFloat(value) }));
  };

  const calculateTotal = () => {
    let total = 0;

    if (evalType === 'assistant') {
      const sum = Object.values(scores).reduce((a, b) => a + b, 0);
      total = (sum / (assistantCriteria.length * 5)) * 100;
    } else if (evalType === 'new_pt') {
      const sum = Object.values(scores).reduce((a, b) => a + b, 0);
      total = (sum / (newPtCriteria.length * 5)) * 100;
    } else if (evalType === 'civil_servant') {
      let kpiSum = 0;
      let compSum = 0;
      
      for (let i = 0; i < 5; i++) {
        kpiSum += scores[`kpi_${i}`] || 0;
      }
      const kpiPercent = (kpiSum / 25) * 70;

      for (let i = 0; i < 5; i++) {
        compSum += scores[`comp_${i}`] || 0;
      }
      const compPercent = (compSum / 25) * 30;

      total = kpiPercent + compPercent;
    }

    return total.toFixed(2);
  };

  const getResultLevel = (score) => {
    const s = parseFloat(score);
    if (s >= 90) return 'ดีมาก';
    if (s >= 80) return 'ดี';
    if (s >= 70) return 'พอใช้';
    return 'ต้องปรับปรุง';
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const staff = staffList.find(s => s.id === selectedStaff);
    const totalScore = calculateTotal();
    const resultLevel = getResultLevel(totalScore);

    doc.setFontSize(16);
    doc.text(`แบบประเมินผลการปฏิบัติงาน (${evalType === 'civil_servant' ? 'ข้าราชการ' : evalType === 'new_pt' ? 'นักกายภาพบำบัดใหม่' : 'ผู้ช่วยฯ'})`, 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text(`ชื่อ-สกุล: ${staff?.name || ''}`, 20, 40);
    doc.text(`รอบประเมิน: ${period}`, 20, 50);
    doc.text(`วันที่ประเมิน: ${new Date().toLocaleDateString('th-TH')}`, 20, 60);

    let tableData = [];
    let criteria = [];

    if (evalType === 'assistant') criteria = assistantCriteria;
    else if (evalType === 'new_pt') criteria = newPtCriteria;
    
    if (evalType !== 'civil_servant') {
      tableData = criteria.map((c, i) => [i + 1, c, scores[i] || 0, '']);
    } else {
      tableData = [
        ...civilKpiCriteria.map((c, i) => [i + 1, c, scores[`kpi_${i}`] || 0, 'KPI']),
        ...civilCompCriteria.map((c, i) => [i + 6, c, scores[`comp_${i}`] || 0, 'Competency'])
      ];
    }

    doc.autoTable({
      startY: 70,
      head: [['ลำดับ', 'เกณฑ์ประเมิน', 'คะแนน', 'ประเภท']],
      body: tableData,
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.text(`คะแนนรวม: ${totalScore}%`, 20, finalY);
    doc.text(`ผลการประเมิน: ${resultLevel}`, 20, finalY + 10);
    doc.text(`ความเห็น: ${comments}`, 20, finalY + 20);

    doc.save(`evaluation_${staff?.name}_${period}.pdf`);
  };

  const handleSubmit = async () => {
    if (!selectedStaff) {
      alert('กรุณาเลือกผู้ถูกประเมิน');
      return;
    }

    const staff = staffList.find(s => s.id === selectedStaff);
    
    const evalData = {
      evaluatee_name: staff?.name,
      evaluatee_id: selectedStaff,
      evaluator_name: user?.email,
      eval_type: evalType,
      period: period,
      date_created: new Date(),
      scores: {
        items: scores,
        total_score: calculateTotal(),
        result_level: getResultLevel(calculateTotal())
      },
      comments: comments,
      status: 'pending'
    };

    await addDoc(collection(db, 'evaluations'), evalData);
    alert('บันทึกข้อมูลสำเร็จ!');
    generatePDF();
  };

  if (!user) return <div className="p-8">กำลังโหลด...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-blue-600 mb-6">แบบประเมินบุคลากร</h1>

        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">ประเภทการประเมิน</label>
              <select
                value={evalType}
                onChange={(e) => {
                  setEvalType(e.target.value);
                  setScores({});
                }}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="assistant">ผู้ช่วยนักกายภาพบำบัด</option>
                <option value="new_pt">นักกายภาพบำบัดใหม่</option>
                <option value="civil_servant">ข้าราชการ</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">ผู้ถูกประเมิน</label>
              <select
                value={selectedStaff}
                onChange={(e) => setSelectedStaff(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="">-- เลือก --</option>
                {staffList.map(staff => (
                  <option key={staff.id} value={staff.id}>{staff.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">รอบประเมิน</label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                {evalType === 'civil_servant' ? (
                  <>
                    <option value="2567_1">เมษายน 2567</option>
                    <option value="2567_2">ตุลาคม 2567</option>
                  </>
                ) : (
                  <>
                    <option value="1_month">1 เดือน</option>
                    <option value="3_months">3 เดือน</option>
                    <option value="6_months">6 เดือน</option>
                    <option value="1_year">1 ปี</option>
                  </>
                )}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <h2 className="text-lg font-bold mb-4">
            เกณฑ์การประเมิน ({evalType === 'civil_servant' ? 'KPI + Competency' : evalType === 'assistant' ? '12 ข้อ' : '15 ข้อ'})
          </h2>
          <div className="space-y-4">
            {evalType === 'civil_servant' ? (
              <>
                <h3 className="font-bold text-blue-600">ส่วนที่ 1: ผลสัมฤทธิ์ของงาน (KPI) 70%</h3>
                {civilKpiCriteria.map((criteria, index) => (
                  <div key={`kpi_${index}`} className="flex items-start gap-4">
                    <span className="w-8 font-bold">{index + 1}</span>
                    <div className="flex-1">
                      <p className="mb-1">{criteria}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">คะแนน (1-5):</span>
                        <select
                          value={scores[`kpi_${index}`] || ''}
                          onChange={(e) => handleScoreChange(`kpi_${index}`, e.target.value)}
                          className="w-20 px-2 py-1 border border-gray-300 rounded-md"
                        >
                          <option value="">-</option>
                          {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                <h3 className="font-bold text-green-600 mt-6">ส่วนที่ 2: สมรรถนะ (Competency) 30%</h3>
                {civilCompCriteria.map((criteria, index) => (
                  <div key={`comp_${index}`} className="flex items-center gap-4">
                    <span className="w-8 font-bold">{index + 1}</span>
                    <span className="flex-1">{criteria}</span>
                    <select
                      value={scores[`comp_${index}`] || ''}
                      onChange={(e) => handleScoreChange(`comp_${index}`, e.target.value)}
                      className="w-20 px-2 py-1 border border-gray-300 rounded-md"
                    >
                      <option value="">-</option>
                      {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                ))}
              </>
            ) : (
              (evalType === 'assistant' ? assistantCriteria : newPtCriteria).map((criteria, index) => (
                <div key={index} className="flex items-center gap-4">
                  <span className="w-8 font-bold">{index + 1}</span>
                  <span className="flex-1">{criteria}</span>
                  <select
                    value={scores[index] || ''}
                    onChange={(e) => handleScoreChange(index, e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded-md"
                  >
                    <option value="">-</option>
                    <option value="1">1</option>
                    <option value="2">2</option>
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="5">5</option>
                  </select>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-6 border-t">
            <div className="flex justify-between items-center bg-blue-50 p-4 rounded">
              <div>
                <p className="text-lg font-bold">คะแนนรวม: {calculateTotal()}%</p>
                <p className="text-gray-600">ผลการประเมิน: {getResultLevel(calculateTotal())}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">ความเห็นเพิ่มเติม</label>
          <textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            rows="4"
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="สิ่งที่ควรปรับปรุงและพัฒนา..."
          />
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleSubmit}
            className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 flex items-center justify-center gap-2"
          >
            <Save size={20} />
            บันทึกข้อมูล
          </button>
          <button
            onClick={generatePDF}
            className="flex-1 bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 flex items-center justify-center gap-2"
          >
            <FileText size={20} />
            ส่งออก PDF
          </button>
        </div>
      </div>
    </div>
  );
}