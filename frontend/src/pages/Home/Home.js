import React, { useState, useEffect, useCallback, useMemo } from "react";
import { quizAPI } from "../../api";
import { useAuth } from "../../context/UserContext";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiX,
  FiChevronDown,
  FiChevronUp,
  FiPlus,
  FiBookOpen,
} from "react-icons/fi";

import QuizCard from "../../components/QuizCard";
import StatsCard from "../../components/StatsCard";
import QuizSkeleton from "../../components/QuizSkeleton";

function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myQuizzesLoading, setMyQuizzesLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedTag, setSelectedTag] = useState('');
  const [availableTags, setAvailableTags] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery);
  const [categories, setCategories] = useState(['All']);
  const [showFilters, setShowFilters] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const MAX_VISIBLE_TAGS = 20;

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 12;

  const currentUser = user?.user;
  const isTeacher = currentUser?.role === 'TEACHER' || currentUser?.is_teacher;

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await quizAPI.getCategories();
        setCategories(['All', ...response.data]);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };
    const fetchTags = async () => {
      try {
        const response = await quizAPI.getTags();
        setAvailableTags(response.data || []);
      } catch (error) {
        console.error("Error fetching tags:", error);
      }
    };
    fetchCategories();
    fetchTags();
  }, []);

  const fetchMyQuizzes = useCallback(async () => {
    if (!isTeacher) return;
    setMyQuizzesLoading(true);
    try {
      const response = await quizAPI.getMyQuizzes();
      setMyQuizzes(Array.isArray(response.data) ? response.data : response.data.content || []);
    } catch (error) {
      console.error("Error fetching my quizzes:", error);
    } finally {
      setMyQuizzesLoading(false);
    }
  }, [isTeacher]);

  useEffect(() => {
    fetchMyQuizzes();
  }, [fetchMyQuizzes]);

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const response = await quizAPI.getAllQuizzes(
        page,
        pageSize,
        debouncedSearch,
        selectedCategory,
        selectedDifficulty,
        selectedTag
      );

      if (response.data.content) {
        setQuizzes(response.data.content);
        setTotalPages(response.data.totalPages);
        setTotalElements(response.data.totalElements);
      } else {
        setQuizzes(response.data);
        setTotalPages(1);
        setTotalElements(response.data.length);
      }
    } catch (error) {
      console.error("Error fetching quizzes:", error);
      toast.error("Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, selectedCategory, selectedDifficulty, selectedTag]);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, selectedCategory, selectedDifficulty, selectedTag]);

  const handleQuizClick = (quizId) => {
    navigate(`/quiz/${quizId}`);
  };

  const handleDeleteQuiz = async (quizId) => {
    try {
      await quizAPI.deleteQuiz(quizId);
      setQuizzes(quizzes.filter(q => q.id !== quizId));
      setMyQuizzes(myQuizzes.filter(q => q.id !== quizId));
      toast.success('Quiz deleted');
    } catch (error) {
      console.error('Error deleting quiz:', error);
      toast.error('Failed to delete quiz');
    }
  };

  const totalQuestions = quizzes.reduce((acc, quiz) => acc + (quiz.questionCount || quiz.questions?.length || 0), 0);
  const categoryCount = Math.max(0, categories.length - 1);
  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedDifficulty !== 'All' ? 1 : 0) +
    (selectedTag ? 1 : 0);
  const visibleTags = useMemo(
    () => (showAllTags ? availableTags : availableTags.slice(0, MAX_VISIBLE_TAGS)),
    [showAllTags, availableTags, MAX_VISIBLE_TAGS]
  );

  return (
    <div className="min-h-screen bg-[color:var(--bg-primary)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] font-medium tracking-[-0.02em] text-[color:var(--text-primary)] leading-tight">
              Quizzes
            </h1>
            <p className="text-sm text-[color:var(--text-secondary)] mt-1">
              {isTeacher ? "Manage your quizzes and browse the catalog" : "Browse published quizzes and start an attempt"}
            </p>
          </div>
          {isTeacher && (
            <Link
              to="/addQuiz"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] rounded-lg font-medium text-sm no-underline transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] shrink-0"
            >
              <FiPlus size={16} strokeWidth={1.8} />
              Create quiz
            </Link>
          )}
        </div>

        {/* Summary Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatsCard value={totalElements} label="Published quizzes" />
          <StatsCard value={totalQuestions} label="Questions on page" />
          <StatsCard value={isTeacher ? myQuizzes.length : categoryCount} label={isTeacher ? "Your quizzes" : "Categories"} />
        </section>

        {/* My Quizzes Section (Teachers only) */}
        {isTeacher && (
          <section className="pb-8 mb-8 border-b border-[color:var(--border)]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-medium text-[color:var(--text-primary)]">My quizzes</h2>
              <span className="font-mono text-xs text-[color:var(--text-muted)] tabular">
                {myQuizzes.length} total
              </span>
            </div>
            {myQuizzesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((n) => (
                  <QuizSkeleton key={n} />
                ))}
              </div>
            ) : myQuizzes.length === 0 ? (
              <div className="text-center py-12 px-6 bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl">
                <FiBookOpen size={20} strokeWidth={1.6} className="mx-auto text-[color:var(--text-muted)] mb-3" />
                <h3 className="text-sm font-medium text-[color:var(--text-primary)] mb-1">No quizzes yet</h3>
                <p className="text-[color:var(--text-secondary)] text-[13px] mb-5">
                  Create your first quiz to publish and share with students.
                </p>
                <Link
                  to="/addQuiz"
                  className="inline-flex items-center gap-2 h-9 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] rounded-lg font-medium text-sm no-underline transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)]"
                >
                  <FiPlus size={15} strokeWidth={1.8} />
                  Create quiz
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myQuizzes.map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    quiz={quiz}
                    onClick={() => handleQuizClick(quiz.id)}
                    onDelete={handleDeleteQuiz}
                    onPublish={() => { fetchMyQuizzes(); fetchQuizzes(); }}
                    onClose={() => { fetchMyQuizzes(); fetchQuizzes(); }}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Catalog Section */}
        <section>
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 mb-4">
            <h2 className="text-base font-medium text-[color:var(--text-primary)]">Available quizzes</h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[color:var(--bg-card)] border border-[color:var(--border)] h-9 px-3 rounded-lg gap-2 transition-colors duration-150 focus-within:border-[color:var(--accent)] flex-1 sm:flex-none sm:w-[240px]">
                <FiSearch size={15} strokeWidth={1.6} className="text-[color:var(--text-muted)] shrink-0" />
                <input
                  type="text"
                  className="bg-transparent border-none outline-none font-sans text-sm text-[color:var(--text-primary)] w-full placeholder:text-[color:var(--text-muted)]"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="bg-transparent border-none text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] cursor-pointer p-0 flex items-center"
                    aria-label="Clear search"
                  >
                    <FiX size={14} />
                  </button>
                )}
              </div>

              <button
                onClick={() => setShowFilters(f => !f)}
                className={`inline-flex items-center gap-2 h-9 px-3 border rounded-lg text-sm font-medium cursor-pointer transition-colors duration-150 shrink-0 ${
                  showFilters || activeFilterCount > 0
                    ? "bg-[color:var(--bg-hover)] border-[color:var(--border)] text-[color:var(--text-primary)]"
                    : "bg-[color:var(--bg-card)] border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                }`}
              >
                <FiFilter size={14} strokeWidth={1.6} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="font-mono text-xs text-[color:var(--accent)] tabular">
                    {activeFilterCount}
                  </span>
                )}
                {showFilters ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
              </button>
            </div>
          </div>

          {/* Active filter chips when panel collapsed */}
          {!showFilters && activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {selectedCategory !== 'All' && (
                <button
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[color:var(--bg-card)] border border-[color:var(--border)] text-xs text-[color:var(--text-primary)] cursor-pointer hover:bg-[color:var(--bg-hover)]"
                >
                  {selectedCategory}
                  <FiX size={12} className="text-[color:var(--text-muted)]" />
                </button>
              )}
              {selectedDifficulty !== 'All' && (
                <button
                  onClick={() => setSelectedDifficulty('All')}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[color:var(--bg-card)] border border-[color:var(--border)] text-xs text-[color:var(--text-primary)] cursor-pointer hover:bg-[color:var(--bg-hover)]"
                >
                  {selectedDifficulty.charAt(0) + selectedDifficulty.slice(1).toLowerCase()}
                  <FiX size={12} className="text-[color:var(--text-muted)]" />
                </button>
              )}
              {selectedTag && (
                <button
                  onClick={() => setSelectedTag('')}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[color:var(--bg-card)] border border-[color:var(--border)] text-xs font-mono text-[color:var(--text-primary)] cursor-pointer hover:bg-[color:var(--bg-hover)]"
                >
                  {selectedTag}
                  <FiX size={12} className="text-[color:var(--text-muted)]" />
                </button>
              )}
              <button
                onClick={() => { setSelectedCategory('All'); setSelectedDifficulty('All'); setSelectedTag(''); }}
                className="text-xs text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] cursor-pointer bg-transparent border-none px-1"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Expandable Filter Panel */}
          {showFilters && (
            <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl mb-6 divide-y divide-[color:var(--border-light)]">
              <div className="p-4">
                <span className="text-xs font-medium text-[color:var(--text-secondary)] mb-2.5 block">Category</span>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((category) => (
                    <button
                      key={category}
                      className={`h-8 px-3 border rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors duration-150 ${
                        selectedCategory === category
                          ? 'bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-transparent'
                          : 'bg-transparent border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]'
                      }`}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4">
                <span className="text-xs font-medium text-[color:var(--text-secondary)] mb-2.5 block">Difficulty</span>
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'EASY', 'MEDIUM', 'HARD'].map((d) => (
                    <button
                      key={d}
                      className={`h-8 px-3 border rounded-lg font-sans text-xs font-medium cursor-pointer transition-colors duration-150 ${
                        selectedDifficulty === d
                          ? 'bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-transparent'
                          : 'bg-transparent border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]'
                      }`}
                      onClick={() => setSelectedDifficulty(d)}
                    >
                      {d === 'All' ? 'All' : d.charAt(0) + d.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              {availableTags.length > 0 && (
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-medium text-[color:var(--text-secondary)]">
                      Tags <span className="font-mono text-[color:var(--text-muted)] tabular ml-1">{availableTags.length}</span>
                    </span>
                    {availableTags.length > MAX_VISIBLE_TAGS && (
                      <button
                        onClick={() => setShowAllTags(v => !v)}
                        className="text-xs text-[color:var(--accent)] hover:underline cursor-pointer bg-transparent border-none p-0 font-medium"
                      >
                        {showAllTags ? 'Show fewer' : `Show all ${availableTags.length}`}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      className={`h-7 px-2.5 border rounded-md font-sans text-xs font-medium cursor-pointer transition-colors duration-150 ${
                        !selectedTag
                          ? 'bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-transparent'
                          : 'bg-transparent border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]'
                      }`}
                      onClick={() => setSelectedTag('')}
                    >
                      All
                    </button>
                    {visibleTags.map((tag) => (
                      <button
                        key={tag}
                        className={`h-7 px-2.5 border rounded-md font-mono text-xs cursor-pointer transition-colors duration-150 ${
                          selectedTag === tag
                            ? 'bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-transparent'
                            : 'bg-transparent border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]'
                        }`}
                        onClick={() => setSelectedTag(tag)}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeFilterCount > 0 && (
                <div className="px-4 py-3 flex justify-end">
                  <button
                    onClick={() => { setSelectedCategory('All'); setSelectedDifficulty('All'); setSelectedTag(''); }}
                    className="text-xs text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] cursor-pointer bg-transparent border-none font-medium"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <QuizSkeleton key={n} />
              ))}
            </div>
          ) : quizzes.length === 0 ? (
            <div className="text-center py-14 px-6 bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl">
              <FiBookOpen size={20} strokeWidth={1.6} className="mx-auto text-[color:var(--text-muted)] mb-3" />
              <h3 className="text-sm font-medium text-[color:var(--text-primary)] mb-1">
                {searchQuery || activeFilterCount > 0 ? "No matching quizzes" : "No quizzes published yet"}
              </h3>
              <p className="text-[color:var(--text-secondary)] text-[13px]">
                {searchQuery || activeFilterCount > 0
                  ? "Adjust the search query or clear filters."
                  : "Published quizzes will appear here."}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {quizzes.map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    quiz={quiz}
                    onClick={() => handleQuizClick(quiz.id)}
                    onDelete={handleDeleteQuiz}
                    onPublish={() => fetchQuizzes()}
                    onClose={() => fetchQuizzes()}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-3 mt-8">
                  <button
                    className="inline-flex items-center gap-1 h-9 px-3 bg-[color:var(--bg-card)] border border-[color:var(--border)] text-[color:var(--text-secondary)] rounded-lg font-sans text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                  >
                    <FiChevronLeft size={15} /> Prev
                  </button>
                  <span className="text-[color:var(--text-muted)] font-mono text-xs tabular px-2">
                    {page + 1} / {totalPages}
                  </span>
                  <button
                    className="inline-flex items-center gap-1 h-9 px-3 bg-[color:var(--bg-card)] border border-[color:var(--border)] text-[color:var(--text-secondary)] rounded-lg font-sans text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                  >
                    Next <FiChevronRight size={15} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Home;
