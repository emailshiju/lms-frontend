'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Users, BookOpen, GraduationCap, TrendingUp } from 'lucide-react';

export default function AnalyticsPage() {
  const [stats, setStats] = useState<{
    totalUsers: number; totalCourses: number; totalEnrollments: number;
    activeToday: number; popularCourses: Array<{ title: string; enrollment_count: number }>;
    recentEnrollments: Array<{ student_name: string; course_title: string; enrolled_at: string }>;
  } | null>(null);

  useEffect(() => {
    api.get('/analytics/dashboard').then(r => setStats(r.data.stats));
  }, []);

  if (!stats) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: Users, label: 'Total Users', value: stats.totalUsers, color: 'bg-blue-600' },
          { icon: BookOpen, label: 'Courses', value: stats.totalCourses, color: 'bg-green-600' },
          { icon: GraduationCap, label: 'Enrollments', value: stats.totalEnrollments, color: 'bg-purple-600' },
          { icon: TrendingUp, label: 'Active Today', value: stats.activeToday, color: 'bg-orange-500' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl border p-6">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 ${s.color} rounded-xl flex items-center justify-center`}>
                <s.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold">{s.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Top Courses by Enrollment</h2>
          <div className="space-y-4">
            {stats.popularCourses?.map((c, i) => (
              <div key={i}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-900">{c.title}</span>
                  <span className="text-gray-500">{c.enrollment_count} students</span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full">
                  <div className="h-3 bg-blue-600 rounded-full" style={{
                    width: `${stats.popularCourses![0].enrollment_count > 0
                      ? (c.enrollment_count / stats.popularCourses![0].enrollment_count) * 100
                      : 0}%`
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">Recent Enrollments</h2>
          <div className="space-y-3">
            {stats.recentEnrollments?.map((e, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">{e.student_name}</p>
                  <p className="text-xs text-gray-500">{e.course_title}</p>
                </div>
                <span className="text-xs text-gray-400">{new Date(e.enrolled_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
