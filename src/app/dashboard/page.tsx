'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { Users, BookOpen, GraduationCap, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  // Admin
  totalUsers?: number;
  totalCourses?: number;
  totalEnrollments?: number;
  activeToday?: number;
  recentEnrollments?: Array<{ student_name: string; course_title: string; enrolled_at: string }>;
  popularCourses?: Array<{ title: string; enrollment_count: number }>;
  // Instructor
  totalStudents?: number;
  courseStats?: Array<{ id: string; title: string; student_count: number; avg_completion: number }>;
  // Student
  enrolledCourses?: number;
  completedCourses?: number;
  inProgressCourses?: number;
  recentActivity?: Array<{
    lesson_id: string; lesson_title: string; course_title: string;
    course_id: string; updated_at: string; last_position: number;
  }>;
}

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: string | number; color: string;
}) {
  return (
    <div className="bg-white rounded-xl border p-6">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/dashboard')
      .then((res) => setStats(res.data.stats))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Welcome, {user?.firstName}!
      </h1>

      {/* Admin Dashboard */}
      {user?.role === 'admin' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard icon={Users} label="Total Users" value={stats.totalUsers || 0} color="bg-blue-600" />
            <StatCard icon={BookOpen} label="Total Courses" value={stats.totalCourses || 0} color="bg-green-600" />
            <StatCard icon={GraduationCap} label="Enrollments" value={stats.totalEnrollments || 0} color="bg-purple-600" />
            <StatCard icon={TrendingUp} label="Active Today" value={stats.activeToday || 0} color="bg-orange-500" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border p-6">
              <h2 className="text-lg font-semibold mb-4">Recent Enrollments</h2>
              {stats.recentEnrollments?.length ? (
                <div className="space-y-3">
                  {stats.recentEnrollments.map((e, i) => (
                    <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{e.student_name}</p>
                        <p className="text-xs text-gray-500">{e.course_title}</p>
                      </div>
                      <span className="text-xs text-gray-400">
                        {new Date(e.enrolled_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No recent enrollments</p>
              )}
            </div>

            <div className="bg-white rounded-xl border p-6">
              <h2 className="text-lg font-semibold mb-4">Popular Courses</h2>
              {stats.popularCourses?.length ? (
                <div className="space-y-3">
                  {stats.popularCourses.map((c, i) => (
                    <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                      <p className="text-sm font-medium text-gray-900">{c.title}</p>
                      <span className="text-sm text-blue-600 font-medium">{c.enrollment_count} students</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No courses yet</p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Instructor Dashboard */}
      {user?.role === 'instructor' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <StatCard icon={BookOpen} label="My Courses" value={stats.totalCourses || 0} color="bg-blue-600" />
            <StatCard icon={GraduationCap} label="Total Students" value={stats.totalStudents || 0} color="bg-green-600" />
          </div>

          <div className="bg-white rounded-xl border p-6">
            <h2 className="text-lg font-semibold mb-4">Course Performance</h2>
            {stats.courseStats?.length ? (
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-500 border-b">
                    <th className="pb-3">Course</th>
                    <th className="pb-3">Students</th>
                    <th className="pb-3">Avg. Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.courseStats.map((c) => (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="py-3">
                        <Link href={`/dashboard/courses/${c.id}`} className="text-sm font-medium text-blue-600 hover:underline">
                          {c.title}
                        </Link>
                      </td>
                      <td className="py-3 text-sm text-gray-600">{c.student_count}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-gray-200 rounded-full">
                            <div className="h-2 bg-blue-600 rounded-full" style={{ width: `${c.avg_completion || 0}%` }} />
                          </div>
                          <span className="text-sm text-gray-600">{c.avg_completion || 0}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-gray-500 text-sm">No courses yet. Create your first course!</p>
            )}
          </div>
        </>
      )}

      {/* Student Dashboard */}
      {user?.role === 'student' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <StatCard icon={BookOpen} label="Enrolled Courses" value={stats.enrolledCourses || 0} color="bg-blue-600" />
            <StatCard icon={CheckCircle} label="Completed" value={stats.completedCourses || 0} color="bg-green-600" />
            <StatCard icon={Clock} label="In Progress" value={stats.inProgressCourses || 0} color="bg-orange-500" />
          </div>

          <div className="bg-white rounded-xl border p-6">
            <h2 className="text-lg font-semibold mb-4">Continue Learning</h2>
            {stats.recentActivity?.length ? (
              <div className="space-y-3">
                {stats.recentActivity.map((a, i) => (
                  <Link
                    key={i}
                    href={`/dashboard/courses/${a.course_id}/learn`}
                    className="flex justify-between items-center py-3 px-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">{a.lesson_title}</p>
                      <p className="text-xs text-gray-500">{a.course_title}</p>
                    </div>
                    <span className="text-xs text-blue-600 font-medium">Resume</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No recent activity. Browse courses to get started!</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
