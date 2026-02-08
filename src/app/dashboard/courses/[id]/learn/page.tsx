'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { CheckCircle, Circle, ChevronDown, ChevronRight, Play } from 'lucide-react';

interface LessonProgress {
  lesson_id: string; title: string; video_duration: number; sort_order: number;
  module_title: string; module_order: number;
  watched_seconds: number; last_position: number; is_completed: boolean;
}

interface ProgressSummary {
  totalLessons: number; completedLessons: number; percentage: number;
}

export default function LearnPage() {
  const params = useParams();
  const courseId = params.id as string;
  const videoRef = useRef<HTMLVideoElement>(null);

  const [lessons, setLessons] = useState<LessonProgress[]>([]);
  const [summary, setSummary] = useState<ProgressSummary>({ totalLessons: 0, completedLessons: 0, percentage: 0 });
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [courseName, setCourseName] = useState('');

  const fetchProgress = useCallback(async () => {
    const res = await api.get(`/progress/course/${courseId}`);
    setLessons(res.data.lessons);
    setSummary(res.data.summary);

    // Auto-select resume lesson or first lesson
    if (!currentLessonId && res.data.resumeLesson) {
      setCurrentLessonId(res.data.resumeLesson.lesson_id);
    } else if (!currentLessonId && res.data.lessons.length) {
      setCurrentLessonId(res.data.lessons[0].lesson_id);
    }

    // Expand all modules
    const moduleNames = new Set<string>(res.data.lessons.map((l: LessonProgress) => l.module_title));
    setExpandedModules(moduleNames);
  }, [courseId, currentLessonId]);

  useEffect(() => {
    api.get(`/courses/${courseId}`).then(r => setCourseName(r.data.course.title));
    fetchProgress();
  }, [courseId, fetchProgress]);

  // Load video when lesson changes
  useEffect(() => {
    if (!currentLessonId) return;
    api.get(`/lessons/${currentLessonId}/video-url`)
      .then(r => setVideoUrl(r.data.videoUrl))
      .catch(() => setVideoUrl(null));
  }, [currentLessonId]);

  // Restore last position
  useEffect(() => {
    if (videoRef.current && currentLessonId) {
      const lesson = lessons.find(l => l.lesson_id === currentLessonId);
      if (lesson?.last_position && lesson.last_position > 0) {
        videoRef.current.currentTime = lesson.last_position;
      }
    }
  }, [videoUrl, currentLessonId, lessons]);

  // Save progress periodically
  useEffect(() => {
    if (!currentLessonId) return;

    const interval = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        api.put('/progress', {
          lessonId: currentLessonId,
          watchedSeconds: Math.floor(videoRef.current.currentTime),
          lastPosition: Math.floor(videoRef.current.currentTime),
        });
      }
    }, 10000); // Save every 10 seconds

    return () => clearInterval(interval);
  }, [currentLessonId]);

  const handleVideoEnded = () => {
    if (!currentLessonId) return;
    api.put('/progress', {
      lessonId: currentLessonId,
      isCompleted: true,
      watchedSeconds: videoRef.current ? Math.floor(videoRef.current.duration) : 0,
      lastPosition: 0,
    }).then(() => {
      fetchProgress();
      // Auto advance to next lesson
      const currentIndex = lessons.findIndex(l => l.lesson_id === currentLessonId);
      if (currentIndex < lessons.length - 1) {
        setCurrentLessonId(lessons[currentIndex + 1].lesson_id);
      }
    });
  };

  const markComplete = (lessonId: string) => {
    api.put('/progress', { lessonId, isCompleted: true })
      .then(() => fetchProgress());
  };

  // Group lessons by module
  const moduleGroups = lessons.reduce<Record<string, LessonProgress[]>>((acc, l) => {
    if (!acc[l.module_title]) acc[l.module_title] = [];
    acc[l.module_title].push(l);
    return acc;
  }, {});

  const currentLesson = lessons.find(l => l.lesson_id === currentLessonId);

  return (
    <div className="flex gap-6 -m-8">
      {/* Video Player */}
      <div className="flex-1 min-w-0">
        <div className="bg-black aspect-video flex items-center justify-center">
          {videoUrl ? (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              onEnded={handleVideoEnded}
              className="w-full h-full"
              controlsList="nodownload"
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : (
            <div className="text-white/60 text-center">
              <Play className="w-16 h-16 mx-auto mb-2 opacity-40" />
              <p>{currentLesson ? 'No video uploaded for this lesson' : 'Select a lesson to start'}</p>
            </div>
          )}
        </div>

        <div className="p-6">
          <h1 className="text-xl font-bold text-gray-900 mb-1">
            {currentLesson?.title || 'Select a lesson'}
          </h1>
          <p className="text-sm text-gray-500">{courseName}</p>

          {currentLesson && !currentLesson.is_completed && (
            <button
              onClick={() => markComplete(currentLesson.lesson_id)}
              className="mt-4 flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
            >
              <CheckCircle className="w-4 h-4" /> Mark as Complete
            </button>
          )}
        </div>
      </div>

      {/* Sidebar: Course Content */}
      <div className="w-80 bg-white border-l min-h-screen overflow-y-auto">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-900">Course Content</h2>
          <div className="mt-2">
            <div className="flex justify-between text-sm text-gray-500 mb-1">
              <span>{summary.completedLessons}/{summary.totalLessons} completed</span>
              <span>{summary.percentage}%</span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full">
              <div className="h-2 bg-green-500 rounded-full transition-all" style={{ width: `${summary.percentage}%` }} />
            </div>
          </div>
        </div>

        <div className="divide-y">
          {Object.entries(moduleGroups).map(([moduleName, moduleLessons]) => (
            <div key={moduleName}>
              <button
                onClick={() => {
                  setExpandedModules(prev => {
                    const next = new Set(prev);
                    next.has(moduleName) ? next.delete(moduleName) : next.add(moduleName);
                    return next;
                  });
                }}
                className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-50 text-left"
              >
                {expandedModules.has(moduleName) ? (
                  <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                )}
                <span className="text-sm font-medium text-gray-700 truncate">{moduleName}</span>
                <span className="text-xs text-gray-400 ml-auto flex-shrink-0">
                  {moduleLessons.filter(l => l.is_completed).length}/{moduleLessons.length}
                </span>
              </button>

              {expandedModules.has(moduleName) && (
                <div>
                  {moduleLessons.map((lesson) => (
                    <button
                      key={lesson.lesson_id}
                      onClick={() => setCurrentLessonId(lesson.lesson_id)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 ${
                        currentLessonId === lesson.lesson_id ? 'bg-blue-50 border-l-2 border-blue-600' : ''
                      }`}
                    >
                      {lesson.is_completed ? (
                        <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-gray-300 flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-sm truncate ${
                          currentLessonId === lesson.lesson_id ? 'font-medium text-blue-700' : 'text-gray-700'
                        }`}>{lesson.title}</p>
                        {lesson.video_duration && (
                          <p className="text-xs text-gray-400">
                            {Math.floor(lesson.video_duration / 60)}:{String(lesson.video_duration % 60).padStart(2, '0')}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
