import React, { useRef } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

interface DateSelectorProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
}

export default function DateSelector({ selectedDate, onDateChange }: DateSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to format date as YYYY-MM-DD for native input
  const toISODateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleNativeDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      onDateChange(new Date(e.target.value));
    }
  };

  const shiftDay = (amount: number) => {
    const next = new Date(selectedDate);
    next.setDate(selectedDate.getDate() + amount);
    onDateChange(next);
  };

  const handleDaySelect = (dayOfWeekIndex: number) => {
    // dayOfWeekIndex is 0 (Mon) to 6 (Sun)
    // Find the Monday of the current selectedDate week, and add dayOfWeekIndex
    const currentDay = selectedDate.getDay(); // 0 is Sun, 1 is Mon...
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
    
    const monday = new Date(selectedDate);
    monday.setDate(selectedDate.getDate() + mondayOffset);
    
    const targetDate = new Date(monday);
    targetDate.setDate(monday.getDate() + dayOfWeekIndex);
    onDateChange(targetDate);
  };

  // Get start of week (Monday) to construct the week strip
  const getWeekDays = () => {
    const currentDay = selectedDate.getDay();
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(selectedDate);
    monday.setDate(selectedDate.getDate() + mondayOffset);

    const days = [];
    const dayLabels = ["월", "화", "수", "목", "금", "토", "일"];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      
      const isSelected = toISODateString(d) === toISODateString(selectedDate);
      const isToday = toISODateString(d) === toISODateString(new Date());

      days.push({
        date: d,
        dayNum: d.getDate(),
        label: dayLabels[i],
        isWeekend: i >= 5, // Sat, Sun
        isSelected,
        isToday,
      });
    }
    return days;
  };

  const weekDays = getWeekDays();

  // Format header label (e.g., 2026년 7월)
  const headerLabel = `${selectedDate.getFullYear()}년 ${selectedDate.getMonth() + 1}월`;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Year & Month Controller */}
      <div className="flex items-center justify-between w-full md:w-auto gap-4">
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-xl p-1 shrink-0">
          <button
            onClick={() => shiftDay(-1)}
            className="p-2 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-all hover:shadow-sm"
            title="이전날"
            id="prev-day-btn"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="px-3 py-1 text-sm font-bold text-slate-700 min-w-[95px] text-center font-display">
            {headerLabel}
          </span>

          <button
            onClick={() => shiftDay(1)}
            className="p-2 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-all hover:shadow-sm"
            title="다음날"
            id="next-day-btn"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Shortcut to Today */}
        <button
          onClick={() => onDateChange(new Date())}
          className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-100 text-slate-600 hover:bg-slate-50 transition-colors"
          id="today-shortcut-btn"
        >
          오늘
        </button>

        {/* Native Calendar Picker Trigger */}
        <div className="relative">
          <button
            onClick={() => fileInputRef.current?.showPicker()}
            className="p-2.5 rounded-xl border border-slate-100 text-slate-600 hover:bg-slate-50 transition-all"
            title="달력 선택"
            id="calendar-picker-trigger"
          >
            <CalendarIcon className="h-4 w-4" />
          </button>
          <input
            ref={fileInputRef}
            type="date"
            value={toISODateString(selectedDate)}
            onChange={handleNativeDateChange}
            className="absolute inset-0 opacity-0 w-0 h-0 pointer-events-none"
          />
        </div>
      </div>

      {/* Week Strip Container */}
      <div className="grid grid-cols-7 gap-1 w-full max-w-md select-none">
        {weekDays.map((day, idx) => (
          <button
            key={idx}
            onClick={() => onDateChange(day.date)}
            className={`flex flex-col items-center justify-center py-2.5 rounded-xl transition-all relative ${
              day.isSelected
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10 font-bold"
                : "hover:bg-slate-50 text-slate-600"
            }`}
          >
            <span
              className={`text-[10px] uppercase font-semibold tracking-wider ${
                day.isSelected
                  ? "text-emerald-100"
                  : day.isWeekend
                  ? "text-rose-400"
                  : "text-slate-400"
              }`}
            >
              {day.label}
            </span>
            <span className="text-sm mt-0.5 leading-none font-display">
              {day.dayNum}
            </span>

            {/* Today indicator dot */}
            {day.isToday && !day.isSelected && (
              <span className="absolute bottom-1 w-1 h-1 rounded-full bg-emerald-600" />
            )}
            {day.isToday && day.isSelected && (
              <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
