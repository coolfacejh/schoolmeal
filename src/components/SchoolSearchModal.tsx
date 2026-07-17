import React, { useState, useEffect } from "react";
import { Search, School as SchoolIcon, MapPin, X, Loader2 } from "lucide-react";
import { School } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface SchoolSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSchool: (school: School) => void;
  currentSchool: School | null;
}

export default function SchoolSearchModal({
  isOpen,
  onClose,
  onSelectSchool,
  currentSchool,
}: SchoolSearchModalProps) {
  const [keyword, setKeyword] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!keyword.trim()) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/school/search?keyword=${encodeURIComponent(keyword)}`);
      const data = await response.json();
      if (data.error) {
        setError(data.error);
        setSchools([]);
      } else {
        setSchools(data.schools || []);
        if (data.schools?.length === 0) {
          setError("검색 결과가 없습니다. 정확한 학교명을 입력해주세요.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("학교 검색에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  // Pre-populate search with current school name to be helpful
  useEffect(() => {
    if (isOpen) {
      setKeyword(currentSchool?.schoolName || "");
      if (currentSchool) {
        // Fetch to show results
        setKeyword(currentSchool.schoolName);
      }
    }
  }, [isOpen, currentSchool]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col max-h-[85vh] border border-slate-100"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">학교 찾기</h3>
                <p className="text-xs text-slate-500 mt-0.5">전국의 학교 급식 정보를 조회할 수 있습니다.</p>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                id="close-search-modal-btn"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search Input Form */}
            <form onSubmit={handleSearch} className="p-5 border-b border-slate-50 bg-slate-50/50">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="예: 선린인터넷고, 서울대도초"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-24 text-sm font-medium outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 transition-colors"
                  id="search-school-submit-btn"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    "검색"
                  )}
                </button>
              </div>
            </form>

            {/* Results Section */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 min-h-[250px] max-h-[450px]">
              {loading && (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-500 mb-2" />
                  <p className="text-sm">학교를 찾는 중입니다...</p>
                </div>
              )}

              {!loading && error && (
                <div className="text-center py-10 text-slate-500">
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}

              {!loading && !error && schools.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
                  <SchoolIcon className="h-12 w-12 text-slate-300 mb-3" />
                  <p className="text-sm font-medium text-slate-600">등록할 학교명을 입력해보세요!</p>
                  <p className="text-xs text-slate-400 mt-1">정식 명칭으로 입력하시면 더 잘 찾아집니다.</p>
                </div>
              )}

              {!loading && schools.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-400 mb-2">검색 결과 ({schools.length}개)</p>
                  {schools.map((school) => {
                    const isSelected = currentSchool?.schoolCode === school.schoolCode;
                    return (
                      <button
                        key={school.schoolCode}
                        onClick={() => {
                          onSelectSchool(school);
                          onClose();
                        }}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                          isSelected
                            ? "bg-emerald-50/50 border-emerald-200 ring-2 ring-emerald-500/10"
                            : "bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/50"
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 text-sm truncate">
                              {school.schoolName}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                              {school.schoolKind}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{school.address}</span>
                          </div>
                          <p className="text-[10px] text-slate-400">{school.officeName}</p>
                        </div>
                        {isSelected && (
                          <span className="text-xs font-bold text-emerald-600 shrink-0 bg-emerald-100 px-2 py-1 rounded-lg">
                            선택됨
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
