import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  UserCheck, 
  Users, 
  GraduationCap, 
  Calendar, 
  Search,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Student, Department, AttendanceRecord, Stats } from './types';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: any, 
  label: string, 
  active?: boolean, 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center w-full gap-3 px-4 py-3 rounded-xl transition-all duration-200",
      active 
        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    )}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const StatCard = ({ label, value, icon: Icon, color, trend }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon size={24} className="text-white" />
      </div>
      {trend && (
        <div className="flex items-center gap-1 text-emerald-600 text-sm font-medium">
          <TrendingUp size={16} />
          {trend}
        </div>
      )}
    </div>
    <div className="text-2xl font-bold text-slate-900">{value}</div>
    <div className="text-sm text-slate-500 font-medium">{label}</div>
  </div>
);

// --- Pages ---

const Dashboard = ({ stats }: { stats: Stats | null }) => {
  if (!stats) return <div className="p-8 text-center text-slate-500">Loading stats...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-slate-900">Overview</h3>
        <button 
          onClick={() => window.location.reload()} 
          className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-2"
        >
          <Clock size={16} />
          Refresh Data
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          label="Total Students" 
          value={stats.totalStudents} 
          icon={Users} 
          color="bg-indigo-500" 
          trend="+2% this month"
        />
        <StatCard 
          label="Present Today" 
          value={stats.presentToday} 
          icon={UserCheck} 
          color="bg-emerald-500" 
        />
        <StatCard 
          label="Attendance Rate" 
          value={`${Math.round((stats.presentToday / (stats.totalStudents || 1)) * 100)}%`} 
          icon={TrendingUp} 
          color="bg-amber-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Department Attendance</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.deptStats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="present_count" radius={[6, 6, 0, 0]}>
                  {stats.deptStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Recent Alerts</h3>
          <div className="space-y-4">
            {[
              { id: 1, msg: "Low attendance in CS Dept (Sec A)", type: "warning" },
              { id: 2, msg: "Monthly report generated for Jan 2024", type: "info" },
              { id: 3, msg: "New student registration completed", type: "success" },
            ].map(alert => (
              <div key={alert.id} className="flex items-center gap-4 p-4 rounded-xl bg-slate-50">
                <div className={cn(
                  "p-2 rounded-lg",
                  alert.type === 'warning' ? "bg-amber-100 text-amber-600" :
                  alert.type === 'info' ? "bg-blue-100 text-blue-600" :
                  "bg-emerald-100 text-emerald-600"
                )}>
                  <AlertCircle size={18} />
                </div>
                <div className="text-sm font-medium text-slate-700">{alert.msg}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const MarkAttendance = ({ students, departments }: { students: Student[], departments: Department[] }) => {
  const [selectedDept, setSelectedDept] = useState<number>(departments[0]?.id || 1);
  const [subject, setSubject] = useState('Mathematics-IV');
  const [attendance, setAttendance] = useState<Record<number, 'present' | 'absent' | 'late'>>({});
  const [saving, setSaving] = useState(false);

  const filteredStudents = students.filter(s => s.department_id === selectedDept);

  const handleStatusChange = (studentId: number, status: 'present' | 'absent' | 'late') => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  const saveAttendance = async () => {
    setSaving(true);
    const records = filteredStudents.map(s => ({
      student_id: s.id,
      status: attendance[s.id] || 'absent'
    }));

    try {
      await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: new Date().toISOString().split('T')[0],
          subject,
          records
        })
      });
      alert('Attendance saved successfully!');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex-1">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Department</label>
          <select 
            className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500"
            value={selectedDept}
            onChange={(e) => setSelectedDept(Number(e.target.value))}
          >
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Subject</label>
          <input 
            type="text" 
            className="w-full bg-slate-50 border-none rounded-xl px-4 py-2.5 text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          <button 
            onClick={saveAttendance}
            disabled={saving}
            className="w-full md:w-auto bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 transition-all"
          >
            {saving ? 'Saving...' : 'Submit Attendance'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-bottom border-slate-100">
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Roll No</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Student Name</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredStudents.map(student => (
              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm text-slate-600">{student.roll_number}</td>
                <td className="px-6 py-4 font-bold text-slate-900">{student.name}</td>
                <td className="px-6 py-4">
                  <div className="flex justify-center gap-2">
                    <button 
                      onClick={() => handleStatusChange(student.id, 'present')}
                      className={cn(
                        "p-2 rounded-lg transition-all",
                        attendance[student.id] === 'present' ? "bg-emerald-500 text-white shadow-md" : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                      )}
                    >
                      <CheckCircle2 size={20} />
                    </button>
                    <button 
                      onClick={() => handleStatusChange(student.id, 'absent')}
                      className={cn(
                        "p-2 rounded-lg transition-all",
                        attendance[student.id] === 'absent' ? "bg-rose-500 text-white shadow-md" : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                      )}
                    >
                      <XCircle size={20} />
                    </button>
                    <button 
                      onClick={() => handleStatusChange(student.id, 'late')}
                      className={cn(
                        "p-2 rounded-lg transition-all",
                        attendance[student.id] === 'late' ? "bg-amber-500 text-white shadow-md" : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                      )}
                    >
                      <Clock size={20} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const StudentDirectory = ({ students }: { students: Student[] }) => {
  const [search, setSearch] = useState('');
  
  const filtered = students.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.roll_number.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Search students by name or roll number..."
          className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-6 py-4 text-slate-700 font-medium shadow-sm focus:ring-2 focus:ring-indigo-500 transition-all"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(student => (
          <motion.div 
            layout
            key={student.id}
            className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
                {student.name.charAt(0)}
              </div>
              <div>
                <h4 className="font-bold text-slate-900">{student.name}</h4>
                <p className="text-xs font-mono text-slate-500 uppercase">{student.roll_number}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-50">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Department</p>
                <p className="text-sm font-semibold text-slate-700">{student.department_name}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Semester</p>
                <p className="text-sm font-semibold text-slate-700">{student.semester}th Sem</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [sRes, dRes, stRes] = await Promise.all([
        fetch('/api/students'),
        fetch('/api/departments'),
        fetch('/api/stats')
      ]);
      setStudents(await sRes.json());
      setDepartments(await dRes.json());
      setStats(await stRes.json());
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl">
              <GraduationCap className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">ACET Attendance</h1>
              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-[0.2em]">Anuradha College of Engg</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-bold text-slate-900">Dr. S. K. Deshmukh</p>
              <p className="text-xs text-slate-500 font-medium">Principal / Admin</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
              <Users size={20} />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="w-full lg:w-64 space-y-2">
            <SidebarItem 
              icon={LayoutDashboard} 
              label="Dashboard" 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
            />
            <SidebarItem 
              icon={UserCheck} 
              label="Mark Attendance" 
              active={activeTab === 'attendance'} 
              onClick={() => setActiveTab('attendance')} 
            />
            <SidebarItem 
              icon={Users} 
              label="Students" 
              active={activeTab === 'students'} 
              onClick={() => setActiveTab('students')} 
            />
            <SidebarItem 
              icon={Calendar} 
              label="Reports" 
              active={activeTab === 'reports'} 
              onClick={() => setActiveTab('reports')} 
            />
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 capitalize">{activeTab.replace('-', ' ')}</h2>
                <p className="text-slate-500 font-medium">Manage and track student presence efficiently.</p>
              </div>
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-200 text-slate-600 text-sm font-bold">
                <Calendar size={16} />
                {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'dashboard' && <Dashboard stats={stats} />}
                {activeTab === 'attendance' && <MarkAttendance students={students} departments={departments} />}
                {activeTab === 'students' && <StudentDirectory students={students} />}
                {activeTab === 'reports' && (
                  <div className="bg-white p-12 rounded-2xl border border-slate-100 shadow-sm text-center">
                    <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Calendar size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">Reports Module</h3>
                    <p className="text-slate-500 max-w-md mx-auto mb-8">
                      Detailed monthly and semester-wise attendance reports are being generated. 
                      Check back soon for the full analytics suite.
                    </p>
                    <button className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
                      Download Sample Report
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
