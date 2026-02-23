export interface Student {
  id: number;
  roll_number: string;
  name: string;
  department_id: number;
  department_name?: string;
  semester: number;
}

export interface Department {
  id: number;
  name: string;
}

export interface AttendanceRecord {
  id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  subject: string;
}

export interface Stats {
  totalStudents: number;
  presentToday: number;
  deptStats: {
    name: string;
    student_count: number;
    present_count: number;
  }[];
}
