'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { BookOpen, CheckCircle, Clock } from 'lucide-react';

interface EnrolledCourse {
  id: string; title: string; description: string; difficulty: string;
  instructor_name: string; enrolled_at: string; completed_at: string | null;
  total_lessons: number; completed_lessons: number;
}

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/enrollments/my-courses')
      .then(r => setCourses(r.data.courses))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Courses</h1>

      {courses.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-gray-600">No courses yet</h2>
          <p className="text-gray-400 mt-1">You haven&apos;t been enrolled in any courses</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const progress = course.total_lessons > 0
              ? Math.round((course.completed_lessons / course.total_lessons) * 100)
              : 0;

            return (
              <Link
                key={course.id}
                href={`/dashboard/courses/${course.id}/learn`}
                className="bg-white rounded-xl border hover:shadow-md transition-shadow overflow-hidden"
              >
                <div className={`h-32 flex items-center justify-center ${
                  course.completed_at ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-blue-500 to-purple-600'
                }`}>
                  {course.completed_at ? (
                    <CheckCircle className="w-12 h-12 text-white/80" />
                  ) : (
                    <BookOpen className="w-12 h-12 text-white/80" />
                  )}
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-gray-900 mb-1">{course.title}</h3>
                  <p className="text-sm text-gray-500 mb-3">by {course.instructor_name}</p>

                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-500">{course.completed_lessons}/{course.total_lessons} lessons</span>
                      <span className="font-medium text-gray-700">{progress}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full">
                      <div className={`h-2 rounded-full transition-all ${
                        progress === 100 ? 'bg-green-500' : 'bg-blue-600'
                      }`} style={{ width: `${progress}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    Enrolled {new Date(course.enrolled_at).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
