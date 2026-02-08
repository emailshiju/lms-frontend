'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { Plus, Search, BookOpen, Users as UsersIcon, X } from 'lucide-react';

interface Course {
  id: string; title: string; slug: string; description: string; category: string;
  difficulty: string; is_published: boolean; instructor_name: string;
  module_count: number; lesson_count: number; student_count: number; created_at: string;
}

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', category: '', difficulty: 'beginner' });
  const [loading, setLoading] = useState(false);

  const fetchCourses = () => {
    const params = new URLSearchParams({ limit: '50' });
    if (search) params.set('search', search);
    api.get(`/courses?${params}`).then(r => setCourses(r.data.courses));
  };

  useEffect(() => { fetchCourses(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/courses', form);
      toast.success('Course created');
      setShowModal(false);
      setForm({ title: '', description: '', category: '', difficulty: 'beginner' });
      fetchCourses();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      toast.error(error.response?.data?.error || 'Failed to create course');
    } finally {
      setLoading(false);
    }
  };

  const togglePublish = async (courseId: string, currentPublished: boolean) => {
    try {
      await api.put(`/courses/${courseId}`, { isPublished: !currentPublished });
      toast.success(currentPublished ? 'Course unpublished' : 'Course published');
      fetchCourses();
    } catch {
      toast.error('Failed to update course');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {user?.role === 'instructor' ? 'My Courses' : 'All Courses'}
        </h1>
        {(user?.role === 'admin' || user?.role === 'instructor') && (
          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            <Plus className="w-4 h-4" /> New Course
          </button>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); fetchCourses(); }} className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search courses..." className="w-full max-w-md pl-10 pr-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <Link key={course.id} href={`/dashboard/courses/${course.id}`}
            className="bg-white rounded-xl border hover:shadow-md transition-shadow overflow-hidden">
            <div className="h-32 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-white/80" />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 mb-2">
                {course.difficulty && (
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    course.difficulty === 'beginner' ? 'bg-green-100 text-green-700' :
                    course.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>{course.difficulty}</span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  course.is_published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                }`}>{course.is_published ? 'Published' : 'Draft'}</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{course.title}</h3>
              <p className="text-sm text-gray-500 line-clamp-2 mb-3">{course.description || 'No description'}</p>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>{course.module_count} modules</span>
                <span>{course.lesson_count} lessons</span>
                <span className="flex items-center gap-1"><UsersIcon className="w-3 h-3" />{course.student_count}</span>
              </div>
              {(user?.role === 'admin' || user?.role === 'instructor') && (
                <button
                  onClick={(e) => { e.preventDefault(); togglePublish(course.id, course.is_published); }}
                  className="mt-3 text-sm text-blue-600 hover:underline"
                >
                  {course.is_published ? 'Unpublish' : 'Publish'}
                </button>
              )}
            </div>
          </Link>
        ))}
        {!courses.length && (
          <div className="col-span-full text-center py-16 text-gray-500">
            No courses found. Create your first course!
          </div>
        )}
      </div>

      {/* Create Course Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-lg">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Create Course</h2>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3} className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
                  <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                    className="w-full border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
                {loading ? 'Creating...' : 'Create Course'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
