'use client';
import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Users, FileText, Calendar, LogOut, ClipboardList } from 'lucide-react';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ staff: 0, evaluations: 0 });
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/');
        return;
      }
      setUser(currentUser);
      
      const staffSnap = await getDocs(collection(db, 'staff_profiles'));
      const evalSnap = await getDocs(collection(db, 'evaluations'));
      
      setStats({
        staff: staffSnap.size,
        evaluations: evalSnap.size
      });
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
  };

  if (!user) return <div className="p-8">กำลังโหลด...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-600">ระบบประเมินงานกายภาพบำบัด</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-600">{user.email}</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-red-600 hover:text-red-700"
            >
              <LogOut size={20} />
              ออกจากระบบ
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center gap-4">
              <Users className="text-blue-600" size={40} />
              <div>
                <p className="text-gray-500">บุคลากร</p>
                <p className="text-2xl font-bold">{stats.staff}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center gap-4">
              <FileText className="text-green-600" size={40} />
              <div>
                <p className="text-gray-500">แบบประเมิน</p>
                <p className="text-2xl font-bold">{stats.evaluations}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center gap-4">
              <Calendar className="text-purple-600" size={40} />
              <div>
                <p className="text-gray-500">ตารางเวร</p>
                <p className="text-2xl font-bold">30 วัน</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center gap-4">
              <ClipboardList className="text-orange-600" size={40} />
              <div>
                <p className="text-gray-500">จองคิว</p>
                <p className="text-2xl font-bold">15 คิว</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <a
            href="/evaluation"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer border-l-4 border-blue-600"
          >
            <h3 className="text-lg font-bold text-blue-600 mb-2">📋 แบบประเมินบุคลากร</h3>
            <p className="text-gray-600">ประเมินข้าราชการ, ใหม่, ผู้ช่วย</p>
          </a>

          <a
            href="/roster"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer border-l-4 border-green-600"
          >
            <h3 className="text-lg font-bold text-green-600 mb-2">📅 ตารางเวรปฏิบัติงาน</h3>
            <p className="text-gray-600">จัดตารางเวรล่วงหน้า</p>
          </a>

          <a
            href="/booking"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer border-l-4 border-purple-600"
          >
            <h3 className="text-lg font-bold text-purple-600 mb-2">🏥 จองคิวผู้ป่วย</h3>
            <p className="text-gray-600">ระบบจองคิวออนไลน์</p>
          </a>

          <a
            href="/standard9"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer border-l-4 border-orange-600"
          >
            <h3 className="text-lg font-bold text-orange-600 mb-2">📊 มาตรฐานข้อ 9</h3>
            <p className="text-gray-600">Dashboard ผลลัพธ์</p>
          </a>

          <a
            href="/reports"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer border-l-4 border-red-600"
          >
            <h3 className="text-lg font-bold text-red-600 mb-2">📄 รายงาน PDF</h3>
            <p className="text-gray-600">ส่งออกแบบประเมิน</p>
          </a>

          <a
            href="/settings"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer border-l-4 border-gray-600"
          >
            <h3 className="text-lg font-bold text-gray-600 mb-2">⚙️ ตั้งค่าระบบ</h3>
            <p className="text-gray-600">จัดการผู้ใช้และคลินิก</p>
          </a>
        </div>
      </main>
    </div>
  );
}