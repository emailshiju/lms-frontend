'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface Course { id: string; title: string; }
interface Student { id: string; email: string; first_name: string; last_name: string; }

export default function EnrollmentsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [enrollments, setEnrollments] = useState<Array<{
    id: string; first_name: string; last_name: string; email: string;
    enrolled_at: string; completed_lessons: number; total_lessons: number;
  }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/courses?limit=100').then(r => setCourses(r.data.courses));
    api.get('/users?role=student&limit=100').then(r => setStudents(r.data.users));
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      api.get(`/enrollments/course/${selectedCourse}`).then(r => setEnrollments(r.data.enrollments));
    }
  }, [selectedCourse]);

  const handleEnroll = async () => {
    if (!selectedCourse || !selectedStudent) {
      toast.error('Select both course and student');
      return;
    }
    setLoading(true);
    try {
      await api.post('/enrollments', { userId: selectedStudent, courseId: selectedCourse });
      toast.success('Student enrolled');
      api.get(`/enrollments/course/${selectedCourse}`).then(r => setEnrollments(r.data.enrollments));
      setSelectedStudent('');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      toast.error(error.response?.data?.error || 'Failed to enroll');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Enrollment Management</h1>

      {/* Enroll Form */}
      <div className="bg-white rounded-xl border p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Enroll a Student</h2>
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Course</label>
            <select value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select a course</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
            <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select a student</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>
              ))}
            </select>
          </div>
          <button onClick={handleEnroll} disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap">
            {loading ? 'Enrolling...' : 'Enroll'}
          </button>
        </div>
      </div>

      {/* Enrolled Students Table */}
      {selectedCourse && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="font-semibold">Enrolled Students ({enrollments.length})</h2>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-gray-500 border-b">
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Enrolled</th>
                <th className="px-6 py-3">Progress</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((e) => (
                <tr key={e.id} className="border-b last:border-0">
                  <td className="px-6 py-4 text-sm font-medium">{e.first_name} {e.last_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{e.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(e.enrolled_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-gray-200 rounded-full">
                        <div className="h-2 bg-blue-600 rounded-full"
                          style={{ width: `${e.total_lessons > 0 ? (e.completed_lessons / e.total_lessons) * 100 : 0}%` }} />
                      </div>
                      <span className="text-sm text-gray-600">{e.completed_lessons}/{e.total_lessons}</span>
                    </div>
                  </td>
                </tr>
              ))}
              {!enrollments.length && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No students enrolled</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
