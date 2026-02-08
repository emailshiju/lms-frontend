'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Plus, Trash2, ChevronDown, ChevronRight, Upload, Video, GripVertical, X
} from 'lucide-react';

interface Lesson {
  id: string; title: string; description: string;
  videoDuration: number; sortOrder: number; isPreview: boolean;
}

interface Module {
  id: string; title: string; description: string;
  sort_order: number; lessons: Lesson[] | null;
}

interface Course {
  id: string; title: string; description: string; category: string;
  difficulty: string; is_published: boolean; instructor_name: string;
}

export default function CourseDetailPage() {
  const params = useParams();
  const { user } = useAuth();
  const courseId = params.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [addingLessonTo, setAddingLessonTo] = useState<string | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [uploading, setUploading] = useState<string | null>(null);

  const fetchCourse = () => {
    api.get(`/courses/${courseId}`).then((res) => {
      setCourse(res.data.course);
      setModules(res.data.course.modules || []);
    });
  };

  useEffect(() => { fetchCourse(); }, [courseId]);

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const addModule = async () => {
    if (!newModuleTitle.trim()) return;
    try {
      await api.post(`/courses/${courseId}/modules`, { title: newModuleTitle });
      toast.success('Module added');
      setNewModuleTitle('');
      fetchCourse();
    } catch { toast.error('Failed to add module'); }
  };

  const deleteModule = async (moduleId: string) => {
    if (!confirm('Delete this module and all its lessons?')) return;
    try {
      await api.delete(`/modules/${moduleId}`);
      toast.success('Module deleted');
      fetchCourse();
    } catch { toast.error('Failed to delete module'); }
  };

  const addLesson = async (moduleId: string) => {
    if (!newLessonTitle.trim()) return;
    try {
      await api.post(`/modules/${moduleId}/lessons`, { title: newLessonTitle });
      toast.success('Lesson added');
      setNewLessonTitle('');
      setAddingLessonTo(null);
      fetchCourse();
    } catch { toast.error('Failed to add lesson'); }
  };

  const deleteLesson = async (lessonId: string) => {
    if (!confirm('Delete this lesson?')) return;
    try {
      await api.delete(`/lessons/${lessonId}`);
      toast.success('Lesson deleted');
      fetchCourse();
    } catch { toast.error('Failed to delete lesson'); }
  };

  const uploadVideo = async (lessonId: string, file: File) => {
    setUploading(lessonId);
    try {
      // Get presigned upload URL
      const { data } = await api.post(`/lessons/${lessonId}/upload-url`, {
        contentType: file.type,
      });

      // Upload directly to S3/R2
      await fetch(data.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      // Update lesson duration (approximate from file size)
      toast.success('Video uploaded successfully');
      fetchCourse();
    } catch {
      toast.error('Video upload failed');
    } finally {
      setUploading(null);
    }
  };

  const canEdit = user?.role === 'admin' || user?.role === 'instructor';

  if (!course) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
  }

  return (
    <div className="max-w-4xl">
      {/* Course Header */}
      <div className="bg-white rounded-xl border p-6 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{course.title}</h1>
            <p className="text-gray-500 mb-3">{course.description || 'No description'}</p>
            <div className="flex items-center gap-3 text-sm">
              {course.category && (
                <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full">{course.category}</span>
              )}
              {course.difficulty && (
                <span className={`px-3 py-1 rounded-full ${
                  course.difficulty === 'beginner' ? 'bg-green-100 text-green-700' :
                  course.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>{course.difficulty}</span>
              )}
              <span className={`px-3 py-1 rounded-full ${
                course.is_published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              }`}>{course.is_published ? 'Published' : 'Draft'}</span>
            </div>
          </div>
          <p className="text-sm text-gray-500">by {course.instructor_name}</p>
        </div>
      </div>

      {/* Modules & Lessons */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">Course Content</h2>
          <span className="text-sm text-gray-500">{modules.length} modules</span>
        </div>

        {modules.map((mod) => (
          <div key={mod.id} className="bg-white rounded-xl border overflow-hidden">
            <div
              className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50"
              onClick={() => toggleModule(mod.id)}
            >
              {expandedModules.has(mod.id) ? (
                <ChevronDown className="w-5 h-5 text-gray-400" />
              ) : (
                <ChevronRight className="w-5 h-5 text-gray-400" />
              )}
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{mod.title}</h3>
                <p className="text-sm text-gray-500">
                  {mod.lessons?.length || 0} lessons
                </p>
              </div>
              {canEdit && (
                <button onClick={(e) => { e.stopPropagation(); deleteModule(mod.id); }}
                  className="text-gray-400 hover:text-red-500 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {expandedModules.has(mod.id) && (
              <div className="border-t">
                {mod.lessons?.map((lesson) => (
                  <div key={lesson.id} className="flex items-center gap-3 px-5 py-3 border-b last:border-0 hover:bg-gray-50">
                    <GripVertical className="w-4 h-4 text-gray-300" />
                    <Video className="w-4 h-4 text-gray-400" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-700">{lesson.title}</p>
                      {lesson.videoDuration && (
                        <p className="text-xs text-gray-400">
                          {Math.floor(lesson.videoDuration / 60)}:{String(lesson.videoDuration % 60).padStart(2, '0')}
                        </p>
                      )}
                    </div>
                    {lesson.isPreview && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">Preview</span>
                    )}
                    {canEdit && (
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer text-gray-400 hover:text-blue-500 p-1">
                          <Upload className="w-4 h-4" />
                          <input type="file" accept="video/*" className="hidden"
                            onChange={(e) => e.target.files?.[0] && uploadVideo(lesson.id, e.target.files[0])} />
                        </label>
                        {uploading === lesson.id && (
                          <span className="text-xs text-blue-600">Uploading...</span>
                        )}
                        <button onClick={() => deleteLesson(lesson.id)}
                          className="text-gray-400 hover:text-red-500 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {/* Add Lesson */}
                {canEdit && (
                  <div className="px-5 py-3">
                    {addingLessonTo === mod.id ? (
                      <div className="flex gap-2">
                        <input type="text" value={newLessonTitle}
                          onChange={(e) => setNewLessonTitle(e.target.value)}
                          placeholder="Lesson title"
                          className="flex-1 border rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyDown={(e) => e.key === 'Enter' && addLesson(mod.id)}
                          autoFocus />
                        <button onClick={() => addLesson(mod.id)}
                          className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-blue-700">Add</button>
                        <button onClick={() => { setAddingLessonTo(null); setNewLessonTitle(''); }}
                          className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                      </div>
                    ) : (
                      <button onClick={() => setAddingLessonTo(mod.id)}
                        className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                        <Plus className="w-4 h-4" /> Add Lesson
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Add Module */}
        {canEdit && (
          <div className="flex gap-2">
            <input type="text" value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              placeholder="New module title"
              className="flex-1 border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && addModule()} />
            <button onClick={addModule}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
              <Plus className="w-4 h-4" /> Add Module
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
