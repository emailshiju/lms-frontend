'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';

interface Course { id: string; title: string; }
interface StudentEnrollment {
  id: string; email: string; first_name: string; last_name: string;
  enrolled_at: string; completed_lessons: number; total_lessons: number;
}

export default function InstructorStudentsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [students, setStudents] = useState<StudentEnrollment[]>([]);

  useEffect(() => {
    api.get('/courses?limit=100').then(r => setCourses(r.data.courses));
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      api.get(`/enrollments/course/${selectedCourse}`).then(r => setStudents(r.data.enrollments));
    }
  }, [selectedCourse]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Students</h1>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Select Course</label>
        <select value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}
          className="border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500 w-full max-w-md">
          <option value="">Choose a course</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>

      {selectedCourse && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-gray-500 border-b bg-gray-50">
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Enrolled</th>
                <th className="px-6 py-3">Progress</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="px-6 py-4 text-sm font-medium">{s.first_name} {s.last_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{s.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(s.enrolled_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-gray-200 rounded-full">
                        <div className="h-2 bg-blue-600 rounded-full"
                          style={{ width: `${s.total_lessons > 0 ? (s.completed_lessons / s.total_lessons) * 100 : 0}%` }} />
                      </div>
                      <span className="text-sm text-gray-600">{s.completed_lessons}/{s.total_lessons}</span>
                    </div>
                  </td>
                </tr>
              ))}
              {!students.length && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No students enrolled</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
