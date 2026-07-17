import React, { useState, useEffect } from "react";
import { School, Meal, MealReviewsState } from "./types";
import SchoolSearchModal from "./components/SchoolSearchModal";
import DateSelector from "./components/DateSelector";
import MealCard from "./components/MealCard";
import {
  Utensils,
  School as SchoolIcon,
  HelpCircle,
  Loader2,
  CalendarDays,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Default school: 선린인터넷고등학교
const DEFAULT_SCHOOL: School = {
  officeCode: "B10",
  officeName: "서울특별시교육청",
  schoolCode: "7010537",
  schoolName: "선린인터넷고등학교",
  address: "서울특별시 용산구 원효로97길 34 (청파동3가, 선린인터넷고등학교)",
  schoolKind: "고등학교",
};

export default function App() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentSchool, setCurrentSchool] = useState<School>(DEFAULT_SCHOOL);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [mealsLoading, setMealsLoading] = useState(false);
  const [mealsError, setMealsError] = useState("");
  const [reviews, setReviews] = useState<MealReviewsState>({});
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Load school from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("selected_school");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.schoolCode) {
          setCurrentSchool(parsed);
        }
      } catch (e) {
        console.error("Failed to parse saved school:", e);
      }
    }
  }, []);

  // Fetch meals when date or school changes
  useEffect(() => {
    let active = true;
    const fetchMeals = async () => {
      if (!currentSchool) return;

      setMealsLoading(true);
      setMealsError("");
      setMeals([]);
      setReviews({}); // Clear reviews on menu change

      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
      const day = String(selectedDate.getDate()).padStart(2, "0");
      const dateStr = `${year}${month}${day}`;

      try {
        const url = `/api/meal?officeCode=${currentSchool.officeCode}&schoolCode=${currentSchool.schoolCode}&date=${dateStr}`;
        const response = await fetch(url);
        const data = await response.json();

        if (!active) return;

        if (data.error) {
          setMealsError(data.error);
        } else {
          setMeals(data.meals || []);
        }
      } catch (err) {
        console.error(err);
        if (active) {
          setMealsError("급식 정보를 가져오는 데 실패했습니다. 서버가 오프라인 상태일 수 있습니다.");
        }
      } finally {
        if (active) {
          setMealsLoading(false);
        }
      }
    };

    fetchMeals();

    return () => {
      active = false;
    };
  }, [selectedDate, currentSchool]);

  // Handle school selection
  const handleSelectSchool = (school: School) => {
    setCurrentSchool(school);
    localStorage.setItem("selected_school", JSON.stringify(school));
  };

  // Fetch AI review for a specific meal
  const handleFetchReview = async (mealCode: string, force = false) => {
    const targetMeal = meals.find((m) => m.mealCode === mealCode);
    if (!targetMeal) return;

    // Skip if already loaded and not forced
    if (reviews[mealCode] && !reviews[mealCode].error && !force) return;

    // Set loading state
    setReviews((prev) => ({
      ...prev,
      [mealCode]: {
        reviewText: "",
        loading: true,
      },
    }));

    try {
      const response = await fetch("/api/meal/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          schoolName: currentSchool.schoolName,
          mealType: targetMeal.mealName,
          menuItems: targetMeal.menuItems,
        }),
      });

      const data = await response.json();

      if (data.error) {
        setReviews((prev) => ({
          ...prev,
          [mealCode]: {
            reviewText: "",
            loading: false,
            error: data.error,
          },
        }));
      } else {
        setReviews((prev) => ({
          ...prev,
          [mealCode]: {
            reviewText: data.review,
            loading: false,
          },
        }));
      }
    } catch (err) {
      console.error(err);
      setReviews((prev) => ({
        ...prev,
        [mealCode]: {
          reviewText: "",
          loading: false,
          error: "서버 통신 실패",
        },
      }));
    }
  };

  // Helper to format ISO selectedDate
  const formattedDate = selectedDate.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16">
      {/* Top Header / Navigation */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-100 px-4 py-4 shadow-xs">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Title */}
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-600 text-white p-2 rounded-2xl shadow-md shadow-emerald-600/10">
              <Utensils className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display flex items-center gap-1.5">
                급식 한줄평
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  <Sparkles className="h-3 w-3" /> Gemini
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">나이스 급식조회 & AI 급식 평론가</p>
            </div>
          </div>

          {/* School Selector Dropdown Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200/80 active:bg-slate-200 border border-slate-200/50 text-slate-800 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all shadow-xs cursor-pointer group"
              id="open-school-search-btn"
            >
              <SchoolIcon className="h-4 w-4 text-slate-500 group-hover:scale-105 transition-transform" />
              <span className="max-w-[160px] truncate">{currentSchool.schoolName}</span>
              <span className="text-slate-400 text-xs">▼</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="max-w-4xl mx-auto px-4 mt-6 space-y-6">
        
        {/* Date Selector Dashboard Component */}
        <DateSelector selectedDate={selectedDate} onDateChange={setSelectedDate} />

        {/* Selected Date Header Display */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-600">
            <CalendarDays className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-bold text-slate-700 font-display">{formattedDate}</span>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {currentSchool.officeName}
          </span>
        </div>

        {/* Content Panel Area */}
        <div className="relative min-h-[300px]">
          <AnimatePresence mode="wait">
            {/* Loading Indicator */}
            {mealsLoading && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center py-16 text-slate-400"
              >
                <Loader2 className="h-10 w-10 text-emerald-500 animate-spin mb-3" />
                <p className="text-sm font-bold text-slate-600">나이스 급식 데이터를 파싱하고 있습니다...</p>
                <p className="text-xs text-slate-400 mt-1">네트워크 환경에 따라 최대 2초가량 소요될 수 있습니다.</p>
              </motion.div>
            )}

            {/* Error Message */}
            {!mealsLoading && mealsError && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center text-red-800 flex flex-col items-center justify-center py-12"
              >
                <div className="bg-red-100 p-3 rounded-full text-red-600 mb-3">
                  <HelpCircle className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-base mb-1">급식 데이터 로드 실패</h4>
                <p className="text-sm text-red-600/90 max-w-md mx-auto">{mealsError}</p>
                <button
                  onClick={() => setSelectedDate(new Date(selectedDate))}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  id="retry-fetch-meals-btn"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>다시 조회하기</span>
                </button>
              </motion.div>
            )}

            {/* Empty Meals List (Weekend or Vacation) */}
            {!mealsLoading && !mealsError && meals.length === 0 && (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-white border border-slate-100 rounded-2xl p-8 text-center flex flex-col items-center justify-center py-16 shadow-xs"
              >
                <div className="bg-emerald-50 text-emerald-600 p-4 rounded-full mb-4">
                  <CalendarDays className="h-8 w-8" />
                </div>
                <h3 className="font-bold text-slate-800 text-lg">오늘의 식단표가 없습니다</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-sm">
                  주말, 방학 또는 학교 휴업일일 수 있습니다.<br />
                  달력에서 다른 평일 날짜를 선택해보세요!
                </p>
                <div className="flex gap-2 mt-5">
                  <button
                    onClick={() => {
                      // Move to closest weekday (e.g. Monday if Sunday/Saturday)
                      const day = selectedDate.getDay();
                      const offset = day === 0 ? 1 : day === 6 ? 2 : 0;
                      if (offset !== 0) {
                        const next = new Date(selectedDate);
                        next.setDate(selectedDate.getDate() + offset);
                        setSelectedDate(next);
                      } else {
                        // Shift next day
                        const next = new Date(selectedDate);
                        next.setDate(selectedDate.getDate() + 1);
                        setSelectedDate(next);
                      }
                    }}
                    className="px-4 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 rounded-xl transition-colors"
                  >
                    다른 날짜 살펴보기
                  </button>
                </div>
              </motion.div>
            )}

            {/* Rendered Meals Grid */}
            {!mealsLoading && !mealsError && meals.length > 0 && (
              <motion.div
                key="meals-grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {meals.map((meal) => (
                  <MealCard
                    key={meal.mealCode}
                    schoolName={currentSchool.schoolName}
                    meal={meal}
                    review={reviews[meal.mealCode]}
                    onFetchReview={handleFetchReview}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Slide-over Search Drawer / Modal */}
      <SchoolSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectSchool={handleSelectSchool}
        currentSchool={currentSchool}
      />

      {/* Styled Footnote */}
      <footer className="mt-16 text-center text-[11px] font-medium text-slate-400 max-w-md mx-auto px-4 space-y-1">
        <p>본 서비스는 교육부 나이스 교육정보 개방포털 OpenAPI를 활용합니다.</p>
        <p>급식 드립 한줄평은 Google AI Studio의 Gemini 3.5 Flash 모델이 작성합니다.</p>
        <p className="font-mono text-[9px] text-slate-300">© 2026 급식 한줄평. All rights reserved.</p>
      </footer>
    </div>
  );
}
