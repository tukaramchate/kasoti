import React from 'react';

const QuizSkeleton = () => {
  return (
    <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5 pointer-events-none">
      <div className="flex justify-between items-center mb-3 gap-2">
        <div className="skeleton w-20 h-3.5" />
        <div className="skeleton w-14 h-3.5" />
      </div>
      <div className="skeleton w-[80%] h-5 mb-2" />
      <div className="skeleton w-[55%] h-5 mb-4" />
      <div className="flex gap-4 mb-4">
        <div className="skeleton w-20 h-3.5" />
        <div className="skeleton w-16 h-3.5" />
      </div>
      <div className="pt-3 border-t border-[color:var(--border-light)] flex items-center gap-2">
        <div className="skeleton w-6 h-6 rounded-full" />
        <div className="skeleton w-24 h-3.5" />
      </div>
    </div>
  );
};

export default QuizSkeleton;
