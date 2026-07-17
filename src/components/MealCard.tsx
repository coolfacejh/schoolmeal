import React, { useState } from "react";
import { Meal, MealReview } from "../types";
import {
  Sun,
  Sunrise,
  Moon,
  Flame,
  Sparkles,
  Info,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Smile,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface MealCardProps {
  key?: React.Key;
  schoolName: string;
  meal: Meal;
  review?: MealReview;
  onFetchReview: (mealCode: string, force?: boolean) => void | Promise<void>;
}

export default function MealCard({ schoolName, meal, review, onFetchReview }: MealCardProps) {
  const [showNutrition, setShowNutrition] = useState(false);

  // Set visual elements based on meal type (Breakfast, Lunch, Dinner)
  const getMealConfig = (code: string) => {
    switch (code) {
      case "1":
        return {
          icon: <Sunrise className="h-5 w-5 text-amber-500" />,
          bgColor: "bg-amber-50 text-amber-800 border-amber-100",
          title: "아침 급식 (조식)",
        };
      case "3":
        return {
          icon: <Moon className="h-5 w-5 text-indigo-500" />,
          bgColor: "bg-indigo-50 text-indigo-800 border-indigo-100",
          title: "저녁 급식 (석식)",
        };
      case "2":
      default:
        return {
          icon: <Sun className="h-5 w-5 text-emerald-500" />,
          bgColor: "bg-emerald-50 text-emerald-800 border-emerald-100",
          title: "점심 급식 (중식)",
        };
    }
  };

  const config = getMealConfig(meal.mealCode);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow"
    >
      {/* Header Info */}
      <div className="p-5 border-b border-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl border ${config.bgColor.split(" ")[0]} ${config.bgColor.split(" ")[2]}`}>
            {config.icon}
          </div>
          <div>
            <h4 className="font-bold text-slate-800 text-base">{config.title}</h4>
            <p className="text-xs text-slate-400 mt-0.5">{meal.mealName}</p>
          </div>
        </div>

        {meal.calories && (
          <div className="flex items-center gap-1 bg-rose-50 border border-rose-100 text-rose-700 px-3 py-1.5 rounded-xl text-xs font-bold font-mono">
            <Flame className="h-3.5 w-3.5 text-rose-500" />
            <span>{meal.calories}</span>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Menu Items List */}
        <div className="flex-1">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">식단 메뉴</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {meal.menuItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-100/50 rounded-xl text-slate-700 text-sm font-medium hover:bg-slate-100/30 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Nutrition Toggle details */}
        {meal.nutrition && meal.nutrition.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-50">
            <button
              onClick={() => setShowNutrition(!showNutrition)}
              className="flex items-center justify-between w-full text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              <span className="flex items-center gap-1 font-semibold">
                <Info className="h-3.5 w-3.5" />
                상세 영양 정보
              </span>
              {showNutrition ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <AnimatePresence>
              {showNutrition && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mt-2"
                >
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 grid grid-cols-2 gap-y-1.5 gap-x-4 text-xs font-medium text-slate-600 font-mono">
                    {meal.nutrition.map((nut, index) => (
                      <div key={index} className="flex justify-between border-b border-slate-100/60 pb-1">
                        <span className="text-slate-500">{nut.split(":")[0]?.trim()}</span>
                        <span className="font-bold text-slate-700">{nut.split(":")[1]?.trim()}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* AI Review Feature Section */}
      <div className="bg-gradient-to-br from-emerald-50/70 to-teal-50/70 border-t border-emerald-100/50 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <div className="bg-emerald-600/10 p-1.5 rounded-lg text-emerald-700">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
            <span className="text-xs font-bold text-emerald-800">Gemini의 급식 한줄평</span>
          </div>

          {review && !review.loading && !review.error && (
            <button
              onClick={() => onFetchReview(meal.mealCode, true)}
              className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 transition-colors bg-white/80 border border-emerald-200/50 px-2.5 py-1 rounded-lg"
              title="새로운 한줄평 생성"
              id={`refresh-review-${meal.mealCode}`}
            >
              <RefreshCw className="h-3 w-3 shrink-0" />
              <span>드립 변경</span>
            </button>
          )}
        </div>

        {/* Dynamic AI State Output */}
        <div className="min-h-[64px] flex flex-col justify-center">
          {!review && (
            <div className="text-center py-2">
              <button
                onClick={() => onFetchReview(meal.mealCode)}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm hover:shadow-emerald-600/10 transition-all cursor-pointer"
                id={`fetch-review-btn-${meal.mealCode}`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>AI 재미있는 한줄평 받아오기</span>
              </button>
            </div>
          )}

          {review?.loading && (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <RefreshCw className="h-5 w-5 text-emerald-600 animate-spin mb-2" />
              <p className="text-xs text-emerald-800 font-bold animate-pulse">
                Gemini가 식단표 분석하는 중... 🍽️
              </p>
            </div>
          )}

          {review?.error && (
            <div className="text-center py-3 bg-red-50/50 border border-red-100 rounded-xl px-4">
              <p className="text-xs font-semibold text-rose-600 mb-2">
                한줄평을 가져오는데 실패했습니다.
              </p>
              <button
                onClick={() => onFetchReview(meal.mealCode, true)}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-white text-xs font-bold border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-50 transition-colors"
                id={`retry-review-${meal.mealCode}`}
              >
                <span>다시 시도</span>
              </button>
            </div>
          )}

          {review && !review.loading && !review.error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative bg-white rounded-xl border border-emerald-100/50 p-3.5 shadow-sm"
            >
              <div className="flex gap-2.5 items-start">
                <div className="bg-emerald-100 text-emerald-800 p-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-0.5">
                  <Smile className="h-4 w-4 text-emerald-600" />
                  <span className="text-[10px]">AI</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 leading-relaxed italic pr-2">
                    &ldquo;{review.reviewText}&rdquo;
                  </p>
                  <p className="text-[9px] text-slate-400 font-medium mt-1 text-right">
                    — Gemini 3.5 Flash 평론가
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
